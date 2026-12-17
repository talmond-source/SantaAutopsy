/* ---------- SVG art (anatomical/illustrative, flat colors, margin labels) ---------- */
const ART = {};
function L(px,py,tx,ty,text,sub,side){ // leader line from point to margin label
  const left = side ? side==='end' : tx < px;
  const anchor = left ? 'end' : 'start';
  const kx = left ? tx+8 : tx-8;
  let s = `<polyline class="lead" points="${px},${py} ${kx},${ty} ${tx+(left?6:-6)},${ty}"/><circle cx="${px}" cy="${py}" r="2.6" fill="#55667c"/>`;
  s += `<text class="lbl" x="${tx}" y="${ty+5}" text-anchor="${anchor}">${text}</text>`;
  if(sub) s += `<text class="lbls" x="${tx}" y="${ty+21}" text-anchor="${anchor}">${sub}</text>`;
  return s;
}
function svgWrap(vb, inner){ return `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" role="img">${inner}<g class="hslayer"></g></svg>`; }
const SKIN='#f1c7a6', SKIN_D='#c9977a', SKIN_L='#f7d8be';

/* 1. External exam: body on the table, sheet over the legs */
ART.body = () => svgWrap('0 0 900 600', `
  <defs><linearGradient id="tbl" x1="0" x2="1"><stop offset="0" stop-color="#c3ced9"/><stop offset=".5" stop-color="#e3e9ef"/><stop offset="1" stop-color="#c3ced9"/></linearGradient></defs>
  <rect x="245" y="14" width="410" height="578" rx="20" fill="url(#tbl)" stroke="#9aa8b6" stroke-width="2"/>
  <rect x="262" y="30" width="376" height="546" rx="14" fill="none" stroke="#b2bfcc" stroke-dasharray="3 5"/>
  <!-- arms (outline stroke under skin stroke) -->
  <path d="M322 196 Q272 262 268 402" stroke="${SKIN_D}" stroke-width="52" fill="none" stroke-linecap="round"/>
  <path d="M578 196 Q628 262 632 402" stroke="${SKIN_D}" stroke-width="52" fill="none" stroke-linecap="round"/>
  <path d="M322 196 Q272 262 268 402" stroke="${SKIN}" stroke-width="48" fill="none" stroke-linecap="round"/>
  <path d="M578 196 Q628 262 632 402" stroke="${SKIN}" stroke-width="48" fill="none" stroke-linecap="round"/>
  <!-- torso -->
  <path d="M330 168 C300 174 286 200 289 240 L293 330 C291 384 312 424 344 434 L556 434 C588 424 609 384 607 330 L611 240 C614 200 600 174 570 168 Z" fill="${SKIN}" stroke="${SKIN_D}" stroke-width="2"/>
  <ellipse cx="450" cy="345" rx="128" ry="88" fill="${SKIN_L}"/>
  <path d="M352 300 C380 268 520 268 548 300" stroke="${SKIN_D}" stroke-width="1.4" fill="none" opacity=".6"/>
  <ellipse cx="450" cy="360" rx="5" ry="7" fill="${SKIN_D}" opacity=".7"/>
  <!-- sheet -->
  <path d="M276 412 L624 412 L646 592 L254 592 Z" fill="#d9e6f1" stroke="#a9bfd3" stroke-width="2"/>
  <path d="M330 430 L318 590 M400 428 L396 590 M470 428 L478 590 M545 430 L566 590" stroke="#b8cde0" stroke-width="2"/>
  <path d="M276 412 C330 426 570 426 624 412" stroke="#a9bfd3" stroke-width="3" fill="none"/>
  <!-- hands -->
  <ellipse cx="268" cy="428" rx="24" ry="30" fill="${SKIN}" stroke="${SKIN_D}" stroke-width="2"/>
  <ellipse cx="632" cy="428" rx="24" ry="30" fill="${SKIN}" stroke="${SKIN_D}" stroke-width="2"/>
  <g fill="#9ca8cf" stroke="#7b86b0" stroke-width=".8">
    <ellipse cx="256" cy="452" rx="4" ry="5"/><ellipse cx="266" cy="456" rx="4" ry="5"/><ellipse cx="276" cy="455" rx="4" ry="5"/>
    <ellipse cx="624" cy="455" rx="4" ry="5"/><ellipse cx="634" cy="456" rx="4" ry="5"/><ellipse cx="644" cy="452" rx="4" ry="5"/>
  </g>
  <!-- neck + head -->
  <rect x="420" y="140" width="60" height="44" fill="${SKIN}" stroke="${SKIN_D}" stroke-width="2"/>
  <ellipse cx="450" cy="95" rx="58" ry="66" fill="${SKIN}" stroke="${SKIN_D}" stroke-width="2"/>
  <path d="M392 92 C388 40 420 24 450 24 C482 24 512 40 508 92 C500 60 480 46 450 46 C420 46 400 60 392 92 Z" fill="#f4f6f8" stroke="#c8d0d8"/>
  <path d="M424 86 q10 6 20 0 M456 86 q10 6 20 0" stroke="#8a6250" stroke-width="2.2" fill="none"/>
  <g fill="#c2454f" opacity=".85"><circle cx="430" cy="80" r="1.4"/><circle cx="437" cy="77" r="1.1"/><circle cx="466" cy="78" r="1.3"/><circle cx="472" cy="81" r="1.1"/><circle cx="441" cy="94" r="1"/><circle cx="460" cy="95" r="1"/></g>
  <ellipse cx="450" cy="106" rx="10" ry="8" fill="#e59a92"/>
  <circle cx="420" cy="110" r="10" fill="#efa3a3" opacity=".55"/><circle cx="480" cy="110" r="10" fill="#efa3a3" opacity=".55"/>
  <!-- beard + mustache -->
  <path d="M394 108 C392 160 412 214 450 226 C488 214 508 160 506 108 C496 134 476 150 450 150 C424 150 404 134 394 108 Z" fill="#f7f8fa" stroke="#cdd4db" stroke-width="1.5"/>
  <path d="M412 168 q6 20 18 30 M488 168 q-6 20 -18 30 M450 160 v40" stroke="#dde2e8" stroke-width="2" fill="none"/>
  <path d="M438 140 q12 6 24 0" stroke="#8c6f9c" stroke-width="5" fill="none" stroke-linecap="round"/>
  <path d="M450 128 C436 118 414 122 404 134 C420 132 436 136 450 134 C464 136 480 132 496 134 C486 122 464 118 450 128 Z" fill="#f2f4f6" stroke="#cdd4db"/>
  <g fill="#7a4b2e"><circle cx="431" cy="184" r="3"/><circle cx="437" cy="190" r="2"/><path d="M462 194 l6 -2 l2 5 l-5 3 z"/><circle cx="452" cy="204" r="2.4"/><circle cx="472" cy="180" r="1.8"/></g>
  ${L(450,82,215,60,'Head and face')}
  ${L(450,190,215,190,'Beard')}
  ${L(450,140,685,120,'Mouth and lips')}
  ${L(560,330,685,300,'Belly (abdomen)')}
  ${L(632,452,685,470,'Fingertips')}
  ${L(330,520,215,530,'Sheet over legs')}
`);

