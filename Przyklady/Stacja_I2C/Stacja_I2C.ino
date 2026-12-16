#include <Wire.h>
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
}
