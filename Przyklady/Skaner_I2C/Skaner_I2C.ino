#include <Wire.h>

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
}
