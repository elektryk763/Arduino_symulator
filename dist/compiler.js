/* NanoLab. A small, bounded Arduino sketch language. Never evaluate input as JS. */
const NanoCompiler=(()=>{
const types='int unsigned signed long short byte char boolean bool float double String uint8_t uint16_t uint32_t int8_t int16_t int32_t word size_t auto void'.split(' ');
const constants={...LibrarySupport.symbols,INPUT:0,OUTPUT:1,INPUT_PULLUP:2,HIGH:1,LOW:0,LED_BUILTIN:13,true:1,false:0,DHT11:11,DEC:10,HEX:16,OCT:8,BIN:2,PI:Math.PI};
for(let i=0;i<8;i++)constants['A'+i]=14+i;
const calls={pinMode:2,digitalWrite:2,digitalRead:1,analogRead:1,analogWrite:2,millis:0,micros:0,delay:1,delayMicroseconds:1,map:5,constrain:3,min:2,max:2,abs:1,sqrt:1,sq:1,pow:2,cos:1,sin:1,round:1,floor:1,ceil:1,random:[1,2],isnan:1,F:1,String:[0,2],
 'Serial.begin':1,'Serial.end':0,'Serial.available':0,'Serial.read':0,'Serial.peek':0,'Serial.print':[1,2],'Serial.println':[0,2],'Serial.write':1,'Serial.flush':0,'Serial.parseInt':0,'Serial.parseFloat':0,'Serial.readString':0,'Serial.readStringUntil':1,'Serial.setTimeout':1};
const bp={'=':1,'+=':1,'-=':1,'*=':1,'/=':1,'%=':1,'^=':1,'|=':1,'&=':1,'?':2,'||':3,'&&':4,'|':5,'^':6,'&':7,'==':8,'!=':8,'<':9,'>':9,'<=':9,'>=':9,'<<':10,'>>':10,'+':11,'-':11,'*':12,'/':12,'%':12};
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
function error(line,message){throw Object.assign(new Error(message),{line})}
function tokenize(source){
 if(source.length>45000)error(1,'Szkic jest zbyt długi (limit 45 000 znaków).');
 const re=/\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/|#\s*include[^\n]*|#\s*define\b|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|0[xX][a-fA-F0-9]+[uUlL]*|0[bB][01]+[uUlL]*|(?:\d+\.?\d*|\.\d+)(?:[eE][+\-]?\d+)?[uUlLfF]*|[a-zA-Z_]\w*|::|\+\+|--|&&|\|\||<<|>>|[+\-*\/%!<>=&|^]=|./gy;
 let m,line=1,a=[],headers=new Set();
 while((m=re.exec(source))){
  let s=m[0],l=line;line+=s.split('\n').length-1;
  if(/^\s|^\/\/|^\/\*/.test(s))continue;
  if(s.startsWith('#')){
   if(s.includes('include')){
    let match=s.match(/^#\s*include\s*(?:<([^>]+)>|"([^"]+)")/);
    if(!match)error(l,'Użyj np. #include <Wire.h>.');
    const file=(match[1]||match[2]).trim();
    if(!LibrarySupport.headers.has(file))error(l,'Biblioteka „'+file+'” nie jest obsługiwana. Sprawdź listę w oknie Biblioteki.');
    headers.add(file);
    continue;
   }
   s='#define';
  }
  if(s==='"'||s==="'")error(l,'Brakuje zamykającego cudzysłowu lub apostrofu.');
  a.push({s,l});
 }
 a.push({s:'<koniec>',l:line});
 return {a,headers};
}
const ident=s=>/^[a-zA-Z_]\w*$/.test(s);
function compile(source){
 let {a,headers}=tokenize(source.replace(/\r\n?/g,'\n')),i=0,loopLevel=0,funcs=new Map(),scopes=[new Map()],pending=[],global=[],sensors=new Set();
 const api=LibrarySupport.devices;
 const usesWire=[...headers].some(f=>['Wire.h','BH1750.h','Adafruit_BME280.h','BME280I2C.h','BME280.h','SparkFunBME280.h','LiquidCrystal_I2C.h','LCD_I2C.h'].includes(f));
 const tok=()=>a[i],s=()=>tok().s,at=()=>tok().l,take=()=>a[i++],accept=x=>s()===x?(i++,true):false;
 function want(x){if(!accept(x))error(x===';'&&i?a[i-1].l:at(),x===';'?'Brakuje średnika „;” na końcu instrukcji.':'Oczekiwano „'+x+'”, znaleziono „'+s()+'”.')}
 function name(){if(!ident(s())||types.includes(s()))error(at(),'Wpisz poprawną nazwę zmiennej lub funkcji.');return take().s}
 function declare(n,t,fixed=false,macro=false){
  const override=macro&&['SDA','SCL','BME280_ADDRESS','BME280_ADDRESS_ALTERNATE','DEVICE_DISCONNECTED_C','DEVICE_DISCONNECTED_F'].includes(n);
  if(scopes[0].has(n)&&scopes.length===1||scopes.at(-1).has(n)||(own(constants,n)&&!override)||n==='Serial')error(a[i-1].l,'Nazwa „'+n+'” jest już zajęta.');
  scopes.at(-1).set(n,{t,fixed});
 }
 function lookup(n,l){for(let j=scopes.length-1;j>=0;j--)if(scopes[j].has(n))return scopes[j].get(n);
  if(n==='Wire'&&!usesWire)error(l,'Dodaj #include <Wire.h> na początku programu.');
  if(own(constants,n))return {t:n==='Wire'?'TwoWire':n==='PI'||n==='NAN'?'float':'int',fixed:true};
  error(l,'Nieznana zmienna „'+n+'”. '+(/^D\d+$/.test(n)?'Numer pinu cyfrowego zapisz bez D, np. 9.':'Sprawdź wielkość liter i deklarację.'));
 }
 function type(){
  let fixed=accept('const');accept('volatile');let t=take().s;
  if(!types.includes(t))error(a[i-1].l,'Nieznany typ „'+t+'”.');
  if(['signed','unsigned'].includes(t))t+=' '+(['int','char','long','short'].includes(s())?take().s:'int');
  if(t.endsWith('long')||t.endsWith('short'))accept('int');
  return {t,fixed};
 }
 function argumentsList(){
  want('(');let args=[];if(s()!==')')do{args.push(expr())}while(accept(','));want(')');return args;
 }
 function assignable(x,l){if((x.k!=='var'&&x.k!=='index')||x.fixed)error(l,'Tutaj można zmieniać tylko wartość zmiennej.')}
 function atom(){
  const {s:v,l}=take();let x;
  if(v==='('){
   if(types.includes(s())&&a[i+1]?.s===')'){let t=take().s;take();x={k:'cast',t,l,x:atom()}}
   else{x=expr();want(')')}
  }else if(v==='&'){
   const n=name(),t=lookup(n,l).t;if(!['OneWire','TwoWire'].includes(t))error(l,'Obsługiwane są odwołania &Wire i &oneWire.');
   x={k:'lit',v:n,l,t};
  }else if(['!','-','+','~','++','--'].includes(v)){
   x={k:'unary',op:v,l,x:atom()};if(v.length===2)assignable(x.x,l);
  }else if(/^['"]/.test(v)){
   let z=v.slice(1,-1).replace(/\\x([0-9a-f]{1,2})|\\([0-7]{2,3})/gi,(_,h,o)=>String.fromCharCode(parseInt(h||o,h?16:8))).replace(/\\(.)/g,(_,c)=>({n:'\n',r:'\r',t:'\t',0:'\0'}[c]??c));
   if(v[0]==="'"&&z.length!==1)error(l,'W apostrofach wpisz jeden znak. Dla tekstu użyj cudzysłowu.');
   x={k:'lit',l,v:v[0]==="'"?z.charCodeAt(0):z,t:v[0]==="'"?'char':'String'};
  }else if(/^[\d.]/.test(v)&&v!=='.'){
   let hex=/^0[xb]/i.test(v),u=v.replace(hex?/[uUlL]+$/:/[uUlLfF]+$/,'');x={k:'lit',l,v:Number(u),t:!hex&&/[.eEfF]/.test(v)?'float':'long'};
  }else if(/^B[01]{1,8}$/.test(v)){x={k:'lit',l,v:parseInt(v.slice(1),2),t:'byte'}
  }else if(ident(v)){
   let n=v;if(accept('.'))n+='.'+name();else if(accept('::'))n+='::'+name();
   if(s()==='('){
    const args=argumentsList();x={k:'call',l,n,args};
    if(types.includes(n)&&n!=='String'){if(args.length!==1)error(l,'Konwersja wymaga jednej wartości.');x={k:'cast',t:n,l,x:args[0]}}
    else {if(n.includes('.')&&v!=='Serial')x.owner=lookup(v,l).t;pending.push(x)}
   }else{x={k:'var',l,n,...lookup(n,l)};
    if(accept('[')){if(!x.array)error(l,'To nie jest tablica.');x={...x,k:'index',at:expr()};want(']')}
   }
  }else error(l,'Brakuje wartości lub napotkano nieoczekiwany znak „'+v+'”.');
  if(['++','--'].includes(s())){assignable(x,l);x={k:'unary',op:take().s,l,x,post:true}}
  return x;
 }
 function expr(min=1){
  let x=atom();while(own(bp,s())&&bp[s()]>=min){
   const {s:op,l}=take(),p=bp[op];
   if(op==='?'){let y=expr();want(':');x={k:'cond',l,x,y,z:expr()};continue}
   if(p===1)assignable(x,l);
   x={k:p===1?'set':'binary',op,x,l,y:expr(p===1?p:p+1)};
  }return x;
 }
 function declarations(ty,n,l){
  if(ty.t==='void')error(l,'Zmienna nie może mieć typu void.');
  const items=[];
  for(;;){
   declare(n,ty.t,ty.fixed);
   if(accept('[')){
    let size=s()===']'?null:expr();want(']');let initial=[];
    if(accept('=')){want('{');while(s()!=='}'){initial.push(expr());if(!accept(','))break}want('}')}
    if(!size&&!initial.length)error(l,'Podaj długość tablicy lub wartości początkowe.');
    scopes.at(-1).get(n).array=true;items.push({n,size,initial});if(!accept(','))break;n=name();continue;
   }
   let x=accept('=')?expr():null;
   if(ty.fixed&&!x)error(l,'Podaj wartość stałej „'+n+'”.');
   items.push({n,x});if(!accept(','))break;n=name();
  }
  want(';');return {k:'decl',l,ty,items};
 }
 function deviceArray(l){
  if(!headers.has('DallasTemperature.h'))error(l,'Dodaj #include <DallasTemperature.h>.');
  take();let n=name();declare(n,'byte');scopes.at(-1).get(n).array=true;
  let initial=[];if(accept('=')){want('{');while(s()!=='}'){initial.push(expr());if(!accept(','))break}want('}')}
  want(';');return {k:'decl',l,ty:{t:'byte'},items:[{n,size:{k:'lit',l,v:8,t:'int'},initial}]};
 }
 function objectDecl(l){
  let ty=take().s,[header,bounds]=api[ty],valid=[header].flat();
  if(!valid.some(f=>headers.has(f))&&!(ty==='OneWire'&&(headers.has('DallasTemperature.h')||headers.has('DS18B20.h'))))error(l,'Dodaj #include <'+valid[0]+'> na początku programu.');
  let n=name();
  if(accept('='))want(ty);
  let args=[];
  if(s()==='(')args=argumentsList();
  else if(accept('{')){if(s()!=='}')do{args.push(expr())}while(accept(','));want('}')}
  want(';');
  let [lo,hi]=Array.isArray(bounds)?bounds:[bounds,bounds];
  if(args.length<lo||args.length>hi)error(l,'Niepoprawna liczba argumentów konstruktora '+ty+'. Wymagane: '+(lo===hi?lo:lo+'–'+hi)+'.');
  if(ty==='DallasTemperature'&&args[0]?.t!=='OneWire')error(l,'Użyj DallasTemperature sensors(&oneWire); po zadeklarowaniu obiektu OneWire.');
  sensors.add(n);declare(n,ty,true);return {k:'sensor',l,n,ty,args};
 }
 function body(loop=false){
  scopes.push(new Map());if(loop)loopLevel++;
  let b=statement();if(loop)loopLevel--;scopes.pop();return b;
 }
 function test(){want('(');const x=expr();want(')');return x}
 function statement(){
  let l=at();
  if(s()==='DeviceAddress')return deviceArray(l);
  if(own(api,s())&&s()!=='TwoWire'&&a[i+1]?.s!=='::')return objectDecl(l);
  if(accept('{')){
   scopes.push(new Map());let b=[];
   while(s()!=='}'){if(s()==='<koniec>')error(l,'Brakuje „}” zamykającego ten blok.');b.push(statement())}
   take();scopes.pop();return {k:'block',b,l};
  }
  if(accept('if')){let x=test(),b=body(),other=accept('else')?body():null;return {k:'if',x,b,other,l}}
  if(accept('while'))return {k:'loop',x:test(),b:body(true),l};
  if(accept('for')){
   want('(');scopes.push(new Map());let init=statement(),x=s()===';'?null:expr();want(';');let update=s()===')'?null:expr();want(')');
   let b=body(true);scopes.pop();return {k:'loop',init,x,update,b,l};
  }
  if(accept('return')){let x=s()===';'?null:expr();want(';');return {k:'return',l,x}}
  if(s()==='break'||s()==='continue'){if(!loopLevel)error(l,'Ta instrukcja wymaga pętli.');let k=take().s;want(';');return {k,l}}
  if((types.includes(s())&&a[i+1]?.s!=='(')||['const','volatile'].includes(s()))return declarations(type(),name(),l);
  let x=s()===';'?null:expr();want(';');return {k:'expr',x,l};
 }
 while(s()!=='<koniec>'){
  let l=at();
  if(accept(';'))continue;
  if(accept('#define')){
   let n=name();declare(n,'auto',true,true);
   let x=expr();global.push({k:'decl',l,ty:{t:'auto'},items:[{n,x}]});continue;
  }
  if(s()==='DeviceAddress'){global.push(deviceArray(l));continue}
  if(own(api,s())&&s()!=='TwoWire'){global.push(objectDecl(l));continue}
  if(!types.includes(s())&&!['const','volatile'].includes(s()))error(l,'Oczekiwano deklaracji. Instrukcje umieść w setup() lub loop().');
  let ty=type(),n=name();
  if(!accept('(')){global.push(declarations(ty,n,l));continue}
  let params=[];scopes.push(new Map());
  if(s()==='void'&&a[i+1]?.s===')')take();
  if(s()!==')')do{let pt=type(),pn=name();declare(pn,pt.t,pt.fixed);params.push({n:pn,t:pt.t})}while(accept(','));
  want(')');if(accept(';')){scopes.pop();continue}
  if(s()!=='{')error(at(),'Po nagłówku funkcji dodaj blok { … }.');
  if(funcs.has(n))error(l,'Powtórzona funkcja „'+n+'”.');
  funcs.set(n,{l,n,t:ty.t,params,b:statement()});scopes.pop();
 }
 for(const n of ['setup','loop']){let f=funcs.get(n);if(!f||f.t!=='void'||f.params.length)error(f?.l||1,'Potrzebna jest funkcja void '+n+'() { … }.')}
 for(let c of pending){
  let {n,l,args}=c,k=own(calls,n)?calls[n]:funcs.get(n)?.params.length;
  if(n.includes('.')&&n.split('.')[0]!=='Serial'){
   let [dev,m]=n.split('.');let ty=c.owner;
   if(own(api,ty)){
    const methods=api[ty][2];
    k=own(methods,m)?methods[m]:undefined;
    if(ty==='BME280I2C'&&m==='read')args.slice(0,3).forEach(t=>assignable(t,l));
   }
   else if(ty==='String'){let f={length:0,toInt:0,toFloat:0,trim:0,equals:1,charAt:1,toLowerCase:0,toUpperCase:0,startsWith:1};if(own(f,m))k=f[m]}
  }
  if(n==='OneWire::crc8'&&headers.has('OneWire.h'))k=2;
  if(headers.has('DallasTemperature.h')&&(n==='DallasTemperature::toFahrenheit'||n==='DallasTemperature::toCelsius'))k=1;
  if(k===undefined)error(l,'Nieznana lub nieobsługiwana funkcja „'+n+'”.');
  let [lo,hi]=Array.isArray(k)?k:[k,k];
  if(args.length<lo||args.length>hi)error(l,n+'() wymaga '+(lo===hi?lo:lo+'–'+hi)+' argumentów. Podano '+args.length+'.');
  if(['digitalRead','pinMode','digitalWrite','analogWrite'].includes(n)&&/^A[67]$/.test(args[0].n))error(l,'A6 i A7 są wyłącznie wejściami ADC. Użyj analogRead().');
 }
 const program=hw=>execute({funcs,global,sensors},hw);
 program.headers=[...headers];return program;
}
const V=(v=0,t='int')=>({v,t}),float=t=>t==='float'||t==='double';
function cast(x,t){
 let v=x.v;if(t==='auto')return x;
 if(t==='String')return V(x.t==='char'?String.fromCharCode(v):String(v),t);
 if(float(t))return V(+v,t);
 if(t==='boolean'||t==='bool')return V(+!!v,t);
 if(['byte','uint8_t','unsigned char','char'].includes(t))v=v&255;
 else if(['word','unsigned int','uint16_t','size_t','unsigned short'].includes(t))v=v&65535;
 else if(['int','int16_t','short','signed int'].includes(t))v=v<<16>>16;
 else if(t.includes('unsigned')||t==='uint32_t')v=v>>>0;
 else if(t==='int8_t')v=v<<24>>24;
 else v=v|0;
 return V(v,t);
}
function binary(op,a,b,l){
 let x=a.v,y=b.v,f=float(a.t)||float(b.t),t=f?'float':'long',z;
 if(op==='+'&&(a.t==='String'||b.t==='String')){
  let str=q=>q.t==='char'?String.fromCharCode(q.v):String(q.v),v=str(a)+str(b);
  if(v.length>8192)error(l,'Zbyt długi tekst.');return V(v,'String');
 }
 switch(op){
 case '+':z=x+y;break;case '-':z=x-y;break;case '*':z=x*y;break;
 case '/':if(!f&&!y)error(l,'Dzielenie przez zero.');z=f?x/y:Math.trunc(x/y);break;
 case '%':if(!y)error(l,'Dzielenie przez zero.');z=x%y;break;case '|':z=x|y;break;case '&':z=x&y;break;case '^':z=x^y;break;case '<<':z=x<<y;break;case '>>':z=x>>y;break;
 case '<':return V(+(x<y));case '>':return V(+(x>y));case '<=':return V(+(x<=y));case '>=':return V(+(x>=y));case '==':return V(+(x===y));case '!=':return V(+(x!==y));case '&&':case '||':return V(+!!y);
 }return V(z,t);
}
function format(a,fmt){
 if(!a)return '';
 if(a.t==='String')return a.v;
 if(float(a.t))return Number.isNaN(a.v)?'nan':a.v.toFixed(Math.max(0,Math.min(8,fmt??2)));
 if(a.t==='char'&&fmt===undefined)return String.fromCharCode(a.v);
 return [2,8,16].includes(fmt)?(a.v>>>0).toString(fmt).toUpperCase():String(a.v);
}
function* execute({funcs,global,sensors},hw){
 let depth=0,steps=0,root=Object.create(null);
 for(let [n,v] of Object.entries(constants))root[n]=V(v,['PI','NAN','DEVICE_DISCONNECTED_F'].includes(n)?'float':'int');
 function set(e,n,x){while(e&&!own(e,n))e=Object.getPrototypeOf(e);if(!e)error(1,'Nie znaleziono zmiennej '+n);return e[n]=cast(x,e[n].t)}
 function write(e,ref,x){
  if(ref.k!=='index')return set(e,ref.n,x);
  const a=e[ref.n];a.v[ref.slot]=cast(x,ref.t).v;return V(a.v[ref.slot],ref.t);
 }
 function* invoke(n,args,l){
  if(++depth>32)error(l,'Przekroczono limit zagnieżdżeń funkcji.');
  let f=funcs.get(n),env=Object.create(root);f.params.forEach((p,i)=>env[p.n]=cast(args[i],p.t));
  const ret=yield* stmt(f.b,env);depth--;return cast(ret?.v||V(),f.t);
 }
 function* value(node,e){
  if(!node)return V();let {k,n,l,op,t,x,y,z}=node;
  if((++steps&255)===0)yield {tick:true,l};
  if(k==='lit')return V(node.v,t);
  if(k==='var')return e[n];
  if(k==='index'){
   const index=(yield* value(node.at,e)).v;
   if(!Number.isInteger(index)||index<0||index>=e[n].v.length)error(l,'Indeks poza zakresem tablicy '+n+'.');
   node.slot=index;return V(e[n].v[index],node.t);
  }
  if(k==='call'){
   let args=[];for(let p of node.args)args.push(yield* value(p,e));
   if(funcs.has(n))return yield* invoke(n,args,l);
   let vals=args.map(a=>a.v),[u,v,w,j,h]=vals;
   if(n==='delay'||n==='delayMicroseconds'){if(!Number.isFinite(u)||u<0)error(l,'Czas oczekiwania musi być nieujemny.');yield {wait:n==='delay'?u:u/1000,l};return V()}
   if(n==='F')return args[0];
   if(n==='String')return V(format(args[0],v),'String');
   if(n==='isnan')return V(+Number.isNaN(u));
   if(n==='map'){if(w===v)error(l,'Zakres wejściowy map() jest zerowy.');return V(Math.trunc((u-v)*(h-j)/(w-v))+j,'long')}
   if(n==='constrain')return V(Math.min(w,Math.max(v,u)),args[0].t);
   if(n==='sq')return V(u*u,args[0].t);
   if(n==='random')return V(v===undefined?Math.floor(Math.random()*u):u+Math.floor(Math.random()*(v-u)));
   if(['min','max','abs','round','ceil','floor','sqrt','pow','cos','sin'].includes(n))return V(Math[n](...vals),['sqrt','pow','sin','cos'].includes(n)?'float':args[0].t);
   if(n==='OneWire::crc8')return V(crcDallas(u,v));
   if(n==='DallasTemperature::toFahrenheit')return V(u*1.8+32,'float');
   if(n==='DallasTemperature::toCelsius')return V((u-32)/1.8,'float');
   if(n.includes('.')&&node.owner==='String'){
    let [id,m]=n.split('.'),q=String(e[id].v);
    if(m==='length')return V(q.length);
    if(m==='toInt')return V(parseInt(q)||0,'long');
    if(m==='toFloat')return V(parseFloat(q)||0,'float');
    if(m==='equals')return V(+(q===u));
    if(m==='startsWith')return V(+q.startsWith(u));
    if(m==='charAt')return V(q.charCodeAt(u)||0,'char');
    set(e,id,V(q[m](),'String'));return V();
   }
   if(node.owner&&node.owner!=='DHT'&&own(LibrarySupport.devices,node.owner)){
    const [dev,method]=n.split('.');
    const result=hw.bus.call(dev,method,vals,format(args[0],v),l);
    if(result?.assign)result.assign.forEach((v,i)=>write(e,node.args[i],V(v,'float')));
    if(result?.wait)yield {wait:result.wait,l};
    return result||V();
   }
   let result=hw.call(n,vals,l,format(args[0],v));
   if(result?.pending){let start=hw.time;while(result.pending){yield {wait:10,l};result=hw.call(n,vals,l,'',hw.time-start)}}
   return result||V();
  }
  let a=yield* value(x,e);
  if(k==='cast')return cast(a,t);
  if(k==='cond')return yield* value(a.v?y:z,e);
  if(k==='unary'){
   if(op==='++'||op==='--'){let r=write(e,x,V(a.v+(op==='++'?1:-1)));return node.post?a:r}
   if(op==='!')return V(+!a.v);
   return V(op==='-'?-a.v:op==='~'?~a.v:+a.v,a.t);
  }
  if(op==='&&'&&!a.v)return V(0);
  if(op==='||'&&a.v)return V(1);
  let b=yield* value(y,e);
  if(k==='set')return write(e,x,op==='='?b:binary(op[0],a,b,l));
  return binary(op,a,b,l);
 }
 function* stmt(o,e){
  if(!o)return;
  if((++steps&255)===0)yield {tick:true,l:o.l};
  switch(o.k){
   case 'block':{let local=Object.create(e);for(let p of o.b){let sig=yield* stmt(p,local);if(sig)return sig}break}
   case 'decl':for(let {n,x,initial,size} of o.items){
    if(initial){
     const count=size?(yield* value(size,e)).v:initial.length;
     if(!Number.isInteger(count)||count<1||count>256||initial.length>count)error(o.l,'Niepoprawna długość tablicy (1–256).');
     let a=Array(count).fill(0);
     for(let i=0;i<initial.length;i++)a[i]=cast(yield* value(initial[i],e),o.ty.t).v;
     e[n]=V(a,'array');
    }else e[n]=cast(x?yield* value(x,e):V(o.ty.t==='String'?'':0),o.ty.t);
   }break;
   case 'sensor':{let a=[];for(let p of o.args)a.push((yield* value(p,e)).v);hw.bus.define(o.n,o.ty,a,o.l);e[o.n]=V(o.n,o.ty);break}
   case 'expr':yield* value(o.x,e);break;
   case 'if':return yield* stmt((yield* value(o.x,e)).v?o.b:o.other,Object.create(e));
   case 'loop':{
    let t=Object.create(e);yield* stmt(o.init,t);
    while(!o.x||(yield* value(o.x,t)).v){
     let sig=yield* stmt(o.b,Object.create(t));if(sig?.k==='break')break;if(sig?.k==='return')return sig;
     if(o.update)yield* value(o.update,t);
    }break;
   }
   case 'return':return {k:'return',v:yield* value(o.x,e)};
   case 'continue':case 'break':return {k:o.k};
  }
 }
 for(let o of global)yield* stmt(o,root);
 yield* invoke('setup',[],1);
 while(true){yield* invoke('loop',[],1);yield {cycle:true}}
}
return {compile,error,V,format};
})();
