const int LED = 9;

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
}
