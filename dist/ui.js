const code=$('code'),output=$('out'),term=$('term'),log=$('log'),dialog=$('dialog');
$('resources').innerHTML=defs;
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
let toastTimer,saveTimer,errLine=0,lastFrame=0,frameId,partial=null;
function notifyUser(msg){let t=$('toast');t.hidden=false;t.textContent=msg;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,3400)}
function modal(title,html){
 $('modalTitle').textContent=title;$('modalBody').innerHTML=html;if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
}
$('close').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog&&(!dialog.contains(document.elementFromPoint(e.clientX,e.clientY))||e.clientX<dialog.getBoundingClientRect().left||e.clientY<dialog.getBoundingClientRect().top||e.clientX>dialog.getBoundingClientRect().right||e.clientY>dialog.getBoundingClientRect().bottom))dialog.close()};
function confirmBox(title,description,fn,label='Kontynuuj'){
 modal(title,'<p>'+escapeHTML(description)+'</p><div class="actions"><button id="cancel">Anuluj</button><button class="primary" id="confirm">'+label+'</button></div>');
 $('cancel').onclick=()=>dialog.close();$('confirm').onclick=()=>{dialog.close();fn()};
}
const localKey='nanolab-studio-v2';
let lastSaved=null,pendingSave=false;
function saveLocal(){
 clearTimeout(saveTimer);
 if(!pendingSave||!project)return;
 try{
  lastSaved={project:{...clone(project),...snapshot()},exampleId,dirty};
  localStorage.setItem(localKey,JSON.stringify(lastSaved));
  pendingSave=false;
  $('recent').hidden=false;
 }catch{$('saveNote').textContent='Zapis lokalny wyłączony. Pobierz projekt jako plik.'}
}
function persist(){pendingSave=true;clearTimeout(saveTimer);saveTimer=setTimeout(saveLocal,350)}
function markChanged(){dirty=true;persist()}
function highlight(){
 const tokens=/\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|#\w+|\b(?:0x[\da-fA-F]+|\d+\.?\d*)\b|\b[A-Za-z_]\w*\b/g;
 let out='',src=code.value,from=0,m;
 while((m=tokens.exec(src))){
  let s=m[0],cls='';
  if(s[0]==='/')cls='comment';
  else if(/^[\x22']/.test(s))cls='str';
  else if(/^(?:#|(?:if|for|else|while|return|break|continue|const|int|bool|long|unsigned|char|void|String|boolean|byte|float|double|DHT|BH1750|Adafruit_BME280|BME280I2C|BME280|DS18B20|OneWire|DallasTemperature|LiquidCrystal_I2C|LCD_I2C|DeviceAddress|auto)$)/.test(s))cls='kw';
  else if(/^\d|^(?:true|false|HIGH|LOW|INPUT|OUTPUT|INPUT_PULLUP|LED_BUILTIN|A\d|DHT11)$/.test(s))cls='cnst';
  else if(s==='Serial'||s==='Wire'||/^\s*\(/.test(src.slice(tokens.lastIndex,tokens.lastIndex+10)))cls='func';
  else if(/^[A-Z_]{2,}$/.test(s))cls='var';
  out+=escapeHTML(src.slice(from,m.index))+(cls?'<span class="'+cls+'">'+escapeHTML(s)+'</span>':escapeHTML(s));from=tokens.lastIndex;
 }
 $('syntax').innerHTML=out+escapeHTML(src.slice(from))+'\n';
 $('nums').textContent=Array.from({length:src.split('\n').length},(_,i)=>i+1).join('\n');
 syncCode();
}
function syncCode(){
 let before=code.value.slice(0,code.selectionStart),ln=before.split('\n').length,col=before.length-before.lastIndexOf('\n');
 $('pos').textContent='Wiersz '+ln+', kol. '+col;
 const lh=parseFloat(getComputedStyle(code).lineHeight),top=code.scrollTop;
 $('syntax').style.transform='translate('+(-code.scrollLeft)+'px,'+(-top)+'px)';
 $('nums').style.transform='translateY('+(-top)+'px)';
 $('activeLine').style.transform='translateY('+(((errLine||ln)-1)*lh-top)+'px)';
 $('activeLine').classList.toggle('err',!!errLine);
}
function gotoLine(n){
 let pos=code.value.split('\n').slice(0,n-1).join('\n').length+(n===1?0:1);
 code.focus();code.setSelectionRange(pos,pos);code.scrollTop=Math.max(0,(n-4)*parseFloat(getComputedStyle(code).lineHeight));syncCode();
}
function checkState(type,label){$('checkState').className='plain '+type;$('checkState').innerHTML=icon(type==='bad'?'warn':type==='idle'?'code':'circleOk',16)+label}
function edit(){
 if(playing)stopProgram();project.code=code.value;errLine=0;highlight();checkState('idle','Szkic zmieniony');log.textContent='Szkic został zmieniony. Kliknij „Kompiluj”, aby go sprawdzić.';markChanged();
}
code.oninput=edit;code.onscroll=syncCode;code.onclick=syncCode;code.onkeyup=syncCode;code.onselect=syncCode;
document.addEventListener('selectionchange',()=>{if(document.activeElement===code)syncCode()});
code.onkeydown=e=>{
 let s=code.selectionStart,first=code.value.slice(0,s).split('\n').at(-1);
 if(e.key==='Tab'||(e.key==='Enter'&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey)){
  e.preventDefault();
  let tab=first.match(/^\s*/)[0],next=e.key==='Tab'?'  ':'\n'+tab+(first.trim().endsWith('{')?'  ':'');
  let extra=e.key==='Enter'&&first.trim().endsWith('{')&&code.value[s]==='}'?'\n'+tab:'';
  if(!document.execCommand('insertText',false,next+extra)){code.setRangeText(next+extra,code.selectionStart,code.selectionEnd,'end');edit()}
  if(extra)code.setSelectionRange(s+next.length,s+next.length);
 }
};
$('format').onclick=()=>{
 let n=0;
 code.value=code.value.split('\n').map(l=>{
  let t=l.trim(),src=t.replace(/"[^"]*"|\/\/.*/g,'');let text='  '.repeat(clamp(n-(src.startsWith('}')?1:0),0,24))+t;
  n+=(src.match(/{/g)||[]).length-(src.match(/}/g)||[]).length;return t?text:'';
 }).join('\n');edit();
};
function tab(serial){
 const pins=serial==='pins';
 $('serialTab').classList.toggle('selected',serial===true);$('logTab').classList.toggle('selected',serial===false);
 $('pinTab').classList.toggle('selected',pins);
 term.hidden=$('send').hidden=serial!==true;log.hidden=serial!==false;
 $('pinPanel').hidden=!pins;$('erase').hidden=pins;
 if(pins)renderPins();
 if(serial===true)term.scrollTop=term.scrollHeight;
}
$('serialTab').onclick=()=>tab(true);$('logTab').onclick=$('checkState').onclick=()=>tab(false);
$('pinTab').onclick=()=>tab('pins');
function renderPins(){
 if(!hw)return;
 let html='',c=hw.circuit,rows=[];
 for(let i=0;i<22;i++){
  const k=pinKey(i),label=PINNAME(i),serial=!!hw.baud&&i<2;
  const connected=project.wires.some(w=>w.a===k||w.b===k);
  const used=hw.used.has(i)||hw.samples[i]!=null||serial||connected;
  const v=c.vol(k),floating=c.free(k),pwm=hw.pwm[i];
  const i2c=hw.bus.wire.enabled&&(i===18||i===19);
  const mode=!playing?(i>19?'ADC':'—'):serial?(i===0?'RX':'TX'):i2c?(i===18?'SDA':'SCL'):i>19?'ADC':pwm!=null?'PWM':['INPUT','OUTPUT','PULLUP'][hw.modes[i]];
  const state=!playing?'—':serial?'UART':i2c?'I²C':pwm!=null?Math.round(pwm/255*100)+'%':floating?'Hi-Z':i>19?'—':v>=2.5?'HIGH':'LOW';
  const voltage=playing&&!serial&&!floating?localNumber(v,2)+' V':'—';
  const adc=playing&&hw.samples[i]!=null?hw.samples[i].code:'—';
  rows.push({used,row:'<tr class="'+(used?'used':'')+'"><td>'+label+'</td><td>'+mode+'</td><td class="'+(state==='HIGH'?'high':state==='LOW'?'low':'')+'">'+state+'</td><td>'+voltage+'</td><td>'+adc+'</td></tr>'});
 }
 const msg=playing?'Hi-Z oznacza nieustalony stan. Kolumna ADC pokazuje ostatni odczyt analogRead().':'Uruchom symulację, aby zobaczyć napięcia i stany pinów.';
 if($('pinStatus').textContent!==msg)$('pinStatus').textContent=msg;
 html=rows.sort((a,b)=>Number(b.used)-Number(a.used)).map(r=>r.row).join('');
 if($('pinRows').dataset.previous!==html){$('pinRows').innerHTML=html;$('pinRows').dataset.previous=html}
}
function clearSerial(){output.replaceChildren();partial=null;$('empty').hidden=false}
$('erase').onclick=()=>{if(!term.hidden)clearSerial();else log.replaceChildren()};
function reportError(err,run=false){
 let line=err.line||1;errLine=line;
 let message=err.line?err.message:'Zbyt złożona lub nieobsługiwana konstrukcja. Sprawdź nawiasy i składnię.';
 log.innerHTML='<p class="bad"><strong>'+(run?'Błąd działania programu':'Błąd kompilacji')+'</strong></p><button id="errorLink">Wiersz '+line+' · '+escapeHTML(message)+'</button>';
 $('errorLink').onclick=()=>gotoLine(line);checkState('bad','Błąd w wierszu '+line);tab(false);gotoLine(line);
}
function checkProgram(show=true){
 errLine=0;syncCode();
 try{
  const program=NanoCompiler.compile(code.value);
  checkState('good','Kompilacja poprawna');
  log.innerHTML='<p class="good"><strong>Szkic skompilowany poprawnie.</strong></p><p>Arduino Nano · ATmega328P · 16 MHz · 5 V</p>Symulator sprawdził składnię i przygotował program do wykonania. Obsługuje podzbiór Arduino C++ opisany w Pomocy.';
  if(program.headers.length)log.innerHTML+='<p class="libResult">Rozpoznane nagłówki<br><code>'+program.headers.map(escapeHTML).join(' · ')+'</code></p>';
  if(show)tab(false);return program;
 }catch(e){reportError(e);return null}
}
function append(data,rx=false){
 if(!data)return;
 const auto=term.scrollHeight-term.scrollTop-term.clientHeight<35||!output.childNodes.length;
 $('empty').hidden=true;
 if(rx)partial=null;
 let lines=data.replaceAll('\r','').split('\n');
 for(let i=0;i<lines.length;i++){
  if(i)partial=null;
  if(!lines[i]&&i===lines.length-1)continue;
  if(!partial){
   let row=document.createElement('div');
   row.innerHTML='<span>'+clock(hw.time)+'</span><b class="'+(rx?'rx':'')+'">'+(rx?'RX':'TX')+'</b><div></div>';output.appendChild(row);partial=row.lastElementChild;
  }
  partial.append(document.createTextNode(lines[i]));
  if(partial.textContent.length>=1024)partial=null;
 }
 if(rx)partial=null;
 while(output.childElementCount>300)output.firstElementChild.remove();
 if(auto)term.scrollTop=term.scrollHeight;
}
let txQueue='';
function sendQueue(){if(txQueue){append(txQueue);txQueue=''}}
function simulationControls(){
 const btn=$('run');btn.innerHTML=icon(playing?'stop':'play')+(playing?'Zatrzymaj':'Uruchom');btn.classList.toggle('running',playing);
 $('simstate').className=playing?(paused?'paused':'live'):'';
 $('state').textContent=playing?(paused?'Wstrzymano':'W toku'):'Zatrzymano';
 $('pause').hidden=!playing;$('pause').innerHTML=icon(paused?'play':'pause');
 $('empty').textContent=playing?'Oczekiwanie na dane z Arduino…':'Uruchom symulację, aby zobaczyć dane.';
}
function stopProgram(){
 cancelAnimationFrame(frameId);playing=paused=false;txQueue='';hw=new Nano(project,t=>txQueue+=t);
 simulationControls();refresh();
}
function tick(t){
 if(!playing||paused)return;
 if(t-lastFrame>=14){
  try{hw.advance(Math.min(120,t-lastFrame));sendQueue();refresh()}catch(e){stopProgram();reportError(e,true);return}
  lastFrame=t;
 }
 frameId=requestAnimationFrame(tick);
}
function runProgram(){
 if(playing)stopProgram();
 let program=checkProgram(false);if(!program)return;
 cancelPin();clearSerial();if($('pinPanel').hidden)tab(true);
 hw=new Nano(project,t=>{if(txQueue.length<8192)txQueue+=t});playing=true;paused=false;
 try{hw.start(program);sendQueue()}catch(e){stopProgram();reportError(e,true);return}
 simulationControls();refresh();lastFrame=performance.now();frameId=requestAnimationFrame(tick);
}
$('run').onclick=()=>playing?stopProgram():runProgram();
$('pause').onclick=()=>{paused=!paused;simulationControls();cancelAnimationFrame(frameId);if(!paused){lastFrame=performance.now();frameId=requestAnimationFrame(tick)}};
$('check').onclick=()=>checkProgram();
const speeds=[300,1200,2400,4800,9600,14400,19200,28800,38400,57600,74880,115200,230400,250000,500000,1000000,2000000];
$('baud').innerHTML=speeds.map(v=>'<option value="'+v+'">'+v+' baud</option>').join('');
$('baud').onchange=()=>{hw.baudUI=project.baud=+$('baud').value;persist();refresh()};
$('ending').onchange=()=>{project.ending=$('ending').value;persist()};
$('send').onsubmit=e=>{
 e.preventDefault();
 if(!playing||paused){notifyUser(paused?'Wznów symulację.':'Najpierw uruchom symulację.');return}
 let text=$('input').value;let data=text+({none:'',lf:'\n',cr:'\r',both:'\r\n'})[project.ending];
 if(!data){notifyUser('Wpisz wiadomość do wysłania.');return}
 let err=hw.receive(data);if(err){notifyUser(err);return}
 append(text||'↵',true);$('input').value='';$('input').focus();
};
function loadProject(p,id=null,modified=false){
 saveLocal();
 if(playing)stopProgram();
 document.querySelector('.panel.full')?.classList.remove('full');
 closeInspector();hideTip();project=clone(p);exampleId=id;dirty=modified;historyBack=[];historyNext=[];picking=null;
 $('title').textContent=project.title;code.value=project.code;code.setSelectionRange(0,0);code.scrollTop=code.scrollLeft=0;
 $('baud').value=project.baud;$('ending').value=project.ending;$('input').value='';
 syncHistory();highlight();tab(true);clearSerial();checkProgram(false);
 hw=new Nano(project,t=>txQueue+=t);setGroup(project.parts.some(p=>moduleTabKind(p.kind)));home();draw();simulationControls();
 if(modified&&(project.parts.some(p=>p.x<40||p.x>680||p.y<20||p.y>475)||Math.abs(project.board.x-360)>60||project.board.y<130||project.board.y>383))fit();
 if(modified)persist();
}
function requestChange(exec){
 if(dirty)confirmBox('Zastąpić bieżący projekt?','Niezapisane zmiany zostaną utracone. Projekt możesz wcześniej pobrać z menu obok nazwy.',exec,'Zastąp');
 else exec();
}
function loadExample(i){requestChange(()=>loadProject(examples[i].project,i))}
$('examples').onclick=()=>{
 modal('Przykłady',examples.map(({topic,icon:pic,project:p},i)=>'<button data-example="'+i+'" class="example '+(exampleId===i?'chosen':'')+'">'+thumbnail(pic)+'<span>'+p.title+'<small>'+topic+'</small></span></button>').join(''));
 dialog.querySelectorAll('[data-example]').forEach(b=>b.onclick=()=>{dialog.close();loadExample(+b.dataset.example)});
};
const libraryChoices=[
 ['BH1750','I²C · natężenie oświetlenia',['Wire.h','BH1750.h'],7],
 ['BME280','I²C · biblioteka Adafruit',['Wire.h','Adafruit_Sensor.h','Adafruit_BME280.h'],8],
 ['DS18B20','1-Wire · DallasTemperature',['OneWire.h','DallasTemperature.h'],9],
 ['LCD 16×2','I²C · konwerter PCF8574',['Wire.h','LiquidCrystal_I2C.h'],10],
 ['DHT11','Temperatura i wilgotność',['DHT.h'],5],
 ['Wire','Magistrala I²C',['Wire.h'],12]
];
function presentHeaders(){
 return new Set([...code.value.matchAll(/^\s*#\s*include\s*[<"]([^>"]+)[>"]/gm)].map(x=>x[1].trim()));
}
$('libraries').onclick=()=>{
 const present=presentHeaders();
 modal('Biblioteki','<p>Wpisz <code>#include</code> w edytorze lub dodaj nagłówki przyciskiem. Każdy przykład zawiera gotowy układ i szkic.</p>'+libraryChoices.map(([name,desc,files,ex],i)=>{
  let seen=files.every(f=>present.has(f));
  return '<section class="libraryCard"><div><strong>'+name+'</strong><span>'+desc+'</span><code>'+files.join(' · ')+'</code></div><div><button class="primary" data-include="'+i+'" '+(seen?'disabled':'')+' aria-label="'+name+' · dodaj nagłówki">'+(seen?'Dodano':'+ #include')+'</button><button class="plain" data-demo="'+ex+'" aria-label="'+name+' · przykład">Przykład</button></div></section>';
 }).join('')+'<small>Symulator działa lokalnie i obsługuje wybrane funkcje tych bibliotek. Nie pobiera dodatkowych plików z internetu.</small>');
 for(const b of dialog.querySelectorAll('[data-include]'))b.onclick=()=>{
  const files=libraryChoices[+b.dataset.include][2].filter(f=>!present.has(f));
  const added=files.map(f=>'#include <'+f+'>').join('\n')+'\n'+(present.size?'':'\n');
  dialog.close();code.focus();code.setSelectionRange(0,0);
  if(!document.execCommand('insertText',false,added)){code.setRangeText(added,0,0,'end');edit()}
  code.scrollTop=0;syncCode();notifyUser('Dodano '+files.join(', '));
 };
 for(const b of dialog.querySelectorAll('[data-demo]'))b.onclick=()=>{dialog.close();loadExample(+b.dataset.demo)};
};
$('help').onclick=()=>modal('Jak korzystać z NanoLab?',`
 <p>Wybierz elementy, połącz piny i wpisz własny kod. <b>Kompiluj</b> sprawdza szkic. <b>Uruchom</b> włącza zasilanie i wykonuje program. Pauza przy zegarze wstrzymuje symulację. Zmiana kodu zatrzymuje program.</p>
 <p>Zakładka <b>Piny</b> pokazuje tryb, poziom logiczny, napięcie i ostatnie odczyty ADC. Przy PWM podaje wypełnienie i napięcie średnie. W menu obok nazwy projektu znajdziesz opcjonalne <b>Przykłady</b>.</p>
 <h3>Budowanie obwodu</h3>
 <p>Przeciągnij element z dolnej listy. Połącz piny dwoma kliknięciami albo przeciągnij przewód między nimi. Możesz dołączyć kilka przewodów do tego samego pinu. Esc anuluje łączenie. Kliknij przewód, aby zmienić kolor lub go usunąć. Kliknij element, aby zmienić parametry. Przytrzymaj środek przycisku, aby zewrzeć styki.</p>
 <p>Przesuwaj obiekty za obudowę, a cały widok za tło. Kółko myszy zmienia skalę. Przycisk dopasowania obok powiększenia przywraca widok całego projektu. Najedź na pin, aby poznać jego nazwę i napięcie.</p>
 <h3>Arduino Nano</h3>
 <p>Pin cyfrowy zapisuj jako liczbę, np. <code>9</code>. D0 (RX) i D1 (TX) obsługują UART. Wbudowana dioda L jest na D13. A0–A5 mogą też działać jako GPIO. A6 i A7 są wejściami ADC. Dla AREF, VIN i RST nie modelujemy połączeń. Symulowane zasilanie włącza się z programem.</p>
 <p>Czerwona LED ma w modelu spadek 2 V. Połącz D9 z rezystorem 220 Ω, jego drugi koniec z A, a K z GND. Przy 5 V otrzymasz około 13,6 mA. Brak ograniczenia prądu lub przekroczenie 20 mA wywoła ostrzeżenie i dioda zostanie wygaszona. Model nie odwzorowuje uszkodzeń ani temperatury układu.</p>
 <h3>Odczyt i sterowanie</h3>
 <p><code>pinMode</code>, <code>digitalRead</code>, <code>digitalWrite</code>, <code>analogRead</code>, <code>analogWrite</code>, <code>delay</code>, <code>delayMicroseconds</code>, <code>millis</code> i <code>micros</code>. ADC ma zakres 0–1023 dla 0–5 V. PWM na D3, D5, D6, D9, D10, D11 steruje średnią jasnością. Wejście bez ustalonego poziomu zwraca przykładowe zmienne odczyty.</p>
 <h3>I²C, 1-Wire i DHT11</h3>
 <p>Przełącz paletę elementów na <b>I²C, 1-Wire i DHT11</b>. Kliknięcie modułu otwiera ustawienia. W oknie <b>Biblioteki</b> możesz dodać dyrektywy <code>#include</code> lub wczytać działający przykład.</p>
 <p><b>DHT11</b> używa własnego protokołu na jednej linii danych. Podłącz pin S do GPIO, np. D2. Moduł ma wbudowane podciąganie. Użyj <code>#include &lt;DHT.h&gt;</code>, <code>DHT dht(2, DHT11);</code>, <code>dht.begin()</code>, <code>dht.readTemperature()</code> i <code>dht.readHumidity()</code>. Suwaki w oknie modułu zmieniają warunki.</p>
 <p>Na Nano linie SDA i SCL są na A4 i A5. Moduły mogą współdzielić obie linie, jeśli mają różne adresy. Model zakłada płytki z podciąganiem I²C i dopasowaniem poziomów. Jego ustawienia zasilania dotyczą modułów w symulatorze. Dla fizycznej płytki sprawdź jej dokumentację.</p>
 <p><b>BH1750</b> ma adres 0x23 lub 0x5C. Po <code>Wire.begin()</code> i <code>lightMeter.begin()</code> funkcja <code>readLightLevel()</code> zwraca luksy.</p>
 <p><b>BME280</b> domyślnie ma w symulatorze adres 0x76. Użyj <code>bme.begin(0x76)</code>. Wariant <code>Adafruit_BME280</code> bez argumentu wybiera 0x77. Dostępne są <code>readTemperature()</code>, <code>readHumidity()</code>, <code>readPressure()</code> w Pa i <code>readAltitude(1013.25)</code> w metrach. Panel pokazuje hPa, więc 1 hPa odpowiada 100 Pa.</p>
 <p><b>LCD 16×2</b> ma konwerter PCF8574 lub PCF8574A. Adres początkowy to 0x27. Użyj <code>LiquidCrystal_I2C lcd(0x27, 16, 2);</code> oraz <code>lcd.init(); lcd.backlight();</code>. Metoda <code>lcd.setCursor(0, 1)</code> wybiera początek drugiego wiersza. Dostępne są m.in. print, write, clear, home, display i przewijanie. Możesz zdefiniować 8 znaków 5×8 metodą <code>lcd.createChar(n, wzor)</code>, gdzie wzor to tablica 8 bajtów. Wstaw znak przez <code>lcd.write(byte(n))</code>. Symulator upraszcza zestaw znaków, taktowanie i komunikację z konwerterem.</p>
 <p><b>DS18B20</b> korzysta z osobnej linii DQ na wybranym GPIO. Połącz VDD z zasilaniem, GND z masą i DQ z VDD przez 4,7 kΩ lub wybierz w ustawieniach wariant z wbudowanym rezystorem. Kilka czujników może współdzielić tę linię. Indeksy odpowiadają kolejności dodania. Po <code>requestTemperatures()</code> odczytaj <code>getTempCByIndex(0)</code>. Przy 12 bitach przeliczenie trwa 750 ms. Model wymaga osobnego zasilania.</p>
 <p>Po zmianie adresu urządzenia popraw kod i uruchom symulację ponownie. Skaner I²C jest dostępny w przykładach. Obsługa Wire obejmuje wykrywanie adresów, prosty odczyt BH1750 i identyfikatora BME280. Ustawienia próbkowania czujników są uproszczone.</p>
 <h3>Monitor portu</h3>
 <p>TX oznacza dane z Nano, RX dane do Nano. Wybierz prędkość zgodną z <code>Serial.begin(9600)</code>. Wysyłaj klawiszem Enter. Dostępne są <code>print</code>, <code>println</code>, <code>write</code>, <code>available</code>, <code>read</code>, <code>peek</code>, <code>parseInt</code>, <code>parseFloat</code>, <code>readString</code>, <code>readStringUntil</code> i <code>setTimeout</code>. Bufor RX ma 64 bajty. Monitor przechowuje 300 ostatnich wierszy.</p>
 <h3>Zakres kompilatora</h3>
 <p>Program jest analizowany i wykonywany lokalnie. Obsługujemy podstawowe zmienne liczbowe, char, bool, String, stałe, operatory, if/else, for, while, funkcje, map, constrain i proste obliczenia. Dostępne są jednowymiarowe tablice liczbowe do 256 pozycji i odwołania do obiektów Wire oraz OneWire. Obsługa bibliotek jest ograniczona do funkcji modelowanych w NanoLab. Brak pełnych wskaźników, przerwań i pełnej kontroli typów C++. Czasy i transmisja UART są przybliżone. Przed wgraniem na sprzęt skompiluj plik .ino w Arduino IDE.</p>
 <h3>Zapis i skróty</h3>
 <p>Kliknij nazwę projektu, aby pobrać układ z kodem (.json) lub sam program (.ino). Po otwarciu widzisz pusty projekt. Aby wrócić do ostatnio edytowanego układu, wybierz „Wznów ostatni projekt” w menu obok nazwy. Zapis lokalny zależy od ustawień przeglądarki. Na wspólnym komputerze zapisz projekt do pliku.</p>
 <p>Ctrl + Enter kompiluje. Ctrl + Shift + Enter uruchamia i zatrzymuje. Klawisz Esc zamyka okno lub powiększony panel.</p>`);
function download(name,data,type='text/plain'){
 const link=document.createElement('a'),url=URL.createObjectURL(new Blob([data],{type:type+';charset=utf-8'}));
 link.href=url;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function filename(){return project.title.replaceAll('ł','l').replaceAll('Ł','L').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9_]+/g,'_').slice(0,55)||'NanoLab'}
$('save').onclick=()=>{download(filename()+'.json',JSON.stringify({...project,...snapshot()},null,2),'application/json');dirty=false;persist()};
$('ino').onclick=()=>download(filename()+'.ino',project.code);
$('rename').onclick=()=>{
 modal('Nazwa projektu','<input id="newName" maxlength="60" aria-label="Nazwa projektu"><div class="actions"><button id="doRename" class="primary">Zmień nazwę</button></div>');
 let input=$('newName');input.value=project.title;input.focus();input.select();
 $('doRename').onclick=()=>{if(!input.value.trim())return;project.title=input.value.trim();$('title').textContent=project.title;dialog.close();markChanged()};
 input.onkeydown=e=>{if(e.key==='Enter')$('doRename').click()};
};
$('new').onclick=()=>requestChange(()=>loadProject(emptyProject()));
document.querySelectorAll('[data-file]').forEach(btn=>btn.onclick=()=>$(btn.dataset.file).click());
$('recent').onclick=()=>{
 if(!lastSaved)return;
 let saved=clone(lastSaved);
 requestChange(()=>loadProject(saved.project,saved.exampleId??null,!!saved.dirty));
};
function validate(p){
 const pointOk=q=>Number.isFinite(q.x)&&Number.isFinite(q.y)&&Math.abs(q.x)<50000&&Math.abs(q.y)<50000;
 if(typeof p.title!=='string'||p.title.length>80||typeof p.code!=='string'||p.code.length>45000||!pointOk(p.board)||!Array.isArray(p.parts)||p.parts.length>26||!Array.isArray(p.wires)||p.wires.length>100||!speeds.includes(p.baud)||!['none','cr','lf','both'].includes(p.ending))throw Error();
 const ids=new Set(['n']),keys=new Set(ROWS.flat().filter(x=>!['RST','RST2','REF','VIN'].includes(x)).map(x=>'n.'+x));
 for(let q of p.parts){
  if(typeof q.id!=='string'||!/^[rblhpumsv][0-9]{1,3}$/.test(q.id)||ids.has(q.id)||!Object.hasOwn(partsInfo,q.kind)||!pointOk(q))throw Error();
  const inRange=(v,lo,hi)=>Number.isFinite(v)&&v>=lo&&v<=hi;
  if(i2cPart(q)&&!I2C_ADDR[q.kind].includes(q.address))throw Error();
  if(q.kind==='bh'&&!inRange(q.lux,0,54612))throw Error();
  if(q.kind==='bme'&&(!inRange(q.temp,-40,85)||!inRange(q.hum,0,100)||!inRange(q.pressure,300,1100)))throw Error();
  if(q.kind==='ds'&&(!inRange(q.temp,-55,125)||![0,1].includes(q.pullup)))throw Error();
  ids.add(q.id);partsInfo[q.kind][1].forEach(t=>keys.add(q.id+'.'+t));q.down=false;
  if(q.kind==='led'&&!Object.hasOwn(colorsLED,q.color)||q.kind==='res'&&(!Number.isInteger(q.ohms)||q.ohms<=0||q.ohms>1000000)||q.kind==='pot'&&(!Number.isInteger(q.percent)||q.percent<0||q.percent>100)||q.kind==='dht'&&(!Number.isInteger(q.temp)||!Number.isInteger(q.hum)||q.hum<20||q.hum>90||q.temp<0||q.temp>50))throw Error();
 }
 for(let w of p.wires)if(!keys.has(w.a)||!keys.has(w.b)||!wireColors.includes(w.color))throw Error();
 return p;
}
$('load').onclick=()=>$('importer').click();
$('importer').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;e.target.value='';
 try{
  if(file.size>500000)throw Error();
  const data=await file.text();
  if(/\.json$/i.test(file.name)){const p=validate(JSON.parse(data));requestChange(()=>{loadProject(p,null);fit()})}
  else if(data.length<=45000)requestChange(()=>loadProject({...project,code:data.replace(/\r\n?/g,'\n')},null,true));
  else throw Error();
 }catch{notifyUser('Nie udało się odczytać pliku. Wybierz projekt NanoLab lub szkic .ino.')}
};
function menu(btn,id){
 $(btn).onclick=e=>{e.stopPropagation();let show=$(id).hidden;closeMenus();$(id).hidden=!show};
}
function closeMenus(){$('filemenu').hidden=$('fontmenu').hidden=true}
menu('project','filemenu');menu('font','fontmenu');
document.addEventListener('click',closeMenus);
document.querySelectorAll('[data-font]').forEach(b=>b.onclick=()=>{document.documentElement.style.setProperty('--fs',b.dataset.font+'px');syncCode()});
document.querySelectorAll('[data-full]').forEach(b=>b.onclick=()=>{closeInspector();$(b.dataset.full).classList.toggle('full');syncCode()});
$('divider').onpointerdown=e=>{
 e.preventDefault();let d=$('divider');d.setPointerCapture(e.pointerId);
 d.onpointermove=t=>{let r=$('right').getBoundingClientRect();document.documentElement.style.setProperty('--bottom',clamp(100*(r.bottom-t.clientY)/r.height,22,65)+'%')};
 d.onlostpointercapture=()=>d.onpointermove=null;
};
window.addEventListener('keydown',e=>{
 if(dialog.open)return;
 if(e.key==='Escape'){
  if(picking)cancelPin();else if(!ins.hidden)closeInspector();else if(!$('filemenu').hidden||!$('fontmenu').hidden)closeMenus();else document.querySelector('.panel.full')?.classList.remove('full');
 }
 if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();$(e.shiftKey?'run':'check').click()}
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();$('save').click()}
 if(!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)){
  if((e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase())){e.preventDefault();$(e.shiftKey||e.key==='y'?'redo':'undo').click()}
  if(e.key==='Delete')$('remove')?.click();
 }
});
window.addEventListener('resize',()=>{syncCode();if(!ins.hidden){ins.style.top=clamp(parseFloat(ins.style.top),10,canvas.clientHeight-ins.offsetHeight-10)+'px';ins.style.left=clamp(parseFloat(ins.style.left),10,canvas.clientWidth-ins.offsetWidth-10)+'px'}});
window.addEventListener('pagehide',saveLocal);
setCircuitHandlers();
try{
 let stored=JSON.parse(localStorage.getItem(localKey));
 if(!stored){
  let legacy=JSON.parse(localStorage.getItem('nanolab-class-v1'));
  if(legacy?.dirty||legacy?.project&&legacy.lessonId==null)stored={project:legacy.project,dirty:legacy.dirty};
 }
 if(stored?.project){validate(stored.project);lastSaved=stored;$('recent').hidden=false;}
}catch{}
loadProject(emptyProject());