/* 2. Time of death: draped body, probe thermometer, wall thermometer, frosty window */
ART.tod = () => svgWrap('0 0 900 520', `
  <rect x="0" y="0" width="900" height="520" fill="#f4f8fc"/>
  <rect x="610" y="40" width="200" height="150" rx="8" fill="#cfe2f2" stroke="#8aa6c0" stroke-width="4"/>
  <path d="M710 40 v150 M610 115 h200" stroke="#8aa6c0" stroke-width="4"/>
  <g fill="#fff">${[...Array(18)].map((_,i)=>`<circle cx="${622+(i*37)%180}" cy="${52+(i*29)%128}" r="${1.5+(i%3)}"/>`).join('')}</g>
  <path d="M612 186 q30 -18 60 -4 q40 -16 80 0 q30 -10 56 2 v4 h-196z" fill="#fff"/>
  <!-- wall thermometer -->
  <rect x="520" y="50" width="44" height="190" rx="22" fill="#fff" stroke="#8aa6c0" stroke-width="2"/>
  <rect x="537" y="66" width="10" height="150" rx="5" fill="#e9eef3"/>
  <rect x="537" y="176" width="10" height="40" rx="5" fill="#c9343c"/><circle cx="542" cy="222" r="12" fill="#c9343c"/>
  ${[0,1,2,3,4,5].map(i=>`<path d="M550 ${80+i*24} h8" stroke="#8aa6c0" stroke-width="1.5"/>`).join('')}
  <!-- table + draped body -->
  <rect x="80" y="330" width="460" height="22" rx="6" fill="#b9c5d1"/><rect x="110" y="352" width="14" height="140" fill="#9aa8b6"/><rect x="496" y="352" width="14" height="140" fill="#9aa8b6"/>
  <path d="M100 330 C100 300 120 286 150 284 C175 250 230 236 280 252 C340 226 420 232 450 262 C480 270 512 290 520 330 Z" fill="#d9e6f1" stroke="#a9bfd3" stroke-width="2"/>
  <path d="M150 284 C170 296 175 316 170 330 M280 252 C300 280 300 310 296 330 M450 262 C440 290 444 316 450 330" stroke="#b8cde0" stroke-width="2" fill="none"/>
  <ellipse cx="128" cy="296" rx="30" ry="26" fill="${SKIN}" stroke="${SKIN_D}" stroke-width="2"/>
  <path d="M104 300 C104 322 118 334 136 332 C150 330 158 318 156 304 C146 312 120 312 104 300Z" fill="#f7f8fa" stroke="#cdd4db"/>
  <!-- probe thermometer -->
  <rect x="300" y="120" width="120" height="70" rx="10" fill="#22303f"/><rect x="312" y="132" width="96" height="34" rx="4" fill="#9fe3b8"/>
  <text x="360" y="156" text-anchor="middle" font-family="Consolas,monospace" font-size="20" fill="#0f2238">--.-°F</text>
  <path d="M360 190 C360 230 330 250 300 262" stroke="#5c6a78" stroke-width="4" fill="none"/>
  <!-- clock -->
  <circle cx="200" cy="120" r="52" fill="#fff" stroke="#16314f" stroke-width="5"/>
  ${[...Array(12)].map((_,i)=>{const a=i*Math.PI/6;return `<path d="M${200+42*Math.sin(a)} ${120-42*Math.cos(a)} L${200+48*Math.sin(a)} ${120-48*Math.cos(a)}" stroke="#16314f" stroke-width="3"/>`}).join('')}
  <path d="M200 120 L187 133" stroke="#16314f" stroke-width="5" stroke-linecap="round"/><path d="M200 120 L200 160" stroke="#16314f" stroke-width="3" stroke-linecap="round"/>
  <text x="200" y="196" text-anchor="middle" class="lbls">7:30 AM, Dec 18</text>
  ${L(542,140,640,262,'Workshop thermometer')}
  ${L(360,150,420,60,'Body thermometer')}
  ${L(128,296,40,240,'Jaw')}
  ${L(710,110,860,230,'Window')}
`);

