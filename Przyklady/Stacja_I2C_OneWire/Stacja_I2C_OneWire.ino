#include <Wire.h>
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
}
