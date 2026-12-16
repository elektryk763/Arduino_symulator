#include <DHT.h>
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
}