/* 3. X-ray of the abdomen (taken before the body is opened) */
function discChain(x,y,n,ang){ // stack of bright discs seen edge-on
  let s=`<g transform="translate(${x},${y}) rotate(${ang})">`;
  for(let i=0;i<n;i++) s+=`<rect x="${i*7.5}" y="-8" width="6.5" height="16" rx="1.5" fill="#fbfdff"/>`;
  return s+`</g>`;
}
ART.xray = () => svgWrap('0 0 900 600', `
  <rect x="200" y="10" width="500" height="580" rx="10" fill="#0b0d10"/>
  <path d="M250 40 C260 300 270 470 300 580 L600 580 C630 470 640 300 650 40 Z" fill="#2a2e33"/>
  <!-- ribs -->
  <g stroke="#8d949c" stroke-width="7" fill="none" opacity=".85">
    ${[0,1,2,3,4].map(i=>`<path d="M440 ${60+i*34} C380 ${50+i*34} 300 ${70+i*36} 268 ${120+i*40}"/><path d="M460 ${60+i*34} C520 ${50+i*34} 600 ${70+i*36} 632 ${120+i*40}"/>`).join('')}
  </g>
  <!-- diaphragm domes -->
  <path d="M262 250 C300 190 380 196 440 236 M460 236 C520 196 600 190 638 250" stroke="#4c535b" stroke-width="3" fill="none"/>
  <path d="M290 232 C320 196 380 200 420 226 C380 214 330 214 290 232 Z" fill="#000"/>
  <!-- liver / organ shadows -->
  <path d="M262 252 C320 236 420 242 440 262 C420 320 340 340 270 330 Z" fill="#454b52"/>
  <!-- spine -->
  ${[...Array(11)].map((_,i)=>`<rect x="432" y="${48+i*42}" width="36" height="34" rx="6" fill="#b4bac1"/><rect x="420" y="${58+i*42}" width="60" height="10" rx="4" fill="#9aa1a9"/>`).join('')}
  <!-- pelvis -->
  <path d="M300 520 C300 470 360 450 420 500 L420 580 L320 580 Z M600 520 C600 470 540 450 480 500 L480 580 L580 580 Z" fill="#a9b0b8"/>
  <!-- gas in bowel (dark) -->
  <g fill="#14171a" opacity=".9"><ellipse cx="530" cy="300" rx="44" ry="22"/><ellipse cx="350" cy="420" rx="30" ry="14"/><ellipse cx="560" cy="430" rx="26" ry="12"/><ellipse cx="400" cy="380" rx="20" ry="10"/><ellipse cx="500" cy="470" rx="22" ry="10"/></g>
  <!-- bright dense objects -->
  ${discChain(505,302,6,-12)}
  ${discChain(350,404,2,70)}${discChain(366,404,2,70)}
  ${discChain(538,440,2,-60)}${discChain(552,446,2,-60)}
  <text x="686" y="34" fill="#9aa1a9" font-size="13" font-family="Consolas,monospace" text-anchor="end">NP-1218  ABDOMEN</text>
  <text x="216" y="36" fill="#d7dce1" font-size="18" font-weight="bold" font-family="Consolas,monospace">R</text>
  ${L(446,100,150,90,'Spine (backbone)')}
  ${L(292,150,150,170,'Ribs')}
  ${L(330,520,150,520,'Hip bones')}
  ${L(600,226,760,200,'Diaphragm','breathing muscle')}
`);

