const $=s=>document.getElementById(s), clone=o=>JSON.parse(JSON.stringify(o)), clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const escapeHTML=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const localNumber=(x,d=1)=>x.toFixed(d).replace('.',',');
let project,hw,playing=false,paused=false,exampleId=null,dirty=false;
let zoom=1,pan={x:0,y:0},scale=1,view={x:0,y:0},pins={},historyBack=[],historyNext=[],picking=null,drag=null,inspected=null,tooltipKey=null;
const canvas=$('canvas'),scene=$('scene'),ins=$('inspector');
const boardDrawing=boardArt(),snap=v=>Math.round(v/4)*4;
const findPart=id=>project.parts.find(p=>p.id===id);
const pinName=k=>k.split('.')[1].replace('GND2','GND').replace('RST2','RST');
const nicePin=k=>k.startsWith('n.')?pinName(k):k.split('.')[0].toUpperCase()+' · '+pinName(k);
function layoutPins(){
 pins={};
 const b=project.board;
 ROWS.forEach((row,j)=>row.forEach((key,i)=>{pins['n.'+key]={x:b.x-224+i*32,y:b.y+(j?91:-91),dir:j?1:-1,board:true,off:['RST','RST2','REF','VIN'].includes(key)}}));
 for(let p of project.parts){
  let k=p.id+'.',f=p.flip?-1:1;
  let add=(s,x,y,dir=0)=>pins[k+s]={x:p.x+x,y:p.y+y,dir};
  if(i2cPart(p))modulePins.forEach((name,i)=>pins[k+name]={x:p.x+i2cX[i],y:p.y+i2cY(p.kind),dir:-1,lane:i});
  if(p.kind==='ds')partsInfo.ds[1].forEach((name,i)=>pins[k+name]={x:p.x+36*(i-1),y:p.y+66,dir:1,dsPin:i});
  if(p.kind==='res'){add('1',-62,0);add('2',62,0)}
  if(p.kind==='led'){add('A',-15*f,43);add('K',15*f,43)}
  if(p.kind==='button'){add('1',-23,48,1);add('2',23,48,1)}
  if(p.kind==='pot'||p.kind==='dht')partsInfo[p.kind][1].forEach((t,i)=>add(t,32*(i-1)*f,(p.kind==='pot'?58:66)*f,f));
 }
}
function roundedPath(points){
 let a=points.filter(([x,y],i)=>i===0||x!==points[i-1][0]||y!==points[i-1][1]);
 let path='M'+a[0].join(' ');
 for(let i=1;i<a.length-1;i++){
  const [x,y]=a[i],[u,v]=a[i-1],[j,k]=a[i+1];
  let d1=Math.hypot(u-x,v-y),d2=Math.hypot(j-x,k-y),r=Math.min(9,d1/2,d2/2);
  path+=' L'+(x+(u-x)/d1*r)+' '+(y+(v-y)/d1*r)+' Q'+x+' '+y+' '+(x+(j-x)/d2*r)+' '+(y+(k-y)/d2*r);
 }
 return path+' L'+a.at(-1).join(' ');
}
function route(a,b,idx=0){
 if(!a||!b)return '';
 if(!a.board&&b.board)return route(b,a,idx);
 let pts=[[a.x,a.y]],B=project.board,offset=idx%3*11;
 if(a.board&&a.dir===1&&b.lane!=null&&b.y>a.y+32){
  let y=a.y+Math.min(83,b.y-a.y)*(0.29+0.173*b.lane);
  pts.push([a.x,y],[b.x,y]);
 }else if(!a.board&&a.dsPin!=null&&Math.abs(a.y-b.y)<16){
  let y=Math.max(a.y,b.y)+(a.dsPin===2?24:49);
  pts.push([a.x,y],[b.x,y]);
 }else if(!a.board&&b.dsPin!=null&&a.dsPin==null&&Math.abs(a.y-b.y)<16){
  return route(b,a,idx);
 }else if(a.board&&b.dsPin!=null&&a.dir===-1&&b.y<a.y){
  let y=a.y-(b.dsPin===0?32:18);
  pts.push([a.x,y],[b.x,y]);
 }else if(a.board&&((b.y-a.y)*a.dir<0||b.board)){
  let X=B.x+((a.x+b.x)/2>B.x?277+offset:-288-offset);
  let y=a.y+(37+offset)*a.dir;
  let y2=b.board?b.y+(37+offset)*b.dir:b.y+(b.dir||1)*(25+offset);
  if(a.dir===b.dir&&b.board)pts.push([a.x,y],[b.x,y]);
  else pts.push([a.x,y],[X,y],[X,y2],[b.x,y2]);
 }else if(Math.abs(b.x-a.x)>1&&Math.abs(b.y-a.y)>1){
  if(a.board&&(b.dir||Math.abs(a.x-b.x)>78)){let y=(a.y+b.y)*.5+(a.dir*offset*0.67);pts.push([a.x,y],[b.x,y])}
  else if(a.board)pts.push([a.x,b.y]);
  else{let y=(a.y+b.y)/2;pts.push([a.x,y],[b.x,y])}
 }
 pts.push([b.x,b.y]);return roundedPath(pts);
}
function partDraw(p){
 let art='',label='',f=p.flip?-1:1;
 if(p.kind==='bh'||p.kind==='bme')art=sensorImage(p);
 if(p.kind==='ds')art=dsArt(p);
 if(p.kind==='lcd')art=lcdArt(p);
 if(p.kind==='res'){art=resistor(p.ohms);label=txt(0,-29,ohmsText(p.ohms),17,'#364354')}
 if(p.kind==='led'){art=diode(p.color,p.id);label=txt(-31*f,37,'A',14,'#566779')+txt(31*f,37,'K',14,'#566779')}
 if(p.kind==='button'){art=pushButton(p.down);label=txt(0,-54,'Przytrzymaj',16,'#3f5164')}
 if(p.kind==='dht'){art=dhtArt();label=txt(0,-74,p.temp+' °C   '+p.hum+'%',17,'#2c506f')}
 if(p.kind==='pot'){
  art=g(0,0,potArt(p.percent,p.flip),p.flip?180:0);
  label=txt(0,-62*f+(p.flip?5:0),p.percent+'%',16,'#334d65')+txt(-48*f,58*f+5,'+',15,'#cb3b4a')+txt(48*f,58*f+5,'−',15,'#344255')+txt(12*f,58*f+4,'S',12,'#086559');
 }
 return `<g transform="translate(${p.x} ${p.y})" data-piece="${p.id}" class="piece">${art}</g>`+g(p.x,p.y,label);
}
function draw(){
 layoutPins();const b=project.board;
 let content=`<g class="piece board" data-piece="n" transform="translate(${b.x} ${b.y})">${boardDrawing}</g>`;
 content+=project.wires.map((w,i)=>{
  let d=route(pins[w.a],pins[w.b],i);
  return `<g><path d="${d}" stroke="white" opacity=".8" stroke-width="7" fill="none" pointer-events="none"/><path class="wireHit" stroke-width="15" stroke="transparent" fill="none" data-wire="${i}" d="${d}"/><path class="wireLine" d="${d}" stroke="${w.color}" stroke-width="4.6" stroke-linecap="round" fill="none" pointer-events="none"/></g>`;
 }).join('');
 content+=project.parts.map(partDraw).join('');
 content+='<path id="rubber" stroke="#009c81" stroke-width="3.5" stroke-dasharray="8 5" fill="none" pointer-events="none"/>';
 for(let [k,p] of Object.entries(pins)){
  let wire=project.wires.find(w=>w.a===k||w.b===k),sel=picking===k;
  let dotArt=wire?dot(0,0,6.6,wire.color,'stroke="white" stroke-width="1.7"')+dot(0,0,2.4,'#fff'):p.board?'':dot(0,0,6,'#fff','stroke="#657487" stroke-width="2.6"');
  content+=`<g transform="translate(${p.x} ${p.y})" tabindex="0" role="button" aria-label="Pin ${nicePin(k)}" class="pin ${sel?'active':''}" data-pin="${k}">${dotArt}${dot(0,0,12.7,'transparent','class="halo"')}</g>`;
 }
 $('drawing').innerHTML=content;refresh();
}
function updateView(){
 let w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
 const extent=exampleId===4?595:exampleId===13?725:exampleId>=11?500:457;
 scale=Math.max(.15,Math.min((w-30)/(exampleId>=11?684:625),(h-90)/extent,1.52))*zoom;
 view.x=360+pan.x-w/(2*scale);view.y=(exampleId===4?254:exampleId===13?157:exampleId>=11?270:262)+pan.y-h/(2*scale);
 scene.setAttribute('viewBox',[view.x,view.y,w/scale,h/scale].join(' '));
 $('zoomVal').textContent=Math.round(zoom*100)+'%';
 canvas.style.backgroundSize=clamp(scale*22,12,44)+'px '+clamp(scale*22,12,44)+'px';
 canvas.style.backgroundPosition=(-view.x*scale)+'px '+(-view.y*scale)+'px';
}
function fit(){
 let b=project.board,x1=b.x-282,x2=b.x+259,y1=b.y-113,y2=b.y+113;
 for(let p of project.parts){let w=halfWidth(p.kind);x1=Math.min(x1,p.x-w);x2=Math.max(x2,p.x+w);y1=Math.min(y1,p.y-95);y2=Math.max(y2,p.y+(p.kind==="bme"?107:91))}
 pan={x:(x1+x2)/2-360,y:(y1+y2)/2-(exampleId===4?254:exampleId===13?157:exampleId>=11?270:262)};zoom=1;updateView();
 zoom=clamp(Math.min((canvas.clientWidth-46)/(x2-x1),(canvas.clientHeight-105)/(y2-y1))/scale,.25,2.7);updateView();closeInspector();
}
function home(){zoom=1;pan={x:0,y:0};updateView()}
function zoomBy(mult){zoom=clamp(zoom*mult,.25,3);closeInspector();updateView()}
function point(e){
 const r=canvas.getBoundingClientRect();
 return {x:(e.clientX-r.left)/scale+view.x,y:(e.clientY-r.top)/scale+view.y};
}
function snapshot(){
 return clone({board:project.board,parts:project.parts.map(p=>({...p,down:false})),wires:project.wires});
}
function remember(state=snapshot()){historyBack.push(state);if(historyBack.length>65)historyBack.shift();historyNext=[]}
function syncHistory(){
 $('undo').disabled=!historyBack.length;$('redo').disabled=!historyNext.length;
 $('clear').disabled=!project.wires.length&&!project.parts.length;
}
function changed(close=true){
 if(close)closeInspector();
 hw.invalidate();picking=null;hideTip();syncHistory();draw();markChanged();
}
function travel(from,to){if(!from.length)return;to.push(snapshot());Object.assign(project,from.pop());changed()}
function cancelPin(){if(picking){picking=null;draw()}hideTip()}
function connect(k){
 closeInspector();hideTip();
 if(pins[k].off){notifyUser('Ten pin jest oznaczony na płytce, ale nie jest symulowany.');return}
 if(!picking){picking=k;draw();return}
 if(picking===k){cancelPin();return}
 const a=picking;
 if(project.wires.some(w=>[w.a,w.b].includes(k)&&[w.a,w.b].includes(a))){cancelPin();notifyUser('Te piny są już połączone.');return}
 if(project.wires.length>=100){notifyUser('Limit to 100 przewodów.');return}
 let z=a+' '+k;
 remember();project.wires.push(wire(a,k,z.includes('GND')?1:/\.5V|\.3V3|\.VCC|\.VDD/.test(z)?2:z.includes('SCL')?3:0));changed();
}
const advancedKind=k=>['bh','bme','ds','lcd'].includes(k);
const moduleTabKind=k=>k==='dht'||advancedKind(k);
const halfWidth=k=>k==='lcd'?153:['bh','bme'].includes(k)?80:60;
function setGroup(advanced){
 $('modules').setAttribute('aria-pressed',String(advanced));$('basic').setAttribute('aria-pressed',String(!advanced));
 $('parts').classList.toggle('advanced',advanced);
 for(let btn of $('parts').children)btn.hidden=moduleTabKind(btn.dataset.add)!==advanced;
}
function addPart(kind,coords){
 if(project.parts.length>=26){notifyUser('Na układzie można umieścić do 26 elementów.');return}
 let id=({res:'r',led:'l',button:'b',dht:'h',pot:'p',bh:'u',bme:'m',ds:'s',lcd:'v'})[kind],j=1;
 while(findPart(id+j))j++;
 if(!coords){
  const bx=project.board.x-pan.x,by=project.board.y-pan.y;
  const preferred={led:[bx+64,by-207],res:[bx-66,by-164],button:[bx+190,by-200],dht:[bx-203,by-207],pot:[bx,by+209],bh:[bx-243,by+251],bme:[bx-72,by+251],lcd:[bx+198,by+264],ds:[bx+40,by-245]};
  let options=[preferred[kind],...(['bh','bme','lcd'].includes(kind)?[[bx-243,by+251],[bx-72,by+251],[bx+198,by+264]]:[]),[bx+64,by-207],[bx-66,by-164],[bx+190,by-200],[bx-203,by-207],[bx,by+209],[bx-165,by+209],[bx+165,by+209]];
  for(let row=0;row<5;row++)for(let col of [0,-1,1,-2,2])options.push([bx+col*140,by-346-row*160],[bx+col*140,by+360+row*160]);
  let [x,y]=options.map(([x,y])=>[x+pan.x,y+pan.y]).find(([x,y])=>!project.parts.some(p=>Math.abs(p.x-x)<halfWidth(kind)+halfWidth(p.kind)&&Math.abs(p.y-y)<(advancedKind(kind)||advancedKind(p.kind)?187:124))&&!(Math.abs(project.board.x-x)<287&&Math.abs(project.board.y-y)<159))||[360+pan.x+((j*93)%380)-190,project.board.y-240-j*16];
  coords={x,y};
 }
 let p=part(kind,id+j,coords.x,coords.y);
 if(kind==="pot"&&p.y>project.board.y)p.flip=true;
 remember();project.parts.push(p);changed();
 if(advancedKind(kind)||(p.x-75-view.x)*scale<10||(p.y-84-view.y)*scale<36||(p.x+75-view.x)*scale>canvas.clientWidth-10||(p.y+80-view.y)*scale>canvas.clientHeight-50)fit();
}
function hideTip(){tooltipKey=null;$('tooltip').hidden=true}
function showTip(text,x,y){
 const t=$('tooltip'),r=canvas.getBoundingClientRect();
 t.hidden=false;t.textContent=text;
 t.style.left=clamp(x-r.left-t.offsetWidth/2,4,canvas.clientWidth-t.offsetWidth-4)+'px';
 t.style.top=(y-r.top<55?y-r.top+22:y-r.top-t.offsetHeight-16)+'px';
}
function pinText(k){
 const key=pinName(k);let label=nicePin(k);
 if(!k.startsWith('n.')){
  let p=findPart(k.split('.')[0]);
  label=partsInfo[p.kind][0]+' · '+({A:'A · anoda (+)',K:'K · katoda (−)',SIG:'S · suwak',VCC:'VCC (+)',VDD:'VDD (+)',DQ:'DQ · 1-Wire',SDA:'SDA · A4',SCL:'SCL · A5',GND:'GND (−)'}[key]||key);
 }else{
  let i=Array.from({length:22},(_,i)=>i).find(i=>pinKey(i)===k);
  if(i!=null)label+=(i===18?' · SDA':i===19?' · SCL':i<2?' · D'+i+' · UART':i>19?' · tylko ADC':PWM.includes(i)?' · PWM':'')+(playing&&i<20?' · '+['INPUT','OUTPUT','PULLUP'][hw.modes[i]]:'');
 }
 if(pins[k].off)return label+' · poza modelem';
 if(playing)label+=hw.circuit.free(k)?' · nieustalony':' · '+localNumber(hw.circuit.vol(k),2)+' V';
 return label;
}
function closeInspector(){ins.hidden=true;inspected=null;ins.innerHTML=''}
const inputRange=(field,label,value,lo,hi,unit)=>`<label>${label}<output id="out${field}">${value}${unit}</output><input type="range" min="${lo}" max="${hi}" value="${value}" data-opt="${field}" data-unit="${unit}"></label>`;
function adcPanel(p){
 let entry=Object.entries(hw.samples).find(([i])=>hw.circuit.net(pinKey(+i))===hw.circuit.net(p.id+'.SIG'));
 if(!entry)return '';
 const [i,{code,voltage}]=entry;
 return '<div class="adcLabel">'+PINNAME(+i)+' · '+localNumber(voltage,2)+' V · ADC '+code+'</div><div class="adcBits">'+[...code.toString(2).padStart(10,'0')].map(bit=>'<span class="bit'+bit+'">'+bit+'</span>').join('')+'</div><div class="adcLabel">10 bitów · 1 krok ≈ 4,88 mV</div>';
}
function moduleInputs(p){
 let html='';
 if(i2cPart(p))html='<label>Adres I²C<select data-opt="address">'+I2C_ADDR[p.kind].map(a=>'<option value="'+a+'" '+(a===p.address?'selected':'')+'>'+addrText(a)+'</option>').join('')+'</select></label>';
 const slider=(k,l,lo,hi,step,u)=>'<label>'+l+'<output id="out'+k+'">'+p[k]+u+'</output><input aria-label="'+l+'" type="range" min="'+lo+'" max="'+hi+'" step="'+step+'" value="'+p[k]+'" data-opt="'+k+'" data-unit="'+u+'"></label>';
 if(p.kind==='bh')html+=slider('lux','Oświetlenie',0,54612,1,' lx')+'<label>Wartość w luksach<input type="number" id="exactLux" min="0" max="54612" step="1" value="'+p.lux+'"></label>';
 if(p.kind==='bme')html+=slider('temp','Temperatura',-40,85,0.1,' °C')+slider('hum','Wilgotność',0,100,1,'%')+slider('pressure','Ciśnienie',300,1100,0.1,' hPa');
 if(p.kind==='ds')html+=slider('temp','Temperatura',-55,125,0.0625,' °C')+'<label>Podciąganie DQ<select data-opt="pullup"><option value="0" '+(!p.pullup?'selected':'')+'>Zewnętrzny rezystor</option><option value="1" '+(p.pullup?'selected':'')+'>Wbudowane 4,7 kΩ</option></select></label><p>VDD do zasilania, GND do masy, DQ do GPIO. Rezystor 4,7 kΩ łączy DQ z VDD.</p>';
 if(p.kind==='lcd')html+='<pre id="lcdPreview"></pre><p>LCD 16×2 z '+(p.address>=56?'PCF8574A':'PCF8574')+'. Wiersze 0 i 1, kolumny 0–15.</p>';
 if(i2cPart(p))html+='<p>SDA do A4, SCL do A5, VCC do '+(p.kind==='lcd'?'5 V':'3V3 lub 5 V w modelu')+', GND do masy.</p>';
 return html;
}
function showInspector(item,evt){
 cancelPin();hideTip();inspected=item;
 let p=item.part?findPart(item.part):null,w=project.wires[item.wire],title=p?partsInfo[p.kind][0]+' · '+p.id.toUpperCase():'Przewód',html='',action='';
 if(w){
  html='<p>'+nicePin(w.a)+' — '+nicePin(w.b)+'</p>'+wireColors.map((c,i)=>`<button class="swatch ${c===w.color?'chosen':''}" aria-label="Kolor ${i+1}" data-color="${c}" style="background:${c}"></button>`).join('');
 }else if(p){
  if(advancedKind(p.kind))html=moduleInputs(p);
  if(p.kind==='led'){
   html='<label>Kolor diody<select data-opt="color">'+Object.entries(colorsLED).map(([v,[s,f]])=>`<option value="${v}" ${v===p.color?'selected':''}>${s} · ${localNumber(f)} V</option>`).join('')+'</select></label><p>A – anoda (+), K – katoda (−). Dodaj rezystor szeregowy.</p>';
   action='<button id="flip">Odwróć LED</button>';
  }
  if(p.kind==='res')html='<label>Rezystancja<select data-opt="ohms">'+[10,47,100,150,180,220,270,330,470,680,1000,2200,4700,10000,22000,47000,100000].map(v=>`<option value="${v}" ${v===p.ohms?'selected':''}>${ohmsText(v)}</option>`).join('')+'</select></label><p>Rezystor ogranicza prąd diody LED. Może też podciągać wejście, np. DQ czujnika DS18B20.</p>';
  if(p.kind==='pot'){
   html=inputRange('percent','Położenie',p.percent,0,100,'%')+'<p>Podłącz + do 5V, − do GND, a suwak S do wejścia analogowego.</p>';action='<button id="flip">Obróć</button>';
  }
  if(p.kind==='dht')html=inputRange('temp','Temperatura',p.temp,0,50,' °C')+inputRange('hum','Wilgotność',p.hum,20,90,'%')+'<p>+ zasilanie 5 V, S dane, − masa. Nowy pomiar co 2 s.</p>';
  if(p.kind==='button')html='<p>Przytrzymaj środek przycisku, aby zewrzeć jego styki. Przesuwaj go za obudowę.</p>';
  html+='<div id="reading" hidden></div>';
 }
 ins.innerHTML='<h3>'+title+'<button class="plain square" id="insClose" aria-label="Zamknij">'+icon('close',17)+'</button></h3>'+html+'<div class="actions">'+action+'<button id="remove" class="bad">'+icon('trash',15)+'Usuń</button></div>';
 ins.hidden=false;refresh();
 let rect=canvas.getBoundingClientRect(),rx=evt.clientX-rect.left,ry=evt.clientY-rect.top;
 ins.style.left=clamp(rx>rect.width/2?rx-ins.offsetWidth-25:rx+25,10,rect.width-ins.offsetWidth-10)+'px';
 ins.style.top=clamp(ry-60,10,rect.height-ins.offsetHeight-10)+'px';
 $('insClose').onclick=closeInspector;
 $('remove').onclick=()=>{remember();if(w)project.wires.splice(item.wire,1);else{project.parts=project.parts.filter(t=>t!==p);project.wires=project.wires.filter(t=>![t.a,t.b].some(k=>k.startsWith(p.id+'.')))}changed()};
 if($('flip'))$('flip').onclick=()=>{
  remember();p.flip=!p.flip;
  if(p.kind==='led')for(let w of project.wires)for(let k of ['a','b'])if(w[k].startsWith(p.id+'.'))w[k]=p.id+(w[k].endsWith('A')?'.K':'.A');
  changed(false);
 };
 for(let el of ins.querySelectorAll('[data-opt]')){
  let saved=false;
  el.oninput=()=>{if(!saved)remember();saved=true;let k=el.dataset.opt;p[k]=k==='color'?el.value:+el.value;
   if($('out'+k))$('out'+k).textContent=p[k]+el.dataset.unit;
   if(k==='lux')$('exactLux').value=p.lux;
   changed(false)};
  el.onchange=()=>saved=false;
 }
 if($('exactLux'))$('exactLux').onchange=()=>{
  const el=ins.querySelector('[data-opt=lux]');el.value=clamp(Math.round(+$('exactLux').value),0,54612);el.oninput();el.onchange();
 };
 for(let el of ins.querySelectorAll('[data-color]'))el.onclick=()=>{remember();w.color=el.dataset.color;changed()};
 refresh();
}
function clock(t){return String(Math.floor(t/60000)).padStart(2,'0')+':'+String(Math.floor(t/1000)%60).padStart(2,'0')+'.'+Math.floor(t/100)%10}
function issues(){
 let warnings=[...hw.circuit.messages,...hw.warnings];
 if(hw.baud&&hw.baudUI!==hw.baud)warnings.unshift('Różne prędkości UART. Wybierz '+hw.baud+' bodów w monitorze.');
 if(hw.baud&&project.wires.some(w=>[w.a,w.b].some(k=>['n.TX','n.RX'].includes(k))))warnings.push('D0 i D1 są używane przez UART. Wybierz inne GPIO.');
 return warnings;
}
function refresh(){
 if(!hw||!$('light-on'))return;
 const c=hw.circuit;
 $('time').textContent=clock(hw.time);
 for(let [key,on,color] of [['on',true,'#61ff8c'],['l',hw.modes[13]===1&&hw.levels[13],'#ffdc4c'],['rx',hw.time-hw.rxTime<90,'#ffa847'],['tx',hw.time-hw.txTime<90,'#ffa847']]){
  let s=$('light-'+key);s.setAttribute('fill',on&&playing?color:'#6c7274');s.style.filter=on&&playing?'drop-shadow(0 0 4px '+color+')':'';
 }
 for(let p of project.parts){
  const t=c.status[p.id];
  if(p.kind==='lcd')updateLCD(p);
  if(p.kind==='led'){
   const v=playing&&t.on?t.brightness:0;
   $('glow-'+p.id).setAttribute('opacity',v);$('lit-'+p.id).setAttribute('opacity',v);
   $('lit-'+p.id).closest('.piece').style.filter=v?'brightness('+(1+.36*v)+') drop-shadow(0 0 '+(6*v)+'px '+colorsLED[p.color][2]+')':'';
  }
  if(inspected?.part===p.id&&$('reading')){
   let r=$('reading');r.hidden=!playing;
   let current=t&&Number.isFinite(t.ma)?localNumber(t.ma,2)+' mA':'przeciążenie';
   let value=({res:current,led:(t?.on?'Świeci':'Zgaszona')+' · '+current,pot:'S = '+localNumber(t?.v||0,2)+' V',button:p.down?'Styki zwarte':'Styki rozwarte',dht:t?.ok?'Zasilanie poprawne':'Sprawdź zasilanie'})[p.kind];
   if(i2cPart(p))value=!t.power?'Sprawdź zasilanie':t.ok?'I²C · '+addrText(p.address)+' · podłączono':'Sprawdź SDA, SCL i adres';
   if(p.kind==='ds')value=!t.power?'Sprawdź zasilanie':!t.pull?'Brak podciągania':t.ok?'1-Wire · '+PINNAME(t.pin):'Sprawdź DQ';
   if(p.kind==='lcd'&&$('lcdPreview')){
    let screen=playing&&t.ok?hw.bus.screens.get(p.id):null;
    let v=textLCD(screen,0)+'\n'+textLCD(screen,1);if($('lcdPreview').textContent!==v)$('lcdPreview').textContent=v;
   }
   let html=p.kind==='pot'&&playing?adcPanel(p):'';
   if((html||value)!==r.dataset.last){
    r.dataset.last=html||value;
    if(html)r.innerHTML=html;else r.textContent=value;
   }
  }
 }
 const messages=playing?issues():[];
 let w=$('warning');w.hidden=!messages.length||!!picking;
 if(messages.length&&w.dataset.msg!==messages.join(' ')){w.dataset.msg=messages.join(' ');w.innerHTML=icon('warn',17)+escapeHTML(messages[0])+(messages.length>1?' (+'+(messages.length-1)+')':'')}
 let meter=$('meter'),value='';
 if(playing&&!picking){
  const sample=Object.entries(hw.samples).at(-1),d=project.parts.find(p=>p.kind==='led'&&c.status[p.id].on);
  if(sample)value=PINNAME(+sample[0])+' · '+localNumber(sample[1].voltage,2)+' V · ADC '+sample[1].code;
  else if(d||project.parts.some(p=>p.kind==='led')){
   const led=d||project.parts.find(p=>p.kind==='led'),t=c.status[led.id];
   let outs=[...hw.used].filter(i=>hw.modes[i]===1),pin=outs.length===1?outs[0]:null;
   value=(pin!=null?PINNAME(pin)+' '+(hw.pwm[pin]!=null?'PWM '+hw.pwm[pin]:(hw.levels[pin]?'HIGH':'LOW'))+' · ':'')+led.id.toUpperCase()+' '+(Number.isFinite(t.ma)?localNumber(t.ma)+' mA':'błąd');
  }
 }
 meter.hidden=!value;meter.textContent=value;
 if(canvas.clientWidth<685&&value)meter.style.left='auto',meter.style.right='12px',meter.style.transform='none';else meter.style.cssText='';
 $('wiring').hidden=!!value||playing&&!picking;
 $('wiring').classList.toggle('active',!!picking);
 $('wiring').lastElementChild.textContent=picking?nicePin(picking)+' · Wskaż drugi pin (Esc)':'Połącz piny kliknięciem lub przeciągnięciem';
 if(!$('pinPanel').hidden)renderPins();
}
function press(id,down){
 const p=findPart(id);if(!p)return;
 p.down=down;hw.invalidate();draw();
}
function setCircuitHandlers(){
 new ResizeObserver(()=>{updateView();refresh()}).observe(canvas);
 scene.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){let k=e.target.dataset.pin;if(k){e.preventDefault();connect(k)}}});
 scene.onpointerdown=e=>{
  if(e.button!==0||drag)return;e.preventDefault();hideTip();
  let hit=e.target.closest('[data-pin],[data-wire],[data-piece]'),d=hit?.dataset||{},z=point(e);
  if(d.pin){
   const start=!picking;connect(d.pin);
   if(start&&picking)drag={type:'wire',id:d.pin,baseX:e.clientX,baseY:e.clientY};
   return
  }
  if(d.wire!=null){showInspector({wire:+d.wire},e);return}
  if(picking){cancelPin();return}
  closeInspector();
  let p=d.piece==='n'?project.board:findPart(d.piece);
  if(p&&e.target.hasAttribute('data-push')){drag={type:'push',id:p.id};press(p.id,true);return}
  drag={type:p?'move':'pan',p,id:d.piece,z,baseX:e.clientX,baseY:e.clientY,origin:p?{x:p.x,y:p.y}:{...pan},before:p?snapshot():null};
  scene.style.cursor='grabbing';
 };
 scene.onpointermove=e=>{
  if(drag)return;
  if(picking)$('rubber').setAttribute('d',route(pins[picking],point(e)));
  const d=e.target.closest('[data-pin],[data-wire],[data-piece]')?.dataset;
  if(d?.pin){tooltipKey=d.pin;showTip(pinText(d.pin),e.clientX,e.clientY)}
  else if(d?.wire!=null)showTip('Kliknij, aby zmienić lub usunąć przewód',e.clientX,e.clientY);
  else if(d?.piece&&d.piece!=='n'){
   let p=findPart(d.piece);showTip(p.kind==='button'?'Przytrzymaj środek · przesuń za brzeg':partsInfo[p.kind][0]+' · kliknij, aby ustawić',e.clientX,e.clientY);
  }else hideTip();
 };
 scene.onpointerleave=hideTip;
 scene.oncontextmenu=e=>{e.preventDefault();let w=e.target.closest('[data-wire]');if(w)showInspector({wire:+w.dataset.wire},e);else cancelPin()};
 scene.addEventListener('wheel',e=>{
  if(e.ctrlKey||Math.abs(e.deltaY)>0){e.preventDefault();let z=point(e);zoomBy(e.deltaY<0?1.12:1/1.12);let b=point(e);pan.x+=z.x-b.x;pan.y+=z.y-b.y;updateView()}
 },{passive:false});
 $('parts').innerHTML=Object.entries(partsInfo).map(([k,[name]])=>'<button data-add="'+k+'" title="Dodaj: '+name+'">'+thumbnail(k)+'<span>'+name+'</span></button>').join('');
 $('basic').onclick=()=>setGroup(false);$('modules').onclick=()=>setGroup(true);setGroup(false);
 for(let btn of $('parts').children){
  btn.onpointerdown=e=>{if(e.button||drag)return;e.preventDefault();drag={type:'add',kind:btn.dataset.add,baseX:e.clientX,baseY:e.clientY}};
  btn.onclick=e=>{if(e.detail===0)addPart(btn.dataset.add)};
 }
 window.addEventListener('pointermove',e=>{
  if(!drag||drag.type==='push')return;
  const dx=e.clientX-drag.baseX,dy=e.clientY-drag.baseY;
  if(!drag.moved&&Math.hypot(dx,dy)<4)return;
  drag.moved=true;
  if(drag.type==='wire'){
   if(!picking)return;
   let key=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-pin]')?.dataset.pin;
   $('rubber').setAttribute('d',route(pins[picking],key?pins[key]:point(e)));
   if(key&&key!==picking)showTip(pinText(key),e.clientX,e.clientY);else hideTip();
   return;
  }
  if(drag.type==='add'){
   if(!drag.ghost){drag.ghost=document.createElement('div');drag.ghost.innerHTML=thumbnail(drag.kind);drag.ghost.style.cssText='pointer-events:none;position:fixed;transform:translate(-50%,-50%);z-index:40';document.body.appendChild(drag.ghost)}
   drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';
  }else if(drag.type==='move'){
   drag.p.x=snap(drag.origin.x+dx/scale);drag.p.y=snap(drag.origin.y+dy/scale);draw();
  }else{pan.x=drag.origin.x-dx/scale;pan.y=drag.origin.y-dy/scale;updateView()}
 });
 function release(e){
  if(!drag)return;
  let d=drag;drag=null;scene.style.cursor='';
  if(d.type==='wire'&&picking){
   const k=e.type==='pointerup'?document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-pin]')?.dataset.pin:null;
   if(k&&k!==d.id)connect(k);else if(d.moved||e.type!=='pointerup')cancelPin();
  }
  if(d.type==='push')press(d.id,false);
  if(d.type==='add'){
   d.ghost?.remove();const r=canvas.getBoundingClientRect();
   if(!d.moved&&e.type==='pointerup')addPart(d.kind);
   else if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)addPart(d.kind,point(e));
  }
  if(d.type==='move'){
   if(d.moved){remember(d.before);changed()}
   else if(d.id!=='n'&&e.type==='pointerup')showInspector({part:d.id},e);
   else if(d.id==='n'&&e.type==='pointerup'){let z=point(e);if(playing&&Math.hypot(z.x-project.board.x-166,z.y-project.board.y)<20)runProgram();else notifyUser('Nano · Kliknij złoty pin, aby rozpocząć połączenie.')}
  }
 }
 for(let n of ['pointerup','pointercancel','blur'])window.addEventListener(n,release);
 $('plus').onclick=()=>zoomBy(1.2);$('minus').onclick=()=>zoomBy(1/1.2);$('zoomVal').onclick=home;$('fit').onclick=fit;
 $('undo').onclick=()=>travel(historyBack,historyNext);$('redo').onclick=()=>travel(historyNext,historyBack);
 $('clear').onclick=()=>confirmBox('Wyczyścić układ?', 'Zostaną płytka Nano i kod programu. Tę operację możesz cofnąć.',()=>{remember();project.parts=[];project.wires=[];project.board={x:360,y:295};home();changed()},'Wyczyść');
 $('warning').onclick=()=>modal('Sprawdź układ',issues().map(t=>'<p>'+escapeHTML(t)+'</p>').join(''));
}
