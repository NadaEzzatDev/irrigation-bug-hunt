const _unoTopPins = [429,444,459,474,489,504,519,534,549,564,584,599,614,629,644,659,674,689]
  .map(x => `<rect x="${x - 3.5}" y="298.5" width="7" height="7"/>`).join('');
const _unoBotPins = [448,463,478,495,512,527,542,575,590,605,620,635,650]
  .map(x => `<rect x="${x - 3.5}" y="454.5" width="7" height="7"/>`).join('');
const _bbHoles = (() => {
  let s = '';
  for (let y = 318; y <= 520; y += 12) for (const x of [323, 339, 366, 382]) s += `<rect x="${x - 2}" y="${y - 2}" width="4" height="4"/>`;
  return s;
})();
const CIRCUIT_SVG = `
<svg viewBox="0 0 720 730" xmlns="http://www.w3.org/2000/svg" class="circuit-svg">
  <defs>
    <linearGradient id="waterGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8cc8ff"/><stop offset="1" stop-color="#3a8ee6"/></linearGradient>
  </defs>

  <!-- Water tube: pump → plant pot -->
  <path d="M100 180 H62 V20 H18 V612 H470 V598" fill="none" stroke="#3a8ee6" stroke-width="7" stroke-linejoin="round" stroke-linecap="round" opacity=".55"/>
  <path class="waterflow" d="M100 180 H62 V20 H18 V612 H470 V598"/>

  <!-- Water tank + pump -->
  <g>
    <rect x="40" y="40" width="174" height="175" rx="8" fill="#e8f3fb" stroke="#5a7a90" stroke-width="2.5"/>
    <rect x="42" y="85" width="170" height="128" rx="6" fill="url(#waterGrad)" opacity=".75"/>
    <rect class="pump-glow" x="94" y="146" width="102" height="60" rx="16" fill="none" stroke="#38bdf8" stroke-width="4"/>
    <rect x="100" y="152" width="90" height="48" rx="12" fill="#e7e7e7" stroke="#333" stroke-width="2"/>
    <text class="pump-label" x="145" y="181" text-anchor="middle" font-family="JetBrains Mono, monospace" font-weight="700" font-size="14" fill="#222">PUMP</text>
    <text x="127" y="66" text-anchor="middle" font-family="JetBrains Mono, monospace" font-weight="700" font-size="15" fill="#2a4a60">Water tank</text>
  </g>

  <!-- L298N H-Bridge -->
  <g>
    <rect x="420" y="40" width="240" height="210" rx="8" fill="#d32f2f" stroke="#222" stroke-width="2"/>
    <rect x="500" y="52" width="80" height="70" rx="3" fill="#1d1d1d"/>
    <g stroke="#555" stroke-width="2"><line x1="510" y1="56" x2="510" y2="118"/><line x1="522" y1="56" x2="522" y2="118"/><line x1="534" y1="56" x2="534" y2="118"/><line x1="546" y1="56" x2="546" y2="118"/><line x1="558" y1="56" x2="558" y2="118"/><line x1="570" y1="56" x2="570" y2="118"/></g>
    <text x="540" y="148" text-anchor="middle" font-family="JetBrains Mono, monospace" font-weight="700" font-size="20" fill="#fff">L298N</text>
    <text x="540" y="166" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" fill="#ffe1e1">H-Bridge motor driver</text>
    <rect x="410" y="94" width="22" height="72" rx="3" fill="#1e88e5" stroke="#222"/>
    <circle cx="421" cy="110" r="6" fill="#ddd" stroke="#333"/><circle cx="421" cy="150" r="6" fill="#ddd" stroke="#333"/>
    <text x="440" y="114" font-family="JetBrains Mono, monospace" font-weight="700" font-size="10.5" fill="#fff">OUT1</text>
    <text x="440" y="154" font-family="JetBrains Mono, monospace" font-weight="700" font-size="10.5" fill="#fff">OUT2</text>
    <rect x="648" y="94" width="22" height="72" rx="3" fill="#1e88e5" stroke="#222"/>
    <circle cx="659" cy="110" r="6" fill="#ddd" stroke="#333"/><circle cx="659" cy="150" r="6" fill="#ddd" stroke="#333"/>
    <text x="640" y="114" text-anchor="end" font-family="JetBrains Mono, monospace" font-weight="700" font-size="10.5" fill="#fff">OUT3</text>
    <text x="640" y="154" text-anchor="end" font-family="JetBrains Mono, monospace" font-weight="700" font-size="10.5" fill="#fff">OUT4</text>
    <rect x="432" y="230" width="72" height="24" rx="3" fill="#1e88e5" stroke="#222"/>
    <circle cx="445" cy="242" r="6" fill="#ddd" stroke="#333"/><circle cx="468" cy="242" r="6" fill="#ddd" stroke="#333"/><circle cx="491" cy="242" r="6" fill="#ddd" stroke="#333"/>
    <g font-family="JetBrains Mono, monospace" font-weight="700" font-size="10" fill="#fff" text-anchor="middle">
      <text x="445" y="222">12V</text><text x="468" y="222">GND</text><text x="491" y="222">5V</text>
      <text x="564" y="228">IN1</text><text x="584" y="228">IN2</text><text x="604" y="228">IN3</text><text x="624" y="228">IN4</text>
    </g>
    <rect x="552" y="236" width="84" height="12" rx="2" fill="#111"/>
    <g fill="#d4af37"><rect x="560" y="238" width="8" height="8"/><rect x="580" y="238" width="8" height="8"/><rect x="600" y="238" width="8" height="8"/><rect x="620" y="238" width="8" height="8"/></g>
  </g>

  <!-- 9V battery -->
  <g>
    <rect x="232" y="160" width="122" height="76" rx="6" fill="#1b1b1b" stroke="#000"/>
    <rect x="300" y="160" width="40" height="76" fill="#e0a100"/>
    <rect x="334" y="160" width="6" height="76" fill="#1b1b1b"/>
    <text x="268" y="206" text-anchor="middle" font-family="JetBrains Mono, monospace" font-weight="700" font-size="24" fill="#fff">9V</text>
    <text x="320" y="202" text-anchor="middle" font-family="JetBrains Mono, monospace" font-weight="700" font-size="9" fill="#1b1b1b" transform="rotate(-90 320 198)">BATTERY</text>
    <rect x="354" y="178" width="10" height="14" fill="#bbb" stroke="#333"/>
    <polygon points="354,208 364,208 366,215 364,222 354,222" fill="#bbb" stroke="#333"/>
    <text x="352" y="176" text-anchor="end" font-family="JetBrains Mono, monospace" font-weight="700" font-size="12" fill="#fff">+</text>
    <text x="352" y="234" text-anchor="end" font-family="JetBrains Mono, monospace" font-weight="700" font-size="12" fill="#fff">−</text>
  </g>

  <!-- Breadboard power rails -->
  <g>
    <rect x="306" y="300" width="84" height="230" rx="5" fill="#f1f0ea" stroke="#b9b6a8" stroke-width="1.5"/>
    <line x1="331" y1="304" x2="331" y2="526" stroke="#2f6fd6" stroke-width="2"/>
    <line x1="374" y1="304" x2="374" y2="526" stroke="#d62828" stroke-width="2"/>
    <g fill="#9c9888">${_bbHoles}</g>
    <text x="331" y="546" text-anchor="middle" font-family="JetBrains Mono, monospace" font-weight="700" font-size="12" fill="#2f6fd6">− rail</text>
    <text x="374" y="546" text-anchor="middle" font-family="JetBrains Mono, monospace" font-weight="700" font-size="12" fill="#d62828">+ rail</text>
    <text x="294" y="420" text-anchor="middle" class="pinD" transform="rotate(-90 294 420)">BREADBOARD</text>
  </g>

  <!-- Arduino UNO -->
  <g>
    <rect x="420" y="412" width="16" height="30" rx="3" fill="#222"/>
    <rect x="420" y="300" width="280" height="160" rx="10" fill="#00878f" stroke="#0b4f54" stroke-width="2"/>
    <rect x="421" y="296" width="276" height="12" rx="2" fill="#111"/>
    <rect x="440" y="452" width="108" height="12" rx="2" fill="#111"/>
    <rect x="566" y="452" width="92" height="12" rx="2" fill="#111"/>
    <g fill="#777">${_unoTopPins}${_unoBotPins}</g>
    <rect x="512" y="372" width="118" height="30" rx="3" fill="#1d1d1d"/>
    <text x="571" y="392" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" fill="#bbb">ATmega328P</text>
    <text x="458" y="355" font-family="JetBrains Mono, monospace" font-weight="700" font-size="22" fill="#fff">Arduino UNO</text>
    <g font-family="JetBrains Mono, monospace" font-weight="700" font-size="10" fill="#fff" text-anchor="middle">
      <text x="644" y="325">D3</text><text x="661" y="325">D2</text>
      <text x="493" y="443">5V</text>
      <text x="575" y="443">A0</text><text x="590" y="443">A1</text>
    </g>
    <text x="514" y="431" text-anchor="middle" font-family="JetBrains Mono, monospace" font-weight="700" font-size="9.5" fill="#fff">GND</text>
    <line x1="512" y1="434" x2="512" y2="450" stroke="#e0f2f1" stroke-width="1"/>
  </g>

  <!-- Plant pot + soil moisture sensor -->
  <g>
    <polygon points="440,585 670,585 650,688 460,688" fill="#b5653a" stroke="#6d3a1e" stroke-width="2"/>
    <rect class="soil" x="446" y="585" width="218" height="20" fill="#8a6a4a"/>
    <path d="M625 585 V512" stroke="#2e7d32" stroke-width="5" fill="none"/>
    <path class="leaf" d="M625 548 C 600 530, 588 540, 590 556 C 605 560, 618 556, 625 548 Z" fill="#43a047"/>
    <path class="leaf" d="M625 532 C 650 512, 664 522, 662 540 C 646 544, 632 540, 625 532 Z" fill="#43a047"/>
    <path class="leaf" d="M625 514 C 612 496, 620 488, 630 492 C 636 500, 632 508, 625 514 Z" fill="#66bb6a"/>
    <polygon points="513,566 525,566 525,660 519,670 513,660" fill="#c9a227" stroke="#6b5410"/>
    <polygon points="545,566 557,566 557,660 551,670 545,660" fill="#c9a227" stroke="#6b5410"/>
    <rect x="503" y="540" width="64" height="28" rx="4" fill="#d32f2f" stroke="#222"/>
    <text x="535" y="559" text-anchor="middle" font-family="JetBrains Mono, monospace" font-weight="700" font-size="8.5" fill="#fff">SOIL SENSOR</text>
    <text x="498" y="562" class="pinD" text-anchor="end" style="font-size:10px">VCC GND SIG</text>
    <text x="455" y="680" font-family="JetBrains Mono, monospace" font-weight="700" font-size="10.5" fill="#ffe9dc">Plant pot</text>
    <text class="moist-text" x="605" y="650" text-anchor="middle" font-family="JetBrains Mono, monospace" font-weight="700" font-size="20" fill="#fff">45%</text>
  </g>

  <!-- WIRES: each has 3 layers — case (outline) + wire (colour) + flow (animated particles) -->
  <g class="circuit-wires"><g id="wires"></g><g id="fx"></g>
  </g>

  <!-- Legend -->
  <g>
    <rect x="20" y="712" width="20" height="4" fill="#d62828"/><text class="legend-txt" x="46" y="718">+ POWER</text>
    <rect x="130" y="712" width="20" height="4" fill="#262626" stroke="#64748b" stroke-width="0.5"/><text class="legend-txt" x="156" y="718">GND</text>
    <rect x="210" y="712" width="20" height="4" fill="#e0a100"/><text class="legend-txt" x="236" y="718">SENSOR SIG</text>
    <rect x="340" y="712" width="20" height="4" fill="#7b3fe4"/><text class="legend-txt" x="366" y="718">ARDUINO ORDERS</text>
    <rect x="500" y="712" width="20" height="4" fill="#3a8ee6"/><text class="legend-txt" x="526" y="718">WATER TUBE</text>
  </g>
</svg>
`;