/* 4. Organ map after the Y-incision (clickable organs) */
ART.organs = () => svgWrap('0 0 900 620', `
  <path d="M300 20 C260 40 250 90 252 160 L258 420 C260 520 300 600 340 610 L560 610 C600 600 640 520 642 420 L648 160 C650 90 640 40 600 20 Z" fill="#f6dccb" stroke="${SKIN_D}" stroke-width="3"/>
  <path d="M290 40 C290 200 300 420 330 590 L570 590 C600 420 610 200 610 40" fill="#f0cbb8" opacity=".55"/>
  <g class="organ" data-organ="trachea"><rect x="438" y="26" width="24" height="90" rx="8" fill="#e8c3b6" stroke="#b98c7e" stroke-width="2"/>${[0,1,2,3,4,5,6].map(i=>`<path d="M440 ${36+i*11} h20" stroke="#b98c7e" stroke-width="2"/>`).join('')}</g>
  <g class="organ" data-organ="lungs">
    <path d="M436 112 C380 100 326 142 320 222 C315 292 330 334 358 338 C400 334 426 302 432 262 Z" fill="#e7a2a8" stroke="#b56d76" stroke-width="2.5"/>
    <path d="M464 112 C520 100 576 142 582 222 C588 292 572 334 544 338 C518 336 502 322 497 302 C512 280 504 250 482 250 Z" fill="#e7a2a8" stroke="#b56d76" stroke-width="2.5"/>
    <path d="M330 210 C360 220 400 214 428 196 M336 280 C360 272 392 276 418 290 M500 168 C530 200 560 240 576 270" stroke="#b56d76" stroke-width="1.8" fill="none"/>
  </g>
  <g class="organ" data-organ="heart"><path d="M446 226 C476 212 528 234 522 276 C516 312 476 324 458 330 C442 304 428 270 446 226 Z" fill="#b8443f" stroke="#82302c" stroke-width="2.5"/><path d="M466 230 C462 270 466 300 476 320" stroke="#e9d27a" stroke-width="4" fill="none"/></g>
  <path d="M300 344 C360 318 420 330 450 346 C480 330 540 318 600 344" stroke="#c48874" stroke-width="5" fill="none"/>
  <g class="organ" data-organ="liver"><path d="M300 352 C350 336 440 342 472 358 C462 392 420 410 368 414 C330 414 300 390 300 352 Z" fill="#8b3a2e" stroke="#5d241c" stroke-width="2.5"/><path d="M400 346 C404 370 410 392 420 404" stroke="#5d241c" stroke-width="1.6" fill="none"/></g>
  <g class="organ" data-organ="stomach"><path d="M480 352 C520 336 578 344 574 386 C569 428 522 444 496 434 C478 428 466 412 476 400 C496 406 518 396 514 380 C506 370 486 376 480 352 Z" fill="#e7a090" stroke="#b0685a" stroke-width="2.5"/></g>
  <g class="organ" data-organ="largeint"><path d="M346 588 L346 458 Q346 432 372 432 L530 432 Q556 432 556 458 L556 588" stroke="#9c6a4b" stroke-width="32" fill="none"/><path d="M346 588 L346 458 Q346 432 372 432 L530 432 Q556 432 556 458 L556 588" stroke="#c99470" stroke-width="27" fill="none" stroke-dasharray="16 3"/></g>
  <g class="organ" data-organ="smallint">
    <path d="M386 470 C420 452 470 452 512 470 C530 480 520 500 500 498 C470 492 430 492 400 500 C380 506 378 526 398 530 C430 536 478 528 508 532 C526 536 528 556 508 560 C474 566 426 564 396 566" stroke="#a8695a" stroke-width="20" fill="none" stroke-linecap="round"/>
    <path d="M386 470 C420 452 470 452 512 470 C530 480 520 500 500 498 C470 492 430 492 400 500 C380 506 378 526 398 530 C430 536 478 528 508 532 C526 536 528 556 508 560 C474 566 426 564 396 566" stroke="#eab09f" stroke-width="15" fill="none" stroke-linecap="round"/>
  </g>
  <ellipse cx="588" cy="372" rx="14" ry="24" fill="#7d3b52" stroke="#55263a" stroke-width="2"/>
`);

