const wireColors=['#119769','#344255','#e44a52','#327de0','#db941a','#9858cd'];
const part=(kind,id,x,y,extra={})=>({id,kind,x,y,...({led:{color:'red'},pot:{percent:50},res:{ohms:220},dht:{temp:23,hum:55},bh:{lux:350,address:35},bme:{temp:22.5,hum:52,pressure:1013.2,address:118},lcd:{address:39},ds:{temp:23.5,pullup:0}}[kind]||{}),...extra});
const wire=(a,b,c=0)=>({a,b,color:wireColors[c]});
function circuit(title,code,parts=[],wires=[]){
 return {title,code,board:{x:360,y:356},parts,wires,baud:9600,ending:'none'};
}
function blinkParts(dx=0){return [part('res','r1',294+dx,148),part('led','l1',424+dx,105)]}
function blinkWires(){return [wire('n.D9','r1.1'),wire('r1.2','l1.A'),wire('l1.K','n.GND',1)]}
const examples=[
 {topic:'Wyjście cyfrowe',icon:'led',
 project:circuit('Migająca dioda LED',`const int LED = 9;

void setup() {
  pinMode(LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  digitalWrite(LED, HIGH);
  Serial.println("LED włączona");
  delay(500);

  digitalWrite(LED, LOW);
  Serial.println("LED wyłączona");
  delay(500);
}`,blinkParts(),blinkWires())},
 {topic:'D9 · rezystor 220 Ω',icon:'res',
 project:circuit('Stałe światło LED',`const int LED = 9;

void setup() {
  pinMode(LED, OUTPUT);
  digitalWrite(LED, HIGH);
}

void loop() {

}`,blinkParts(),blinkWires())},
 {topic:'Wejście cyfrowe',icon:'button',
 project:circuit('Przycisk i INPUT_PULLUP',`const int LED = 9;
const int PRZYCISK = 2;

void setup() {
  pinMode(LED, OUTPUT);
  pinMode(PRZYCISK, INPUT_PULLUP);
  Serial.begin(9600);
}

void loop() {
  int stan = digitalRead(PRZYCISK);
  digitalWrite(LED, stan == LOW);
  Serial.print("D2 = ");
  Serial.println(stan);
  delay(50);
}`,[...blinkParts(),part('button','b1',552,115)],[...blinkWires(),wire('b1.1','n.D2',3),wire('b1.2','n.GND',1)])},
 {topic:'Przetwornik ADC',icon:'pot',
 project:{...circuit('Pomiar napięcia ADC',`const int WEJSCIE = A0;

void setup() {
  Serial.begin(9600);
}

void loop() {
  int adc = analogRead(WEJSCIE);
  float napiecie = adc * 5.0 / 1023;

  Serial.print("ADC = ");
  Serial.print(adc);
  Serial.print("   U = ");
  Serial.print(napiecie, 2);
  Serial.println(" V");
  delay(250);
}`,[part('pot','p1',360,371,{flip:true})],[wire('n.5V','p1.VCC',2),wire('n.A0','p1.SIG',0),wire('n.GND2','p1.GND',1)]),board:{x:360,y:145}}},
 {topic:'ADC i PWM',icon:'pot',
 project:{...circuit('Regulacja jasności LED',`const int LED = 9;

void setup() {
  pinMode(LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int adc = analogRead(A0);
  int pwm = map(adc, 0, 1023, 0, 255);
  analogWrite(LED, pwm);
  Serial.println(pwm);
  delay(50);
}`,[part('res','r1',294,64),part('led','l1',424,21),part('pot','p1',360,467,{flip:true})],[...blinkWires(),wire('n.5V','p1.VCC',2),wire('n.A0','p1.SIG'),wire('n.GND2','p1.GND',1)]),board:{x:360,y:231}}},
 {topic:'Temperatura i wilgotność',icon:'dht',
 project:circuit('Czujnik DHT11',`#include <DHT.h>
#define DHTPIN 2
#define DHTTYPE DHT11
DHT dht(DHTPIN, DHTTYPE);

void setup() {
  Serial.begin(9600);
  dht.begin();
}

void loop() {
  float t = dht.readTemperature();
  float h = dht.readHumidity();
  if (isnan(t) || isnan(h)) {
    Serial.println("Błąd pomiaru");
  } else {
    Serial.print(t, 0);
    Serial.print(" °C   ");
    Serial.print(h, 0);
    Serial.println(" %");
  }
  delay(2000);
}`,[part('dht','h1',416,102)],[wire('h1.VCC','n.5V',2),wire('h1.DATA','n.D2'),wire('h1.GND','n.GND',1)])},
 {topic:'Komunikacja dwukierunkowa',icon:'uart',
 project:circuit('Sterowanie LED przez UART',`const int LED = 9;

void setup() {
  Serial.begin(9600);
  pinMode(LED, OUTPUT);
  Serial.println("Wyślij 1 lub 0");
}

void loop() {
  if (Serial.available() > 0) {
    char znak = Serial.read();
    if (znak == '1') {
      digitalWrite(LED, HIGH);
      Serial.println("LED włączona");
    } else if (znak == '0') {
      digitalWrite(LED, LOW);
      Serial.println("LED wyłączona");
    } else {
      Serial.println("Nieznany znak");
    }
  }
}`,blinkParts(),blinkWires())}
];
const emptyProject=()=>({...circuit('Nowy projekt',`void setup() {

}

void loop() {

}`),board:{x:360,y:300}});
function modules(title,code,parts){
 const wires=parts.flatMap(p=>['SDA','SCL','VCC','GND'].map((pin,i)=>wire(['n.A4','n.A5','n.5V','n.GND2'][i],p.id+'.'+pin,[0,3,2,1][i])));
 return {...circuit(title,code,parts,wires),board:{x:360,y:145}};
}
const allModules=()=>[part('bh','u1',117,396),part('bme','m1',288,396),part('lcd','v1',558,409)];
examples.push(
 {topic:'I²C · natężenie oświetlenia · 0x23',icon:'bh',project:modules('Światłomierz BH1750',`#include <Wire.h>
#include <BH1750.h>

BH1750 lightMeter;

void setup() {
  Serial.begin(9600);
  Wire.begin();
  lightMeter.begin();
}

void loop() {
  float lux = lightMeter.readLightLevel();
  Serial.print(lux, 1);
  Serial.println(" lx");
  delay(500);
}`,[part('bh','u1',417,387)])},
 {topic:'I²C · temperatura, wilgotność i ciśnienie · 0x76',icon:'bme',project:modules('Czujnik BME280',`#include <Wire.h>
#include <Adafruit_Sensor.h>
#include <Adafruit_BME280.h>

Adafruit_BME280 bme;

void setup() {
  Serial.begin(9600);
  Wire.begin();
  if (!bme.begin(0x76)) {
    Serial.println("Brak BME280");
  }
}

void loop() {
  Serial.print(bme.readTemperature(), 1);
  Serial.print(" C   ");
  Serial.print(bme.readHumidity(), 1);
  Serial.print(" %   ");
  Serial.print(bme.readPressure() / 100.0, 1);
  Serial.println(" hPa");
  delay(1000);
}`,[part('bme','m1',417,387)])},
 {topic:'1-Wire · D2 · rezystor 4,7 kΩ',icon:'ds',project:circuit('Termometr DS18B20',`#include <OneWire.h>
#include <DallasTemperature.h>
#define ONE_WIRE_BUS 2

OneWire oneWire(ONE_WIRE_BUS);
DallasTemperature sensors(&oneWire);

void setup() {
  Serial.begin(9600);
  sensors.begin();
}

void loop() {
  sensors.requestTemperatures();
  float t = sensors.getTempCByIndex(0);
  if (t == DEVICE_DISCONNECTED_C) {
    Serial.println("Brak DS18B20");
  } else {
    Serial.print(t, 2);
    Serial.println(" C");
  }
  delay(250);
}`,[part('ds','s1',400,97),part('res','r1',553,163,{ohms:4700})],[wire('s1.GND','n.GND',1),wire('s1.DQ','n.D2'),wire('s1.DQ','r1.1'),wire('r1.2','s1.VDD',2),wire('r1.2','n.5V',2)])},
 {topic:'I²C · LCD 16×2 z konwerterem PCF8574 · 0x27',icon:'lcd',project:modules('Wyświetlacz LCD 16×2',`#include <Wire.h>
#include <LiquidCrystal_I2C.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);

void setup() {
  lcd.init();
  lcd.backlight();
  lcd.setCursor(0, 0);
  lcd.print("Arduino Nano");
}

void loop() {
  lcd.setCursor(0, 1);
  lcd.print("Czas: ");
  lcd.print(millis() / 1000);
  lcd.print(" s ");
  delay(200);
}`,[part('lcd','v1',396,396)])},
 {topic:'Wspólna magistrala I²C · BH1750, BME280 i LCD',icon:'lcd',project:modules('Stacja pomiarowa',`#include <Wire.h>
#include <BH1750.h>
#include <Adafruit_Sensor.h>
#include <Adafruit_BME280.h>
#include <LiquidCrystal_I2C.h>

BH1750 light;
Adafruit_BME280 bme;
LiquidCrystal_I2C lcd(0x27, 16, 2);

void setup() {
  Wire.begin();
  Serial.begin(9600);
  light.begin();
  bme.begin(0x76);
  lcd.init();
  lcd.backlight();
}

void loop() {
  float t = bme.readTemperature();
  float h = bme.readHumidity();
  float p = bme.readPressure() / 100.0;
  float lux = light.readLightLevel();

  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print(t, 1);
  lcd.write(223);
  lcd.print("C  ");
  lcd.print(h, 0);
  lcd.print("%");
  lcd.setCursor(0, 1);
  lcd.print(lux, 0);
  lcd.print("lx ");
  lcd.print(p, 0);
  lcd.print("hPa");

  Serial.print(t, 1);
  Serial.print(" C | ");
  Serial.print(h, 0);
  Serial.print(" % | ");
  Serial.print(lux, 0);
  Serial.print(" lx | ");
  Serial.print(p, 1);
  Serial.println(" hPa");
  delay(500);
}`,allModules())},
 {topic:'Wire.h · adresy urządzeń na liniach A4 i A5',icon:'uart',project:modules('Skaner I²C',`#include <Wire.h>

void setup() {
  Serial.begin(9600);
  Wire.begin();
}

void loop() {
  Serial.println("Skanowanie I2C");
  int liczba = 0;
  for (byte adres = 1; adres < 127; adres++) {
    Wire.beginTransmission(adres);
    byte wynik = Wire.endTransmission();
    if (wynik == 0) {
      Serial.print("0x");
      Serial.println(adres, HEX);
      liczba++;
    }
  }
  Serial.print("Liczba urzadzen: ");
  Serial.println(liczba);
  delay(2000);
}`,allModules())}
);
const combinedStation=modules('Stacja z dwoma termometrami',`#include <Wire.h>
#include <BH1750.h>
#include <Adafruit_Sensor.h>
#include <Adafruit_BME280.h>
#include <LiquidCrystal_I2C.h>
#include <OneWire.h>
#include <DallasTemperature.h>

BH1750 light;
Adafruit_BME280 bme;
LiquidCrystal_I2C lcd(0x27, 16, 2);
OneWire oneWire(2);
DallasTemperature ds(&oneWire);

void setup() {
  Serial.begin(9600);
  Wire.begin();
  light.begin();
  bme.begin(0x76);
  ds.begin();
  lcd.init();
  lcd.backlight();
}

void loop() {
  ds.requestTemperatures();
  float t1 = bme.readTemperature();
  float t2 = ds.getTempCByIndex(0);
  float h = bme.readHumidity();
  float p = bme.readPressure() / 100.0;
  float lux = light.readLightLevel();

  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("BME ");
  lcd.print(t1, 1);
  lcd.write(223);
  lcd.print("C");
  lcd.setCursor(12, 0);
  lcd.print(h, 0);
  lcd.print("%");
  lcd.setCursor(0, 1);
  lcd.print("DS ");
  if (t2 == DEVICE_DISCONNECTED_C) {
    lcd.print("--");
  } else {
    lcd.print(t2, 1);
    lcd.write(223);
  }
  lcd.setCursor(9, 1);
  lcd.print(lux, 0);
  lcd.print("lx");

  Serial.print("BME ");
  Serial.print(t1, 1);
  Serial.print(" C, DS ");
  Serial.print(t2, 2);
  Serial.print(" C, ");
  Serial.print(h, 0);
  Serial.print(" %, ");
  Serial.print(p, 1);
  Serial.print(" hPa, ");
  Serial.print(lux, 0);
  Serial.println(" lx");
  delay(250);
}`,allModules());
combinedStation.parts.push(part('ds','s1',400,-100,{pullup:1}));
combinedStation.wires.push(wire('s1.GND','n.GND',1),wire('s1.DQ','n.D2'),wire('s1.VDD','n.5V',2));
examples.push({topic:'I²C i 1-Wire · BH1750, BME280, LCD i DS18B20 z podciąganiem',icon:'ds',project:combinedStation});
