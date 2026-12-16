const svgIcons={
 cpu:'<rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6" rx=".8"/><path d="M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3"/>',
 book:'<path d="M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14"/>',
 help:'<circle cx="12" cy="12" r="9.5"/><path d="M9.3 9a2.8 2.8 0 1 1 4.6 2.2C12.6 12 12 12.5 12 14m0 3h.01"/>',
 file:'<path d="M6 2h8l5 5v13c0 1-1 2-2 2H6c-1 0-2-1-2-2V4c0-1 1-2 2-2ZM14 2v6h5M8 12h7m-7 4h5"/>',
 folder:'<path d="M3 19V5a1 1 0 0 1 1-1h5l3 3h8a1 1 0 0 1 1 1v3M3 19l2-8h17l-2 9H4q-1 0-1-1Z"/>',
 down:'<path d="m6 9 6 6 6-6"/>',ok:'<path d="m4 12 5 5L20 6"/>',circleOk:'<circle cx="12" cy="12" r="9.3"/><path d="m7.8 12 3 3 5.8-6"/>',
 play:'<path d="m6 4 13 8-13 8Z" fill="currentColor"/>',stop:'<rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor"/>',
 pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',
 undo:'<path d="m8 5-5 5 5 5M3 10h11a6 6 0 0 1 6 6v2"/>',redo:'<path d="m16 5 5 5-5 5m5-5H10a6 6 0 0 0-6 6v2"/>',
 trash:'<path d="M3 6h18M9 6V3h6v3m4 0-1 15H6L5 6m5 4v7m4-7v7"/>',
 full:'<path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/>',
 fit:'<path d="M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5"/><circle cx="12" cy="12" r="3.5"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
 code:'<path d="m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16"/>',
 term:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m6 9 3 3-3 3m6 0h5"/>',
 log:'<path d="m4 6 2 2 4-4m3 2h7M4 12l2 2 4-4m3 2h7M4 18l2 2 4-4m3 2h7"/>',
 send:'<path d="m3 4 18 8-18 8 3-8Zm3 8h15"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
 save:'<path d="M4 3h13l4 4v14H3V3Zm3 0v7h9V3M7 21v-7h10v7"/>',
 load:'<path d="M12 15V3m-5 5 5-5 5 5M4 15v5h16v-5"/>',
 edit:'<path d="M4 15 16 3l5 5L9 20l-6 1Zm10-9 5 5"/>',
 warn:'<path d="M11 4Q12 2 13 4l9 15q1 2-2 2H4q-3 0-2-2ZM12 9v5m0 3h.01"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
 info:'<circle cx="12" cy="12" r="9.5"/><path d="M12 11v6m0-10h.01"/>',
 mouse:'<rect x="6" y="2" width="12" height="20" rx="6"/><path d="M12 6v4"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V3H4Q3 3 3 4v11h2"/>',
 reset:'<path d="M4 4v6h6M4 10a8.4 8.4 0 1 1 .8 6"/>',
 wrench:'<path d="M15 3a6 6 0 0 0-6 8L3 17q-2 2 0 4t4 0l6-6a6 6 0 0 0 8-7l-4 4-4-1-1-4 4-4Z"/>',
 cursor:'<path d="m4 3 6 17 2-7 8-2Z"/>',
 text:'<path d="M2 18 7 5l5 13m-8-4h6m4-3c3-3 7-2 7 1v6m0-5c-10-1-7 9 0 3"/>',
 lines:'<path d="M3 5h18M8 10h10M8 15h13M3 20h15"/>',
 plug:'<path d="m13 7 4 4m-1-8 5 5M9 11l-4 4m3 1-4 4M7 9l8 8m-5-5a5 5 0 0 1 7-7"/>'
};
const icon=(name,size=18)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+svgIcons[name]+'</svg>';
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const rect=(x,y,w,h,fill,r=0,more='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`;
const dot=(x,y,r,fill,more='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
const txt=(x,y,text,size=13,color='white',extra='')=>`<text x="${x}" y="${y}" font-family="Arial,sans-serif" fill="${color}" font-weight="600" font-size="${size}" text-anchor="middle" ${extra}>${text}</text>`;
const g=(x,y,inside,rot=0)=>`<g transform="translate(${x} ${y}) rotate(${rot})">${inside}</g>`;
const grad=(id,colors,o='')=>`<linearGradient id="${id}" ${o}>${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const metal='url(#metal)',black='url(#black)',vertical='x1="0" x2="0" y1="0" y2="1"';
const defs='<defs>'+
 grad('metal',['#747f88','#dfe7ed','#ffffff','#b0bbc3','#89949d'])+
 grad('silver',['#667782','#becbd7','#f7f8fa','#dee4eb','#bac4ce','#8593a1','#646f7b'],vertical)+
 grad('chip',['#42474e','#202328','#191e25'],'x2="1" y2="1"')+
 grad('black',['#111622','#3c4248','#1f2631','#10141b'],vertical)+
 grad('gold',['#946633','#ffd577','#ffe594','#dd9e43','#ab7337'],vertical)+
 grad('pcb',['#158dc4','#1078b6','#0565a8','#08549c'],'x2=".6" y2="1"')+
 grad('plasic',['#1380d3','#39b9f4','#1d94dd','#0764bb'])+
 grad('resistor',['#bd8b51','#edd097','#ffedc9','#f6d79f','#e3b577','#b28655'],vertical)+
 Object.entries(colorsLED).map(([k,[,c,f,m,b]])=>grad('led'+k,[b,f,m,f,b])).join('')+
 '<radialGradient id="halo"><stop stop-color="white" stop-opacity=".85"/><stop offset="100%" stop-color="white" stop-opacity="0"/></radialGradient></defs>';
function boardArt(){
 const pinY=91, metalPads=(x,y,w,h)=>rect(x,y,w,h,metal,0.6);
 const smd=(x,y,cap=false,r=0)=>g(x,y,rect(-10,-5,20,11,'#093d6c',1)+rect(-10,-6,20,10,'url(#silver)',1)+rect(-6,-6,12,10,cap?'#cea37a':'#242632',1)+rect(-5,-5,10,2,cap?'#e7c499':'#414752'),r);
 const traces=repeat(15,i=>repeat(2,j=>`<path d="M${32*i-224} ${j?90:-90}v${(j?-1:1)*(33+i%4*3)}l${(i%2?-1:1)*12} ${j?-12:12}h${(i>7?-1:1)*(8+i*3)}" fill="none" stroke="#73c4df" stroke-width="1.5" opacity=".35"/>`));
 const qfp=repeat(4,r=>g(0,0,repeat(8,i=>metalPads(i*7-26.5,-40,4.7,10)),90*r))+
 rect(-32,-31,65,65,'#08172c',4)+rect(-32,-32,64,64,black,4)+rect(-29,-29,58,58,'url(#chip)',2)+dot(-22,-22,2.4,'#0d1218')+txt(0,-6,'ATMEL',10,'#b1b8c2')+txt(0,7,'MEGA328P',8,'#a5abba')+txt(0,18,'AU',7,'#8c929a');
 const usb=rect(-270,-41,84,86,'#163044',5)+rect(-271,-43,85,84,'url(#silver)',4,'stroke="#727e8b" stroke-width="1.8"')+
 rect(-274,-39,8,78,'url(#metal)',2)+rect(-266,-34,5,68,'#86919b',1)+
 repeat(2,i=>g(-237,i?23:-23,rect(-10,-5,22,10,'#58616c',2)+rect(-10,-4,17,7,'url(#silver)',1)))+
 rect(-199,-33,3,66,'#9aa3ae')+rect(-195,-33,2,66,'#e5e9f1')+rect(-260,-38,65,2,'#fff',1);
 const light=(id,x,label)=>g(x,-15,rect(-7,-12,14,24,metal,2)+rect(-7,-7,14,14,'#555859',1,`id="light-${id}"`)+txt(0,27,label,10.5,'white'));
 return rect(-247,-104,494,212,'#0a376b',10)+rect(-247,-106,494,211,'url(#pcb)',10,'stroke="#095891" stroke-width="1.6"')+traces+
 repeat(20,i=>dot(-218+(i*61)%438,(((i*25)%84)-42),1.6,'#084d80','stroke="#369cca"'))+
 repeat(2,j=>g(0,j?pinY:-pinY,rect(-239,-12.5,478,26,'#062b51',3)+
 repeat(15,i=>{
  let x=32*i-224,n=ROWS[j][i],label=({GND2:'GND',RST2:'RST',RX:'RX0',TX:'TX1'})[n]||n;
  return rect(x-14,-11.5,28,23,'url(#black)',2)+dot(x,0,9,'#171b21')+dot(x,0,7.8,'url(#gold)')+rect(x-4,-4,8,8,'#2c2729',.8)+txt(x,j?-17:27,label,12.9,'#f9fdff');
 })))+
 repeat(4,i=>dot(i%2?-235:234,i>1?57:-57,8.5,'#bee9f0','stroke="#0e5591" stroke-width="2"')+dot(i%2?-235:234,i>1?57:-57,5.6,'#f3f6fb'))+
 repeat(5,i=>metalPads(-190,-28+i*12,12,7))+usb+
 g(-150,0,rect(-21,-37,42,74,'#074c77',3)+rect(-22,-36,44,72,metal,4)+rect(-19,-32,38,64,'url(#silver)',5)+dot(0,0,4,'#8a949f')+txt(0,15,'16.000',9,'#667180','transform="rotate(-90) translate(0 -12)"'))+
 smd(-107,-32,true,90)+smd(-109,6,false,90)+smd(-102,39,true)+
 light('tx',-78,'TX')+light('rx',-56,'RX')+light('l',-34,'L')+light('on',-12,'ON')+
 txt(-47,43,'NANO',21,'#f8fdff','letter-spacing="1.8"')+
 g(55,0,qfp,45)+smd(119,-36,true)+smd(119,-18)+smd(119,17,true)+smd(119,35)+
 g(166,0,repeat(2,i=>repeat(2,j=>metalPads(i?16:-28,j?11:-20,12,9)))+rect(-22,-20,44,44,'#122c47',3)+rect(-22,-22,44,44,'url(#silver)',3)+repeat(4,i=>dot(i%2?16:-16,i>1?16:-16,2.7,'#484e5b'))+dot(0,0,14.5,'#5e191d')+dot(0,-1.7,12.7,'#e44a41')+dot(0,-2.5,10,'#f35c4b')+txt(0,39,'RESET',11))+
 g(219,0,rect(-17,-34,36,68,black,3)+repeat(6,i=>{let x=i%2?9:-8,y=Math.floor(i/2)*22-22;return dot(x,y,7,'#151c27')+rect(x-4.3,y-4.3,8.6,8.6,'url(#gold)',1)+rect(x-2.7,y-2.7,5.4,5.4,'#ffecaf')}));
}
const ohmsText=v=>v<1000?v+' Ω':(v/1000).toLocaleString('pl-PL')+' kΩ';
function resistor(v){
 const bands=['#211f24','#86412b','#cf2b20','#ed7224','#e8c11f','#178040','#2564bc','#7e428d','#858481','#f8f6ec'];
 let m=Math.max(-1,Math.floor(Math.log10(v))-1),q=Math.round(v/10**m);
 return rect(-62,-3,124,6,'url(#silver)',2)+
 '<path d="M-39-11q0-5 6-5h7q6 0 10 3h32q5-3 10-3h7q6 0 6 5v22q0 5-6 5h-7q-6 0-10-3h-32q-4 3-10 3h-7q-6 0-6-5Z" fill="url(#resistor)" stroke="#b48e5a" stroke-width="1"/>'+
 [Math.floor(q/10),q%10,m,-1].map((n,i)=>rect([-30,-16,-2,23][i],i===0||i===3?-16:-13,6,i===0||i===3?32:26,bands[n]||'#bc8d25',.6)).join('')+rect(-36,-9,71,3,'#ffffff50',2);
}
function diode(color,id=''){
 const [,vf,c,light,b]=colorsLED[color];
 return (id?`<g id="glow-${id}" opacity="0">${dot(0,-11,53,c,'opacity=".24" style="filter:blur(11px)"')}${dot(0,-11,39,c,'opacity=".16" style="filter:blur(5px)"')}</g>`:'')+
 rect(-17,5,5,38,metal,1)+rect(12,5,5,38,metal,1)+
 `<path d="M-24 13v-24a24 24 0 0 1 48 0v24Z" fill="url(#led${color})" stroke="${b}" stroke-width="1.8"/>
 <path d="M-17 10v-20l13 9v10m5 0v-11l15-9v21" fill="${b}" opacity=".57"/>`+
 (id?dot(0,-10,28,'url(#halo)',`id="lit-${id}" opacity="0"`):'')+
 `<path d="M-16-9q0-13 10-17" stroke="white" stroke-width="6" stroke-linecap="round" opacity=".77" fill="none"/>`+
 rect(-28,10,56,10,'url(#led'+color+')',3,`stroke="${b}" stroke-width="1.5"`)+rect(-24,11,45,2,'#ffffff63',1);
}
function pushButton(down){
 return rect(-26,12,6,36,metal)+rect(20,12,6,36,metal)+rect(-38,-34,76,74,'#1c2430',6)+rect(-37,-38,74,72,'url(#silver)',6)+
 repeat(4,i=>dot(i%2?28:-28,i>1?25:-28,5.3,black))+dot(0,-1,26,'#20242c')+dot(0,down?0:-6,22,'url(#chip)','stroke="#505864" stroke-width="2"')+dot(0,down?0:-6,16,down?'#0f9881':'#30353d','data-push="1"')+dot(0,0,29,'transparent','data-push="1" style="cursor:pointer"');
}
function potArt(percent,flip){
 return repeat(3,i=>rect(32*i-35,25,6,33,metal))+
 rect(-46,-39,92,80,'#104478',7)+rect(-46,-43,92,80,'url(#plasic)',7)+
 repeat(4,i=>dot(i%2?36:-36,i>1?27:-33,4,'url(#silver)'))+dot(0,-4,37,'url(#silver)')+dot(0,-4,32,black)+dot(0,-4,26,'url(#chip)')+
 g(0,-4,rect(-2,-30,4,22,'white',2),percent*2.7-135+(flip?180:0));
}
function dhtArt(){
 return repeat(3,i=>rect(i*32-35,36,6,30,'url(#gold)'))+rect(-51,-55,102,107,'#125787',6)+rect(-50,-58,100,106,'url(#plasic)',6)+
 rect(-44,-52,88,84,'#3ab8f1',3)+repeat(7,j=>repeat(5,i=>rect(-39+16*i,-48+11*j,13,8,'#1571b7',1)+rect(-39+16*i,-48+11*j,13,5,'#114d85',.7)))+
 repeat(3,i=>txt(i*32-32,44,['+','S','−'][i],13));
}
function thumbnail(kind){
 if(['bh','bme','ds','lcd'].includes(kind))return moduleThumb(kind);
 if(kind==='uart')return icon('term',34);
 let [drawing,w,h]=({led:[diode('red'),122,90],res:[resistor(220),149,86],button:[pushButton(false),175,104],pot:[potArt(50),196,118],dht:[dhtArt(),213,143]})[kind];
 return `<svg class="thumb" aria-hidden="true" viewBox="${-w/2} ${-h/2} ${w} ${h}">${drawing}</svg>`;
}