/* 5. Heart, front view, with a cross-section of a heart artery */
ART.heart = () => svgWrap('0 0 900 540', `
  <rect x="405" y="70" width="32" height="130" rx="10" fill="#5f73b3" stroke="#43558f" stroke-width="2"/>
  <path d="M455 200 C450 140 470 92 520 86 C570 82 602 110 602 160 L602 230" stroke="#c45d55" stroke-width="40" fill="none"/>
  <path d="M455 200 C450 140 470 92 520 86 C570 82 602 110 602 160 L602 230" stroke="#d9776b" stroke-width="34" fill="none"/>
  <path d="M498 86 v-50 M528 84 v-52 M556 90 v-46" stroke="#d9776b" stroke-width="14"/>
  <path d="M500 214 C502 166 526 146 566 148 L620 150" stroke="#4f67a6" stroke-width="36" fill="none"/>
  <path d="M500 214 C502 166 526 146 566 148 L620 150" stroke="#6f87c2" stroke-width="30" fill="none"/>
  <path d="M360 200 C326 250 342 330 398 392 C440 438 500 472 566 488 C604 440 628 372 616 300 C608 240 590 200 546 196 C500 190 470 200 450 190 C420 180 380 180 360 200 Z" fill="#b8443f" stroke="#82302c" stroke-width="3"/>
  <path d="M380 220 C356 280 366 340 414 396" stroke="#cd5a52" stroke-width="18" fill="none" opacity=".5"/>
  <path d="M470 214 C468 300 500 400 556 474" stroke="#ead79a" stroke-width="16" fill="none" stroke-linecap="round"/>
  <path d="M470 214 C468 300 500 400 556 474" stroke="#d8574c" stroke-width="6" fill="none" stroke-linecap="round"/>
  <path d="M430 210 C382 240 366 300 382 362" stroke="#ead79a" stroke-width="14" fill="none" stroke-linecap="round"/>
  <path d="M430 210 C382 240 366 300 382 362" stroke="#d8574c" stroke-width="5" fill="none" stroke-linecap="round"/>
  <!-- inset: artery cross-section -->
  <circle cx="745" cy="400" r="82" fill="#fff" stroke="#16314f" stroke-width="2"/>
  <circle cx="745" cy="400" r="60" fill="#e48d84" stroke="#b0564d" stroke-width="3"/>
  <circle cx="745" cy="400" r="44" fill="#f8efe9"/>
  <path d="M701 400 A44 44 0 0 1 789 400 C775 380 755 368 745 368 C727 368 711 382 701 400 Z" fill="#efd577" stroke="#c9a93a" stroke-width="2"/>
  <path d="M486 330 L663 400" stroke="#16314f" stroke-width="1.2" stroke-dasharray="4 4"/>
  <text x="745" y="505" text-anchor="middle" class="lbls">Artery sliced across (magnified)</text>
  ${L(420,120,250,90,'Large vein','brings blood back in')}
  ${L(540,88,700,60,'Aorta','main artery out of the heart')}
  ${L(600,150,700,140,'Artery to the lungs')}
  ${L(484,300,250,300,'Heart (coronary) artery','feeds the heart muscle')}
  ${L(575,370,700,250,'Heart muscle')}
  ${L(745,375,690,300,'Fatty build-up (plaque)',null,'start')}
`);

/* 6. Lungs and airway */
ART.lungs = () => svgWrap('0 0 900 560', `
  <rect x="432" y="20" width="36" height="150" rx="12" fill="#ead2c9" stroke="#b98c7e" stroke-width="2"/>
  ${[...Array(11)].map((_,i)=>`<path d="M434 ${32+i*12.5} h32" stroke="#c9a597" stroke-width="3"/>`).join('')}
  <path d="M436 120 C372 108 300 150 288 250 C278 350 300 440 340 470 C392 474 428 430 434 360 Z" fill="#b36777" stroke="#7b3a4a" stroke-width="3"/>
  <path d="M464 120 C528 108 600 150 612 250 C622 350 600 440 560 470 C520 470 500 452 494 420 C520 392 510 330 480 330 Z" fill="#b36777" stroke="#7b3a4a" stroke-width="3"/>
  <path d="M296 250 C340 262 390 252 432 230 M304 360 C340 352 390 360 432 384" stroke="#7b3a4a" stroke-width="2" fill="none"/>
  <path d="M470 196 C520 250 570 320 604 380" stroke="#7b3a4a" stroke-width="2" fill="none"/>
  <defs><clipPath id="lclip"><path d="M436 120 C372 108 300 150 288 250 C278 350 300 440 340 470 C392 474 428 430 434 360 Z M464 120 C528 108 600 150 612 250 C622 350 600 440 560 470 C520 470 500 452 494 420 C520 392 510 330 480 330 Z"/></clipPath></defs><g clip-path="url(#lclip)"><g fill="#d48b98" opacity=".6">${[...Array(26)].map((_,i)=>`<circle cx="${300+(i*53)%300+(i%2?190:0)}" cy="${170+(i*37)%280}" r="${3+(i%4)}"/>`).join('')}</g>
  <g fill="#8a2333">${[...Array(10)].map((_,i)=>`<circle cx="${330+(i*41)%110}" cy="${190+(i*31)%110}" r="1.4"/>`).join('')}</g></g>
  <path d="M450 166 C440 190 410 200 384 216 M450 166 C460 190 490 200 516 216" stroke="#b98c7e" stroke-width="22" fill="none" stroke-linecap="round"/>
  <path d="M450 166 C440 190 410 200 384 216 M450 166 C460 190 490 200 516 216" stroke="#ead2c9" stroke-width="17" fill="none" stroke-linecap="round"/>
  <path d="M386 215 l-24 16 M386 215 l-12 28 M514 215 l24 16 M514 215 l12 28" stroke="#d9b8ac" stroke-width="8" stroke-linecap="round"/>
  <path d="M302 470 C360 486 540 486 598 470" stroke="#c48874" stroke-width="5" fill="none"/>
  ${L(450,80,250,70,'Windpipe (trachea)','tube that carries air')}
  ${L(410,205,250,170,'Airway branches (bronchi)')}
  ${L(330,330,200,330,'Right lung')}
  ${L(580,300,700,300,'Left lung')}
  ${L(450,480,700,480,'Diaphragm','breathing muscle')}
`);

