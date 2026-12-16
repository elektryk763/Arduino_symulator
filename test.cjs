const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const context={TextEncoder,TextDecoder,console};
vm.runInNewContext(['buses','compiler','hardware','projects'].map(n=>fs.readFileSync('dist/'+n+'.js','utf8')).join('\n')+'\nObject.assign(this,{NanoCompiler,Nano,examples,wire,adcValue,circuit,emptyProject,textLCD})',context);
const {NanoCompiler,Nano,examples,wire,adcValue,circuit,emptyProject,textLCD}=context;
let count=0;
function ok(x,msg){assert.ok(x,msg);count++}
function eq(a,b){assert.equal(a,b);count++}
function sample(i){return JSON.parse(JSON.stringify(examples[i].project))}
function board(p){
 if(typeof p==='number')p=sample(p);
 if(typeof p==='string')p=circuit('test',p);
 let h=new Nano(p,s=>h.text+=s);h.text='';
 h.start(NanoCompiler.compile(p.code));return h;
}
function advance(b,ms){for(let i=0;i<ms;i+=20)b.advance(Math.min(ms-i,20))}
function fail(src,pattern){assert.throws(()=>NanoCompiler.compile(src),pattern);count++}
for(let i=0;i<examples.length;i++)ok(board(i).it,'example '+i);
const empty=emptyProject();
eq(empty.parts.length,0);eq(empty.wires.length,0);eq(board(empty).text,'');
eq(empty.code.replace(/\s/g,''),'voidsetup(){}voidloop(){}');
for(let i=0;i<examples.length;i++){
 const demo=board(i);eq(demo.circuit.messages.size,0);eq(demo.warnings.size,0);
 ok(!examples[i].task&&!examples[i].tip);
}
let h=board(0);
eq(h.text,'LED włączona\r\n');ok(h.circuit.status.l1.on);ok(Math.abs(h.circuit.status.l1.ma-13.63)<.01);
advance(h,499);ok(h.circuit.status.l1.on);advance(h,1);ok(!h.circuit.status.l1.on);advance(h,500);ok(h.circuit.status.l1.on);
let p=sample(0);p.wires=p.wires.slice(0,2);ok(!board(p).circuit.status.l1.on);
p=sample(0);p.wires.push(wire('l1.A','n.D9'));h=board(p);ok(!h.circuit.status.l1.on);ok(h.circuit.status.l1.err.includes('rezystora'));
p=sample(0);p.parts[0].ohms=47;h=board(p);ok(!h.circuit.status.l1.on);ok(h.circuit.status.l1.err.includes('20 mA'));
p=sample(0);p.parts[0].ohms=1000;ok(Math.abs(board(p).circuit.status.l1.ma-3)<.01);
p=sample(0);p.wires.push(wire('n.5V','n.GND'));ok([...board(p).circuit.messages].some(t=>t.includes('Zwarcie')));
p=sample(0);p.wires=[wire('n.5V','l1.A'),wire('l1.K','r1.1'),wire('r1.2','n.D9')];h=board(p);ok(!h.circuit.status.l1.on);advance(h,501);ok(h.circuit.status.l1.on);
h=board(1);ok(h.circuit.status.l1.on);advance(h,1000);ok(h.circuit.status.l1.on);
p=sample(1);p.wires[1].b='l1.K';p.wires[2].a='l1.A';h=board(p);
ok(h.circuit.status.l1.err.includes('Odwrócona'));ok(!h.circuit.status.l1.on);
h=board(2);eq(h.levels[9],0);h.project.parts[2].down=true;h.invalidate();advance(h,60);eq(h.levels[9],1);ok(h.circuit.status.l1.on);h.project.parts[2].down=false;h.invalidate();advance(h,50);eq(h.levels[9],0);
for(let [pos,want] of [[0,0],[25,256],[50,512],[75,768],[100,1023]]){
 p=sample(3);p.parts[0].percent=pos;h=board(p);eq(h.samples[14].code,want);ok(h.text.includes('ADC = '+want));
}
for(let n=0;n<8;n++){
 p=sample(3);p.code=p.code.replace('A0','A'+n);p.wires[1].a='n.A'+n;eq(board(p).samples[14+n].code,512);
}
p=sample(3);p.wires.splice(1,1);h=board(p);ok(h.warnings.size>0);
h=board(4);eq(h.pwm[9],127);ok(h.circuit.status.l1.on);ok(Math.abs(h.circuit.status.l1.ma-6.79)<.03);
h=board(5);ok(h.text.includes('23 °C   55 %'));h.project.parts[0].temp=37;h.invalidate();advance(h,2000);ok(h.text.includes('37 °C'));
for(let i=0;i<3;i++){p=sample(5);p.wires.splice(i,1);h=board(p);ok(h.text.includes('Błąd pomiaru'));ok(h.warnings.size>0)}
h=board(6);h.receive('1');advance(h,6);ok(h.circuit.status.l1.on);h.receive('0');advance(h,6);ok(!h.circuit.status.l1.on);ok(h.text.includes('wyłączona'));
h.receive('x');advance(h,10);ok(h.text.includes('Nieznany'));h.baudUI=115200;ok(h.receive('1').includes('9600'));
h=board('void setup(){ Serial.begin(9600); } void loop(){if(Serial.available()){ char c=Serial.read();Serial.print(c);}}');h.receive('ABC');advance(h,10);eq(h.text,'ABC');
h=board('void setup(){ Serial.begin(9600); } void loop(){if(Serial.available()){ String cmd=Serial.readStringUntil(\'\\n\');cmd.trim();if(cmd=="ON")Serial.println("OK");}}');h.receive('ON\r\n');advance(h,20);eq(h.text,'OK\r\n');
h=board('void setup(){Serial.begin(9600);Serial.println(27,HEX);Serial.println(9,BIN);Serial.println(2.0,3);}void loop(){}');eq(h.text,'1B\r\n1001\r\n2.000\r\n');
h=board('int f(int a){return a*2;} void setup(){ Serial.begin(9600);for(int i=1;i<=5;i++){if(i==2)continue;Serial.print(f(i));}} void loop(){}');eq(h.text,'26810');
h=board('void setup(){ pinMode(LED_BUILTIN,OUTPUT); }void loop(){ digitalWrite(LED_BUILTIN,!digitalRead(LED_BUILTIN));delay(100); }');eq(h.levels[13],1);advance(h,100);eq(h.levels[13],0);
h=board('void setup(){}void loop(){while(true){}}');advance(h,50);eq(h.time,50);
fail('void setup(){pinMode(9,OUTPUT)}void loop(){}',/średnika/);
fail('void setup(){}void loop(){digitalWrite(A6,HIGH);}',/ADC/);
fail('void setup(){}void loop(){digitalRead(A7);}',/ADC/);
fail('void setup(){}void loop(){digitalread(2);}',/funkcja/);
fail('void setup(){}void loop(){digitalWrite(9);}',/argument/);
fail('void setup(){}void loop(){digitalWrite(D9,HIGH);}',/bez D/);
fail('void setup(){}void loop(){const int x=4;x=3;}',/zmiennej/);
fail('void setup(){}void loop(){ if (true) { }',/zamykającego/);
fail('void setup(){}',/loop/);
// I²C. A successful compilation does not imply a correctly wired device.
h=board(7);eq(h.text,'350.0 lx\r\n');
h.project.parts[0].lux=1234;h.invalidate();advance(h,505);ok(h.text.endsWith('1234.0 lx\r\n'));
for(let i=0;i<4;i++){
 p=sample(7);p.wires.splice(i,1);h=board(p);
 ok(!h.circuit.status.u1.ok);ok(h.warnings.size>0);ok(h.text.includes('-1.0 lx'));
}
p=sample(7);p.parts[0].address=92;h=board(p);ok([...h.warnings].join().includes('0x5C'));
p.code=p.code.replace('lightMeter.begin();','lightMeter.begin(BH1750::CONTINUOUS_HIGH_RES_MODE, 0x5C, &Wire);');
eq(board(p).text,'350.0 lx\r\n');
p=sample(7);p.code=p.code.replace('  Wire.begin();','');ok([...board(p).warnings].join().includes('Wire.begin()'));
p=sample(7);p.code=`#include <Wire.h>
void setup(){
 Serial.begin(9600); Wire.begin(); Wire.beginTransmission(0x23); Wire.write(0x10);
 if(Wire.endTransmission()==0 && Wire.requestFrom(0x23,2)==2){
  uint16_t data = (Wire.read()<<8) | Wire.read(); Serial.println(data/1.2);
 }
}void loop(){}`;
eq(board(p).text,'350.00\r\n');
h=board(8);ok(h.text.includes('22.5 C   52.0 %   1013.2 hPa'));
p=sample(8);p.code=`#include "Adafruit_BME280.h"
#include <SPI.h>
#define SEALEVELPRESSURE_HPA (1013.25)
#define BME280_ADDRESS 0x76
Adafruit_BME280 sensor;
void setup(){
 Serial.begin(9600);while(!Serial);
 if(sensor.begin(BME280_ADDRESS, &Wire)) {
  Serial.println(F("BME"));
  Serial.println(sensor.sensorID(),HEX);
  Serial.println(sensor.readPressure(),0);
  Serial.println(sensor.readAltitude(SEALEVELPRESSURE_HPA),1);
 }
}void loop(){}`;
eq(board(p).text,'BME\r\n60\r\n101320\r\n0.4\r\n');
p.code=p.code.replace('sensor.begin(BME280_ADDRESS, &Wire)','sensor.begin()');eq(board(p).text,'');p.parts[0].address=119;ok(board(p).text.includes('BME'));
p=sample(8);p.code=`#include <BME280I2C.h>
BME280I2C sensor;
void setup(){ Serial.begin(9600);Wire.begin(); sensor.begin();
 float p,t,h; sensor.read(p,t,h,BME280::TempUnit_Celsius,BME280::PresUnit_hPa);
 Serial.print(p,1);Serial.print(t,1);Serial.print(h,1);
}void loop(){}`;
eq(board(p).text,'1013.222.552.0');
h=board(12);advance(h,100);ok(h.text.includes('0x23\r\n0x27\r\n0x76\r\nLiczba urzadzen: 3'));
p=sample(12);p.parts[2].address=35;h=board(p);advance(h,100);
ok([...h.circuit.messages].join().includes('Konflikt'));ok(!h.circuit.status.u1.ok);ok(!h.circuit.status.v1.ok);
ok(h.text.includes('Liczba urzadzen: 1'));
p=sample(12);p.wires.push(wire('n.A4','n.A5'));h=board(p);advance(h,100);ok(h.text.includes('Liczba urzadzen: 0'));
// Standard DallasTemperature and raw 1-Wire reads, conversion and pull-up.
h=board(9);eq(h.text,'');advance(h,749);eq(h.text,'');advance(h,1);eq(h.text,'23.50 C\r\n');
p=sample(9);p.parts.pop();p.wires.length=2;p.wires.push(wire('s1.VDD','n.5V'));
h=board(p);eq(h.text,'Brak DS18B20\r\n');ok([...h.warnings].join().includes('4,7 kΩ'));
p.parts[0].pullup=1;p.parts[0].temp=-3.75;h=board(p);advance(h,751);eq(h.text,'-3.75 C\r\n');
p.parts.push({...p.parts[0],pullup:0,id:'s2',temp:16.5});for(let k of ['GND','VDD','DQ'])p.wires.push(wire('s2.'+k,'s1.'+k));
p.code=`#include "OneWire.h"
#include <DallasTemperature.h>
OneWire bus(2); DallasTemperature sensors(&bus);DeviceAddress addr;
void setup(){
 Serial.begin(9600);sensors.begin();Serial.println(sensors.getDeviceCount());
 if(sensors.getAddress(addr,1) && sensors.isConnected(addr)){
  sensors.setResolution(addr,9);sensors.requestTemperaturesByAddress(addr);
  Serial.println(sensors.getTempC(addr));
 }
 sensors.requestTemperatures(); Serial.println(sensors.getTempCByIndex(0)); Serial.println(sensors.getTempCByIndex(1));
}void loop(){}`;
h=board(p);eq(h.text,'2\r\n');advance(h,94);eq(h.text,'2\r\n16.50\r\n');advance(h,755);ok(h.text.endsWith('-3.75\r\n16.50\r\n'));
p=sample(9);p.parts[0].temp=-6.375;p.code=`#include <OneWire.h>
OneWire ds(2);
void setup(){
 Serial.begin(9600); byte addr[8]; byte data[9];
 if(ds.search(addr) && addr[0]==0x28 && OneWire::crc8(addr,7)==addr[7]){
  ds.reset();ds.select(addr);ds.write(0x44,1);delay(750);
  ds.reset();ds.select(addr);ds.write(0xBE);
  for(int i=0;i<9;i++)data[i]=ds.read();
  if(ds.crc8(data,8)==data[8]){
   int16_t raw=(data[1]<<8)|data[0];
   Serial.println(raw/16.0,3);
  }
 }
}void loop(){}`;
h=board(p);advance(h,800);eq(h.text,'-6.375\r\n');
// LCD and shared bus.
const display=(b,line)=>textLCD(b.bus.screens.get('v1'),line).trimEnd();
h=board(10);eq(display(h,0),'Arduino Nano');advance(h,1200);eq(display(h,1),'Czas: 1 s');ok(h.bus.screens.get('v1').back);
p=sample(10);p.parts[0].address=63;h=board(p);ok(!h.bus.screens.size);ok([...h.warnings].join().includes('0x3F'));
p.code=`#include <LiquidCrystal_I2C.h>
LiquidCrystal_I2C screen{0x3F,16,2};
byte pattern[] = {B01110, B01010, B01110, 0,0,0,0,0};
void setup(){screen.begin(16,2);screen.backlight();
 screen.createChar(0,pattern);screen.write(byte(0));screen.setCursor(1,1);
 screen.print("ABCDEFGHIJKLMNOPQ");screen.scrollDisplayLeft();delay(100);
 screen.noDisplay();delay(100);screen.display();screen.clear();screen.noBacklight();screen.print("OK");
}void loop(){}`;
h=board(p);eq(h.bus.screens.get('v1').glyphs[0][0],14);eq(h.bus.screens.get('v1').rows[0][0].charCodeAt(0),0);
eq(display(h,1),'ABCDEFGHIJKLMNOP');advance(h,101);eq(display(h,1),'');advance(h,100);eq(display(h,0),'OK');ok(!h.bus.screens.get('v1').back);
h=board(11);eq(display(h,0),'22.5°C  52%');eq(display(h,1),'350lx 1013hPa');
h.project.parts[0].lux=1234;Object.assign(h.project.parts[1],{hum:54,temp:22.6,pressure:987});h.invalidate();advance(h,520);
eq(display(h,0),'22.6°C  54%');eq(display(h,1),'1234lx 987hPa');ok(h.text.includes('22.6 C | 54 % | 1234 lx | 987.0 hPa'));
fail('BH1750 lux;void setup(){}void loop(){}',/BH1750.h/);
fail('#include <Nieznana.h>\nvoid setup(){}void loop(){}',/nie jest obsługiwana/);
fail('void setup(){Wire.begin();}void loop(){}',/Wire.h/);
fail('#include <LiquidCrystal_I2C.h>\nLiquidCrystal_I2C lcd(39,16,2);void setup(){lcd.setCursor(2);}void loop(){}',/argument/);
fail('#include <DallasTemperature.h>\nDallasTemperature czujnik(2);void setup(){} void loop(){}',/OneWire/);
h=board(13);advance(h,760);
eq(display(h,0),'BME 22.5°C  52%');eq(display(h,1),'DS 23.5° 350lx');
eq(h.text,'BME 22.5 C, DS 23.50 C, 52 %, 1013.2 hPa, 350 lx\r\n');
h.project.parts[0].lux=54612;h.project.parts[3].temp=-55;h.invalidate();advance(h,1000);eq(display(h,1),'DS -55.0°54612lx');
console.log(count+' assertions passed');
