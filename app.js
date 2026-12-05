/* Irrigation OS :: Bug Hunt. Offline, no dependencies. */
const $=s=>document.querySelector(s);
const SAVE_KEY='irrigation-bughunt-v1';

/* ---------- the correct project (from the reference page) ---------- */
const BASE_WIRES=[
 {id:'battP',pts:'364,185 390,185 390,262 445,262 445,248',c:'#d62828',label:'Battery + to L298N 12V'},
 {id:'battN',pts:'366,215 380,215 380,272 462,272 462,248',c:'#262626',label:'Battery − to L298N GND'},
 {id:'gndLink',pts:'474,248 474,282 331,282 331,312',c:'#262626',label:'L298N GND to − rail'},
 {id:'v5Link',pts:'491,248 491,292 374,292 374,312',c:'#d62828',label:'L298N 5V to + rail'},
 {id:'rail5',pts:'374,470 495,470 495,458',c:'#d62828',label:'+ rail to Arduino 5V'},
 {id:'railG',pts:'331,484 512,484 512,458',c:'#262626',label:'− rail to Arduino GND'},
 {id:'sensVcc',pts:'515,540 515,510 374,510',c:'#d62828',label:'Sensor VCC to + rail'},
 {id:'sensGnd',pts:'535,540 535,497 331,497',c:'#262626',label:'Sensor GND to − rail'},
 {id:'sensSig',pts:'555,540 555,522 575,522 575,458',c:'#e0a100',label:'Sensor SIG to A0'},
 {id:'d2in1',pts:'659,302 659,276 564,276 564,244',c:'#7b3fe4',pump:1,label:'D2 to L298N IN1'},
 {id:'d3in2',pts:'644,302 644,288 584,288 584,244',c:'#7b3fe4',label:'D3 to L298N IN2'},
 {id:'pumpRed',pts:'125,152 125,110 421,110',c:'#d62828',pump:1,label:'Pump red to L298N OUT1'},
 {id:'pumpBlk',pts:'168,152 168,130 400,130 400,150 421,150',c:'#262626',pump:1,label:'Pump black to L298N OUT2'}
];
const CODE=[
 'int soilSensor = A0;','int motorPin1 = 2;','int motorPin2 = 3;','const int DRY_LIMIT = 30;','',
 'int soilValue;','int moisturePercentage;','',
 'void setup() {','  pinMode(soilSensor, INPUT);','  pinMode(motorPin1, OUTPUT);','  pinMode(motorPin2, OUTPUT);','  Serial.begin(9600);','}','',
 'void loop() {','  soilValue = analogRead(soilSensor);','  moisturePercentage = map(soilValue, 0, 876, 0, 100);','  moisturePercentage = constrain(moisturePercentage, 0, 100);','',
 '  Serial.print("Soil Moisture: ");','  Serial.print(moisturePercentage);','  Serial.println("%");','',
 '  if (moisturePercentage < DRY_LIMIT) {','    digitalWrite(motorPin1, HIGH);','    digitalWrite(motorPin2, LOW);','    Serial.println("Soil is DRY - Pump ON");',
 '  } else {','    digitalWrite(motorPin1, LOW);','    digitalWrite(motorPin2, LOW);','    Serial.println("Soil is WET - Pump OFF");','  }','  delay(1000); // wait 1 second','}'
];
const L=t=>CODE.indexOf(t);
/* effect: 'stop' = pump does not run when it should. 'wrong' = pump runs at the wrong times. */
const FAULTS=[
 {id:'W1',kind:'wire',lvl:2,fx:'wrong',slot:'sensSig',bad:{pts:'555,540 555,522 590,522 590,458',c:'#e0a100'},
  title:'Sensor signal on the wrong analog pin',
  why:'The sketch reads A0 (int soilSensor = A0), but the yellow SIG wire lands on A1. analogRead(A0) listens to an empty pin, so the readings are noise.',
  fix:'Move the yellow SIG wire from A1 to A0.',hint:'Follow the yellow wire from the sensor. Where does it end, compared with the pin the sketch reads?',
  opts:['Move the SIG wire to A0 (the pin the sketch reads)','Connect SIG to the + rail','Connect SIG to the L298N IN1']},
 {id:'W2',kind:'wire',lvl:1,fx:'stop',slot:'pumpRed',bad:{pts:'125,152 125,28 705,28 705,296 674,296 674,302',c:'#d62828'},
  title:'Pump wired straight to an Arduino pin',
  why:'An Arduino pin gives only about 20 mA and the pump needs about 200 mA. The pump must go through the L298N driver (OUT1 and OUT2), never on a pin.',
  fix:'Connect the pump red wire to L298N OUT1.',hint:'Check what the pump wires plug into. Does the pump get power from where the project says it should?',
  opts:['Connect the pump red wire to L298N OUT1','Connect the pump red wire to the + rail','Connect the pump red wire to Arduino 5V']},
 {id:'W3',kind:'wire',lvl:2,fx:'stop',slot:'battP',bad:{pts:'374,400 400,400 400,258 445,258 445,248',c:'#d62828'},
  title:'Driver supply taken from the 5V rail, not the 9V battery',
  why:'The L298N 12V terminal is the motor supply. In the project it is fed by the 9V battery + wire. Here it is tied to the 5V rail and the battery + terminal is left unused, so the pump never gets its 9V.',
  fix:'Connect the 9V battery + wire to the L298N 12V terminal.',hint:'Look at the battery. Does its + terminal go where the project sends it?',
  opts:['Connect the 9V battery + to the L298N 12V terminal','Connect the 9V battery + to the Arduino 5V pin','Connect the 9V battery + to the − rail']},
 {id:'W4',kind:'wire',lvl:3,fx:'stop',slot:'gndLink',bad:null,
  title:'Missing common ground',
  why:'The L298N GND must be joined to the − rail (the Arduino GND). Without that shared 0 V the driver cannot read the HIGH and LOW signals on IN1 and IN2.',
  fix:'Add the black wire from L298N GND to the − rail.',hint:'This one is a wire that is not there. Check how the two power systems share a reference.',
  opts:['Add a black wire from L298N GND to the − rail','Add a red wire from L298N 5V to the − rail','Add a black wire from the + rail to L298N GND']},
 {id:'W5',kind:'wire',lvl:3,fx:'wrong',slot:'sensGnd',bad:{pts:'535,540 535,497 374,497',c:'#262626'},
  title:'Sensor GND wired to the + rail',
  why:'The sensor GND must go to the − rail. On the + rail the sensor sees no 0 V reference, so the soil reading is wrong.',
  fix:'Move the sensor GND wire to the − rail.',hint:'Check both rails carefully: where does each sensor power wire end?',
  opts:['Move the sensor GND wire to the − rail','Move the sensor GND wire to A0','Move the sensor VCC wire to the − rail']},
 {id:'W6',kind:'wire',lvl:1,fx:'stop',slot:'d3in2',bad:{pts:'644,302 644,288 604,288 604,244',c:'#7b3fe4'},
  title:'D3 wired to IN3 instead of IN2',
  why:'The pump is on Motor A (OUT1 and OUT2), which is controlled by IN1 and IN2. IN3 belongs to Motor B, so the pump never gets its second order.',
  fix:'Connect D3 to L298N IN2.',hint:'Read the labels on the L298N control pins. Which pair controls OUT1 and OUT2?',
  opts:['Connect D3 to L298N IN2','Connect D3 to L298N OUT2','Connect D3 to L298N IN4']},
 {id:'C1',kind:'code',lvl:2,fx:'wrong',line:0,bad:'int soilSensor = A2;',
  title:'Sketch reads the wrong analog pin',
  why:'The sensor SIG wire belongs on A0, but the sketch says A2. analogRead(soilSensor) reads a pin with nothing connected.',
  fix:'int soilSensor = A0;',hint:'Compare a pin number in the sketch with the wire on the diagram.',
  opts:['int soilSensor = A0;','int soilSensor = D2;','int soilSensor = A5;']},
 {id:'C2',kind:'code',lvl:2,fx:'stop',line:1,bad:'int motorPin1 = 4;',
  title:'IN1 pin number does not match the wire',
  why:'D2 goes to IN1 on the diagram, but the sketch drives pin 4, which is connected to nothing.',
  fix:'int motorPin1 = 2;',hint:'Compare a pin number in the sketch with the wire on the diagram.',
  opts:['int motorPin1 = 2;','int motorPin1 = 3;','int motorPin1 = A0;']},
 {id:'C3',kind:'code',lvl:2,fx:'wrong',line:9,bad:'  pinMode(soilSensor, OUTPUT);',
  title:'Sensor pin set as OUTPUT',
  why:'The sensor sends data into the Arduino, so its pin must be INPUT. As OUTPUT the Arduino fights the sensor signal.',
  fix:'pinMode(soilSensor, INPUT);',hint:'Check which way data flows on each pin in setup().',
  opts:['pinMode(soilSensor, INPUT);','pinMode(soilSensor, HIGH);','pinMode(soilSensor, A0);']},
 {id:'C4',kind:'code',lvl:2,fx:'stop',line:11,bad:'  pinMode(motorPin2, INPUT);',
  title:'Motor pin set as INPUT',
  why:'The Arduino sends orders OUT to the L298N, so motorPin2 must be OUTPUT. As INPUT it cannot drive IN2.',
  fix:'pinMode(motorPin2, OUTPUT);',hint:'Check which way data flows on each pin in setup().',
  opts:['pinMode(motorPin2, OUTPUT);','pinMode(motorPin2, LOW);','pinMode(motorPin2, 3);']},
 {id:'C5',kind:'code',lvl:1,fx:'wrong',line:L('  if (moisturePercentage < DRY_LIMIT) {'),bad:'  if (moisturePercentage > DRY_LIMIT) {',
  title:'Inverted comparison',
  why:'The pump should start when the soil is DRY, which is moisture BELOW the limit. With > the pump waters wet soil and stops in dry soil.',
  fix:'if (moisturePercentage < DRY_LIMIT) {',hint:'Read the if line out loud. When does the pump start?',
  opts:['if (moisturePercentage < DRY_LIMIT) {','if (moisturePercentage == DRY_LIMIT) {','if (moisturePercentage > 100) {']},
 {id:'C6',kind:'code',lvl:1,fx:'stop',line:L('    digitalWrite(motorPin2, LOW);'),bad:'    digitalWrite(motorPin2, HIGH);',
  title:'Both driver inputs HIGH',
  why:'To run the pump, IN1 is HIGH and IN2 is LOW. With both HIGH the L298N brakes the motor and the pump does not turn.',
  fix:'digitalWrite(motorPin2, LOW);',hint:'Look at the two orders sent to the driver when the soil is dry.',
  opts:['digitalWrite(motorPin2, LOW);','digitalWrite(motorPin1, LOW);','digitalWrite(motorPin2, 255);']},
 {id:'C8',kind:'code',lvl:3,fx:'wrong',line:L('  soilValue = analogRead(soilSensor);'),bad:'  soilValue = analogRead(motorPin1);',
  title:'Reading the wrong pin variable',
  why:'The soil value must come from the sensor pin (soilSensor). motorPin1 is an output to the driver, so the reading is meaningless.',
  fix:'soilValue = analogRead(soilSensor);',hint:'Check what name goes inside analogRead().',
  opts:['soilValue = analogRead(soilSensor);','soilValue = digitalRead(soilSensor);','soilValue = analogRead(motorPin2);']},
 {id:'C9',kind:'code',lvl:3,fx:'wrong',line:3,bad:'const int DRY_LIMIT = 300;',
  title:'Dry limit above 100%',
  why:'The moisture percentage never goes above 100, so a limit of 300 means the soil is always "dry" and the pump never stops. The project limit is 30.',
  fix:'const int DRY_LIMIT = 30;',hint:'The limit is a percentage. Is that number a sensible percentage?',
  opts:['const int DRY_LIMIT = 30;','const int DRY_LIMIT = 3;','const int DRY_LIMIT = 1000;']},
 {id:'C10',kind:'code',lvl:1,fx:'stop',line:12,bad:'  Serial.begin(9600)',
  title:'Missing semicolon',
  why:'Every statement ends with ;. Without it the sketch does not compile, so nothing is uploaded to the Arduino and the pump never runs.',
  fix:'Serial.begin(9600);',hint:'The compiler would reject this sketch. Check the ends of the lines.',
  opts:['Serial.begin(9600);','Serial.begin(9600):','Serial.begin(9600),']},
 {id:'W7',kind:'wire',lvl:2,fx:'stop',slot:'v5Link',bad:{pts:'491,248 491,296 352,296 352,350 331,350',c:'#d62828'},
  title:'L298N 5V output wired to the − rail',
  why:'The L298N 5V output must feed the + rail. On the − rail it shorts 5V to ground, so the Arduino and the sensor get no power.',
  fix:'Move the L298N 5V wire to the + rail.',hint:'Follow the red wire that leaves the L298N 5V terminal. Which rail does it reach?',
  opts:['Move the L298N 5V wire to the + rail','Move the L298N 5V wire to the Arduino GND pin','Move the L298N 5V wire to the 12V terminal']},
 {id:'W8',kind:'wire',lvl:2,fx:'wrong',slot:'sensVcc',bad:{pts:'515,540 515,510 331,510',c:'#d62828'},
  title:'Sensor VCC wired to the − rail',
  why:'The sensor VCC must go to the + rail (5V). On the − rail the sensor gets no power, so the reading means nothing.',
  fix:'Move the sensor VCC wire to the + rail.',hint:'Check both rails carefully: where does each sensor power wire end?',
  opts:['Move the sensor VCC wire to the + rail','Move the sensor VCC wire to A0','Move the sensor VCC wire to the L298N 12V terminal']},
 {id:'W9',kind:'wire',lvl:3,fx:'wrong',slot:'railG',bad:null,
  title:'Missing Arduino ground',
  why:'The Arduino GND pin must connect to the − rail. Without it the Arduino has no shared ground with the sensor and the driver.',
  fix:'Add the black wire from the − rail to the Arduino GND pin.',hint:'This one is a wire that is not there. Check how the Arduino gets its ground.',
  opts:['Add a black wire from the − rail to the Arduino GND pin','Add a black wire from the − rail to the Arduino 5V pin','Add a red wire from the + rail to the Arduino GND pin']},
 {id:'W10',kind:'wire',lvl:2,fx:'stop',slot:'d2in1',bad:{pts:'659,302 659,276 624,276 624,244',c:'#7b3fe4'},
  title:'D2 wired to IN4 instead of IN1',
  why:'The pump is on Motor A (OUT1 and OUT2), which takes its first order on IN1. IN4 belongs to Motor B, so the pump never gets that order.',
  fix:'Connect D2 to L298N IN1.',hint:'Read the labels on the L298N control pins. Which pair controls OUT1 and OUT2?',
  opts:['Connect D2 to L298N IN1','Connect D2 to L298N OUT1','Connect D2 to L298N IN3']},
 {id:'W11',kind:'wire',lvl:3,fx:'stop',slot:'battN',bad:null,
  title:'Missing battery return wire',
  why:'The 9V battery − must connect to the L298N GND. Without it the current has no way back to the battery and the pump cannot run.',
  fix:'Add the black wire from the battery − to the L298N GND.',hint:'This one is a wire that is not there. Check the battery connections.',
  opts:['Add a black wire from the battery − to the L298N GND','Add a black wire from the battery − to the L298N 5V','Add a red wire from the battery − to the L298N 12V']},
 {id:'C16',kind:'code',lvl:2,fx:'stop',line:2,bad:'int motorPin2 = 2;',
  title:'Both motor pins on the same number',
  why:'D3 goes to IN2, but the sketch sets motorPin2 to 2, the same pin as motorPin1. IN2 never gets its own order.',
  fix:'int motorPin2 = 3;',hint:'Compare the pin numbers in the sketch with the wires on the diagram.',
  opts:['int motorPin2 = 3;','int motorPin2 = 4;','int motorPin2 = A1;']},
 {id:'C17',kind:'code',lvl:1,fx:'stop',line:15,bad:'void repeat() {',
  title:'Loop function named repeat',
  why:'The Arduino runs a function named exactly loop. With repeat the sketch does not build (loop() is missing), so nothing is uploaded and the pump never runs.',
  fix:'void loop() {',hint:'The compiler would reject this sketch. Check how the function names are written.',
  opts:['void loop() {','void loops() {','void main() {']},
 {id:'C19',kind:'code',lvl:2,fx:'stop',line:10,bad:'  pinMode(motorPin2, OUTPUT);',
  title:'motorPin1 never configured (motorPin2 set twice)',
  why:'The line meant for IN1 configures motorPin2 a second time, so motorPin1 is never set as OUTPUT and the Arduino cannot drive IN1.',
  fix:'pinMode(motorPin1, OUTPUT);',hint:'Read the pinMode lines one by one. Does each pin get set exactly once?',
  opts:['pinMode(motorPin1, OUTPUT);','pinMode(motorPin1, INPUT);','pinMode(soilSensor, OUTPUT);']},
 {id:'C20',kind:'code',lvl:1,fx:'stop',line:8,bad:'void set() {',
  title:'Setup function named set',
  why:'The Arduino runs a function named exactly setup once at the start. A function named set is never called as the setup function, so the sketch does not build and the pump never runs.',
  fix:'void setup() {',hint:'The compiler would reject this sketch. Check how the function names are written.',
  opts:['void setup() {','void start() {','void Setup() {']},
 {id:'C21',kind:'code',lvl:2,fx:'none',line:33,bad:'  delay(500); // wait 1 second',
  title:'Delay does not match its comment',
  why:'The comment says the loop waits 1 second, but delay(500) waits only 500 ms, half a second. The project checks the soil every second with delay(1000).',
  fix:'delay(1000); // wait 1 second',hint:'This one does not stop the pump. Compare a comment with the number next to it.',
  opts:['delay(1000); // wait 1 second','delay(10000); // wait 1 second','delay(1000); // wait 10 seconds']}
];
const SAFETY='Safety note: every fault in this game is simulated. Never build the faulty wiring. If your class moves to the real circuit, build the correct circuit only, with the power off. The teacher checks the wiring and the supply before switching on, and keeps water away from the electronics.';
const SAFEHTML='<div class="safety">'+SAFETY+'</div>';
const SYMS={stop:'The soil is bone dry but the pump never turns on.',wrong:'The pump runs at the wrong times: it waters wet soil, or ignores dry soil.'};
const LEVELS={easy:{w:2,c:2,max:1},medium:{w:3,c:4,max:2},hard:{w:5,c:6,max:3}};