/* 7. Digestive: stomach-contents tray, liver slice, intestine loops */
function disc(x,y,id){ return `<g class="disc" ${id?`id="${id}"`:''} style="transition:transform 1s cubic-bezier(.5,-.2,.3,1.3)"><ellipse cx="${x}" cy="${y}" rx="11" ry="9" fill="#4a5058" stroke="#23272c" stroke-width="1.5"/><ellipse cx="${x-3}" cy="${y-3}" rx="4" ry="2.5" fill="#c9d0d8" opacity=".85"/></g>`; }
ART.digest = () => svgWrap('0 0 900 620', `
  <text x="60" y="34" class="ttl">A. Stomach contents in a tray</text>
  <rect x="50" y="46" width="380" height="270" rx="18" fill="#d6dde4" stroke="#9aa8b6" stroke-width="3"/>
  <rect x="64" y="60" width="352" height="242" rx="12" fill="#e9eef2"/>
  <path d="M110 120 C150 90 250 96 300 120 C360 140 380 200 340 240 C300 280 180 286 130 250 C90 222 80 150 110 120 Z" fill="#d8b98e" opacity=".9"/>
  <path d="M140 150 C170 140 210 150 230 170 C200 186 160 182 140 150 Z" fill="#c79c66"/>
  <g fill="#9b6a3a"><path d="M180 210 l14 -6 l6 12 l-12 6z"/><path d="M262 150 l16 2 l-2 14 l-14 -3z"/><path d="M300 210 l10 -8 l8 9 l-10 7z"/><circle cx="214" cy="236" r="5"/></g>
  <g id="trayDiscs">${disc(232,206,'d1')}${disc(246,212,'d2')}${disc(260,218,'d3')}${disc(274,224,'d4')}${disc(288,230,'d5')}${disc(302,236,'d6')}</g>
  <g id="probe" opacity="0" style="transition:opacity .4s"><rect x="372" y="250" width="70" height="10" rx="5" fill="#8d98a4" stroke="#5c6772"/><rect x="430" y="244" width="40" height="22" rx="6" fill="#2b3a4c"/></g>
  <text x="60" y="352" class="ttl">B. Slice of liver</text>
  <path d="M70 372 C130 362 300 362 400 380 C410 440 360 470 260 476 C170 480 80 460 70 420 Z" fill="#c9a05c" stroke="#8f6d33" stroke-width="2.5"/>
  <g fill="#e6cd8f" opacity=".8">${[...Array(16)].map((_,i)=>`<circle cx="${100+(i*47)%290}" cy="${392+(i*19)%70}" r="${4+(i%3)}"/>`).join('')}</g>
  <text x="480" y="34" class="ttl">C. Two loops of small intestine</text>
  <rect x="470" y="46" width="400" height="430" rx="16" fill="#f7ede6" stroke="#e2cfc2"/>
  <path d="M490 150 C600 120 760 120 850 150" stroke="#b0685a" stroke-width="64" fill="none" stroke-linecap="round"/>
  <path d="M490 150 C600 120 760 120 850 150" stroke="#eab09f" stroke-width="56" fill="none" stroke-linecap="round"/>
  <path d="M490 262 C600 292 760 292 850 262" stroke="#b0685a" stroke-width="64" fill="none" stroke-linecap="round"/>
  <path d="M490 262 C600 292 760 292 850 262" stroke="#eab09f" stroke-width="56" fill="none" stroke-linecap="round"/>
  <!-- contact zones: dark dead tissue pinched between objects -->
  <ellipse cx="640" cy="200" rx="30" ry="40" fill="#6b4b5c" opacity=".85"/>
  <ellipse cx="760" cy="200" rx="26" ry="36" fill="#6b4b5c" opacity=".85"/>
  <g transform="rotate(90 640 162)">${disc(640,162)}</g><g transform="rotate(90 640 238)">${disc(640,238)}</g>
  <g transform="rotate(90 760 166)">${disc(760,166)}</g><g transform="rotate(90 760 236)">${disc(760,236)}</g>
  <ellipse cx="652" cy="212" rx="8" ry="6" fill="#1f1418" stroke="#d24a4a" stroke-width="3"/>
  <ellipse cx="770" cy="214" rx="7" ry="5" fill="#1f1418" stroke="#d24a4a" stroke-width="3"/>
  <path d="M560 160 C600 150 610 150 620 160 M800 252 C820 262 830 262 846 256" stroke="#d26a62" stroke-width="3" fill="none" opacity=".7"/>
  <!-- cloudy fluid in the belly -->
  <path d="M500 360 C560 336 640 350 700 342 C760 336 820 350 846 370 C830 430 760 450 680 446 C600 444 520 430 500 360 Z" fill="#e7e2b5" opacity=".75"/>
  <g fill="#fffbe0" opacity=".9">${[...Array(12)].map((_,i)=>`<circle cx="${540+(i*61)%290}" cy="${372+(i*17)%60}" r="${3+(i%3)}"/>`).join('')}</g>
  ${L(640,200,560,520,'Dark, pinched spot','where the loops touch')}
  ${L(770,214,760,560,'Small hole in the wall')}
  ${L(700,400,860,520,'Cloudy fluid')}
  ${L(165,150,205,84,'Partly digested food',null,'start')}
  ${L(300,236,330,284,'Dark discs',null,'start')}
  ${L(110,450,70,520,'Yellow, greasy liver',null,'start')}
`);

