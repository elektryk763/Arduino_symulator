const PWM=[3,5,6,9,10,11], PINNAME=i=>i>=14?'A'+(i-14):'D'+i;
const ROWS=[['D12','D11','D10','D9','D8','D7','D6','D5','D4','D3','D2','GND','RST','RX','TX'],['D13','3V3','REF','A0','A1','A2','A3','A4','A5','A6','A7','5V','RST2','GND2','VIN']];
const pinKey=i=>'n.'+(i===0?'RX':i===1?'TX':PINNAME(i));
const colorsLED={red:['Czerwona',2,'#ee292c','#ff7165','#ac0d26'],green:['Zielona',2.2,'#20ce62','#80ff97','#078647'],yellow:['Żółta',2.1,'#ffb300','#ffe967','#d77d0a'],blue:['Niebieska',3.1,'#2699ff','#80e6ff','#225bc8']};
const modulePins=['SDA','SCL','VCC','GND'];
const partsInfo={
 led:['Dioda LED',['A','K']],res:['Rezystor',['1','2']],button:['Przycisk',['1','2']],pot:['Potencjometr',['VCC','SIG','GND']],dht:['DHT11',['VCC','DATA','GND']],
 bh:['BH1750',modulePins],bme:['BME280',modulePins],ds:['DS18B20',['GND','DQ','VDD']],lcd:['LCD 16×2',modulePins]
};
function calculate(project,modes,levels,pwm){
 const parent=new Map(),fixed=new Map(),floating=new Set(),messages=new Set(),leds={},status={},links=[];
 const root=x=>{if(!parent.has(x))parent.set(x,x);let r=x;while(parent.get(r)!==r)r=parent.get(r);parent.set(x,r);return r};
 const join=(x,y)=>parent.set(root(x),root(y));
 join('n.GND2','n.GND');join('n.RST2','n.RST');
 for(let w of project.wires)join(w.a,w.b);
 for(let p of project.parts)if(p.kind==='button'&&p.down)join(p.id+'.1',p.id+'.2');
 const source=(k,v)=>{let r=root(k);if(fixed.has(r)&&Math.abs(fixed.get(r)-v)>0.01)messages.add('Zwarcie! Połączono różne napięcia przy '+k.split('.')[1]+'. Rozłącz przewód.');else fixed.set(r,v)};
 source('n.5V',5);source('n.3V3',3.3);source('n.GND',0);
 const edge=(x,y,R,offset=0,id='')=>links.push([root(x),root(y),R,offset,id]);
 for(let i=0;i<22;i++){
  const k=pinKey(i);root(k);
  if(modes[i]===1)source(k,pwm[i]!=null?5*pwm[i]/255:5*levels[i]);
  if(modes[i]===2)edge(k,'n.5V',30000);
 }
 for(let p of project.parts){
  const k=p.id+'.',key=x=>k+x;
  partsInfo[p.kind][1].forEach(t=>root(key(t)));
  if(p.kind==='res')edge(k+'1',k+'2',Math.max(0.01,p.ohms),0,p.id);
  if(p.kind==='pot'){
   edge(k+'VCC',k+'SIG',Math.max(0.001,(100-p.percent)*100));
   edge(k+'SIG',k+'GND',Math.max(0.001,p.percent*100));
  }
  if(i2cPart(p)){
   edge(k+'SDA',k+'VCC',10000);edge(k+'SCL',k+'VCC',10000);
  }
  if(p.kind==='ds'&&p.pullup)edge(k+'VDD',k+'DQ',4700);
  if(p.kind==='dht')edge(k+'VCC',k+'DATA',10000);
  if(p.kind==='led')leds[p.id]={a:root(k+'A'),b:root(k+'K'),vf:colorsLED[p.color][1],on:false};
 }
 let nodes=[...new Set(Array.from(parent.keys(),root))].filter(k=>!fixed.has(k));
 const known=new Set(fixed.keys());
 for(let c=0;c<=nodes.length;c++){
  let num=known.size;for(let [x,y] of links){if(known.has(x))known.add(y);if(known.has(y))known.add(x)}
  if(num===known.size)break;
 }
 nodes.filter(k=>!known.has(k)).forEach(k=>floating.add(k));
 let index=new Map(nodes.map((k,i)=>[k,i])),N=nodes.length,volts=new Map(fixed),vol=k=>volts.get(root(k))||0;
 function solve(){
  const m=nodes.map((k,i)=>{let r=new Float64Array(N+1);r[i]=1e-12;return r});
  function put(x,y,g,delta){
   if(fixed.has(x))return;
   let a=index.get(x);m[a][a]+=g;m[a][N]+=delta*g;
   if(fixed.has(y))m[a][N]+=g*fixed.get(y);else m[a][index.get(y)]-=g;
  }
  function stamp(x,y,r,d){if(x===y)return;put(x,y,1/r,d);put(y,x,1/r,-d)}
  links.forEach(t=>stamp(...t));
  for(let {a,b,vf,on} of Object.values(leds))if(on)stamp(a,b,0.1,vf);
  for(let i=0;i<N;i++){
   for(let j=i+1;j<N;j++)if(m[j][i]){
    let v=m[j][i]/m[i][i];for(let k=i;k<=N;k++)m[j][k]-=m[i][k]*v;
   }
  }
  for(let i=N-1;i>=0;i--){
   let v=m[i][N];for(let j=i+1;j<N;j++)v-=m[i][j]*volts.get(nodes[j]);
   volts.set(nodes[i],v/m[i][i]);
  }
 }
 for(let pass=0;pass<15;pass++){
  solve();let change=false;
  for(let led of Object.values(leds)){
   let on=vol(led.a)-vol(led.b)>led.vf+1e-9;
   if(on!==led.on)change=true;led.on=on;
  }if(!change)break;
 }
 for(let [x,y,r,d,id] of links)if(id){
  const ma=Math.abs(vol(x)-vol(y))*1000/r;status[id]={ma};
  if(ma>20.01)messages.add('Za duży prąd w rezystorze '+id.toUpperCase()+'. Zwiększ opór.');
 }
 for(let [id,l] of Object.entries(leds)){
  let dv=vol(l.a)-vol(l.b),ma=Math.max(0,(dv-l.vf)*10000);
  let unprotected=fixed.has(l.a)&&fixed.has(l.b)&&dv>l.vf;
  let rev=dv<-.3&&known.has(l.a)&&known.has(l.b);
  let err=unprotected?'Brakuje rezystora szeregowego. Dodaj np. 220 Ω.':ma>20.01?'Prąd LED przekracza 20 mA. Zwiększ rezystancję.':rev?'Odwrócona dioda. Anoda (A) powinna mieć wyższy potencjał niż katoda (K).':'';
  if(err)messages.add(err);
  status[id]={dv,ma:unprotected?NaN:ma,err,on:!err&&ma>0.015,brightness:Math.min(1,Math.sqrt(ma/14))};
 }
 for(let p of project.parts){
  const k=p.id+'.';
  if(p.kind==='dht'){
   let ok=vol(k+'VCC')>=3.29&&vol(k+'GND')<.2&&known.has(root(k+'GND'));
   status[p.id]={ok};
  }
  if(p.kind==='pot')status[p.id]={v:vol(k+'SIG'),ok:known.has(root(k+'SIG'))};
 }
 peripheralStatus(project,root,vol,modes,status,messages);
 // Integrate pulse currents over the on/off intervals of the PWM period.
 const cuts=[...new Set(pwm.filter(v=>v>0&&v<255))].sort((a,b)=>a-b);
 if(cuts.length&&Object.keys(leds).length){
  const integrated={};let start=0;
  for(let end of [...cuts,255]){
   let v=pwm.map((x,i)=>x==null?levels[i]:+(x>=end));
   let phase=calculate(project,modes,v,Array(22).fill(null));
   for(let id in phase.status)if('ma' in phase.status[id]){
    if(!integrated[id])integrated[id]={ma:0,err:''};
    integrated[id].ma+=phase.status[id].ma*(end-start)/255;
    integrated[id].err ||= phase.status[id].err||'';
   }
   for(let msg of phase.messages)messages.add(msg);
   start=end;
  }
  for(let id in integrated){
   let {ma,err}=integrated[id];status[id].ma=ma;
   if(leds[id])Object.assign(status[id],{err,on:!err&&ma>0.015,brightness:Math.min(1,Math.sqrt(ma/14))});
  }
 }
 return {vol,net:root,free:k=>floating.has(root(k)),status,messages};
}
const adcValue=v=>Math.max(0,Math.min(1023,Math.floor(v*1024/5+0.0001)));
class Nano{
 constructor(project,output){
  this.bus=new DeviceBus(this);this.project=project;this.output=output;this.modes=Array(22).fill(0);this.levels=Array(22).fill(0);this.pwm=Array(22).fill(null);
  this.time=0;this.next=0;this.used=new Set();this.rx=[];this.baud=0;this.baudUI=project.baud||9600;this.timeout=1000;this.devices=new Map();this.warnings=new Set();this.txTime=-500;this.rxTime=-500;this.samples={};
 }
 invalidate(){this.cache=null;this.warnings.clear();this.samples={}}
 get circuit(){return this.cache??=calculate(this.project,this.modes,this.levels,this.pwm)}
 warn(msg){this.warnings.add(msg)}
 sensor(n,p,t,l){if(t!==11)NanoCompiler.error(l,'Tu obsługiwany jest moduł DHT11.');this.check(p,l);this.devices.set(n,{p,active:false,last:-Infinity})}
 check(i,l){if(!Number.isInteger(i)||i<0||i>19)NanoCompiler.error(l,'Pin '+(i===20||i===21?PINNAME(i)+' obsługuje tylko analogRead().':i+' nie jest pinem GPIO Nano.'))}
 receive(text){
  if(!this.baud)return 'W szkicu wywołaj Serial.begin(), aby włączyć port.';
  if(this.baud!==this.baudUI)return 'Ustaw prędkość monitora na '+this.baud+' bodów.';
  let bytes=new TextEncoder().encode(text);this.rxTime=this.time;
  if(this.rx.length+bytes.length>64)return 'Bufor odbiorczy mieści 64 bajty. Wyślij krótszą wiadomość.';
  this.rx.push(...bytes);return '';
 }
 call(n,values,l,formatted,elapsed=0){
  const [i,v]=values,{V,error}=NanoCompiler;
  if(n==='millis'||n==='micros')return V(Math.floor(this.time*(n==='micros'?1000:1))>>>0,'unsigned long');
  if(n.startsWith('Serial.')){
   const cmd=n.slice(7);
   if(cmd==='begin'){if(!(i>0))error(l,'Podaj poprawną prędkość portu.');this.baud=i;return V()}
   if(cmd==='end'){this.baud=0;return V()}
   if(cmd==='setTimeout'){this.timeout=Math.max(0,i);return V()}
   if(!this.baud)this.warn('Port nie jest włączony. Dodaj Serial.begin(9600) w setup().');
   if(['print','println','write'].includes(cmd)){
    let out=cmd==='write'?(typeof i==='string'?i:String.fromCharCode(i&255)):formatted+(cmd==='println'?'\r\n':'');
    if(this.baud&&this.baud===this.baudUI){this.output(out);this.txTime=this.time}
    return V(out.length);
   }
   if(cmd==='flush')return V();
   let a=this.rx;
   if(cmd==='available')return V(a.length);
   if(cmd==='read')return V(a.shift()??-1);
   if(cmd==='peek')return V(a[0]??-1);
   if(cmd==='readString'||cmd==='readStringUntil'){
    let j=cmd==='readStringUntil'?a.indexOf(i):-1;
    if(j<0&&elapsed<this.timeout)return {pending:true};
    let bytes=a.splice(0,j<0?a.length:j);if(j>=0)a.shift();
    return V(new TextDecoder().decode(Uint8Array.from(bytes)),'String');
   }
   if(cmd==='parseInt'||cmd==='parseFloat'){
    let s=String.fromCharCode(...a),m=s.match(cmd==='parseInt'?/-?\d+/:/-?(?:\d+\.?\d*|\.\d+)/);
    let len=m?m.index+m[0].length:s.length;
    if(len===s.length&&elapsed<this.timeout)return {pending:true};
    a.splice(0,len);return V(m?Number(m[0]):0,cmd==='parseInt'?'long':'float');
   }
  }
  if(n.includes('.')){
   let [dev,m]=n.split('.'),d=this.devices.get(dev);
   if(m==='begin'){d.active=true;return V()}
   const c=this.circuit,k=pinKey(d.p),p=this.project.parts.find(p=>p.kind==='dht'&&c.net(p.id+'.DATA')===c.net(k)&&c.status[p.id].ok);
   if(!d.active||!p||this.modes[d.p]===1||c.vol(k)<2.9){
    this.warn(!d.active?'Wywołaj '+dev+'.begin() w setup().':'DHT11 nie odpowiada. Sprawdź VCC, GND i DATA na '+PINNAME(d.p)+'.');return V(NaN,'float')
   }
   if(this.time-d.last>=1999.9){d.last=this.time;d.temp=p.temp;d.hum=p.hum}
   return V(m==='readHumidity'?d.hum:i?d.temp*1.8+32:d.temp,'float');
  }
  if(n==='analogRead'){
   let p=i<8?14+i:i;if(!Number.isInteger(p)||p<14||p>21)error(l,'Dla analogRead użyj A0–A7 lub numeru kanału 0–7.');
   let c=this.circuit,k=pinKey(p),voltage=c.vol(k);
   if(c.free(k))this.warn(PINNAME(p)+' jest niepodłączone. Wynik ADC może się zmieniać.');
   if(c.free(k))voltage=2.5+Math.sin(this.time*.094+3)*1.8;
   let code=adcValue(voltage);this.samples[p]={voltage,code};return V(code);
  }
  this.check(i,l);this.used.add(i);
  if(n==='pinMode'){
   if(![0,1,2].includes(v))error(l,'Wybierz INPUT, INPUT_PULLUP lub OUTPUT.');
   this.modes[i]=v;this.pwm[i]=null;if(v!==1)this.levels[i]=+(v===2);this.cache=null;return V();
  }
  if(n==='digitalWrite'||n==='analogWrite'){
   this.pwm[i]=null;
   if(n==='analogWrite'){
    if(v<0||v>255)error(l,'Zakres PWM to 0–255.');
    this.modes[i]=1;
    if(PWM.includes(i))this.pwm[i]=Math.trunc(v);
    else this.warn(PINNAME(i)+' nie obsługuje PWM. Użyj D3, D5, D6, D9, D10 lub D11.');
    this.levels[i]=+(v>=128);
   }else{
    this.levels[i]=+!!v;
    if(this.modes[i]!==1){
     this.modes[i]=v?2:0;
     this.warn(PINNAME(i)+' to wejście. Aby sterować LED, ustaw pinMode('+i+', OUTPUT).');
    }
   }
   this.cache=null;return V();
  }
  if(n==='digitalRead'){
   let c=this.circuit,k=pinKey(i);
   if(c.free(k)){this.warn('Stan '+PINNAME(i)+' jest nieustalony. Podłącz rezystor lub użyj INPUT_PULLUP.');return V((Math.floor(this.time/109)+i)%2)}
   return V(+(c.vol(k)>=2.5));
  }
  error(l,'Nieobsługiwana funkcja '+n);
 }
 start(program){this.it=program(this);this.advance(0)}
 advance(ms){
  const target=this.time+ms;
  let budget=180;
  while(this.next<=target&&budget-->0){
   this.time=Math.max(this.time,this.next);
   const item=this.it.next().value;
   if(item.wait!=null){this.next=this.time+Math.max(0.05,item.wait);this.slept=true}
   else if(item.cycle){if(!this.slept)this.next=this.time+2;this.slept=false}
   else if(item.tick)this.next=this.time+0.25;
  }
  this.time=target;
 }
}