/* ---------- helpers ---------- */
function rng(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shuffle(arr,r){const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function esc(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function hl(s){const re=/(\/\/.*$)|("[^"]*")|\b(A[0-5])\b|\b(\d+)\b|\b(int|const|void|if|else)\b|\b(pinMode|digitalWrite|analogRead|digitalRead|map|constrain|delay|setup|loop|begin|print|println)\b|\b(INPUT|OUTPUT|HIGH|LOW)\b/g;let o='',i=0,m;
 while((m=re.exec(s))){o+=esc(s.slice(i,m.index));const c=m[1]?'cmt':m[2]?'str':m[3]?'num':m[4]?'num':m[5]?'kw':m[6]?'fn':'cn';o+=`<span class="${c}">${esc(m[0])}</span>`;i=re.lastIndex}return o+esc(s.slice(i))}
function pickFaults(seed,level){
 if(level==='hard'){const r=rng(seed);return {list:shuffle(FAULTS,r),r}}
 const {w:wantW,c:wantC,max}=LEVELS[level];const n=wantW+wantC;
 for(let k=0;k<200;k++){
  const r=rng(seed+k*7919);const pool=shuffle(FAULTS.filter(f=>f.lvl<=max),r);const ch=[];
  const ok=f=>!ch.some(c=>(c.excl||[]).includes(f.id)||(f.excl||[]).includes(c.id));
  for(const f of pool)if(f.kind==='wire'&&ch.filter(c=>c.kind==='wire').length<wantW&&ok(f))ch.push(f);
  for(const f of pool)if(f.kind==='code'&&ch.filter(c=>c.kind==='code').length<wantC&&ok(f))ch.push(f);
  if(ch.length===n&&ch.some(f=>f.fx==='stop')&&ch.some(f=>f.fx==='wrong'))return {list:shuffle(ch,r),r};
 }
 return {list:FAULTS.slice(0,n),r:rng(seed)};
}

/* ---------- state ---------- */
let S=null,timer=null,sound=true,actx=null;
const cfg={level:'medium',timer:5,mode:'class'};
function tone(f,d,t='sine',v=.08){if(!sound)return;try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();const o=actx.createOscillator(),g=actx.createGain();o.type=t;o.frequency.value=f;g.gain.value=v;o.connect(g);g.connect(actx.destination);o.start();g.gain.exponentialRampToValueAtTime(.0001,actx.currentTime+d);o.stop(actx.currentTime+d)}catch(e){}}
const sfx={good(){tone(660,.12);setTimeout(()=>tone(880,.12),90);setTimeout(()=>tone(1320,.2),180)},bad(){tone(160,.3,'sawtooth',.06)},fix(){[523,659,784,1046].forEach((f,i)=>setTimeout(()=>tone(f,.15,'triangle'),i*90))},tick(){tone(440,.05,'square',.03)}};

/* ---------- avatars (inline SVG, offline) ---------- */
const AVS=[
 {g:'b',n:'Boy 1',bg:'#12394a',skin:'#f2c9a0',hair:'#3a2616',shirt:'#00b3c7',st:'short'},
 {g:'b',n:'Boy 2',bg:'#3a1d3f',skin:'#c68b5c',hair:'#16100c',shirt:'#ff2d95',st:'spiky'},
 {g:'b',n:'Boy 3',bg:'#16402c',skin:'#e8b88a',hair:'#7a3b12',shirt:'#e03a3a',st:'cap'},
 {g:'b',n:'Boy 4',bg:'#40320f',skin:'#8a5a3a',hair:'#0d0907',shirt:'#3bb273',st:'curly'},
 {g:'b',n:'Boy 5',bg:'#1b2a55',skin:'#f6d5b3',hair:'#c9902e',shirt:'#8a5cf6',st:'glasses'},
 {g:'b',n:'Boy 6',bg:'#2a2a2a',skin:'#b97c52',hair:'#1a1210',shirt:'#ffb800',st:'beard'},
 {g:'b',n:'Boy 7',bg:'#1d3a2a',skin:'#e8b88a',hair:'#1a1210',shirt:'#4f8cff',st:'side'},
 {g:'b',n:'Boy 8',bg:'#3a1d1d',skin:'#f6d5b3',hair:'#d8442a',shirt:'#2fbf9b',st:'mohawk'},
 {g:'b',n:'Boy 9',bg:'#1b2a55',skin:'#8a5a3a',hair:'#0d0907',shirt:'#ff8a3d',st:'band'},
 {g:'b',n:'Boy 10',bg:'#2f1a4a',skin:'#c68b5c',hair:'#3a2616',shirt:'#e8e8e8',st:'curly'},
 {g:'b',n:'Boy 11',bg:'#123a3a',skin:'#f2c9a0',hair:'#6b6b6b',shirt:'#c0392b',st:'glasses'},
 {g:'b',n:'Boy 12',bg:'#40320f',skin:'#e8b88a',hair:'#2a1a0e',shirt:'#00d1b2',st:'cap'},
 {g:'g',n:'Girl 1',bg:'#4a1d3a',skin:'#f2c9a0',hair:'#2b1a10',shirt:'#ff7ab8',st:'long'},
 {g:'g',n:'Girl 2',bg:'#12394a',skin:'#c68b5c',hair:'#120c0a',shirt:'#00d1b2',st:'pony'},
 {g:'g',n:'Girl 3',bg:'#3a2a12',skin:'#f6d5b3',hair:'#a8501c',shirt:'#6f7cf6',st:'bob'},
 {g:'g',n:'Girl 4',bg:'#183c3c',skin:'#8a5a3a',hair:'#0d0907',shirt:'#ffb800',st:'bun'},
 {g:'g',n:'Girl 5',bg:'#2f1a4a',skin:'#e8b88a',hair:'#5a2a12',shirt:'#e03a7a',st:'braids'},
 {g:'g',n:'Girl 6',bg:'#10402f',skin:'#f2c9a0',hair:'#2f8f83',shirt:'#2f8f83',st:'hijab'},
 {g:'g',n:'Girl 7',bg:'#3a1d3f',skin:'#f6d5b3',hair:'#c9902e',shirt:'#8a5cf6',st:'twin'},
 {g:'g',n:'Girl 8',bg:'#16402c',skin:'#b97c52',hair:'#16100c',shirt:'#ff8a3d',st:'curlyg'},
 {g:'g',n:'Girl 9',bg:'#1b2a55',skin:'#e8b88a',hair:'#3a2616',shirt:'#e8e8e8',st:'band'},
 {g:'g',n:'Girl 10',bg:'#40320f',skin:'#c68b5c',hair:'#16100c',shirt:'#c0392b',st:'hijab'},
 {g:'g',n:'Girl 11',bg:'#2a2a2a',skin:'#f2c9a0',hair:'#d8442a',shirt:'#4f8cff',st:'bob'},
 {g:'g',n:'Girl 12',bg:'#123a3a',skin:'#8a5a3a',hair:'#0d0907',shirt:'#ff2d95',st:'long'}];
function avatarSVG(i,cls){
 const a=AVS[((i%24)+24)%24];let back='',top='',extra='',head=`<circle cx="32" cy="30" r="13" fill="${a.skin}"/>`,face=true;
 const fr=`<path d="M19 27 Q21 14 32 14 Q43 14 45 27 Q39 20 32 20 Q25 20 19 27Z" fill="${a.hair}"/>`;
 switch(a.st){
  case'short':top=`<path d="M19 28 Q19 13 32 13 Q45 13 45 28 Q40 21 32 21 Q24 21 19 28Z" fill="${a.hair}"/>`;break;
  case'spiky':top=`<path d="M19 28 L19 13 L25 20 L29 10 L34 19 L40 10 L42 20 L46 14 L45 28 Q40 21 32 21 Q24 21 19 28Z" fill="${a.hair}"/>`;break;
  case'cap':top=`<path d="M18 27 Q18 11 32 11 Q46 11 46 27Z" fill="${a.shirt}"/><path d="M30 24 L53 26 L53 29 L30 29Z" fill="${a.shirt}" stroke="#0006" stroke-width="1"/><path d="M19 28 Q20 26 22 27" stroke="${a.hair}" stroke-width="3" fill="none"/>`;break;
  case'curly':top=[[21,22],[26,16],[33,14],[40,16],[44,22],[32,19]].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="6" fill="${a.hair}"/>`).join('');break;
  case'glasses':top=`<path d="M19 28 Q19 13 32 13 Q45 13 45 28 Q40 21 32 21 Q24 21 19 28Z" fill="${a.hair}"/>`;extra=`<g fill="#ffffff22" stroke="#222" stroke-width="1.6"><circle cx="26.5" cy="31" r="4.5"/><circle cx="37.5" cy="31" r="4.5"/><path d="M31 31 H33"/></g>`;break;
  case'beard':top=`<path d="M19 27 Q19 14 32 14 Q45 14 45 27 Q40 21 32 21 Q24 21 19 27Z" fill="${a.hair}"/>`;extra=`<path d="M19.5 32 Q32 54 44.5 32 Q44 42 32 45 Q20 42 19.5 32Z" fill="${a.hair}"/>`;break;
  case'side':top=`<path d="M19 28 Q18 12 32 12 Q46 12 45 28 Q42 19 28 19 Q22 20 19 28Z" fill="${a.hair}"/>`;break;
  case'mohawk':top=`<path d="M28 20 L28 8 Q32 4 36 8 L36 20Z" fill="${a.hair}"/><path d="M19 27 Q20 20 24 19 L24 22 Q21 23 19 27Z M45 27 Q44 20 40 19 L40 22 Q43 23 45 27Z" fill="${a.hair}"/>`;break;
  case'band':top=(a.g==='g'?`<path d="M17 28 Q17 9 32 9 Q47 9 47 28 L48 46 L16 46Z" fill="${a.hair}" transform="translate(0,0)"/>`:'')+`<path d="M19 28 Q19 13 32 13 Q45 13 45 28 Q40 21 32 21 Q24 21 19 28Z" fill="${a.hair}"/><path d="M19 22 Q32 15 45 22 L45 25 Q32 18 19 25Z" fill="${a.shirt==='#e8e8e8'?'#ff2d95':'#ffb800'}"/>`;if(a.g==='g'){back=top.split('<path d="M19 28')[0];top=top.slice(back.length)}break;
  case'twin':back=`<ellipse cx="17" cy="38" rx="4.5" ry="10" fill="${a.hair}"/><ellipse cx="47" cy="38" rx="4.5" ry="10" fill="${a.hair}"/>`;top=fr+`<circle cx="17" cy="27" r="2.6" fill="#ff2d95"/><circle cx="47" cy="27" r="2.6" fill="#ff2d95"/>`;break;
  case'curlyg':back=[[17,34],[47,34],[18,42],[46,42]].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="6" fill="${a.hair}"/>`).join('');top=[[21,21],[26,15],[33,13],[40,15],[44,21]].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="6" fill="${a.hair}"/>`).join('');break;
  case'long':back=`<path d="M17 28 Q17 9 32 9 Q47 9 47 28 L49 52 L15 52Z" fill="${a.hair}"/>`;top=fr;break;
  case'pony':back=`<ellipse cx="48" cy="34" rx="5" ry="10" fill="${a.hair}"/>`;top=fr+`<circle cx="46" cy="22" r="3.2" fill="#ff2d95"/>`;break;
  case'bob':back=`<path d="M17 26 Q17 9 32 9 Q47 9 47 26 L47 40 L17 40Z" fill="${a.hair}"/>`;top=fr;break;
  case'bun':back=`<circle cx="32" cy="9" r="6.5" fill="${a.hair}"/>`;top=fr;break;
  case'braids':back=`<path d="M17 28 Q17 9 32 9 Q47 9 47 28 L47 40 L17 40Z" fill="${a.hair}"/>`;extra='';top=fr+[0,1,2].map(k=>`<circle cx="${18-k*0.6}" cy="${40+k*5}" r="3.4" fill="${a.hair}"/><circle cx="${46+k*0.6}" cy="${40+k*5}" r="3.4" fill="${a.hair}"/>`).join('');break;
  case'hijab':back=`<path d="M15 33 Q13 7 32 7 Q51 7 49 33 Q51 52 32 56 Q13 52 15 33Z" fill="${a.hair}"/>`;head=`<ellipse cx="32" cy="31" rx="10.5" ry="12" fill="${a.skin}"/>`;break;
 }
 const eyes=`<circle cx="27" cy="31" r="1.7" fill="#1a1a1a"/><circle cx="37" cy="31" r="1.7" fill="#1a1a1a"/>`;
 const mouth=a.st==='beard'?`<path d="M28 38 Q32 40.5 36 38" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round"/>`:`<path d="M28 37.5 Q32 41 36 37.5" stroke="#8a2d2d" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
 return `<svg class="${cls||'av'}" viewBox="0 0 64 64" role="img" aria-label="${a.n}"><circle cx="32" cy="32" r="31" fill="${a.bg}" stroke="#ffffff33" stroke-width="1.5"/>${back}<path d="M9 63 Q11 46 32 46 Q53 46 55 63Z" fill="${a.shirt}"/>${a.st==='hijab'?'':`<rect x="28" y="40" width="8" height="8" fill="${a.skin}"/>`}${head}${a.st==='beard'?'':''}${top}${eyes}${mouth}${extra}</svg>`;
}
const TEAMS_KEY='bughunt_teams_v1';
function defAv(i){return [0,12,3,15][i%4]}


function normTeam(n){const o=typeof n==='string'?{name:n,members:[]}:n;return {name:o.name,members:(o.members||[]).map(m=>({name:m.name,av:m.av})),score:0,found:0,wrongs:0}}
function membersHTML(t,cls){const m=t.members||[];if(!m.length)return '';return `<div class="mem ${cls||''} m${Math.min(m.length,8)}">${m.map(x=>`<div class="mi">${avatarSVG(x.av,'av')}<span>${esc(x.name)}</span></div>`).join('')}</div>`}
function showIntro(i){
 let el=$('#intro');if(!el){el=document.createElement('div');el.id='intro';el.className='results intro';document.body.appendChild(el)}
 const t=S.teams[i],n=S.teams.length,last=i===n-1;
 el.innerHTML=`<div class="rbox"><div class="rtop"><span>BUG HUNT · ROUND #${S.seed}</span><span>TEAM ${i+1} OF ${n}</span></div>
 <div class="idots">${S.teams.map((_,k)=>`<i class="${k<i?'d':k===i?'c':''}"></i>`).join('')}</div>
 <div class="ilbl">MEET THE TEAM</div><div class="iname">${esc(t.name)}</div>
 ${(t.members||[]).length?membersHTML(t,'big'):'<div class="winsub">No members listed</div>'}
 <div class="row-btns" style="justify-content:center"><button class="btn huge" id="iReady">${last?'READY · START THE CHALLENGE':'READY · NEXT TEAM'}</button></div>
 <div class="rsafe">${SAFETY}</div></div>`;
 el.classList.remove('hidden');
 $('#iReady').onclick=()=>{sfx.good();if(last){el.classList.add('hidden');el.innerHTML='';S.startedAt=Date.now();startUI()}else showIntro(i+1)};
}
function newRound(seed,level,opts){
 const {list,r}=pickFaults(seed,level);
 const names=opts.teams||[];
 S={seed,level,timerMin:opts.timer,mode:opts.mode,faults:list.map(f=>({id:f.id,status:'open',opts:shuffle(f.opts,r),wrongTries:0,hinted:false})),
  checked:{},score:0,wrongs:0,hints:0,streak:0,teams:names.map(normTeam),turn:0,
  timeLeft:opts.timer?opts.timer*60:null,startedAt:Date.now(),pending:null,log:[],done:false,peek:false,usedSeconds:0};
 if(!S.teams.length)S.teams=[{name:'Class',members:[],score:0,found:0,wrongs:0}];
 save();
 if(S.teams.length>1)showIntro(0);else startUI();
}
function F(id){return FAULTS.find(f=>f.id===id)}
function SF(id){return S.faults.find(f=>f.id===id)}
function save(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(S))}catch(e){}}
function cur(){return S.teams[S.turn]}
function addScore(n){cur().score+=n;S.score=S.teams.reduce((a,t)=>a+t.score,0);const b=$('#hScore');b.textContent=Math.max(0,S.score);b.classList.remove('pop');void b.offsetWidth;b.classList.add('pop');renderTeams()}
function nextTurn(){if(S.teams.length>1){S.turn=(S.turn+1)%S.teams.length;renderTeams();turnBanner(cur().name)}}
function log(t,c){S.log.unshift({t,c});S.log=S.log.slice(0,40);renderLog()}

