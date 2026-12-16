const int LED = 9;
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
}
