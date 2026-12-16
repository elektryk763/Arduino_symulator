const i2cX=[-57,-19,19,57],i2cY=kind=>kind==='lcd'?-87:-74;
function moduleHeader(kind){
 const y=i2cY(kind);
 return repeat(4,i=>g(i2cX[i],y,rect(-3.2,0,6.4,32,'url(#gold)')+rect(-11,14,22,18,black,2)+dot(0,23,5,'url(#gold)')+dot(0,23,2.4,'#42311d')+txt(0,46,modulePins[i],11.6)));
}
function mount(x,y){
 return dot(x,y,7.4,'url(#gold)')+dot(x,y,5.6,'#213a47')+dot(x,y,4,'#f3f7f9');
}
function surface(x,y,body='#292f38',r=0){
 return g(x,y,rect(-8,-4,16,9,metal,1)+rect(-5,-4,10,9,body,1)+rect(-5,-3,10,1,'#ffffff77'),r);
}
function sensorImage(p,thumb=false){
 const light=p.kind==='bh',color=light?'#147baf':'#6343a8',edge=light?'#055281':'#382270';
 const pcb=rect(-76,-57,152,116,edge,8)+rect(-76,-59,152,115,color,8,'stroke="'+edge+'" stroke-width="1.5"')+
 repeat(4,i=>'<path d="M'+i2cX[i]+' -40v30l'+(i<2?12:-12)+' 12v14" fill="none" stroke="#fff" opacity=".22" stroke-width="2"/>')+
 moduleHeader(p.kind)+mount(-63,43)+mount(63,43)+
 txt(0,28,light?'BH1750':'BME280',14.5)+txt(0,46,addrText(p.address),12.5,'#dcf8ff')+
 surface(-53,-12,'#201e2c')+surface(-53,2,'#d7aa74')+surface(-53,16)+surface(51,-11,'#dbad6c')+
 g(51,9,rect(-13,-10,26,20,black,2)+repeat(3,i=>rect(-10+i*8,9,4,6,metal,.6))+rect(-6,-16,12,6,metal,1));
 const chip=light?
 g(0,-2,rect(-24,-16,48,31,'#164669',3)+repeat(6,i=>rect(-22+16*(i%3),i>2?8:-18,11,8,'url(#gold)',1))+rect(-24,-14,48,27,'#f2e7ca',3)+rect(-18,-10,36,19,'#ded1ae',3)+rect(-12,-7,24,14,'#483430',2)+rect(-10,-6,20,11,'#84472b',1)+rect(-7,-5,14,4,'#e6b668',1)+dot(-17,-8,2,'#5d4946')):
 g(0,-2,rect(-23,-19,46,37,black,3)+rect(-21,-18,42,34,'url(#silver)',3)+dot(-11,-9,4,'#4e5863')+dot(-11,-9,2.8,'#202736')+txt(3,8,'280',10,'#4b5665'));
 const caption=thumb?'':txt(0,80,light?p.lux+' lx':localNumber(p.temp)+' °C · '+p.hum+'%',15,'#2d445d')+(light?'':txt(0,98,localNumber(p.pressure)+' hPa',14,'#536479'));
 return pcb+chip+caption;
}
function dsArt(p,thumb=false){
 return repeat(3,i=>rect(-39+36*i,6,6,60,metal,1))+
 '<path d="M-51 -28Q-43 -52 0 -52T51 -28V25H-51Z" fill="#12171e"/>'+
 '<path d="M-50 -28Q-41 -51 0 -51T50 -28Z" fill="#494f56"/>'+
 rect(-50,-29,100,51,'url(#chip)',3)+rect(-44,-27,88,2,'#52595e',1)+
 txt(0,-7,'DS18B20',15,'#e1e9ee')+txt(0,10,'1-Wire',11.4,'#b3c1cd')+
 (thumb?'':repeat(3,i=>rect((i-1)*36-17,30,34,16,'#f7fafc',3)+txt((i-1)*36,42,['GND','DQ','VDD'][i],11.2,'#344358'))+
 txt(0,-65,localNumber(p.temp,2)+' °C',16,'#344358')+
 (p.pullup?txt(0,-84,'4,7 kΩ',13,'#067963'):''));
}
function lcdArt(p,thumb=false){
 const n=p.id;
 const bezel=rect(-148,-69,296,151,'#0b493d',7)+rect(-148,-71,296,149,'#138264',7,'stroke="#145c4a" stroke-width="1.7"')+
 repeat(4,i=>mount(i%2?-135:135,i>1?65:-58))+
 moduleHeader('lcd')+txt(-99,-43,'LCD 1602',11.5)+txt(99,-43,addrText(p.address),12)+
 rect(-137,-34,274,88,'#0c1820',6)+rect(-136,-36,272,87,'url(#chip)',6)+rect(-126,-27,252,69,'#0a1c32',3)+
 rect(-121,-23,242,61,thumb?'#1957c8':'#445970',3,thumb?'':'id="bg-'+n+'"')+
 repeat(2,r=>repeat(16,i=>rect(-115+i*14.5,-19+r*28,13,24,'#0e265a30',1)))+
 rect(-117,55,22,19,'#336de3',2)+dot(-106,64.5,7,'url(#gold)')+rect(-111,63.4,10,2,'#876723')+
 txt(-60,69,'I²C',12.4)+g(10,65,repeat(8,i=>rect(-34+i*9,-11,4,22,metal,1))+rect(-40,-8,80,16,black,2)+txt(0,4,p.address>=56?'PCF8574A':'PCF8574',10.6,'#b8c5cc'))+
 surface(75,65)+dot(103,64,5.5,'#cce8b3');
 if(thumb)return bezel+txt(0,15,'LCD 16×2',30,'#f9fcff');
 return bezel+'<g id="lcd-'+n+'" fill="#e1fff6">'+
 repeat(2,i=>'<text id="line-'+n+'-'+i+'" x="-114" y="'+(1+i*28)+'" style="font: bold 21px monospace;white-space:pre" xml:space="preserve" textLength="228" lengthAdjust="spacingAndGlyphs"></text>')+
 '<path id="glyphs-'+n+'"/>'+
 rect(0,0,13,2.5,'currentColor',0,'id="cursor-'+n+'" visibility="hidden"')+'</g>';
}
function updateLCD(p){
 const el=$('lcd-'+p.id),d=hw.bus.screens.get(p.id);
 if(!el)return;
 const valid=playing&&hw.circuit.status[p.id]?.ok&&d,back=valid&&d.back;
 const rows=valid?[textLCD(d,0),textLCD(d,1)]:['',''];
 const pos=valid?(d.x-d.offset+40)%40:40;
 const blink=valid&&d.blink&&Math.floor(hw.time/470)%2===0;
 const key=JSON.stringify([!!back,rows,pos,d?.glyphs,d?.y,!!blink,d?.cursor,d?.on]);
 if(el.dataset.key===key)return;
 el.dataset.key=key;
 $('bg-'+p.id).setAttribute('fill',back?'#1247c2':valid?'#a0af9a':'#445970');
 el.style.color=back?'#e4fffc':'#213529';el.setAttribute('fill','currentColor');
 let dots='';
 rows.forEach((s,i)=>{
  const line=Array.from(s,(ch,col)=>{
   const code=ch.charCodeAt(0);
   if(code>=8)return ch;
   const glyph=d.glyphs[code];
   if(glyph)glyph.forEach((v,row)=>{
    for(let b=0;b<5;b++)if(v&(16>>b))dots+='M'+(-114+14.25*col+2.55*b)+' '+(-18+28*i+2.85*row)+'h2.25v2.55h-2.25z';
   });
   return ' ';
  }).join('');
  $('line-'+p.id+'-'+i).textContent=line;
 });
 $('glyphs-'+p.id).setAttribute('d',dots);
 let cursor=$('cursor-'+p.id);
 if(valid&&d.on&&pos<16&&(blink||d.cursor)){
  cursor.setAttribute('visibility','visible');cursor.setAttribute('x',-115+pos*14.5);
  cursor.setAttribute('height',blink?24:2.5);cursor.setAttribute('y',(blink?-19:3)+d.y*28);
 }else cursor.setAttribute('visibility','hidden');
}
function moduleThumb(kind){
 let drawing=kind==='ds'?dsArt({},true):kind==='lcd'?lcdArt({address:39},true):sensorImage({kind,address:I2C_ADDR[kind][0]},true);
 return '<svg class="thumb" aria-hidden="true" viewBox="'+(kind==='lcd'?'-155 -91 310 180':kind==='ds'?'-84 -62 168 134':'-101 -77 202 142')+'">'+drawing+'</svg>';
}
