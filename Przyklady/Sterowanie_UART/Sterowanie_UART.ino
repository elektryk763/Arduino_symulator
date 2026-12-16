const int LED = 9;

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
}
