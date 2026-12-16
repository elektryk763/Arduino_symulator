# NanoLab — symulator Arduino Nano

## Uruchomienie

Rozpakuj archiwum. Otwórz NanoLab.html w przeglądarce. Symulator działa offline. Opis funkcji i połączeń znajdziesz w Czytaj_mnie.txt.

## Edycja projektu

Otwórz w edytorze cały katalog NanoLab. Zmieniaj pliki w folderze dist. Podczas pracy otwórz dist/index.html w przeglądarce i odśwież stronę po zapisaniu zmian. Ten sam katalog dist możesz umieścić na własnym serwerze WWW.

| Plik w dist | Zawartość |
| --- | --- |
| index.html, style.css | Układ strony i wygląd |
| ui.js | Edytor, monitor portu, obsługa projektów i menu bibliotek |
| circuit.js | Montaż, przewody oraz ustawienia elementów |
| art.js, module-art.js | Rysunki SVG płytki i modułów, wyświetlacz LCD |
| hardware.js | Model Nano, GPIO, ADC, PWM, UART, DHT11 oraz obliczenia obwodu |
| buses.js | Komunikacja I²C i 1-Wire oraz modele bibliotek i urządzeń |
| compiler.js | Analiza i wykonywanie obsługiwanego podzbioru Arduino C++ |
| projects.js | Dane początkowe i przykłady dostępne w menu |

## Testy i generowanie wersji offline

Do poniższych poleceń wystarczy Node.js, bez dodatkowych pakietów. Wykonaj je w katalogu NanoLab.

    node test.cjs
    node build.cjs

Pierwsze polecenie sprawdza działanie symulatora. Drugie tworzy lub zastępuje NanoLab.html, łącząc kod HTML, CSS i JavaScript z folderu dist. Zachowuj edycje w źródłach w tym folderze.

## Przykłady

Folder Przyklady zawiera 14 projektów. W symulatorze wybierz Otwórz i wczytaj plik JSON, żeby odtworzyć połączenia i program. Plik INO zawiera sam szkic. Wariant Stacja_I2C_OneWire łączy BH1750, BME280, DS18B20 i LCD 16×2. Pliki w tym folderze są oddzielnymi kopiami przykładów. Menu symulatora pobiera treść z dist/projects.js.

NanoLab symuluje wybrane funkcje bibliotek. Przed użyciem fizycznej płytki sprawdź połączenia i skompiluj szkic w Arduino IDE z odpowiednimi bibliotekami.
# Arduino_symulator
