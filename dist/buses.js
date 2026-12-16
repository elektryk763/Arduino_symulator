/* Explicit, local library interfaces. Student sketches are parsed, never run as JavaScript. */
const I2C_ADDR={bh:[0x23,0x5C],bme:[0x76,0x77],lcd:Array.from({length:16},(_,i)=>i<8?32+i:48+i)};
const i2cPart=p=>Object.hasOwn(I2C_ADDR,p.kind);
const addrText=a=>'0x'+Number(a).toString(16).toUpperCase().padStart(2,'0');
const LibrarySupport=(()=>{
 const lcd={init:0,begin:[0,3],display:0,noDisplay:0,backlight:0,noBacklight:0,setBacklight:1,clear:0,home:0,createChar:2,setCursor:2,print:[1,2],println:[0,2],write:1,cursor:0,noCursor:0,blink:0,noBlink:0,scrollDisplayLeft:0,scrollDisplayRight:0,leftToRight:0,rightToLeft:0,autoscroll:0,noAutoscroll:0};
 const bme={begin:[0,2],init:0,readTemperature:0,readPressure:0,readHumidity:0,readAltitude:1,sensorID:0,takeForcedMeasurement:0,seaLevelForAltitude:2,setTemperatureCompensation:1,getTemperatureCompensation:0,setSampling:[0,6]};
 const therm={begin:0,requestTemperatures:0,requestTemperaturesByIndex:1,getTempCByIndex:1,getTempFByIndex:1,getDeviceCount:0,getDS18Count:0,setResolution:[1,3],getResolution:[0,1],isConnected:1,requestTemperaturesByAddress:1,setWaitForConversion:1,isConversionComplete:0,getAddress:2,getTempC:1,getTempF:1,toFahrenheit:1,toCelsius:1};
 const devices={
  DHT:['DHT.h',2,{begin:0,readTemperature:[0,1],readHumidity:0}],
  BH1750:['BH1750.h',[0,1],{begin:[0,3],configure:1,measurementReady:[0,1],readLightLevel:0,setMTreg:1}],
  Adafruit_BME280:['Adafruit_BME280.h',0,bme],
  BME280I2C:['BME280I2C.h',0,{...bme,temp:[0,1],pres:[0,1],hum:0,read:[3,5]}],
  BME280:[['BME280.h','SparkFunBME280.h'],[0,1],{...bme,beginI2C:[0,1],setI2CAddress:1,readTempC:0,readTempF:0,readFloatHumidity:0,readFloatPressure:0}],
  LiquidCrystal_I2C:['LiquidCrystal_I2C.h',[1,3],lcd],LCD_I2C:['LCD_I2C.h',[1,3],lcd],
  OneWire:['OneWire.h',[0,1],{begin:1,reset:0,skip:0,select:1,write:[1,2],read:0,search:[1,2],reset_search:0,crc8:2,depower:0}],
  DallasTemperature:['DallasTemperature.h',1,therm],
  DS18B20:['DS18B20.h',1,{...therm,getTempC:[0,1],getTempF:[0,1],getNumberOfDevices:0,getTempCelsius:0,getTempFahrenheit:0}],
  TwoWire:['Wire.h',0,{begin:[0,1],end:0,setClock:1,beginTransmission:1,endTransmission:[0,1],write:1,requestFrom:[2,3],available:0,read:0,peek:0}]
 };
 const headers=new Set(['Arduino.h','Adafruit_Sensor.h','SPI.h','math.h','stdint.h',...Object.values(devices).flatMap(d=>d[0])]);
 const symbols={SDA:18,SCL:19,Serial:1,Wire:'Wire',DEVICE_DISCONNECTED_C:-127,DEVICE_DISCONNECTED_F:-196.6,BME280_ADDRESS:119,BME280_ADDRESS_ALTERNATE:118,NAN:NaN};
 const add=(cls,m)=>Object.entries(m).forEach(([name,v])=>symbols[cls+'::'+name]=v);
 add('BH1750',{CONTINUOUS_HIGH_RES_MODE:16,CONTINUOUS_HIGH_RES_MODE_2:17,CONTINUOUS_LOW_RES_MODE:19,ONE_TIME_HIGH_RES_MODE:32,ONE_TIME_HIGH_RES_MODE_2:33,ONE_TIME_LOW_RES_MODE:35});
 add('Adafruit_BME280',{MODE_NORMAL:3,MODE_SLEEP:0,MODE_FORCED:1,SAMPLING_NONE:0,SAMPLING_X1:1,SAMPLING_X2:2,SAMPLING_X4:3,SAMPLING_X8:4,SAMPLING_X16:5,FILTER_OFF:0,FILTER_X2:1,FILTER_X4:2,FILTER_X8:3,FILTER_X16:4,STANDBY_MS_0_5:0,STANDBY_MS_62_5:1,STANDBY_MS_125:2,STANDBY_MS_250:3,STANDBY_MS_500:4,STANDBY_MS_1000:5,STANDBY_MS_10:6,STANDBY_MS_20:7});
 for(const type of ['BME280','BME280I2C'])add(type,{TempUnit_Celsius:0,TempUnit_Fahrenheit:1,PresUnit_Pa:0,PresUnit_hPa:1,PresUnit_atm:2,PresUnit_bar:3,PresUnit_torr:4,PresUnit_inHg:5,PresUnit_psi:6});
 return {devices,headers,symbols};
})();
function stateLCD(){return {on:true,back:false,blink:false,cursor:false,dir:1,auto:false,glyphs:[],x:0,y:0,offset:0,rows:[Array(40).fill(' '),Array(40).fill(' ')]}}
function textLCD(d,line){
 if(!d?.on)return ' '.repeat(16);
 return Array.from({length:16},(_,i)=>d.rows[line][(d.offset+i+40)%40]).join('');
}
function operateLCD(d,m,a,formatted,l){
 const [x,y]=a,{V}=NanoCompiler;
 switch(m){
  case 'createChar':
   if(!Array.isArray(y)||y.length<8)NanoCompiler.error(l,'createChar() wymaga tablicy z 8 wierszami znaku.');
   d.glyphs[x&7]=y.slice(0,8).map(v=>v&31);break;
  case 'clear':d.rows.forEach(r=>r.fill(' '));
  case 'home':d.x=d.y=d.offset=0;break;
  case 'setCursor':d.x=Math.max(0,Math.trunc(x))%40;d.y=Math.min(1,Math.max(0,Math.trunc(y)));break;
  case 'backlight':case 'noBacklight':case 'setBacklight':d.back=m==='setBacklight'?!!x:m==='backlight';break;
  case 'display':case 'noDisplay':d.on=m==='display';break;
  case 'blink':case 'noBlink':d.blink=m==='blink';break;
  case 'cursor':case 'noCursor':d.cursor=m==='cursor';break;
  case 'leftToRight':case 'rightToLeft':d.dir=m==='leftToRight'?1:-1;break;
  case 'autoscroll':case 'noAutoscroll':d.auto=m==='autoscroll';break;
  case 'scrollDisplayLeft':case 'scrollDisplayRight':d.offset=(d.offset+(m==='scrollDisplayLeft'?1:39))%40;break;
  case 'write':case 'print':case 'println':{
   const str=(m==='write'&&typeof x!=='string'?String.fromCharCode(x&255):formatted).replaceAll('ß','°');
   for(let c of str.slice(0,512)){
    if(c==='\n'){d.x=0;d.y^=1;continue}
    if(c==='\r'){d.x=0;continue}
    d.rows[d.y][d.x]=c;
    d.x+=d.dir;if(d.x<0||d.x>=40){d.x=(d.x+40)%40;d.y^=1}
    if(d.auto)d.offset=(d.offset+d.dir+40)%40;
   }
   if(m==='println'){d.x=0;d.y^=1}
   return V(str.length);
  }
 }
 return V();
}
function crcDallas(bytes,len=bytes?.length){
 let crc=0;
 for(let i=0;i<Math.min(len,bytes?.length||0);i++){
  let b=bytes[i];for(let j=0;j<8;j++){let v=(crc^b)&1;crc>>=1;if(v)crc^=140;b>>=1}
 }
 return crc;
}
function serialDallas(p){
 const id=Number(p.id.slice(1));let a=[40,id&255,id>>8,1,0,0,0];return [...a,crcDallas(a)];
}
function dallasRegister(t,bits=12){
 let v=Math.round(t*16);let a=[v&255,(v>>8)&255,75,70,31+(bits-9)*32,255,12,16];return [...a,crcDallas(a)];
}
function onBus(c,p,i){
 const k=p.id+'.';
 return c.net(k+'SDA')===c.net('n.A4')&&c.net(k+'SCL')===c.net('n.A5')&&
 c.net('n.A4')!==c.net('n.A5')&&!['n.GND','n.5V','n.3V3'].some(rail=>['n.A4','n.A5'].some(x=>c.net(x)===c.net(rail)))&&
 i[18]!==1&&i[19]!==1;
}
function peripheralStatus(project,net,vol,modes,status,messages){
 const rails=['n.3V3','n.5V'].map(net),gnd=net('n.GND'),seen=new Map();
 for(let p of project.parts){
  const k=p.id+'.';
  if(i2cPart(p)){
   let power=(p.kind==='lcd'?net(k+'VCC')===rails[1]:rails.includes(net(k+'VCC')))&&net(k+'GND')===gnd;
   let ok=power&&onBus({net},p,modes);
   status[p.id]={power,ok};
   if(ok&&seen.has(p.address)){
    messages.add('Konflikt adresów I²C '+addrText(p.address)+'. Zmień adres jednego modułu.');
    status[p.id].ok=status[seen.get(p.address)].ok=false;
   }
   if(ok)seen.set(p.address,p.id);
  }
  if(p.kind==='ds'){
   const data=net(k+'DQ'),power=rails.includes(net(k+'VDD'))&&net(k+'GND')===gnd;
   const pull=project.parts.some(r=>{
    if(r.kind==='ds'&&r.pullup&&net(r.id+'.DQ')===data&&rails.includes(net(r.id+'.VDD')))return true;
    if(r.kind!=='res'||r.ohms<1000||r.ohms>10000)return false;
    let a=net(r.id+'.1'),b=net(r.id+'.2');
    return a===data&&rails.includes(b)||b===data&&rails.includes(a);
   });
   const pin=modes.findIndex((m,i)=>i<20&&net(pinKey(i))===data);
   status[p.id]={power,pull,pin,ok:power&&pull&&pin>=0&&modes[pin]!==1&&vol(k+'DQ')>=2.8&&!rails.includes(data)&&data!==gnd};
  }
 }
}
class DeviceBus{
 constructor(board){
  this.h=board;this.screens=new Map();this.wire={enabled:false,tx:[],rx:[],register:new Map(),clock:100000};
  this.dsValues=new Map();
 }
 define(n,ty,args,l){
  const h=this.h,[x,y,z]=args,{error}=NanoCompiler;
  if(ty==='DHT'){h.sensor(n,x,y,l);return}
  let d={ty,n,active:false};
  if(ty==='OneWire'){
   if(x!=null)h.check(x,l);
   Object.assign(d,{pin:x,next:0,read:[],chosen:null});
  }
  if(ty==='DallasTemperature'||ty==='DS18B20'){
   const raw=h.devices.get(x);
   if(ty==='DallasTemperature'&&raw?.ty!=='OneWire')error(l,'Przekaż obiekt OneWire, np. DallasTemperature sensors(&oneWire);');
   let pin=raw?raw.pin:x;if(pin!=null)h.check(pin,l);
   Object.assign(d,{raw,pin,bits:12,settings:new Map(),wait:true,readyAt:0});
  }
  if(ty==='BH1750')Object.assign(d,{kind:'bh',addr:x??35,mode:16,mt:69});
  if(ty.includes('BME280'))Object.assign(d,{kind:'bme',addr:x??(ty==='Adafruit_BME280'?119:118),offset:0});
  if(ty.includes('LCD')||ty==='LiquidCrystal_I2C'){
   if(y!=null&&y!==16||z!=null&&z!==2)error(l,'Dostępny LCD ma 16 kolumn i 2 wiersze.');
   Object.assign(d,{kind:'lcd',addr:x});
  }
  h.devices.set(n,d);
 }
 list(addr,kind){
  const h=this.h,c=h.circuit;
  return h.project.parts.filter(p=>i2cPart(p)&&p.address===addr&&(!kind||p.kind===kind)&&c.status[p.id]?.ok);
 }
 find(d){
  let p=this.list(d.addr,d.kind)[0];
  if(!this.wire.enabled){this.h.warn('Uruchom magistralę przez Wire.begin() w setup().');return null}
  if(!p){
   const label=partsInfo[d.kind][0],h=this.h,items=h.project.parts.filter(x=>x.kind===d.kind),active=items.find(x=>h.circuit.status[x.id].ok);
   if(active)h.warn(label+' odpowiada pod '+addrText(active.address)+', a kod używa '+addrText(d.addr)+'.');
   else h.warn(label+' '+addrText(d.addr)+' nie odpowiada. Sprawdź zasilanie, A4 (SDA) i A5 (SCL).');
  }
  return p;
 }
 wireCall(m,a){
  const [x,y]=a,{V}=NanoCompiler,w=this.wire;
  switch(m){
   case 'begin':w.enabled=true;break;
   case 'end':w.enabled=false;break;
   case 'setClock':w.clock=x;break;
   case 'beginTransmission':w.addr=x;w.tx=[];break;
   case 'write':if(w.tx.length>=32)return V(0);w.tx.push(x&255);return V(1);
   case 'endTransmission':{
    if(!w.enabled)return V(4);
    if(!this.list(w.addr).length)return V(2);
    if(w.tx.length)w.register.set(w.addr,w.tx[0]);
    return V(0);
   }
   case 'requestFrom':{
    w.rx=[];const p=this.list(x)[0];if(!p||!w.enabled)return V();
    let reg=w.register.get(x);
    if(p.kind==='bh'){
     let raw=Math.min(65535,Math.round(p.lux*1.2*([17,33].includes(reg)?2:1)));
     w.rx=[raw>>8,raw&255];
    }else if(p.kind==='bme'&&reg===208)w.rx=[96];
    else if(p.kind==='lcd')w.rx=[this.screens.get(p.id)?.back?8:0];
    else this.h.warn('Model rejestrów BME280 udostępnia ID pod 0xD0. Użyj Adafruit_BME280 do pomiarów.');
    w.rx=w.rx.slice(0,Math.max(0,y));return V(w.rx.length);
   }
   case 'available':return V(w.rx.length);
   case 'peek':return V(w.rx[0]??-1);
   case 'read':return V(w.rx.shift()??-1);
  }
  return V();
 }
 thermometers(d,notify=true){
  const h=this.h,pin=d.raw?.pin??d.pin,c=h.circuit;
  const items=h.project.parts.filter(p=>p.kind==='ds'&&c.net(p.id+'.DQ')===c.net(pinKey(pin)));
  const list=items.filter(p=>c.status[p.id].ok);
  if(notify&&!list.length)h.warn(items.some(p=>!c.status[p.id].pull)?'DS18B20 wymaga podciągnięcia. Połącz DQ z VDD przez 4,7 kΩ.':'DS18B20 nie odpowiada. Sprawdź VDD, GND i DQ na '+PINNAME(pin)+'.');
  return list;
 }
 startConversion(items,bits){
  const ready=this.h.time+Math.ceil(750/2**(12-bits));
  for(let p of items){
   const prev=this.temperature(p),step=2**(8-bits);
   this.dsValues.set(p.id,{prev,t:Math.round(p.temp/step)*step,ready});
  }
  return ready;
 }
 temperature(p){
  if(!p)return -127;
  const q=this.dsValues.get(p.id);return q?(this.h.time>=q.ready?q.t:q.prev):85;
 }
 thermCall(d,m,a,l){
  const [x,y]=a,{V,error}=NanoCompiler,h=this.h;
  if(m==='toFahrenheit')return V(x*1.8+32,'float');
  if(m==='toCelsius')return V((x-32)/1.8,'float');
  if(m==='begin'){d.active=true;return V(+!!this.thermometers(d).length)}
  const lookup=arr=>Array.isArray(arr)&&this.thermometers(d).find(p=>serialDallas(p).join()===arr.join());
  if(m==='isConnected')return V(+!!lookup(x));
  if(m==='setResolution'){
   const bits=Array.isArray(x)?y:x;
   if(bits<9||bits>12||!Number.isInteger(bits))error(l,'Rozdzielczość DS18B20 wynosi od 9 do 12 bitów.');
   if(Array.isArray(x)){let p=lookup(x);if(!p)return V(0);d.settings.set(p.id,bits)}
   else{d.bits=bits;d.settings.clear()}
   return V(1)
  }
  if(m==='getResolution')return V(Array.isArray(x)?d.settings.get(lookup(x)?.id)??d.bits:d.bits);
  if(m==='setWaitForConversion'){d.wait=!!x;return V()}
  if(m==='isConversionComplete')return V(+(h.time>=d.readyAt));
  let items=this.thermometers(d);
  if(!d.active){h.warn('Wywołaj '+d.n+'.begin() w setup().');items=[]}
  if(['getNumberOfDevices','getDeviceCount','getDS18Count'].includes(m))return V(items.length);
  if(m==='getAddress'){if(!items[y]||!Array.isArray(x)||x.length<8)return V(0);x.splice(0,8,...serialDallas(items[y]));return V(1)}
  if(m.startsWith('requestTemperatures')){
   if(m.endsWith('ByIndex'))items=items[x]?[items[x]]:[];
   if(m.endsWith('ByAddress'))items=items.filter(p=>p===lookup(x));
   if(!items.length)return V(0);
   d.readyAt=Math.max(...items.map(p=>this.startConversion([p],d.settings.get(p.id)??d.bits)));
   return {...V(1),wait:d.wait?d.readyAt-h.time:0};
  }
  let p=Array.isArray(x)?items.find(q=>serialDallas(q).join()===x.join()):items[x??0];
  if(!p&&items.length)h.warn('Brak DS18B20 o wskazanym indeksie lub adresie.');
  const t=this.temperature(p);
  return V(m.startsWith('getTempF')?t*1.8+32:t,'float');
 }
 rawCall(d,m,a,l){
  const [x,y]=a,{V,error}=NanoCompiler;
  if(m==='begin'){this.h.check(x,l);d.pin=x;return V()}
  if(m==='crc8')return V(crcDallas(x,y));
  if(m==='reset_search'){d.next=0;return V()}
  if(m==='depower')return V();
  let items=this.thermometers(d);
  if(m==='reset'){d.read=[];d.chosen=null;return V(+!!items.length)}
  if(m==='skip'){d.chosen=null;return V()}
  if(m==='search'){
   if(!Array.isArray(x)||x.length<8)error(l,'search() wymaga tablicy byte[8].');
   let p=items[d.next++];if(!p){d.next=0;return V()}
   x.splice(0,8,...serialDallas(p));return V(1)
  }
  if(m==='select'){d.chosen=Array.isArray(x)?x.join():'';return V()}
  if(d.chosen!=null)items=items.filter(p=>serialDallas(p).join()===d.chosen);
  if(m==='write'){
   if(x===68)this.startConversion(items,12);
   else if(x===190&&items[0])d.read=dallasRegister(this.temperature(items[0]));
   else if(x===204)d.chosen=null;
   else if(x===51&&items[0])d.read=serialDallas(items[0]);
   else if(x!==190)this.h.warn('OneWire obsługuje pomiar DS18B20 i odczyt danych.');
  }
  if(m==='read')return V(d.read.shift()??255);
  return V();
 }
 call(name,m,a,formatted,l){
  let h=this.h,{V,error}=NanoCompiler,[x,y,z]=a;
  if(name==='Wire')return this.wireCall(m,a);
  const d=h.devices.get(name);
  if(!d)error(l,'Brak deklaracji obiektu '+name+'.');
  if(d.ty==='OneWire')return this.rawCall(d,m,a,l);
  if(['DallasTemperature','DS18B20'].includes(d.ty))return this.thermCall(d,m,a,l);
  if(m==='setI2CAddress'){d.addr=x;return V()}
  if(['begin','init','beginI2C'].includes(m)){
   if(d.kind==='bh'){d.mode=x??16;d.addr=y??d.addr;d.last=h.time}
   else this.wire.enabled=true;
   if(d.kind==='bme'&&typeof x==='number')d.addr=x;
   if(d.kind==='lcd'&&((x!=null&&x!==16)||(y!=null&&y!==2)))error(l,'Użyj lcd.init() lub lcd.begin(16, 2).');
   let p=this.find(d);d.active=!!p;
   if(p&&d.kind==='lcd')this.screens.set(p.id,stateLCD());
   return V(+d.active);
  }
  if(d.kind==='bme'&&m==='seaLevelForAltitude')return V(y/Math.pow(1-x/44330,5.255),'float');
  const p=this.find(d);
  if(!p||!d.active){
   if(p)h.warn('Uruchom ponownie program po poprawieniu połączeń. Potrzebne jest '+name+(d.kind==='lcd'?'.init()':'.begin()')+'.');
   if(['measurementReady','configure','setMTreg','takeForcedMeasurement','sensorID'].includes(m))return V(0);
   return V(d.kind==='bh'?-1:d.kind==='lcd'?0:NaN,'float');
  }
  if(d.kind==='lcd'){
   const screen=this.screens.get(p.id);if(!screen){h.warn('Po zmianie LCD uruchom program ponownie.');return V()}
   return operateLCD(screen,m,a,formatted,l);
  }
  if(d.kind==='bh'){
   if(m==='configure'){d.mode=x;d.last=h.time;return V(1)}
   if(m==='setMTreg'){if(x<31||x>254)return V(0);d.mt=x;return V(1)}
   if(m==='measurementReady')return V(+(h.time-d.last>=([19,35].includes(d.mode)?24:180)*d.mt/69));
   d.last=h.time;
   return V(p.lux,'float');
  }
  if(d.kind==='bme'){
   let t=p.temp+d.offset,pa=p.pressure*100;
   switch(m){
    case 'getTemperatureCompensation':return V(d.offset,'float');
    case 'setTemperatureCompensation':d.offset=x;return V();
    case 'setSampling':return V();
    case 'takeForcedMeasurement':return V(1);
    case 'sensorID':return V(0x60);
    case 'readTempF':return V(t*1.8+32,'float');
    case 'temp':case 'readTempC':case 'readTemperature':return V(x===1?t*1.8+32:t,'float');
    case 'hum':case 'readFloatHumidity':case 'readHumidity':return V(p.hum,'float');
    case 'readFloatPressure':case 'readPressure':return V(pa,'float');
    case 'readAltitude':return V(44330*(1-Math.pow(p.pressure/x,0.1903)),'float');
    case 'pres':case 'read':{
     let units=[pa,p.pressure,pa/101325,pa/100000,pa/133.322,pa/3386.39,pa/6894.76];
     if(m==='pres')return V(units[x??0],'float');
     return {...V(1),assign:[units[a[4]??0],a[3]===1?t*1.8+32:t,p.hum]};
    }
   }
  }
  return V();
 }
}
