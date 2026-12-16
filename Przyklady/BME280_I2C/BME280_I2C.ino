#include <Wire.h>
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
}