/* ---------- UI ---------- */
function startUI(){
 hideResults();
 $('#startScreen').classList.add('hidden');$('#app').classList.remove('hidden');closeModal();
 $('#cwrap').innerHTML=CIRCUIT_SVG;
 $('#hSeed').textContent='#'+S.seed;
 $('#bPass').classList.toggle('hidden',S.teams.length<2);
 $('#hSegs').innerHTML=S.faults.map(()=>'<span></span>').join('');
 buildSymptoms();renderCode();renderWires();renderTeams();renderLog();updateHUD();
 const svg=$('#cwrap svg');svg.addEventListener('click',onSvgClick);svg.addEventListener('mousemove',onSvgMove);svg.addEventListener('mouseleave',()=>clearHov());
 $('#console').innerHTML='<div class="verdict info"><h4>MISSION BRIEF</h4>Read the two symptoms above. Then hunt: click a <b>wire</b> or a <b>code line</b> you think causes one of them. If you think a wire is <b>missing</b>, click where it should be. Wrong clicks cost 25 points.</div>';
 if(S.pending)showFixChoice(S.pending);
 clearInterval(timer);if(!S.done&&S.timeLeft!==null)timer=setInterval(tickTimer,1000);
 if(S.done)finish('saved');
 renderTime();
}
function buildSymptoms(){
 const kinds=new Set(S.faults.map(f=>F(f.id).fx));
 $('#symptoms').innerHTML=['stop','wrong'].filter(k=>kinds.has(k)).map((k,i)=>`<div class="sym" data-k="${k}" style="animation-delay:${i*.25}s"><small>SYMPTOM ${i+1}</small>${SYMS[k]}</div>`).join('');
 updateSymptoms();
}
function updateSymptoms(){document.querySelectorAll('.sym').forEach(el=>{const k=el.dataset.k;const all=S.faults.filter(f=>F(f.id).fx===k).every(f=>f.status==='fixed');el.classList.toggle('ok',all)})}
function renderTeams(){$('#hTeams').innerHTML=S.teams.length>1?S.teams.map((t,i)=>`<div class="team ${i===S.turn?'act':''}"><span>${esc(t.name)}</span><b>${Math.max(0,t.score)}</b></div>`).join(''):''}
function renderLog(){$('#log').innerHTML=S.log.slice(0,8).map(l=>`<div class="${l.c}">${esc(l.t)}</div>`).join('')}
function updateHUD(){
 const n=S.faults.length,fixed=S.faults.filter(f=>f.status==='fixed').length,found=S.faults.filter(f=>f.status!=='open').length;
 $('#hScore').textContent=Math.max(0,S.score);renderCounters(found,n);
 [...$('#hSegs').children].forEach((s,i)=>s.classList.toggle('done',i<fixed));
 $('#cwrap svg').classList.toggle('healthy',fixed===n);updateSymptoms();
}
function renderCounters(found,n){
 const cnt=k=>{const l=S.faults.filter(f=>F(f.id).kind===k);return [l.filter(f=>f.status!=='open').length,l.length]};
 const set=(id,[x,t])=>{const el=$(id);const v=x+'/'+t;if(el.textContent!==v){el.textContent=v;el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop')}el.parentElement.classList.toggle('done',x===t)};
 set('#cW',cnt('wire'));set('#cC',cnt('code'));set('#cA',[found,n]);
}
function turnBanner(name){
 document.querySelectorAll('.turnbanner').forEach(e=>e.remove());
 const d=document.createElement('div');d.className='turnbanner';d.innerHTML='<small>NOW PLAYING</small><b></b>';d.querySelector('b').textContent=name;
 document.body.appendChild(d);setTimeout(()=>d.remove(),1800);
}

function renderTime(){const el=$('#hTime');if(S.timeLeft===null){el.textContent='∞';return}const m=Math.floor(S.timeLeft/60),s=S.timeLeft%60;el.textContent=String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');el.classList.toggle('low',S.timeLeft<=30)}
function tickTimer(){if(S.done||$('#modal').classList.contains('hidden')===false&&S.peek===false&&false)return;S.timeLeft--;S.usedSeconds++;if(S.timeLeft<=10&&S.timeLeft>0)sfx.tick();renderTime();if(S.timeLeft%5===0)save();if(S.timeLeft<=0){S.timeLeft=0;finish('time')}}
function toast(t){document.querySelectorAll('.toast').forEach(e=>e.remove());const d=document.createElement('div');d.className='toast';d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),2200)}
function floatText(t,x,y,c){const d=document.createElement('div');d.className='pop-float';d.textContent=t;d.style.cssText=`left:${x-30}px;top:${y-20}px;color:${c}`;document.body.appendChild(d);setTimeout(()=>d.remove(),1200)}

/* wires */
function slotState(slot){
 const f=S.faults.find(x=>F(x.id).slot===slot);
 if(f&&f.status!=='fixed'){const d=F(f.id);return {fault:f,def:d,shown:d.bad}}
 return {fault:f||null,fixedNow:!!f,shown:null};
}
function renderWires(drawSlot){
 const g=$('#wires');let h='';
 for(const w of BASE_WIRES){
  const st=slotState(w.slot||w.id);let pts=w.pts,c=w.c,show=true;
  if(st.fault&&st.def){if(st.shown){pts=st.shown.pts;c=st.shown.c}else show=false}
  if(!show){if(S.ghostAll&&st.def)h+=`<polyline class="ghost" points="${w.pts}"/>`;continue}
  const cls=[drawSlot===w.id?'drawin':'',S.checked['w'+w.id]?'okmark':'',(S.revealed&&st.fault&&st.def)?'missed':''].join(' ');
  const len=polyLen(pts);
  h+=`<g class="${cls}" data-id="${w.id}" style="--len:${len}"><polyline class="case" points="${pts}"/><polyline class="wire" points="${pts}" stroke="${c}"/><polyline class="flow ${w.pump?'pump-flow':''}" points="${pts}"/></g>`;
 }
 g.innerHTML=h;
}
function polyLen(p){const a=p.split(' ').map(s=>s.split(',').map(Number));let l=0;for(let i=1;i<a.length;i++)l+=Math.hypot(a[i][0]-a[i-1][0],a[i][1]-a[i-1][1]);return Math.ceil(l)}
function distSeg(px,py,a,b){const dx=b[0]-a[0],dy=b[1]-a[1];const t=Math.max(0,Math.min(1,((px-a[0])*dx+(py-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(px-(a[0]+t*dx),py-(a[1]+t*dy))}
function distPoly(px,py,p){const a=p.split(' ').map(s=>s.split(',').map(Number));let m=1e9;for(let i=1;i<a.length;i++)m=Math.min(m,distSeg(px,py,a[i-1],a[i]));return m}
function svgPt(e){const svg=$('#cwrap svg');const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;return pt.matrixTransform(svg.getScreenCTM().inverse())}
const HIT=9;
function hitWire(e){
 const p=svgPt(e);let best=null,bd=1e9;
 for(const w of BASE_WIRES){
  const st=slotState(w.slot||w.id);let pts=w.pts;
  if(st.fault&&st.def){if(st.shown)pts=st.shown.pts;else pts=w.pts} /* missing wire: corridor */
  const d=distPoly(p.x,p.y,pts);
  const bias=(st.fault&&st.def)?-2:0;
  if(d<=HIT&&d+bias<bd){bd=d+bias;best=w}
 }
 /* a repaired-or-correct wire should not be hit through the corridor of a missing wire that is not planted */
 return best;
}
function clearHov(){document.querySelectorAll('#wires .hov').forEach(e=>e.classList.remove('hov'))}
function onSvgMove(e){clearHov();const w=hitWire(e);if(w){const st=slotState(w.slot||w.id);if(st.def&&!st.shown)return;const el=$('#wires [data-id="'+w.id+'"]');if(el)el.classList.add('hov')}}
function onSvgClick(e){
 if(S.done)return;if(S.pending){toast('Choose the fix for the fault you found first');return}
 const w=hitWire(e);if(!w){toast('No wire here. If a wire is MISSING, click where it should go.');return}
 flag('w'+w.id,w.slot||w.id,'wire',e.clientX,e.clientY,w);
}
/* code */
function renderCode(){
 const html=CODE.map((t,i)=>{const f=S.faults.find(x=>F(x.id).kind==='code'&&F(x.id).line===i);let txt=t,fx='';
  if(f&&f.status!=='fixed')txt=F(f.id).bad;else if(f)fx='fixed';
  if(S.checked['c'+i])fx+=' okmark';if(S.revealed&&f&&f.status!=='fixed')fx+=' missed';
  return `<div class="cl ${fx}" data-i="${i}" tabindex="0"><span class="ln">${i+1}</span><span>${hl(txt)||' '}</span></div>`}).join('');
 $('#code').innerHTML=html;
}
$('#code').addEventListener('click',e=>{const r=e.target.closest('.cl');if(!r||S.done)return;if(S.pending){toast('Choose the fix for the fault you found first');return}flag('c'+r.dataset.i,+r.dataset.i,'code',e.clientX,e.clientY)});
$('#code').addEventListener('keydown',e=>{if(e.key==='Enter'){const r=e.target.closest('.cl');if(r){const b=r.getBoundingClientRect();if(!S.done&&!S.pending)flag('c'+r.dataset.i,+r.dataset.i,'code',b.left+60,b.top)}}});

/* ---------- flagging ---------- */
function flag(key,where,kind,x,y,wire){
 if(S.checked[key]){toast('Already checked: that spot is fine');return}
 let hit=null;
 if(kind==='wire')hit=S.faults.find(f=>f.status==='open'&&F(f.id).slot===where);
 else hit=S.faults.find(f=>f.status==='open'&&F(f.id).kind==='code'&&F(f.id).line===where);
 if(hit)return found(hit,key,kind,where,x,y);
 /* a spot that was already fixed */
 const fixedHere=S.faults.find(f=>f.status!=='open'&&(kind==='wire'?F(f.id).slot===where:F(f.id).kind==='code'&&F(f.id).line===where));
 if(fixedHere){toast('You already repaired this one');return}
 /* wrong */
 S.checked[key]=1;S.wrongs++;cur().wrongs=(cur().wrongs||0)+1;S.streak=0;addScore(-25);sfx.bad();
 floatText('−25',x,y,'#ff2d55');
 const box=kind==='wire'?$('#cwrap'):$('#code').parentElement;box.classList.remove('shake');void box.offsetWidth;box.classList.add('shake');
 if(kind==='wire')renderWires();else renderCode();
 const what=kind==='wire'?'This wire matches the project wiring ('+wire.label+').':'This line matches the project sketch.';
 $('#console').innerHTML=`<div class="verdict bad"><h4>NOT A FAULT −25</h4>${what} Keep hunting: use the symptoms.</div>`;
 log(cur().name+': false alarm, '+(kind==='wire'?wire.label:'line '+(where+1)),'r');
 nextTurn();save();updateHUD();
}
function found(hit,key,kind,where,x,y){
 const d=F(hit.id);hit.status='found';S.streak++;
 const bonus=Math.min(S.streak-1,5)*10;addScore(100+bonus);cur().found++;
 sfx.good();floatText('+'+(100+bonus),x,y,'#00ff88');burst(x,y,'#00ff88');
 if(kind==='wire'){const g=$('#wires [data-id="'+where+'"]');if(!d.bad){/* missing wire: nothing to flash */burstRing(x,y)}else if(g){g.classList.add('badflash')}}
 else{const r=$('#code .cl[data-i="'+where+'"]');if(r)r.classList.add('badflash')}
 S.pending=hit.id;log(cur().name+': FOUND '+d.title+' (+'+(100+bonus)+')','g');
 save();updateHUD();showFixChoice(hit.id);
}
function showFixChoice(id){
 const f=SF(id),d=F(id);
 const opts=f.opts.map((o,i)=>`<button class="opt" data-i="${i}">${esc(o)}</button>`).join('');
 $('#console').innerHTML=`<div class="verdict good"><h4>FAULT FOUND! +100</h4><b>${esc(d.title)}</b><div class="lbl">NOW FIX IT: WHICH IS CORRECT?</div><div class="opts">${opts}</div></div>`;
 document.querySelectorAll('#console .opt').forEach(b=>b.addEventListener('click',()=>pickFix(id,b)));
}
function pickFix(id,b){
 const f=SF(id),d=F(id);const txt=b.textContent;
 if(txt===d.opts[0]){
  b.classList.add('correct');const bonus=f.wrongTries?25:50;addScore(bonus);repair(id,'+'+bonus+' fix');
  $('#console').innerHTML=`<div class="verdict good"><h4>REPAIRED +${bonus}</h4><b>${esc(d.title)}</b><div class="lbl">WHAT WAS WRONG</div>${esc(d.why)}<div class="lbl">THE FIX</div><span class="fixtxt">${esc(d.fix)}</span></div>`;
 }else{
  b.classList.add('wrong');b.disabled=true;f.wrongTries++;addScore(-10);sfx.bad();
  const r=b.getBoundingClientRect();floatText('−10',r.left+r.width/2,r.top,'#ff2d55');
  if(f.wrongTries>=2&&!$('#showfix')){const a=document.createElement('button');a.id='showfix';a.className='btn ghost';a.style.marginTop='8px';a.textContent='Show me the fix';a.onclick=()=>{repair(id,'');addScore(0);$('#console').innerHTML=`<div class="verdict info"><h4>REPAIRED, FIX SHOWN</h4><b>${esc(d.title)}</b><div class="lbl">WHAT WAS WRONG</div>${esc(d.why)}<div class="lbl">THE FIX</div><span class="fixtxt">${esc(d.fix)}</span></div>`};$('#console .opts').after(a)}
  save();
 }
}
function repair(id,msg){
 const f=SF(id),d=F(id);f.status='fixed';S.pending=null;sfx.fix();
 if(d.kind==='wire'){renderWires(d.slot);const g=$('#wires [data-id="'+d.slot+'"]');if(g){const b=g.getBoundingClientRect();burst(b.left+b.width/2,b.top+b.height/2,'#00f0ff')}}
 else{renderCode();const r=$('#code .cl[data-i="'+d.line+'"]');if(r){const b=r.getBoundingClientRect();burst(b.left+80,b.top+8,'#00f0ff')}}
 log('Repaired: '+d.title,'a');updateHUD();save();
 if(S.faults.every(x=>x.status==='fixed')){setTimeout(()=>{sfx.fix();bigBurst();setTimeout(()=>finish('clear'),1800)},700)}else nextTurn();
}
/* hint: reveals only the half */
$('#bHint').onclick=()=>{
 if(S.done)return;const open=S.faults.filter(f=>f.status==='open');if(!open.length){toast('Nothing left to hint');return}
 S.hints++;addScore(-20);sfx.bad();
 const halves=new Set(open.map(f=>F(f.id).kind));let msg;
 if(halves.size>1){const f=open[Math.floor(Math.random()*open.length)];f.hinted=true;msg='An unfound fault is in the <b>'+(F(f.id).kind==='wire'?'WIRING':'CODE')+'</b>.'}
 else{const only=[...halves][0]==='wire'?'WIRING':'CODE';const withSym=open.filter(f=>SYMS[F(f.id).fx]);
  if(withSym.length){const f=withSym[Math.floor(Math.random()*withSym.length)];f.hinted=true;msg='Everything left is in the <b>'+only+'</b>. One remaining fault explains this symptom: <i>'+SYMS[F(f.id).fx]+'</i>'}
  else msg='Everything left is in the <b>'+only+'</b>. The remaining fault does not touch the pump: look at the Serial Monitor side.'}
 $('#console').innerHTML='<div class="verdict info"><h4>HINT −20</h4>'+msg+'</div>';
 log(cur().name+': used a hint (−20)','a');save();
};
$('#bPass').onclick=()=>{if(!S.pending)nextTurn()};
$('#bFinish').onclick=()=>{if(confirm('Finish the round now and see the report?'))finish('manual')};
$('#bSound').onclick=e=>{sound=!sound;e.target.textContent=sound?'SOUND ON':'SOUND OFF'};

/* ---------- report / teacher ---------- */
function frow(f,miss){const d=F(f.id||f);return `<div class="frow ${miss?'miss':''}"><b>${esc(d.title)}</b> <span class="k">[${d.kind==='wire'?'WIRING':'CODE'}${d.kind==='code'?', line '+(d.line+1):''}]</span><br>${esc(d.why)}<br><span class="f">Fix: ${esc(d.fix)}</span></div>`}
function rankOf(p,w){return p===100&&w===0?'★ CHIEF DEBUG ENGINEER ★':p===100?'★ IRRIGATION ENGINEER ★':p>=70?'CIRCUIT DETECTIVE':p>=40?'SPARKY APPRENTICE':'ROOKIE TESTER'}
function finish(reason){
 clearInterval(timer);
 if(!S.done){S.done=true;S.reason=reason;/* a pending found fault counts as caught but repaired with no bonus */
  S.faults.forEach(f=>{if(f.status==='found'){f.status='fixed'}});S.pending=null;
  if(reason==='clear'&&S.timeLeft){const b=Math.floor(S.timeLeft/3);S.timeBonus=b;addScore(b)}}
 save();renderCode();renderWires();updateHUD();
 const total=S.faults.length,caught=S.faults.filter(f=>f.status==='fixed').length;
 const p=Math.round(caught/total*100);const missed=S.faults.filter(f=>f.status==='open');
 const used=S.usedSeconds,mm=Math.floor(used/60),ss=String(used%60).padStart(2,'0');
 const why={clear:'ALL FAULTS FIXED. THE GARDEN IS ONLINE.',time:'TIME IS UP.',manual:'ROUND ENDED.',saved:'ROUND REPORT'}[reason]||'ROUND REPORT';
 const standings=S.teams.length>1?'<h3 style="color:var(--amber);letter-spacing:2px">STANDINGS</h3>'+[...S.teams].sort((a,b)=>b.score-a.score).map((t,i)=>`<div class="frow"><b>${i+1}. ${esc(t.name)}</b>: ${Math.max(0,t.score)} points, ${t.found} faults found</div>`).join(''):'';
 $('#mbox').innerHTML=`<h2>MISSION REPORT</h2>${SAFEHTML}<div style="color:var(--green);letter-spacing:2px">${why}</div><div class="rank">${rankOf(p,S.wrongs)}</div>
 <div class="cards"><div class="card"><small>SCORE</small><b>${Math.max(0,S.score)}</b></div><div class="card"><small>CAUGHT</small><b>${caught}/${total}</b></div><div class="card"><small>FALSE ALARMS</small><b>${S.wrongs}</b></div><div class="card"><small>HINTS</small><b>${S.hints}</b></div></div>
 <div style="color:var(--dim);font-size:11px">Round #${S.seed} · ${S.level.toUpperCase()} · time used ${mm}:${ss}${S.timeBonus?' · speed bonus +'+S.timeBonus:''}${S.peek?' · teacher reveal used':''}</div>
 ${standings}
 <h3 style="color:var(--green);letter-spacing:2px">CAUGHT (${caught})</h3>${S.faults.filter(f=>f.status==='fixed').map(f=>frow(f)).join('')||'<div class="frow miss">None this time.</div>'}
 <h3 style="color:var(--red);letter-spacing:2px">MISSED (${missed.length})</h3>${missed.map(f=>frow(f,1)).join('')||'<div class="frow">Nothing missed.</div>'}
 <div class="row-btns noprint"><button class="btn" id="rNew">NEW ROUND (NEW SHUFFLE)</button><button class="btn amber" id="rSame">REPLAY SAME FAULTS</button><button class="btn ghost" id="rBoard">SHOW MISSED ON BOARD</button><button class="btn ghost" id="rPrint">PRINT</button><button class="btn ghost" id="rClose">CLOSE</button></div>`;
 showResults(caught,total,p,why,missed);
 $('#rNew').onclick=()=>{startFromCfg(true)};
 $('#rSame').onclick=()=>{newRound(S.seed,S.level,{timer:S.timerMin,mode:S.mode,teams:S.teams.length>1?S.teams.map(t=>({name:t.name,members:t.members})):[]})};
 $('#rBoard').onclick=()=>{S.revealed=true;S.ghostAll=true;closeModal();renderCode();renderWires()};
 $('#rPrint').onclick=()=>window.print();$('#rClose').onclick=closeModal;
}

/* ---------- big results screen ---------- */
let resTimer=null;
function hideResults(){const r=$('#results');r.classList.add('hidden');r.innerHTML='';clearInterval(resTimer)}
function showResults(caught,total,p,why,missed){
 const teams=S.teams.length>1;const wire=S.faults.filter(f=>F(f.id).kind==='wire'),code=S.faults.filter(f=>F(f.id).kind==='code');
 const ok=l=>l.filter(f=>f.status==='fixed').length;
 const used=S.usedSeconds,tm=Math.floor(used/60)+':'+String(used%60).padStart(2,'0');
 const crown='<svg class="crown" viewBox="0 0 64 48"><path d="M4 40 L8 10 L22 24 L32 4 L42 24 L56 10 L60 40 Z" fill="#ffb800" stroke="#fff3c4" stroke-width="2" stroke-linejoin="round"/><rect x="6" y="40" width="52" height="6" rx="2" fill="#e09a00"/><circle cx="8" cy="10" r="3.5" fill="#fff3c4"/><circle cx="32" cy="4" r="3.5" fill="#fff3c4"/><circle cx="56" cy="10" r="3.5" fill="#fff3c4"/></svg>';
 let body='';
 if(teams){
  const sorted=[...S.teams].map((t,i)=>({...t,i})).sort((x,y)=>y.score-x.score);const top=sorted[0].score;const winners=sorted.filter(t=>t.score===top);const tie=winners.length>1;
  const head=tie?'IT\'S A TIE!':esc(winners[0].name)+' WINS!';
  const sub=tie?winners.map(w=>esc(w.name)).join(' & '):'CONGRATULATIONS';
  const ord=['1ST','2ND','3RD','4TH'];
  body=`<div class="winhead ${tie?'tie':''}">${crown}<div class="wintext">${head}</div><div class="winsub">${sub}</div></div>
  <div class="tcards n${sorted.length}">${sorted.map((t,r)=>{const win=t.score===top;return `<div class="tcard ${win?'win':''}" style="animation-delay:${r*.15}s"><div class="trank">${win?(tie?'TIED FOR 1ST':'WINNER'):ord[r]}</div><div class="tname">${esc(t.name)}</div>${membersHTML(t,win?'win':'')}<div class="tscore">${Math.max(0,t.score)}</div><div class="tlbl">POINTS</div><div class="tsub">${t.found} fault${t.found===1?'':'s'} found · ${t.wrongs||0} false alarm${(t.wrongs||0)===1?'':'s'}</div></div>`}).join('')}</div>`;
  if(winners.length){clearInterval(resTimer);let n=0;resTimer=setInterval(()=>{bigBurst();if(++n>12)clearInterval(resTimer)},1400);setTimeout(bigBurst,300)}
 }else{
  body=`<div class="winhead solo"><div class="wintext">${rankOf(p,S.wrongs)}</div><div class="winsub">${why}</div></div>
  <div class="tcards n1"><div class="tcard solo"><div class="trank">FINAL SCORE</div><div class="tscore">${Math.max(0,S.score)}</div><div class="tlbl">POINTS</div></div></div>`;
 }
 $('#results').innerHTML=`<div class="rbox printable"><div class="rtop"><span>MISSION RESULTS</span><span>ROUND #${S.seed} · ${S.level.toUpperCase()} · ${why}</span></div>${body}
 <div class="rstats"><div><small>CAUGHT</small><b>${caught}/${total}</b></div><div><small>WIRING</small><b>${ok(wire)}/${wire.length}</b></div><div><small>CODE</small><b>${ok(code)}/${code.length}</b></div><div><small>FALSE ALARMS</small><b>${S.wrongs}</b></div><div><small>HINTS</small><b>${S.hints}</b></div><div><small>TIME</small><b>${tm}</b></div></div>
 <div class="rsafe">${SAFETY}</div>
 <div class="row-btns noprint" style="justify-content:center"><button class="btn" id="xDetails">FULL REPORT</button><button class="btn amber" id="xNew">NEW ROUND</button><button class="btn ghost" id="xSame">REPLAY SAME FAULTS</button>${teams?'<button class="btn ghost" id="xSaveT">SAVE TEAMS</button>':''}<button class="btn ghost" id="xBoard">BACK TO BOARD</button><button class="btn ghost" id="xPrint">PRINT</button></div></div>`;
 $('#results').classList.remove('hidden');
 $('#xDetails').onclick=()=>$('#modal').classList.remove('hidden');
 $('#xNew').onclick=()=>{hideResults();startFromCfg(true)};
 $('#xSame').onclick=()=>{hideResults();$('#rSame').onclick()};
 $('#xBoard').onclick=()=>{hideResults();S.revealed=true;S.ghostAll=true;renderCode();renderWires()};
 $('#xPrint').onclick=()=>window.print();
 if($('#xSaveT'))$('#xSaveT').onclick=()=>{const ok=saveTeams(S.teams.map(t=>({name:t.name,members:t.members})));$('#xSaveT').textContent=ok?'SAVED ✓':'SAVE FAILED'};
}
function closeModal(){$('#modal').classList.add('hidden')}
$('#bTeacher').onclick=()=>{
 if(!confirm('Teacher reveal shows every planted fault and its fix. Show it now?'))return;S.peek=true;save();
 const rows=S.faults.map(f=>frow(f,f.status==='open')).join('');
 $('#mbox').innerHTML=`<h2>TEACHER ANSWER KEY</h2>${SAFEHTML}<div style="color:var(--dim)">Round #${S.seed} · ${S.level.toUpperCase()} · every planted fault and its fix. Red = not yet found.</div>${rows}
 <div class="row-btns noprint"><button class="btn amber" id="tBoard">MARK OPEN FAULTS ON BOARD</button><button class="btn ghost" id="tPrint">PRINT</button><button class="btn" id="tClose">CLOSE</button></div>`;
 $('#modal').classList.remove('hidden');
 $('#tBoard').onclick=()=>{S.revealed=true;closeModal();renderCode();renderWires()};$('#tPrint').onclick=()=>window.print();$('#tClose').onclick=closeModal;
};

/* ---------- effects ---------- */
const cv=$('#fxCanvas'),cx=cv.getContext('2d');let parts=[];
function sizeCv(){cv.width=innerWidth;cv.height=innerHeight}sizeCv();addEventListener('resize',sizeCv);
function burst(x,y,c){for(let i=0;i<28;i++){const a=Math.random()*6.28,s=2+Math.random()*5;parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-2,l:1,c,r:2+Math.random()*3})}loop()}
function burstRing(x,y){burst(x,y,'#ffb800')}
function bigBurst(){for(let i=0;i<8;i++)setTimeout(()=>burst(innerWidth*(.15+Math.random()*.7),innerHeight*(.2+Math.random()*.4),['#00ff88','#00f0ff','#ffb800','#ff2d95'][i%4]),i*120)}
let running=false;function loop(){if(running)return;running=true;(function f(){cx.clearRect(0,0,cv.width,cv.height);parts=parts.filter(p=>p.l>0);for(const p of parts){p.x+=p.vx;p.y+=p.vy;p.vy+=.15;p.l-=.02;cx.globalAlpha=Math.max(p.l,0);cx.fillStyle=p.c;cx.shadowColor=p.c;cx.shadowBlur=8;cx.beginPath();cx.arc(p.x,p.y,p.r,0,6.28);cx.fill()}cx.globalAlpha=1;if(parts.length)requestAnimationFrame(f);else{running=false;cx.clearRect(0,0,cv.width,cv.height)}})()}

/* ---------- start screen ---------- */

const TKEY2='bughunt_teams_v2',AVORD=[0,12,1,13,2,14,3,15,4,16,5,17,6,18,7,19,8,20,9,21,10,22,11,23];
function openPicker(cur,cb){
 let p=$('#avPick');if(!p){p=document.createElement('div');p.id='avPick';document.body.appendChild(p)}
 const row=(g,lab)=>`<div class="pl">${lab}</div><div class="pg">${AVS.map((a,k)=>a.g===g?`<button type="button" data-k="${k}" class="${k===cur?'on':''}" title="${a.n}">${avatarSVG(k,'av')}</button>`:'').join('')}</div>`;
 p.innerHTML=`<div class="pbox"><div class="ph">PICK AN AVATAR</div>${row('b','BOYS')}${row('g','GIRLS')}<button type="button" class="btn ghost" id="pClose">CANCEL</button></div>`;p.classList.remove('hidden');
 p.querySelectorAll('.pg button').forEach(b=>b.onclick=()=>{p.classList.add('hidden');cb(+b.dataset.k)});$('#pClose').onclick=()=>p.classList.add('hidden');
}
function memberRow(m){const r=document.createElement('div');r.className='mrow';r.dataset.av=m.av;
 r.innerHTML=`<button type="button" class="mav" title="Choose avatar">${avatarSVG(m.av,'av')}</button><input type="text" class="mn" maxlength="20" placeholder="Member name" value="${esc(m.name||'')}"><button type="button" class="mx" title="Remove">×</button>`;
 r.querySelector('.mav').onclick=()=>openPicker(+r.dataset.av,k=>{r.dataset.av=k;r.querySelector('.mav').innerHTML=avatarSVG(k,'av')});
 r.querySelector('.mx').onclick=()=>r.remove();return r}
function usedAvs(){return [...document.querySelectorAll('#teamNames .mrow')].map(r=>+r.dataset.av)}
function nextAv(){const u=usedAvs();return AVORD.find(k=>!u.includes(k)) ?? 0}
function buildTeamSetup(){
 const box=$('#teamNames');let saved=null;try{saved=JSON.parse(localStorage.getItem(TKEY2)||'null')}catch(e){}
 let d=[{name:'Team A',members:[]},{name:'Team B',members:[]},{name:'',members:[]},{name:'',members:[]}];
 if(Array.isArray(saved)&&saved.length)d=d.map((x,i)=>saved[i]?{name:saved[i].name||'',members:saved[i].members||[]}:x);
 box.innerHTML=d.map((t,i)=>`<div class="tsetup" data-i="${i}"><div class="tsl">TEAM ${i+1}${i>1?' (OPTIONAL)':''}</div><input type="text" class="tn" placeholder="Team name" maxlength="18" value="${esc(t.name||'')}"><div class="mlist"></div><button type="button" class="btn ghost addm">+ ADD MEMBER</button></div>`).join('')+`<div class="tsbar"><button type="button" class="btn ghost" id="saveTeamsBtn">SAVE TEAMS</button><button type="button" class="btn ghost" id="clearTeamsBtn">CLEAR SAVED</button><span id="teamSaveMsg"></span></div>`;
 box.querySelectorAll('.tsetup').forEach((b,i)=>{const L=b.querySelector('.mlist');
  const ms=(d[i].members&&d[i].members.length)?d[i].members:[{name:'',av:null},{name:'',av:null}];
  ms.forEach(m=>L.appendChild(memberRow({name:m.name,av:m.av==null?nextAv():m.av})));
  b.querySelector('.addm').onclick=()=>{if(L.children.length<6)L.appendChild(memberRow({name:'',av:nextAv()}))}});
 $('#saveTeamsBtn').onclick=()=>{const ok=saveTeams(readTeamSetup(true));$('#teamSaveMsg').textContent=ok?'Saved on this computer.':'Could not save in this browser.'};
 $('#clearTeamsBtn').onclick=()=>{try{localStorage.removeItem(TKEY2)}catch(e){}buildTeamSetup();$('#teamSaveMsg').textContent='Cleared.'};
}
function readTeamSetup(all){return [...document.querySelectorAll('#teamNames .tsetup')].map(b=>({name:b.querySelector('.tn').value.trim(),members:[...b.querySelectorAll('.mrow')].map(r=>({name:r.querySelector('.mn').value.trim(),av:+r.dataset.av})).filter(m=>m.name)})).filter(t=>all?(t.name||t.members.length):t.name)}
function saveTeams(arr){try{localStorage.setItem(TKEY2,JSON.stringify(arr));return localStorage.getItem(TKEY2)!==null}catch(e){return false}}
buildTeamSetup();
function seg(id,key,parse){document.querySelectorAll(id+' button').forEach(b=>b.onclick=()=>{document.querySelectorAll(id+' button').forEach(x=>x.classList.remove('on'));b.classList.add('on');cfg[key]=parse?parse(b.dataset.v):b.dataset.v;if(key==='mode')$('#teamNames').classList.toggle('hidden',cfg.mode!=='teams')})}
seg('#segDiff','level');seg('#segTimer','timer',Number);seg('#segMode','mode');
function startFromCfg(fresh){
 let seed=parseInt($('#seedIn').value,10);if(fresh||!seed)seed=1000+Math.floor(Math.random()*98999);
 let teams=[];if(cfg.mode==='teams'){teams=readTeamSetup(false);if(teams.length<2)teams=[{name:'Team A',members:[]},{name:'Team B',members:[]}]}
 newRound(seed,cfg.level,{timer:cfg.timer,mode:cfg.mode,teams});
}
$('#startBtn').onclick=()=>startFromCfg(false);
try{const sv=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(sv&&sv.faults&&!sv.done&&sv.faults.every(f=>FAULTS.some(x=>x.id===f.id))){$('#resumeBtn').hidden=false;$('#resumeBtn').textContent='RESUME SAVED ROUND #'+sv.seed;$('#resumeBtn').onclick=()=>{S=sv;startUI()}}}catch(e){}
document.querySelector('.panel.cons .ph').addEventListener('click',()=>document.querySelector('.panel.cons').classList.toggle('min'));
/* test hook for the author's checks */
window.__bh={get S(){return S},F,newRound,plant(ids){newRound(1,"hard",{timer:0,mode:"class"});S.faults=ids.map(id=>({id,status:"open",opts:F(id).opts.slice(),wrongTries:0}));startUI()}};