/* 8. Brain, side view, with a slice inset */
ART.brain = () => svgWrap('0 0 900 540', `
  <path d="M220 270 C200 160 300 70 430 64 C560 58 660 110 690 210 C710 280 680 330 640 350 C600 370 560 360 520 370 C470 380 420 400 360 392 C280 382 230 340 220 270 Z" fill="#e8b9b2" stroke="#b47c74" stroke-width="3"/>
  <defs><clipPath id="bclip"><path d="M220 270 C200 160 300 70 430 64 C560 58 660 110 690 210 C710 280 680 330 640 350 C600 370 560 360 520 370 C470 380 420 400 360 392 C280 382 230 340 220 270 Z"/></clipPath></defs>
  <g stroke="#c48d85" stroke-width="2.6" fill="none" stroke-linecap="round" clip-path="url(#bclip)">
    <path d="M300 130 c20 20 0 40 20 60 s0 40 20 50"/><path d="M380 92 c-10 30 20 40 10 70 s20 40 0 70 s10 40 -10 60"/>
    <path d="M460 80 c10 30 -20 50 0 80 s-10 50 10 80"/><path d="M540 96 c-20 30 10 50 -10 80 s20 40 0 70"/>
    <path d="M610 140 c-10 30 20 40 0 70 s10 30 -10 50"/><path d="M250 230 c30 -10 50 10 80 0"/><path d="M330 330 c30 -20 60 0 90 -20 s50 0 70 -10"/>
    <path d="M260 180 c20 -10 30 10 50 0"/><path d="M660 230 c-20 10 -30 -10 -50 0"/>
    ${[...Array(34)].map((_,i)=>{const x=250+(i*67)%420,y=110+(i*41)%220; return `<path d="M${x} ${y} q${8+(i%3)*4} ${-10-(i%4)*3} ${18+(i%2)*8} 0 q6 8 14 2"/>`}).join('')}
  </g>
  <path d="M376 386 C420 300 560 296 610 340" stroke="#a96a62" stroke-width="3.5" fill="none"/>
  <path d="M540 368 C560 420 620 450 670 430 C710 414 710 370 680 350 C650 336 600 350 540 368 Z" fill="#dca39b" stroke="#b47c74" stroke-width="3"/>
  ${[0,1,2,3,4].map(i=>`<path d="M${560+i*6} ${380+i*10} C${600} ${384+i*10} ${640} ${376+i*10} ${690-i*4} ${364+i*12}" stroke="#bf857d" stroke-width="2" fill="none"/>`).join('')}
  <path d="M520 372 C516 420 526 470 540 520 L578 520 C566 470 566 420 574 370 Z" fill="#d9aaa1" stroke="#b47c74" stroke-width="3"/>
  <!-- slice inset -->
  <rect x="40" y="380" width="200" height="140" rx="10" fill="#fff" stroke="#16314f" stroke-width="2"/>
  <path d="M70 470 C60 410 110 392 140 404 C170 392 220 410 210 470 C200 500 80 500 70 470 Z" fill="#cfa29a" stroke="#a07068" stroke-width="2"/>
  <path d="M86 466 C80 424 116 414 140 424 C164 414 200 424 194 466 C186 486 94 486 86 466 Z" fill="#f4e7e2"/>
  <path d="M126 440 q14 10 28 0" stroke="#cfa29a" stroke-width="5" fill="none"/>
  <text x="140" y="398" text-anchor="middle" class="lbls">Brain slice</text>
  ${L(330,150,200,90,'Cerebrum','thinking, moving, feeling')}
  ${L(640,400,780,430,'Cerebellum','balance')}
  ${L(556,470,780,500,'Brainstem','runs breathing and heartbeat')}
`);

