const int WEJSCIE = A0;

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
}
