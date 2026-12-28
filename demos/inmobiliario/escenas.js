/* Panorámicas ilustrativas para la demo de recorrido 360 (SVG propios de SBM TECH).
   No son fotos reales: representan la distribución y permiten explicar la navegación y las medidas. */
(function (root) {
  'use strict';

  const DEFS = `
    <defs>
      <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#f7f1e7"/><stop offset="1" stop-color="#e8dece"/>
      </linearGradient>
      <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#cfa77c"/><stop offset="1" stop-color="#b98c5e"/>
      </linearGradient>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#9cc9ea"/><stop offset="0.65" stop-color="#dfeaf0"/><stop offset="1" stop-color="#f3e6cf"/>
      </linearGradient>
      <linearGradient id="hill1" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#8aa58a"/><stop offset="1" stop-color="#5f7a63"/>
      </linearGradient>
      <linearGradient id="hill2" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#a9b99a"/><stop offset="1" stop-color="#7b8e6d"/>
      </linearGradient>
      <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#ffffff" stop-opacity="0.32"/><stop offset="1" stop-color="#cfe3ee" stop-opacity="0.12"/>
      </linearGradient>
      <linearGradient id="woodDark" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#5b4030"/><stop offset="1" stop-color="#3d2a1e"/>
      </linearGradient>
      <linearGradient id="sage" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#93a58f"/><stop offset="1" stop-color="#758a73"/>
      </linearGradient>
      <radialGradient id="sun" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stop-color="#fff6d8" stop-opacity="0.95"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/>
      </radialGradient>
      <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="10"/>
      </filter>
    </defs>`;

  function frame(vb, content) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 700" preserveAspectRatio="xMidYMid slice" role="img" aria-hidden="true">' + DEFS + content + '</svg>';
  }

  const sala = frame('', `
    <rect width="1600" height="700" fill="url(#wall)"/>
    <rect y="0" width="1600" height="72" fill="#d9cbb6"/>
    <rect y="72" width="1600" height="10" fill="#c9b89f" opacity="0.7"/>
    <rect y="470" width="1600" height="230" fill="url(#floor)"/>
    <g stroke="#a67e54" stroke-width="2" opacity="0.45">
      <line x1="0" y1="530" x2="1600" y2="530"/><line x1="0" y1="592" x2="1600" y2="592"/><line x1="0" y1="650" x2="1600" y2="650"/>
      <line x1="140" y1="470" x2="100" y2="700"/><line x1="360" y1="470" x2="335" y2="700"/><line x1="590" y1="470" x2="580" y2="700"/><line x1="820" y1="470" x2="820" y2="700"/><line x1="1050" y1="470" x2="1065" y2="700"/><line x1="1275" y1="470" x2="1300" y2="700"/><line x1="1480" y1="470" x2="1512" y2="700"/>
    </g>
    <!-- Ventana amplia -->
    <rect x="96" y="118" width="540" height="360" rx="10" fill="#fdfbf6"/>
    <rect x="116" y="138" width="500" height="320" fill="url(#sky)"/>
    <circle cx="540" cy="196" r="90" fill="url(#sun)"/>
    <path d="M116 390 L250 300 L350 356 L452 276 L616 380 L616 458 L116 458 Z" fill="url(#hill1)"/>
    <path d="M116 414 L262 352 L394 402 L520 344 L616 404 L616 458 L116 458 Z" fill="url(#hill2)" opacity="0.9"/>
    <rect x="356" y="138" width="8" height="320" fill="#fdfbf6"/>
    <rect x="116" y="288" width="500" height="6" fill="#fdfbf6" opacity="0.9"/>
    <rect x="116" y="138" width="500" height="320" fill="url(#glass)"/>
    <rect x="80" y="102" width="34" height="398" rx="14" fill="#d9cdbb"/>
    <rect x="622" y="102" width="34" height="398" rx="14" fill="#d9cdbb"/>
    <rect x="70" y="484" width="596" height="18" rx="4" fill="#e9dfd0"/>
    <!-- Cuadros sobre el sofá -->
    <rect x="742" y="162" width="150" height="116" rx="4" fill="#fffdf8" stroke="#c3ad8f" stroke-width="7"/>
    <rect x="756" y="176" width="122" height="88" fill="#d8b892"/>
    <path d="M756 236 L800 200 L840 228 L878 190 L878 264 L756 264 Z" fill="#9d7a57" opacity="0.75"/>
    <rect x="922" y="140" width="188" height="142" rx="4" fill="#fffdf8" stroke="#c3ad8f" stroke-width="7"/>
    <rect x="937" y="155" width="158" height="112" fill="#b7c1a6"/>
    <circle cx="1016" cy="205" r="34" fill="#e9d8b4"/>
    <!-- Televisor y mueble -->
    <rect x="1172" y="150" width="330" height="196" rx="8" fill="#1d222b"/>
    <rect x="1188" y="166" width="298" height="164" rx="3" fill="#28303d"/>
    <rect x="1120" y="376" width="420" height="112" rx="8" fill="url(#woodDark)"/>
    <rect x="1140" y="392" width="176" height="76" rx="4" fill="#4b3728"/><rect x="1332" y="392" width="186" height="76" rx="4" fill="#4b3728"/>
    <rect x="1164" y="352" width="64" height="26" rx="4" fill="#d9c9ae"/><rect x="1420" y="340" width="54" height="38" rx="6" fill="#9da88f"/>
    <ellipse cx="1160" cy="640" rx="230" ry="22" fill="#000" opacity="0.10" filter="url(#soft)"/>
    <!-- Alfombra, sofá y mesa -->
    <g data-mobiliario>
      <rect x="628" y="516" width="590" height="154" rx="18" fill="#d9c4a4"/>
      <rect x="650" y="530" width="546" height="126" rx="12" fill="#e7d8bd"/>
      <ellipse cx="900" cy="640" rx="290" ry="18" fill="#000" opacity="0.14" filter="url(#soft)"/>
      <rect x="676" y="364" width="470" height="150" rx="26" fill="#8f9c86"/>
      <rect x="690" y="380" width="442" height="102" rx="20" fill="#a6b19c"/>
      <rect x="704" y="338" width="140" height="84" rx="18" fill="#95a28c"/>
      <rect x="852" y="338" width="140" height="84" rx="18" fill="#95a28c"/>
      <rect x="1000" y="338" width="140" height="84" rx="18" fill="#95a28c"/>
      <rect x="724" y="420" width="92" height="64" rx="14" fill="#d6b48d"/>
      <rect x="906" y="424" width="88" height="60" rx="14" fill="#e5d5b8"/>
      <rect x="1080" y="424" width="84" height="60" rx="14" fill="#c9a27b"/>
      <rect x="704" y="506" width="22" height="34" rx="4" fill="#3f3328"/><rect x="1096" y="506" width="22" height="34" rx="4" fill="#3f3328"/>
      <ellipse cx="906" cy="592" rx="170" ry="24" fill="#000" opacity="0.12" filter="url(#soft)"/>
      <rect x="790" y="548" width="224" height="18" rx="9" fill="#6c4d34"/>
      <rect x="812" y="566" width="16" height="52" rx="4" fill="#513926"/><rect x="976" y="566" width="16" height="52" rx="4" fill="#513926"/>
      <rect x="862" y="524" width="86" height="26" rx="4" fill="#e9dfcf"/><rect x="884" y="506" width="40" height="24" rx="4" fill="#9a6a4f"/>
    </g>
    <!-- Comedor -->
    <g data-mobiliario>
      <ellipse cx="356" cy="642" rx="168" ry="18" fill="#000" opacity="0.12" filter="url(#soft)"/>
      <rect x="208" y="500" width="300" height="20" rx="10" fill="#6c4d34"/>
      <rect x="238" y="520" width="18" height="90" rx="5" fill="#513926"/><rect x="460" y="520" width="18" height="90" rx="5" fill="#513926"/>
      <rect x="282" y="472" width="74" height="30" rx="8" fill="#a9b49f"/><rect x="364" y="474" width="66" height="28" rx="8" fill="#d8bfa0"/>
      <rect x="266" y="430" width="96" height="72" rx="8" fill="#7e6a52"/><rect x="376" y="430" width="96" height="72" rx="8" fill="#7e6a52"/>
      <rect x="160" y="480" width="88" height="92" rx="8" fill="#6d5a45"/><rect x="154" y="404" width="18" height="80" rx="6" fill="#6d5a45"/>
      <rect x="468" y="480" width="88" height="92" rx="8" fill="#6d5a45"/><rect x="556" y="404" width="18" height="80" rx="6" fill="#6d5a45"/>
      <line x1="330" y1="72" x2="330" y2="250" stroke="#4b4034" stroke-width="3"/>
      <line x1="392" y1="72" x2="392" y2="290" stroke="#4b4034" stroke-width="3"/>
      <path d="M300 250 L360 250 L348 300 L312 300 Z" fill="#e6c98f"/>
      <path d="M362 290 L422 290 L410 340 L374 340 Z" fill="#e6c98f"/>
    </g>
    <!-- Planta -->
    <g data-mobiliario>
      <ellipse cx="1512" cy="596" rx="74" ry="14" fill="#000" opacity="0.14" filter="url(#soft)"/>
      <path d="M1468 520 L1556 520 L1540 596 L1484 596 Z" fill="#b98f6c"/>
      <path d="M1512 520 C1500 450 1468 420 1452 384 C1492 396 1512 436 1512 520 Z" fill="#6f8a63"/>
      <path d="M1512 520 C1520 456 1552 430 1580 404 C1548 404 1518 440 1512 520 Z" fill="#82996f"/>
      <path d="M1512 520 C1508 460 1494 430 1492 396 C1516 420 1520 458 1512 520 Z" fill="#5f7756"/>
    </g>
  `);

  const cocina = frame('', `
    <rect width="1600" height="700" fill="url(#wall)"/>
    <rect y="470" width="1600" height="230" fill="#b9a58d"/>
    <g stroke="#a8937a" stroke-width="2" opacity="0.55">
      <line x1="0" y1="536" x2="1600" y2="536"/><line x1="0" y1="604" x2="1600" y2="604"/><line x1="0" y1="664" x2="1600" y2="664"/>
      <line x1="160" y1="470" x2="120" y2="700"/><line x1="420" y1="470" x2="400" y2="700"/><line x1="700" y1="470" x2="700" y2="700"/><line x1="980" y1="470" x2="995" y2="700"/><line x1="1260" y1="470" x2="1290" y2="700"/>
    </g>
    <!-- Ventana -->
    <rect x="980" y="96" width="480" height="230" rx="8" fill="#fbf8f1"/>
    <rect x="998" y="114" width="444" height="194" fill="url(#sky)"/>
    <path d="M998 262 L1110 206 L1210 244 L1320 190 L1442 246 L1442 308 L998 308 Z" fill="url(#hill1)"/>
    <rect x="1218" y="114" width="7" height="194" fill="#fbf8f1"/>
    <!-- Alacena superior y campana -->
    <rect x="88" y="112" width="660" height="150" rx="6" fill="url(#sage)"/>
    <g stroke="#64795f" stroke-width="3">
      <line x1="252" y1="112" x2="252" y2="262"/><line x1="418" y1="112" x2="418" y2="262"/><line x1="584" y1="112" x2="584" y2="262"/>
    </g>
    <g fill="#e8e0cf"><rect x="234" y="218" width="6" height="28" rx="3"/><rect x="400" y="218" width="6" height="28" rx="3"/><rect x="566" y="218" width="6" height="28" rx="3"/></g>
    <rect x="820" y="112" width="130" height="92" rx="6" fill="#6f7c72"/>
    <rect x="806" y="204" width="158" height="18" rx="6" fill="#5c6960"/>
    <!-- Cocina baja y encimera -->
    <rect x="88" y="372" width="730" height="160" rx="6" fill="#8e9c8a"/>
    <rect x="88" y="356" width="730" height="22" rx="6" fill="#3f3932"/>
    <g stroke="#6f7f6c" stroke-width="3"><line x1="270" y1="378" x2="270" y2="532"/><line x1="452" y1="378" x2="452" y2="532"/><line x1="634" y1="378" x2="634" y2="532"/></g>
    <g fill="#e5ddcc"><rect x="250" y="396" width="38" height="7" rx="3"/><rect x="432" y="396" width="38" height="7" rx="3"/><rect x="614" y="396" width="38" height="7" rx="3"/></g>
    <rect x="300" y="340" width="180" height="18" rx="4" fill="#c9cfd3"/><rect x="330" y="322" width="120" height="18" rx="4" fill="#aeb7bc"/>
    <rect x="546" y="342" width="170" height="18" rx="4" fill="#2c2c2c"/>
    <g fill="#555"><circle cx="584" cy="351" r="15"/><circle cx="628" cy="351" r="13"/><circle cx="680" cy="351" r="15"/></g>
    <!-- Refrigerador -->
    <rect x="1320" y="168" width="196" height="370" rx="10" fill="#d8dbdd"/>
    <rect x="1320" y="170" width="196" height="130" rx="10" fill="#cdd1d4"/>
    <rect x="1490" y="216" width="8" height="58" rx="4" fill="#7a8187"/><rect x="1490" y="330" width="8" height="78" rx="4" fill="#7a8187"/>
    <!-- Isla y taburetes -->
    <g data-mobiliario>
      <ellipse cx="640" cy="642" rx="270" ry="18" fill="#000" opacity="0.14" filter="url(#soft)"/>
      <rect x="420" y="500" width="450" height="122" rx="10" fill="#6f7c72"/>
      <rect x="404" y="486" width="482" height="24" rx="8" fill="#3f3932"/>
      <rect x="450" y="530" width="130" height="72" rx="6" fill="#7d8b80"/><rect x="596" y="530" width="130" height="72" rx="6" fill="#7d8b80"/><rect x="742" y="530" width="100" height="72" rx="6" fill="#7d8b80"/>
      <rect x="500" y="462" width="70" height="26" rx="6" fill="#c9a27b"/><rect x="620" y="458" width="82" height="30" rx="6" fill="#d9c6a4"/>
      <rect x="390" y="584" width="24" height="64" rx="6" fill="#42352a"/><rect x="876" y="584" width="24" height="64" rx="6" fill="#42352a"/>
      <g fill="#55402f"><rect x="936" y="546" width="76" height="16" rx="8"/><rect x="958" y="562" width="10" height="62" rx="4"/><rect x="982" y="562" width="10" height="62" rx="4"/><rect x="1004" y="562" width="10" height="62" rx="4"/></g>
      <g fill="#55402f"><rect x="1024" y="546" width="76" height="16" rx="8"/><rect x="1046" y="562" width="10" height="62" rx="4"/><rect x="1070" y="562" width="10" height="62" rx="4"/><rect x="1092" y="562" width="10" height="62" rx="4"/></g>
      <line x1="520" y1="72" x2="520" y2="150" stroke="#4b4034" stroke-width="3"/><path d="M486 150 L554 150 L544 192 L496 192 Z" fill="#e6c98f"/>
      <line x1="720" y1="72" x2="720" y2="140" stroke="#4b4034" stroke-width="3"/><path d="M686 140 L754 140 L744 182 L696 182 Z" fill="#e6c98f"/>
    </g>
    <!-- Detalles -->
    <rect x="96" y="70" width="120" height="14" rx="7" fill="#d5c7b3"/>
    <rect x="1220" y="392" width="54" height="72" rx="8" fill="#b6c0aa"/><path d="M1247 392 C1236 356 1222 340 1214 322 C1240 334 1248 362 1247 392 Z" fill="#6f8a63"/>
  `);

  const dormitorio = frame('', `
    <rect width="1600" height="700" fill="url(#wall)"/>
    <rect y="0" width="1600" height="64" fill="#d9cbb6"/>
    <rect y="470" width="1600" height="230" fill="url(#floor)"/>
    <g stroke="#a67e54" stroke-width="2" opacity="0.45">
      <line x1="0" y1="540" x2="1600" y2="540"/><line x1="0" y1="610" x2="1600" y2="610"/>
      <line x1="180" y1="470" x2="150" y2="700"/><line x1="460" y1="470" x2="450" y2="700"/><line x1="760" y1="470" x2="760" y2="700"/><line x1="1060" y1="470" x2="1075" y2="700"/><line x1="1350" y1="470" x2="1378" y2="700"/>
    </g>
    <!-- Ventana -->
    <rect x="1000" y="112" width="500" height="330" rx="10" fill="#fbf8f1"/>
    <rect x="1018" y="130" width="464" height="294" fill="url(#sky)"/>
    <path d="M1018 372 L1148 286 L1254 340 L1364 262 L1482 344 L1482 424 L1018 424 Z" fill="url(#hill1)"/>
    <path d="M1018 396 L1160 340 L1288 384 L1404 336 L1482 386 L1482 424 L1018 424 Z" fill="url(#hill2)"/>
    <rect x="1250" y="130" width="7" height="294" fill="#fbf8f1"/>
    <rect x="1018" y="130" width="464" height="294" fill="url(#glass)"/>
    <rect x="986" y="96" width="30" height="362" rx="14" fill="#d9cdbb"/><rect x="1484" y="96" width="30" height="362" rx="14" fill="#d9cdbb"/>
    <!-- Cuadro y luz -->
    <rect x="666" y="122" width="250" height="112" rx="4" fill="#fffdf8" stroke="#c3ad8f" stroke-width="7"/>
    <rect x="682" y="138" width="218" height="80" fill="#c7b08e"/><path d="M682 200 L748 162 L800 190 L850 156 L900 198 L900 218 L682 218 Z" fill="#957a5a" opacity="0.8"/>
    <!-- Clóset -->
    <g data-mobiliario>
      <rect x="70" y="120" width="370" height="430" rx="8" fill="#8b6d52"/>
      <rect x="88" y="140" width="164" height="390" rx="4" fill="#a18162"/><rect x="262" y="140" width="160" height="390" rx="4" fill="#a18162"/>
      <rect x="238" y="300" width="8" height="72" rx="4" fill="#e2d6c1"/><rect x="268" y="300" width="8" height="72" rx="4" fill="#e2d6c1"/>
    </g>
    <!-- Cama -->
    <g data-mobiliario>
      <ellipse cx="770" cy="660" rx="330" ry="20" fill="#000" opacity="0.14" filter="url(#soft)"/>
      <rect x="500" y="286" width="540" height="170" rx="16" fill="#7d6a57"/>
      <rect x="520" y="304" width="500" height="120" rx="12" fill="#a08a72"/>
      <g fill="#efe6d6"><rect x="566" y="392" width="172" height="62" rx="16"/><rect x="770" y="392" width="172" height="62" rx="16"/></g>
      <g fill="#d8c3a4"><rect x="600" y="410" width="112" height="26" rx="10"/><rect x="800" y="410" width="112" height="26" rx="10"/></g>
      <rect x="490" y="450" width="560" height="150" rx="18" fill="#f3ecdf"/>
      <path d="M490 478 L1050 478 L1060 548 C1010 584 900 600 770 600 C640 600 530 584 480 548 Z" fill="#c9b396"/>
      <path d="M490 470 L1050 470 L1050 512 C930 538 610 538 490 512 Z" fill="#8da08a"/>
      <!-- Mesitas -->
      <rect x="396" y="470" width="100" height="102" rx="8" fill="#6b523c"/><rect x="410" y="490" width="72" height="14" rx="4" fill="#8a6c50"/><rect x="410" y="522" width="72" height="14" rx="4" fill="#8a6c50"/>
      <rect x="1046" y="470" width="108" height="102" rx="8" fill="#6b523c"/><rect x="1062" y="490" width="76" height="14" rx="4" fill="#8a6c50"/><rect x="1062" y="522" width="76" height="14" rx="4" fill="#8a6c50"/>
      <rect x="428" y="410" width="36" height="60" rx="8" fill="#e6d6b6"/><path d="M428 418 L464 418 L458 380 L434 380 Z" fill="#e9d6a6"/>
      <rect x="1080" y="416" width="36" height="54" rx="8" fill="#e6d6b6"/><path d="M1080 422 L1116 422 L1110 386 L1086 386 Z" fill="#e9d6a6"/>
    </g>
    <!-- Alfombra -->
    <g data-mobiliario>
      <rect x="510" y="592" width="540" height="74" rx="22" fill="#d7c6aa" opacity="0.9"/>
      <rect x="530" y="604" width="500" height="50" rx="16" fill="#e6d9c1" opacity="0.9"/>
    </g>
    <!-- Planta -->
    <g data-mobiliario>
      <path d="M1488 540 L1560 540 L1546 620 L1502 620 Z" fill="#b98f6c"/>
      <path d="M1524 540 C1514 468 1484 438 1468 404 C1506 416 1524 456 1524 540 Z" fill="#6f8a63"/>
      <path d="M1524 540 C1530 476 1558 450 1584 424 C1554 426 1528 460 1524 540 Z" fill="#82996f"/>
    </g>
  `);

  const bano = frame('', `
    <rect width="1600" height="700" fill="#e9eceb"/>
    <rect y="470" width="1600" height="230" fill="#cfd6d4"/>
    <g stroke="#dde2df" stroke-width="2">
      ${Array.from({ length: 12 }, (_, i) => `<line x1="${i * 140}" y1="0" x2="${i * 140}" y2="700"/>`).join('')}
      ${Array.from({ length: 6 }, (_, i) => `<line x1="0" y1="${i * 120}" x2="1600" y2="${i * 120}"/>`).join('')}
    </g>
    <!-- Ducha -->
    <rect x="70" y="110" width="470" height="450" rx="10" fill="#dfe8e8"/>
    <rect x="92" y="132" width="426" height="410" rx="6" fill="#cbd9db"/>
    <rect x="92" y="132" width="426" height="410" rx="6" fill="url(#glass)"/>
    <rect x="270" y="128" width="70" height="20" rx="8" fill="#8a959a"/>
    <line x1="305" y1="70" x2="305" y2="128" stroke="#8a959a" stroke-width="7"/>
    <circle cx="305" cy="150" r="26" fill="#9aa5aa"/><circle cx="305" cy="150" r="16" fill="#7d888d"/>
    <rect x="520" y="120" width="18" height="450" rx="4" fill="#b8c3c6"/>
    <rect x="472" y="320" width="12" height="78" rx="5" fill="#c7cfd1"/>
    <!-- Lavadero y espejo -->
    <g data-mobiliario>
      <rect x="700" y="120" width="360" height="220" rx="14" fill="#b9d1cf"/>
      <rect x="716" y="136" width="328" height="188" rx="8" fill="#d6e7e6"/>
      <rect x="690" y="356" width="420" height="150" rx="10" fill="#7a6652"/>
      <rect x="676" y="344" width="448" height="24" rx="8" fill="#e7e2d8"/>
      <rect x="822" y="310" width="156" height="46" rx="14" fill="#fbfaf6"/>
      <rect x="878" y="272" width="44" height="44" rx="6" fill="#b6bfc2"/>
      <rect x="726" y="394" width="150" height="80" rx="6" fill="#8a735d"/><rect x="930" y="394" width="150" height="80" rx="6" fill="#8a735d"/>
      <circle cx="792" cy="432" r="6" fill="#e7dcc7"/><circle cx="1012" cy="432" r="6" fill="#e7dcc7"/>
    </g>
    <!-- Inodoro -->
    <g data-mobiliario>
      <path d="M1230 420 C1230 380 1330 380 1330 420 L1338 520 C1338 560 1222 560 1222 520 Z" fill="#fbfaf6"/>
      <rect x="1218" y="330" width="124" height="76" rx="10" fill="#f3f1ea"/>
      <ellipse cx="1280" cy="470" rx="44" ry="22" fill="#dfe6e4"/>
      <rect x="1372" y="420" width="10" height="78" rx="5" fill="#aab3b5"/>
    </g>
    <!-- Toalla y planta -->
    <rect x="1136" y="190" width="16" height="180" rx="8" fill="#9aa4a7"/>
    <rect x="1100" y="206" width="90" height="120" rx="10" fill="#c9b89f"/>
    <g data-mobiliario>
      <path d="M1470 500 L1552 500 L1538 610 L1484 610 Z" fill="#b9c2be"/>
      <path d="M1512 500 C1500 436 1472 410 1458 380 C1494 390 1512 430 1512 500 Z" fill="#6f8a63"/>
      <path d="M1512 500 C1520 446 1546 422 1572 400 C1544 402 1516 440 1512 500 Z" fill="#82996f"/>
    </g>
  `);

  const lote = frame('', `
    <rect width="1600" height="700" fill="url(#sky)"/>
    <circle cx="1180" cy="130" r="150" fill="url(#sun)"/>
    <g fill="#ffffff" opacity="0.85">
      <ellipse cx="330" cy="130" rx="120" ry="30"/><ellipse cx="430" cy="112" rx="90" ry="28"/><ellipse cx="250" cy="118" rx="70" ry="22"/>
      <ellipse cx="1380" cy="176" rx="100" ry="24"/><ellipse cx="1470" cy="166" rx="70" ry="20"/>
    </g>
    <path d="M0 360 L180 250 L340 330 L520 230 L720 336 L900 250 L1090 340 L1280 260 L1460 344 L1600 280 L1600 470 L0 470 Z" fill="url(#hill1)"/>
    <path d="M0 420 L220 348 L430 404 L660 340 L890 406 L1100 352 L1320 414 L1600 356 L1600 470 L0 470 Z" fill="url(#hill2)"/>
    <rect y="452" width="1600" height="248" fill="#9db180"/>
    <rect y="452" width="1600" height="30" fill="#8fa477"/>
    <g stroke="#7f956a" stroke-width="3" opacity="0.7">
      <line x1="80" y1="560" x2="160" y2="520"/><line x1="300" y1="630" x2="380" y2="590"/><line x1="640" y1="530" x2="720" y2="500"/><line x1="1000" y1="640" x2="1080" y2="604"/><line x1="1340" y1="548" x2="1420" y2="516"/>
    </g>
    <!-- Lote delimitado en perspectiva -->
    <g>
      <path d="M330 700 L470 470 L1110 470 L1500 700 Z" fill="#b9c99c" opacity="0.65"/>
      <path d="M330 700 L470 470 L1110 470 L1500 700" fill="none" stroke="#f4efe2" stroke-width="9" stroke-dasharray="26 18"/>
      <g fill="#6b4a33">
        <rect x="462" y="444" width="16" height="62" rx="4"/><rect x="1102" y="444" width="16" height="62" rx="4"/>
        <rect x="320" y="664" width="20" height="74" rx="5"/><rect x="1482" y="664" width="20" height="74" rx="5"/>
      </g>
      <g fill="#f0d58a"><circle cx="470" cy="448" r="10"/><circle cx="1110" cy="448" r="10"/><circle cx="330" cy="668" r="12"/><circle cx="1492" cy="668" r="12"/></g>
    </g>
    <!-- Calle lateral -->
    <path d="M1140 700 L1600 606 L1600 700 Z" fill="#c9c2b5"/>
    <line x1="1240" y1="700" x2="1600" y2="628" stroke="#f3efe5" stroke-width="7" stroke-dasharray="30 24"/>
    <!-- Árboles y pasto -->
    <g>
      <rect x="130" y="430" width="16" height="170" fill="#6d5137"/><circle cx="138" cy="392" r="82" fill="#6f8a5e"/><circle cx="86" cy="424" r="54" fill="#7d9968"/><circle cx="192" cy="430" r="58" fill="#5f7c51"/>
      <rect x="1010" y="452" width="12" height="96" fill="#6d5137"/><circle cx="1016" cy="432" r="54" fill="#6f8a5e"/><circle cx="970" cy="458" r="38" fill="#7d9968"/>
    </g>
  `);

  const via = frame('', `
    <rect width="1600" height="700" fill="url(#sky)"/>
    <circle cx="1280" cy="120" r="150" fill="url(#sun)"/>
    <path d="M0 320 L220 220 L420 300 L620 210 L840 316 L1060 232 L1280 318 L1480 240 L1600 280 L1600 420 L0 420 Z" fill="url(#hill1)"/>
    <path d="M0 380 L240 320 L470 366 L700 314 L940 372 L1180 322 L1420 376 L1600 330 L1600 420 L0 420 Z" fill="url(#hill2)"/>
    <rect y="410" width="1600" height="290" fill="#a6b78a"/>
    <!-- Casas al fondo -->
    <g>
      <rect x="470" y="286" width="220" height="134" rx="6" fill="#e8dcc7"/><path d="M450 292 L580 220 L710 292 Z" fill="#a9705a"/><rect x="520" y="330" width="46" height="46" rx="4" fill="#8fb2c4"/><rect x="590" y="330" width="46" height="46" rx="4" fill="#8fb2c4"/><rect x="556" y="374" width="48" height="46" rx="4" fill="#6b4f3a"/>
      <rect x="930" y="270" width="260" height="150" rx="6" fill="#f0e6d4"/><path d="M910 278 L1060 198 L1210 278 Z" fill="#8a6049"/><rect x="966" y="320" width="52" height="52" rx="4" fill="#8fb2c4"/><rect x="1050" y="320" width="52" height="52" rx="4" fill="#8fb2c4"/><rect x="1128" y="340" width="44" height="80" rx="4" fill="#6b4f3a"/>
    </g>
    <!-- Pista y vereda -->
    <path d="M0 700 L320 470 L1280 470 L1600 700 Z" fill="#777b7e"/>
    <path d="M0 700 L320 470 L380 470 L120 700 Z" fill="#d9d3c5"/>
    <path d="M1600 700 L1280 470 L1220 470 L1480 700 Z" fill="#d9d3c5"/>
    <path d="M800 470 L800 700" stroke="#f4efe2" stroke-width="9" stroke-dasharray="42 34" opacity="0.9"/>
    <!-- Árboles laterales -->
    <g>
      <rect x="180" y="360" width="18" height="150" fill="#6d5137"/><circle cx="189" cy="330" r="78" fill="#6f8a5e"/><circle cx="140" cy="356" r="48" fill="#7d9968"/><circle cx="236" cy="360" r="52" fill="#5f7c51"/>
      <rect x="1390" y="350" width="18" height="150" fill="#6d5137"/><circle cx="1399" cy="320" r="80" fill="#6f8a5e"/><circle cx="1350" cy="350" r="50" fill="#7d9968"/><circle cx="1448" cy="356" r="54" fill="#5f7c51"/>
    </g>
    <!-- Cartel de calle -->
    <g>
      <rect x="1258" y="296" width="16" height="180" rx="4" fill="#7b8488"/>
      <rect x="1188" y="252" width="164" height="60" rx="8" fill="#1d6b5a"/>
      <text x="1270" y="290" text-anchor="middle" font-family="Arial, sans-serif" font-size="21" font-weight="700" fill="#ffffff">Calle Los Laureles</text>
    </g>
  `);

  root.INMO_PANORAMAS = {
    sala: {
      nombre: 'Sala-comedor', svg: sala,
      foto: 'assets/fotos/sala-comedor.webp',
      alt: 'Sala-comedor amoblada con sofá, mesa de centro, ventanal y muro de madera',
      fuente: 'banco fotográfico Unsplash',
    },
    cocina: {
      nombre: 'Cocina', svg: cocina,
      foto: 'assets/fotos/cocina.webp',
      alt: 'Cocina moderna con refrigerador, muebles blancos, isla con taburetes y microondas',
      fuente: 'banco fotográfico Unsplash',
    },
    dormitorio: {
      nombre: 'Dormitorio principal', svg: dormitorio,
      foto: 'assets/fotos/dormitorio.webp',
      alt: 'Dormitorio principal con cama de dos plazas, veladores y ventana con cortinas',
      fuente: 'banco fotográfico Unsplash',
    },
    bano: {
      nombre: 'Baño', svg: bano,
      foto: 'assets/fotos/bano.webp',
      alt: 'Baño moderno con ducha de vidrio, mueble de lavadero, espejo y sanitario',
      fuente: 'banco fotográfico Unsplash',
    },
    lote: {
      nombre: 'Frente del lote', svg: lote,
      foto: 'assets/fotos/lote-frente.webp',
      alt: 'Vista referencial de un lote con vereda, área verde y viviendas vecinas',
      fuente: 'banco fotográfico Unsplash',
    },
    via: {
      nombre: 'Vía principal', svg: via,
      foto: 'assets/fotos/via-principal.webp',
      alt: 'Vista referencial de una calle residencial asfaltada con casas y montañas al fondo',
      fuente: 'imagen referencial generada con Pollinations (Flux)',
    },
  };
}(typeof globalThis === 'undefined' ? this : globalThis));
