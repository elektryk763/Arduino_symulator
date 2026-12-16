const int LED = 9;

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
}