/* 9. Histology field (procedural, drawn per slide) */
function rng(seed){ let s=seed; return ()=>{ s=(s*9301+49297)%233280; return s/233280; }; }
ART.slide = (kind) => {
  const r = rng({heart:3,lung:7,liver:11,gut:17,kidney:23}[kind]||5);
  let g='';
  const clip = `<clipPath id="fld"><circle cx="300" cy="260" r="230"/></clipPath>`;
  if(kind==='heart'){ // long striped muscle cells, healthy
    g+=`<rect width="600" height="520" fill="#f2c3d1"/>`;
    for(let i=0;i<16;i++){ const y=40+i*30; g+=`<path d="M0 ${y} C200 ${y+r()*14-7} 400 ${y+r()*14-7} 600 ${y}" stroke="#d98aa6" stroke-width="20" fill="none"/>`;
      for(let k=0;k<3;k++) g+=`<ellipse cx="${60+r()*480}" cy="${y}" rx="8" ry="3.5" fill="#5b3a8a"/>`; }
  } else if(kind==='lung'){ // air sacs filled with pink fluid
    g+=`<rect width="600" height="520" fill="#f7e3ea"/>`;
    for(let i=0;i<22;i++){ const x=40+r()*520,y=40+r()*440,rr=34+r()*30;
      g+=`<circle cx="${x}" cy="${y}" r="${rr}" fill="#f1b9cb" stroke="#c87a99" stroke-width="5"/>`;
      for(let k=0;k<4;k++){ const a=r()*6.28; g+=`<circle cx="${x+rr*Math.cos(a)}" cy="${y+rr*Math.sin(a)}" r="3.4" fill="#5b3a8a"/>`; } }
  } else if(kind==='liver'){ // liver cells with fat bubbles
    g+=`<rect width="600" height="520" fill="#f0c7d4"/>`;
    for(let i=0;i<120;i++){ const x=r()*600,y=r()*520; g+=`<circle cx="${x}" cy="${y}" r="3.8" fill="#5b3a8a"/>`; }
    for(let i=0;i<34;i++){ const x=r()*600,y=r()*520,rr=10+r()*20; g+=`<circle cx="${x}" cy="${y}" r="${rr}" fill="#fbf6f7" stroke="#e1aabb" stroke-width="1.5"/>`; }
  } else if(kind==='gut'){ // intestine wall: finger-like lining, dead zone, crowd of immune cells
    g+=`<rect width="600" height="520" fill="#f4cfda"/>`;
    for(let i=0;i<9;i++){ const x=30+i*64; g+=`<path d="M${x} 520 L${x} 300 C${x} 240 ${x+40} 240 ${x+40} 300 L${x+40} 520 Z" fill="#e7a6bd" stroke="#c47995" stroke-width="2"/>`;
      for(let k=0;k<6;k++) g+=`<circle cx="${x+6}" cy="${300+k*30}" r="3" fill="#5b3a8a"/><circle cx="${x+34}" cy="${300+k*30}" r="3" fill="#5b3a8a"/>`; }
    g+=`<path d="M220 520 L220 140 C260 90 360 90 400 140 L400 520 Z" fill="#f6e8ee"/>`;
    for(let i=0;i<150;i++){ const x=170+r()*290,y=80+r()*260; g+=`<circle cx="${x}" cy="${y}" r="${2.6+r()*1.6}" fill="#3d2a7a"/>`; }
  } else { // kidney: healthy filters
    g+=`<rect width="600" height="520" fill="#f2c6d4"/>`;
    for(let i=0;i<5;i++){ const x=80+r()*440,y=80+r()*360; g+=`<circle cx="${x}" cy="${y}" r="44" fill="#fbeef2" stroke="#c87a99" stroke-width="3"/><circle cx="${x}" cy="${y}" r="32" fill="#e59ab4"/>`;
      for(let k=0;k<10;k++) g+=`<circle cx="${x-24+r()*48}" cy="${y-24+r()*48}" r="3" fill="#5b3a8a"/>`; }
    for(let i=0;i<40;i++){ const x=r()*600,y=r()*520; g+=`<ellipse cx="${x}" cy="${y}" rx="22" ry="12" fill="none" stroke="#d88ea9" stroke-width="7"/>`; }
  }
  return `<svg viewBox="0 0 600 520" xmlns="http://www.w3.org/2000/svg"><defs>${clip}</defs><rect width="600" height="520" fill="#101821"/><g clip-path="url(#fld)">${g}</g><circle cx="300" cy="260" r="230" fill="none" stroke="#0b1117" stroke-width="10"/></svg>`;
};

/* 10. Cookie from the scene, broken open */
ART.cookie = () => svgWrap('0 0 900 420', `
  <ellipse cx="450" cy="300" rx="300" ry="90" fill="#eef2f6" stroke="#c4cfda" stroke-width="3"/>
  <ellipse cx="450" cy="290" rx="250" ry="70" fill="#fff" stroke="#dbe2ea"/>
  <path d="M300 250 C300 170 380 140 440 150 L452 205 L430 240 L448 290 L420 330 C350 330 300 300 300 250 Z" fill="#d5a465" stroke="#a87638" stroke-width="3"/>
  <path d="M470 150 C540 140 610 180 610 250 C610 300 560 334 492 332 L512 290 L490 240 L510 205 Z" fill="#d5a465" stroke="#a87638" stroke-width="3"/>
  <path d="M440 150 L452 205 L430 240 L448 290 L420 330" stroke="#efcd98" stroke-width="5" fill="none"/>
  <path d="M470 150 L510 205 L490 240 L512 290 L492 332" stroke="#efcd98" stroke-width="5" fill="none"/>
  <g fill="#b88443" opacity=".6"><circle cx="340" cy="220" r="5"/><circle cx="560" cy="210" r="4"/><circle cx="380" cy="300" r="4"/><circle cx="580" cy="290" r="5"/></g>
  ${disc(362,248)}${disc(400,190)}${disc(548,250)}
  <g>${disc(446,244)}${disc(460,240)}</g>
  ${L(400,190,200,110,'Dark, shiny disc','about the size of a chocolate chip')}
  ${L(453,242,700,110,'Two discs stuck together')}
  ${L(330,280,180,330,'Cookie dough')}
`);
