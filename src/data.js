/* ---------- Case content ---------- */
const T = (w,d) => `<span class="term" tabindex="0" data-def="${d.replace(/"/g,'&quot;')}">${w}</span>`;

const STATIONS = [
/* ===================== 0. CASE FILE ===================== */
{ id:'intro', nav:'Case file', custom:'intro', title:'Case File NP-1218', kicker:'North Pole Office of the Medical Examiner',
  questions:[
    {id:'ppe', type:'check', prompt:'Before you touch anything, suit up. Tick every piece of protective gear a medical examiner wears.',
     options:['Gloves','Gown or apron','Face shield or goggles','Mask','Santa hat','Flip-flops'], correct:[0,1,2,3],
     hint:'Protective gear keeps germs and fluids off you. A festive hat is fun, but it does not protect anything.'},
    {id:'manners', type:'mc', prompt:'Which of these is a MANNER of death (the "how it came about" category)?',
     options:['Heart attack','Homicide','Too many cookies','Breathing stopped'], correct:1,
     hint:'There are only five manners: natural, accident, suicide, homicide, undetermined.'},
  ]},

/* ===================== 1. EXTERNAL EXAM ===================== */
{ id:'external', nav:'Outside of the body', system:'Skin, hair and nails', title:'Station 1: The External Exam', kicker:'Integumentary system',
  briefing:[
    {h:'What this system does', html:`Your skin, hair and nails make up the ${T('integumentary system','in-teg-yoo-MEN-tuh-ree: the body’s outer covering (skin, hair, nails). It protects everything inside.')}. It is the body’s outer covering.`},
    {h:'Why we start here', html:`An ${T('autopsy','a careful exam of a body after death to find out why the person died')} always begins on the outside. Wounds, bruises and color changes can point to what happened inside.`},
    {h:'Your job', html:`Click each glowing circle to examine that part of Santa. Every finding goes into your Evidence Log.`},
  ],
  art:'body', hint:'Click the glowing circles to examine Santa. Find all 6.',
  hotspots:[
    {x:450,y:84,r:22,title:'Eyes and face', text:`When you gently lift the eyelids, you see many tiny red dots on the whites of the eyes and on the eyelids. These pinpoint spots are called ${T('petechiae','pe-TEE-kee-eye: tiny red dots made when very small blood vessels burst. They often show up when someone could not get enough oxygen or was struggling to breathe.')}.`, ev:'Tiny red dots (petechiae) in the eyes and on the eyelids.', sys:'Outside of the body'},
    {x:450,y:140,r:18,title:'Mouth and lips', text:`The lips are a bluish-purple color. Bluish skin, called ${T('cyanosis','sy-uh-NO-sis: a blue color in the lips, skin or nails when the blood is low on oxygen')}, means Santa’s blood was low on oxygen.`, ev:'Bluish lips (cyanosis): blood was low on oxygen.', sys:'Outside of the body'},
    {x:268,y:450,r:22,title:'Hands and fingertips', text:`The fingernails are bluish too. The hands have no cuts, scratches, broken nails or bruises. There are no ${T('defensive wounds','injuries on the hands and arms that happen when someone tries to fight off an attacker')}.`, ev:'Bluish fingernails. No defensive wounds on the hands.', sys:'Outside of the body'},
    {x:452,y:192,r:20,title:'Beard', text:`Small brown crumbs are caught in the beard. They smell like cookies. You place them in a labeled evidence bag.`, ev:'Cookie crumbs in the beard (bagged as evidence).', sys:'Outside of the body'},
    {x:450,y:335,r:26,title:'Belly (abdomen)', text:`The belly is swollen, tight and hard when you press on it. A healthy belly is soft. Something may have gone wrong inside the ${T('abdomen','AB-doh-men: the belly area, which holds the stomach, intestines, liver and more')}.`, ev:'Belly swollen, tight and hard.', sys:'Outside of the body'},
    {x:360,y:240,r:20,title:'Skin of the chest and arms', text:`You check the whole body. There are no cuts, stab wounds, bullet wounds, burns or bruises anywhere. The skin is unbroken.`, ev:'No wounds, burns or bruises anywhere on the skin.', sys:'Outside of the body'},
  ],
  questions:[
    {id:'ext1', type:'check', prompt:'Which of these did you actually observe on the outside of Santa’s body? Tick all that apply.',
     options:['Tiny red dots in the eyes','Bluish lips and fingernails','A stab wound','Cookie crumbs in the beard','A swollen, hard belly','Bruises on the hands from a fight'], correct:[0,1,3,4],
     hint:'Look back at your Evidence Log. Only tick what you found.'},
    {id:'ext2', type:'mc', prompt:'There are no wounds anywhere on the outside of the body. What does that suggest?',
     options:['Santa was not hurt at all','Whatever killed Santa most likely happened INSIDE his body','Santa died of old age','The exam was done wrong'], correct:1,
     hint:'No outside injury does not mean no injury. Where else could the problem be?'},
    {id:'ext3', type:'write', prompt:'Bluish lips and tiny red dots in the eyes both point to the same kind of problem. Describe what you saw and what you think it means.',
     starters:['I observed…','Both of these signs suggest that…','This makes me wonder if…'],
     words:['petechiae','cyanosis','bluish','oxygen','blood vessels','breathing'], minWords:15},
  ]},

/* ===================== 2. TIME OF DEATH ===================== */
{ id:'tod', nav:'Time of death', system:'Time of death', title:'Station 2: When Did Santa Die?', kicker:'Time of death',
  briefing:[
    {h:'Body cooling', html:`A living body stays near 98.6°F. After death, the body slowly cools to the temperature of the room. This cooling is called ${T('algor mortis','AL-gor MOR-tis: the cooling of the body after death')}.`},
    {h:'Body stiffening', html:`A few hours after death, muscles stiffen. This is ${T('rigor mortis','RIG-or MOR-tis: the stiffening of muscles after death. It starts in small muscles like the jaw about 2 to 6 hours after death, then spreads.')}. It starts in small muscles like the jaw and spreads to the rest of the body.`},
    {h:'Your job', html:`Take the readings in the workshop, then use them to estimate when Santa died. Be careful: the North Pole is not a normal room.`},
  ],
  art:'tod', hint:'Click each glowing circle to take a reading. Find all 4.',
  hotspots:[
    {x:360,y:150,r:24,title:'Body thermometer', text:`A probe measures the temperature deep inside the body at 7:30 AM on Dec 18.<div class="readout">Core body temperature: 77.6°F</div>`, ev:'Body temperature 77.6°F at 7:30 AM, Dec 18.', sys:'Time of death', onFind:()=>{const t=document.querySelector('.stage svg text[font-size="20"]'); if(t) t.textContent='77.6°F';}},
    {x:542,y:140,r:22,title:'Workshop thermometer', text:`<div class="readout">Workshop air temperature: 36°F</div>The elves say the workshop heaters are turned off every night at 9:30 PM. A normal room is about 70°F.`, ev:'Workshop was 36°F overnight (heaters off at 9:30 PM).', sys:'Time of death'},
    {x:128,y:300,r:22,title:'Jaw and arms', text:`The jaw, neck and arms are stiff. The legs are only starting to stiffen. ${T('Rigor mortis','the stiffening of muscles after death')} has started but has not spread to the whole body yet.`, ev:'Rigor mortis in jaw, neck and arms; legs just starting.', sys:'Time of death'},
    {x:710,y:110,r:24,title:'Window', text:`Frost covers the inside of the window. It stayed very cold in here all night.`, ev:'Frost on the inside of the window: very cold all night.', sys:'Time of death'},
  ],
  questions:[
    {id:'tod1', type:'num', prompt:'In a normal room, a body cools about 1.5°F every hour. Santa’s body is 77.6°F. Estimate how many hours ago he died: (98.6 − 77.6) ÷ 1.5 = ?', min:13.5, max:14.5, unit:'hours',
     hint:'First subtract: 98.6 − 77.6 = 21. Then divide 21 by 1.5.'},
    {id:'tod2', type:'mc', prompt:'14 hours before 7:30 AM is about 5:30 PM on Dec 17. Does that fit the witness timeline in the case file?',
     options:['Yes, it fits perfectly','No: the elves saw Santa alive at 9:00 PM, after that time'], correct:1,
     hint:'Check the case file timeline. When was Santa last seen alive?'},
    {id:'tod3', type:'mc', prompt:'Why might the 1.5°F-per-hour rule give the wrong answer this time?',
     options:['The thermometer is broken','The workshop was very cold (36°F), so his body lost heat faster than normal','Santa is magic, so science does not apply','Bodies warm up after death'], correct:1,
     hint:'Think about a mug of cocoa. Does it cool faster on a warm table or out in the snow?'},
    {id:'tod4', type:'write', prompt:'Give your best time-of-death window for now and explain your reasoning. (You will find one more clue later in the autopsy.)',
     starters:['Santa was last seen alive at…','The body-cooling rule says… but…','Rigor mortis tells me…','So I think he died between…'],
     words:['last seen alive','body temperature','cooled faster','cold workshop','rigor mortis','window'], minWords:20},
  ]},

/* ===================== 3. X-RAY ===================== */
{ id:'xray', nav:'X-ray', system:'X-ray', title:'Station 3: X-ray Before You Open', kicker:'Imaging',
  briefing:[
    {h:'How an X-ray works', html:`An ${T('X-ray','a picture made with invisible energy that passes through soft parts of the body but is blocked by hard, dense things')} passes through soft parts of the body. Things that block X-rays look <b>bright white</b>. Air looks <b>black</b>. Soft organs look <b>grey</b>.`},
    {h:'What looks white', html:`Bone and other very ${T('dense','packed with a lot of material for its size; dense things block X-rays')} materials, like metal or stone, show up bright white.`},
    {h:'Your job', html:`Medical examiners X-ray the body BEFORE opening it, so nothing is missed or moved. Study Santa’s belly X-ray.`},
  ],
  art:'xray', hint:'Click each glowing circle to study that part of the X-ray. Find all 5.',
  hotspots:[
    {x:527,y:297,r:30,title:'Upper belly (stomach area)', text:`A row of small, very bright white objects. They are as bright as bone, so they are very dense. They are lined up touching each other, like a short stack of coins.`, ev:'X-ray: a stack of small, very dense objects in the stomach area.', sys:'X-ray'},
    {x:360,y:405,r:26,title:'Lower belly: first cluster', text:`Two pairs of bright objects deep in the intestines. In each pair, the two objects are pressed tightly together, even though they look like they are in two different loops of intestine.`, ev:'X-ray: dense objects in pairs in the intestines, pressed together.', sys:'X-ray'},
    {x:548,y:445,r:26,title:'Lower belly: second cluster', text:`Another two pairs of bright objects, also squeezed tightly together.`, ev:'X-ray: more pairs of dense objects pressed together.', sys:'X-ray'},
    {x:355,y:218,r:24,title:'Under the diaphragm', text:`A dark, curved sliver of air just under the ${T('diaphragm','DY-uh-fram: the dome-shaped muscle under the lungs that pulls air in when you breathe')}. Air is normally trapped INSIDE the stomach and intestines. Air out here means there may be a hole somewhere in the digestive tract.`, ev:'X-ray: air outside the intestines, under the diaphragm (possible hole).', sys:'X-ray'},
    {x:450,y:150,r:22,title:'Bones', text:`The spine, ribs and hip bones are all in one piece. No broken bones.`, ev:'X-ray: no broken bones.', sys:'X-ray'},
  ],
  tools:[{id:'count', label:'Count the bright objects', result:`<div class="readout">Bright objects counted: 14
  6 in the stomach area (in one stack)
  8 in the intestines (in pairs)</div>`, ev:'14 dense objects total: 6 in the stomach, 8 in the intestines.', sys:'X-ray'}],
  questions:[
    {id:'xr1', type:'mc', prompt:'Why do these objects show up bright white on the X-ray?',
     options:['They are full of air','They are dense and block X-rays, like bone or metal','They are hot','They are made of soft food'], correct:1,
     hint:'Go back to the briefing: what color is air? What color are dense things?'},
    {id:'xr2', type:'check', prompt:'Which of these could show up bright white on an X-ray? Tick all that apply.',
     options:['Metal','Bone','A small stone','Air','Cookie dough','Milk'], correct:[0,1,2],
     hint:'Bright white means dense and hard.'},
    {id:'xr3', type:'write', prompt:'Make a prediction. What could these small, dense objects be, and how might they have gotten inside Santa? Notice how they act: they line up in stacks and squeeze together in pairs.',
     starters:['The objects might be…','I think this because…','They probably got into his body by…','One strange thing about them is…'],
     words:['dense','X-ray','stomach','intestines','swallowed','stack','pairs','pressed together'], minWords:20},
  ]},

/* ===================== 4. ORGAN MAP ===================== */
{ id:'organs', nav:'Opening the body', custom:'organmap', title:'Station 4: Opening the Body', kicker:'The Y-incision',
  briefing:[
    {h:'The Y-incision', html:`The medical examiner makes a ${T('Y-incision','a cut shaped like the letter Y, from each shoulder to the middle of the chest and then down to the belly, so the organs can be examined')}: a cut shaped like a Y that opens the chest and belly.`},
    {h:'Organs and systems', html:`An ${T('organ','a body part made of tissues that does a specific job, like the heart or stomach')} is a body part with a job. Organs that work together form an ${T('organ system','a group of organs that work together to do a big job for the body')}.`},
    {h:'Your job', html:`Before examining each organ, learn where it is. Match each name to the right organ on the diagram.`},
  ],
  matches:[
    {organ:'trachea', name:'Windpipe (trachea)', sys:'Respiratory', job:'carries air down to the lungs'},
    {organ:'lungs', name:'Lungs', sys:'Respiratory', job:'move oxygen from the air into the blood'},
    {organ:'heart', name:'Heart', sys:'Circulatory', job:'pumps blood all around the body'},
    {organ:'liver', name:'Liver', sys:'Digestive', job:'cleans the blood and breaks down poisons'},
    {organ:'stomach', name:'Stomach', sys:'Digestive', job:'churns and mashes food'},
    {organ:'smallint', name:'Small intestine', sys:'Digestive', job:'long thin tube that absorbs food'},
    {organ:'largeint', name:'Large intestine', sys:'Digestive', job:'absorbs water and forms waste'},
  ],
  questions:[
    {id:'org1', type:'check', prompt:'Which organs belong to the DIGESTIVE system (the system that breaks down food)? Tick all that apply.',
     options:['Stomach','Liver','Small intestine','Large intestine','Lungs','Heart'], correct:[0,1,2,3],
     hint:'Look at the system tags that appeared when you matched each organ.'},
    {id:'org2', type:'mc', prompt:'The windpipe and lungs work together to get oxygen into the body. Which system are they part of?',
     options:['Digestive','Respiratory','Circulatory','Nervous'], correct:1,
     hint:'"Respiration" is a fancy word for breathing.'},
  ]},

/* ===================== 5. HEART ===================== */
{ id:'heart', nav:'Heart', system:'Circulatory system', title:'Station 5: The Heart', kicker:'Circulatory system',
  briefing:[
    {h:'What this system does', html:`The ${T('circulatory system','the heart, blood and blood vessels; it carries oxygen and food to every cell')} is the heart, blood and blood vessels. The heart pumps blood. Blood carries oxygen to every part of the body.`},
    {h:'Arteries for the heart', html:`The heart muscle needs its own blood supply through the ${T('coronary arteries','KOR-uh-nair-ee: small arteries on the outside of the heart that feed the heart muscle itself')}. If one gets blocked, part of the heart muscle dies. That is a ${T('heart attack','when blood cannot reach part of the heart muscle, so that muscle is damaged or dies')}.`},
    {h:'Red herrings', html:`A ${T('red herring','a clue that seems important but leads you in the wrong direction')} is a clue that seems important but leads you the wrong way. Good investigators test every clue.`},
  ],
  art:'heart', hint:'Click each glowing circle to examine the heart. Find all 4.',
  hotspots:[
    {x:484,y:300,r:22,title:'Heart (coronary) arteries', text:`You see yellow, fatty build-up called ${T('plaque','a fatty build-up inside an artery that can narrow it')} inside the coronary arteries. All those years of cookies! But blood can still flow through.`, ev:'Some fatty plaque in the heart arteries.', sys:'Circulatory system'},
    {x:745,y:395,r:26,title:'Artery sliced across', text:`Under magnification, the plaque narrows this artery by about 40%, less than half. Heart attacks usually happen when an artery is about 75% blocked or more, or when a blood clot plugs it. There is no clot.`, ev:'Arteries only about 40% narrowed; no blood clot.', sys:'Circulatory system'},
    {x:575,y:370,r:24,title:'Heart muscle', text:`The heart muscle is a healthy red-brown and normal thickness. There are no pale or dark patches that would show muscle killed by a heart attack.`, ev:'Heart muscle healthy, no sign of a heart attack.', sys:'Circulatory system'},
    {x:540,y:90,r:20,title:'Aorta', text:`The ${T('aorta','ay-OR-tuh: the biggest artery in the body; it carries blood out of the heart')} is not torn or bulging.`, ev:'Aorta normal: not torn.', sys:'Circulatory system'},
  ],
  tools:[{id:'weigh', label:'Weigh the heart', result:`<div class="readout">Heart weight: 420 g
Typical for a large adult man: 300–450 g
Result: NORMAL</div>`, ev:'Heart weight 420 g: normal.', sys:'Circulatory system'}],
  questions:[
    {id:'h1', type:'mc', prompt:'Did Santa die of a heart attack?',
     options:['Yes, the plaque proves it','Probably not: the arteries are only about 40% narrowed, there is no clot, and the heart muscle is healthy','Yes, his heart was too heavy'], correct:1,
     hint:'Compare 40% to the amount of blockage that usually causes a heart attack.'},
    {id:'h2', type:'write', prompt:'Explain why the plaque in Santa’s heart is a red herring.',
     starters:['The plaque in Santa’s heart arteries…','A heart attack usually needs…','The heart muscle looked…','So the plaque is a red herring because…'],
     words:['plaque','coronary artery','heart attack','40%','75%','blood clot','heart muscle','red herring'], minWords:20},
  ]},

/* ===================== 6. LUNGS ===================== */
{ id:'lungs', nav:'Lungs', system:'Respiratory system', title:'Station 6: The Lungs and Airway', kicker:'Respiratory system',
  briefing:[
    {h:'What this system does', html:`The ${T('respiratory system','RES-pih-ruh-tor-ee: the windpipe, lungs and breathing muscles; it brings oxygen into the body')} brings in air. Oxygen moves from the lungs into the blood.`},
    {h:'How breathing happens', html:`The ${T('diaphragm','DY-uh-fram: the dome-shaped muscle under the lungs that pulls air in')} muscle pulls air into the lungs. It only moves when nerves send it a message. No message, no breath.`},
    {h:'What healthy looks like', html:`Healthy lungs are light, pink and spongy, like a dry sponge full of air.`},
  ],
  art:'lungs', hint:'Click each glowing circle to examine the airway and lungs. Find all 5.',
  hotspots:[
    {x:450,y:80,r:20,title:'Windpipe (trachea)', text:`The windpipe is completely clear: no cookie chunks or crumbs stuck inside. Santa did NOT choke on his food.`, ev:'Windpipe clear: he did not choke.', sys:'Respiratory system'},
    {x:410,y:205,r:20,title:'Airway branches', text:`The airway branches (${T('bronchi','BRONG-kye: the two tubes that split off the windpipe and carry air into each lung')}) are open, with no blockage.`, ev:'Airway branches open.', sys:'Respiratory system'},
    {x:330,y:330,r:26,title:'Lung tissue', text:`The lungs are dark purplish-red and heavy instead of light and pink. When you press on them, watery foam oozes out. The lungs filled up with fluid.`, ev:'Lungs heavy, dark and full of watery fluid.', sys:'Respiratory system'},
    {x:370,y:230,r:18,title:'Surface of the lungs', text:`More tiny red dots (${T('petechiae','tiny red dots from burst small blood vessels; common when someone could not get enough oxygen')}) on the surface of the lungs.`, ev:'Petechiae on the lung surface.', sys:'Respiratory system'},
    {x:450,y:480,r:20,title:'Diaphragm', text:`The diaphragm muscle is not torn or damaged. But a muscle can look perfectly fine and still stop working if its nerve messages stop.`, ev:'Diaphragm looks normal.', sys:'Respiratory system'},
  ],
  tools:[{id:'weigh', label:'Weigh the lungs', result:`<div class="readout">Right lung: 960 g   (typical: about 450 g)
Left lung:  850 g   (typical: about 400 g)
Result: about TWICE as heavy as normal</div>`, ev:'Lungs about twice their normal weight (full of fluid).', sys:'Respiratory system'}],
  questions:[
    {id:'l1', type:'mc', prompt:'Did Santa choke on a cookie?',
     options:['Yes, his lungs were heavy','No: the windpipe and airway branches were completely clear','Yes, there were crumbs in his beard'], correct:1,
     hint:'Choking means something blocks the windpipe. What did you find there?'},
    {id:'l2', type:'check', prompt:'Which findings so far are signs that Santa was not getting enough oxygen? Tick all that apply.',
     options:['Heavy, fluid-filled lungs','Tiny red dots (petechiae)','Bluish lips and fingernails','A clear windpipe','A normal aorta'], correct:[0,1,2],
     hint:'Look for signs of a struggle to breathe, not signs that something is normal.'},
    {id:'l3', type:'write', prompt:'Santa’s airway was wide open, but he still could not get enough oxygen. Remember that the diaphragm only moves when nerves send it a message. What could stop someone from breathing even with an open airway?',
     starters:['Santa’s airway was…','Even so, his lungs and skin showed…','The diaphragm needs…','Something may have stopped…'],
     words:['diaphragm','nerves','message','oxygen','airway','fluid','petechiae','breathing'], minWords:20},
  ]},

/* ===================== 7. DIGESTIVE ===================== */
{ id:'digest', nav:'Stomach and intestines', system:'Digestive system', title:'Station 7: The Digestive System', kicker:'Digestive system',
  briefing:[
    {h:'What this system does', html:`The ${T('digestive system','the organs that break food down so the body can use it: mouth, esophagus, stomach, intestines, liver and more')} breaks food down. Food goes: mouth → food pipe → stomach → small intestine → large intestine.`},
    {h:'Timing clue', html:`The stomach churns food for about <b>2 to 4 hours</b> before passing it on. Food still in the stomach was eaten not long before death.`},
    {h:'Why holes are dangerous', html:`The intestines hold food and lots of bacteria. If the intestine wall gets a hole, that mess leaks into the belly and causes ${T('peritonitis','pair-ih-toh-NY-tis: a serious infection and swelling of the lining of the belly, often caused by a hole in the intestines')}, a painful and dangerous infection.`},
  ],
  art:'digest', hint:'Click each glowing circle to examine. Find all 6. Then use your tools.',
  hotspots:[
    {x:190,y:165,r:22,title:'Stomach contents', text:`Partly digested cookie, still in chunks, mixed with milk. Because food leaves the stomach in about 2 to 4 hours, Santa ate this within a few hours of dying.`, ev:'Partly digested cookies and milk in the stomach: eaten a few hours before death.', sys:'Digestive system'},
    {x:267,y:220,r:26,title:'Dark discs in the stomach', text:`Six dark, shiny, hard discs, each about the size of a chocolate chip. They are not food, and the stomach could not digest them. They are stuck together in a row, and they are hard to pull apart.`, ev:'6 hard, dark discs in the stomach, stuck together in a row.', sys:'Digestive system'},
    {x:640,y:200,r:28,title:'Where the two loops touch', text:`Two loops of intestine are stuck together. One disc sits inside each loop, exactly across from each other, squeezing the two walls between them. The squeezed tissue turned dark because blood could not reach it, so it died.`, ev:'Discs in neighboring loops squeezed the intestine walls between them; that tissue died.', sys:'Digestive system'},
    {x:770,y:214,r:22,title:'Hole in the intestine', text:`Where the walls were squeezed, a small hole has worn all the way through. You find two holes like this.`, ev:'2 holes worn through the small intestine where discs squeezed it.', sys:'Digestive system'},
    {x:680,y:400,r:26,title:'Fluid in the belly', text:`Cloudy, bad-smelling fluid fills the belly. Intestine contents leaked out through the holes and caused ${T('peritonitis','a serious infection and swelling of the belly lining')}. This explains the swollen, hard belly and the stomach aches.`, ev:'Cloudy leaked fluid in the belly: peritonitis.', sys:'Digestive system'},
    {x:240,y:420,r:26,title:'Liver', text:`The liver is yellowish, greasy and bigger than normal. This is a ${T('fatty liver','a liver with extra fat stored inside its cells; common in people who eat a lot of sugar. It causes problems slowly, over many years.')}. It can cause problems over many years, but it does not cause sudden death.`, ev:'Fatty liver (yellow, greasy, enlarged).', sys:'Digestive system'},
  ],
  tools:[
    {id:'probe', label:'Bring a steel probe near the dark discs', anim:'probe', result:`The discs suddenly slide across the tray and snap onto the steel probe! They also pull each other along as they move.`, ev:'Steel probe test: the discs jump to the steel and pull on each other.', sys:'Digestive system'},
    {id:'measure', label:'Measure one disc', result:`<div class="readout">Width: 10 mm   Thickness: 3 mm
Very heavy for its size
Hard, shiny, grey under a thin dark coating</div>`, ev:'Each disc: 10 mm wide, 3 mm thick, heavy and hard.', sys:'Digestive system'},
    {id:'weighliver', label:'Weigh the liver', result:`<div class="readout">Liver weight: 2,300 g
Typical for a large adult man: 1,400–1,700 g
Result: ENLARGED</div>`, ev:'Liver 2,300 g: enlarged.', sys:'Digestive system'},
  ],
  questions:[
    {id:'d1', type:'mc', prompt:'What did the steel probe test show about the dark discs?',
     options:['They melted','They are attracted to steel and to each other','They dissolved in the stomach','Nothing happened'], correct:1,
     hint:'Re-read your evidence from the steel probe test.'},
    {id:'d2', type:'write', prompt:'Based on how they behaved, what do you think the dark discs really are? Give at least two pieces of evidence from different stations.',
     starters:['I think the discs are…','One piece of evidence is…','Another piece of evidence is…','This explains why on the X-ray…'],
     words:['X-ray','dense','steel probe','attract','stick together','stack','pairs','squeezed'], minWords:25},
    {id:'d3', type:'write', prompt:'Explain step by step how the discs damaged Santa’s intestines.',
     starters:['First, Santa swallowed…','Then, two discs in neighboring loops…','Because blood could not reach the tissue…','This made a hole, so…'],
     words:['swallowed','loops','squeezed','blood flow','tissue died','hole','leaked','peritonitis','infection'], minWords:30},
    {id:'d4', type:'mc', prompt:'Is Santa’s fatty liver the cause of his sudden death?',
     options:['Yes, a fatty liver kills quickly','No: a fatty liver causes problems slowly over years. It is a red herring.'], correct:1,
     hint:'Re-read the liver finding.'},
    {id:'d5', type:'write', prompt:'New time clue! Partly digested cookies were still in his stomach, and the elves saw Santa eating cookies at 9:00 PM. Update your time-of-death window.',
     starters:['Food stays in the stomach about…','Santa ate cookies at…','So he probably died between…'],
     words:['2 to 4 hours','partly digested','9:00 PM','last seen alive','window'], minWords:15},
  ]},

/* ===================== 8. BRAIN ===================== */
{ id:'brain', nav:'Brain and nerves', system:'Nervous system', title:'Station 8: The Brain', kicker:'Nervous system',
  briefing:[
    {h:'What this system does', html:`The ${T('nervous system','the brain, spinal cord and nerves; it sends messages that control the body')} is the body’s messaging network. ${T('Nerves','thin cords that carry messages between the brain and the body, like wires')} are like wires that carry messages from the brain to the muscles.`},
    {h:'Every move is a message', html:`Talking, feeling your fingers, and even breathing all need nerve messages. The ${T('brainstem','the bottom part of the brain that connects to the spinal cord; it runs breathing and heartbeat automatically')} sends breathing messages to the diaphragm automatically, all day and night.`},
    {h:'A look-alike', html:`A ${T('stroke','when blood stops reaching part of the brain, from a clot or a burst blood vessel. It can cause slurred speech and numbness.')} can cause slurred speech and numbness, just like Santa had. Check carefully.`},
  ],
  art:'brain', hint:'Click each glowing circle to examine the brain. Find all 4.',
  hotspots:[
    {x:330,y:150,r:24,title:'Surface of the brain', text:`No bleeding and no bruising on the surface of the brain. No head injury.`, ev:'Brain surface normal: no bleeding, no head injury.', sys:'Nervous system'},
    {x:140,y:450,r:28,title:'Brain slice', text:`You cut thin slices through the brain. Inside, everything looks normal. No blood clot, no bleeding, no damaged area that a stroke would leave.`, ev:'Brain slices normal: no stroke.', sys:'Nervous system'},
    {x:640,y:400,r:22,title:'Cerebellum', text:`The ${T('cerebellum','seh-reh-BEL-um: the back part of the brain that controls balance and smooth movement')} looks normal.`, ev:'Cerebellum normal.', sys:'Nervous system'},
    {x:552,y:470,r:22,title:'Brainstem', text:`The brainstem looks normal. Some problems with nerves do not leave any marks you can see with your eyes.`, ev:'Brainstem normal.', sys:'Nervous system'},
  ],
  questions:[
    {id:'b1', type:'mc', prompt:'Santa had slurred speech and numb, tingly hands. A doctor might first think "stroke." Do the brain findings support a stroke?',
     options:['Yes','No: there was no clot, bleeding or damaged area in the brain'], correct:1,
     hint:'What did the brain slices show?'},
    {id:'b2', type:'mc', prompt:'The brain looks normal, but Santa clearly had nerve problems before he died. What is the best next step?',
     options:['Close the case: natural causes','Test his blood and organs for substances that could affect nerves (toxicology)','Examine the brain again with your eyes'], correct:1,
     hint:'If you cannot SEE the problem, what kind of test could find it?'},
    {id:'b3', type:'write', prompt:'List the nerve-related symptoms Santa had (check the case file timeline) and explain why the medical examiner should keep investigating even though the brain looks normal.',
     starters:['Before he died, Santa had…','These symptoms involve…','The brain looked normal, but…','The next thing I would test is…'],
     words:['nerves','muscles','messages','numb','slurred speech','short of breath','stroke','toxicology'], minWords:25},
  ]},

/* ===================== 9. HISTOLOGY ===================== */
{ id:'histo', nav:'Microscope slides', custom:'histo', system:'Histology', title:'Station 9: Under the Microscope', kicker:'Histology',
  briefing:[
    {h:'What histology is', html:`${T('Histology','his-TOL-uh-jee: the study of tissues under a microscope')} is looking at very thin slices of tissue under a microscope. A ${T('tissue','a group of similar cells working together')} is a group of similar cells.`},
    {h:'Reading a slide', html:`The slices are dyed pink and purple. Each small dark purple dot is the center of a cell. A big crowd of tiny dark dots usually means ${T('white blood cells','the body’s defender cells; they rush to an injury or infection')} have rushed in.`},
    {h:'Why that matters', html:`White blood cells only gather while a person is <b>alive</b>, and a big crowd takes about <b>1 to 2 days</b> to build up. That makes them a clock for injuries.`},
  ],
  slides:[
    {id:'heart', name:'Heart muscle', text:`Long, striped muscle cells lined up neatly in rows. No dead muscle and no crowd of white blood cells. No heart attack.`, ev:'Heart slide: healthy muscle, no heart attack.'},
    {id:'lung', name:'Lung', text:`Lungs are made of millions of tiny air sacs called ${T('alveoli','al-VEE-oh-lye: tiny balloon-like air sacs in the lungs where oxygen passes into the blood')}. They should be empty and full of air. Here, many are filled with pink fluid.`, ev:'Lung slide: air sacs filled with fluid.'},
    {id:'liver', name:'Liver', text:`Many round white bubbles fill the liver cells. These are fat droplets. This confirms a fatty liver, a slow, long-term condition.`, ev:'Liver slide: fat droplets (long-term fatty liver).'},
    {id:'gut', name:'Small intestine, at the hole', text:`Normal finger-shaped lining on the sides. In the middle, a pale zone of dead tissue is surrounded by a huge crowd of white blood cells. A crowd this big takes about 1 to 2 days to build up, so the intestine damage started while Santa was alive, a day or two before he died.`, ev:'Intestine slide: dead tissue + huge crowd of white blood cells (damage began 1–2 days before death).'},
    {id:'kidney', name:'Kidney', text:`The kidney’s tiny round filters look normal. The kidneys were working fine.`, ev:'Kidney slide: normal.'},
  ],
  questions:[
    {id:'hi1', type:'mc', prompt:'There is a huge crowd of white blood cells around the hole in the intestine. What does that tell you?',
     options:['The hole was made after Santa died','The damage happened while Santa was alive, and it had been building for a day or more','Santa had a cold'], correct:1,
     hint:'White blood cells only gather while someone is alive, and a big crowd takes time.'},
    {id:'hi2', type:'mc', prompt:'Which slide best rules out a heart attack?',
     options:['Kidney','Heart muscle','Liver'], correct:1, hint:'Which organ does a heart attack damage?'},
    {id:'hi3', type:'write', prompt:'Use the intestine slide AND the case file timeline (Santa’s stomach ache on Dec 16) to explain when the intestine damage started.',
     starters:['The intestine slide showed…','White blood cells take about…','Santa’s stomach ache started on…','So the damage probably began…'],
     words:['white blood cells','1 to 2 days','alive','stomach ache','Dec 16','dead tissue','hole'], minWords:25},
  ]},

/* ===================== 10. TOXICOLOGY ===================== */
{ id:'tox', nav:'Toxicology lab', custom:'tox', system:'Toxicology', title:'Station 10: The Toxicology Lab', kicker:'Toxicology',
  briefing:[
    {h:'What toxicology is', html:`${T('Toxicology','tox-ih-KOL-uh-jee: the study of poisons, drugs and other harmful substances in the body')} tests body samples for poisons, drugs and other harmful substances.`},
    {h:'Toxins', html:`A ${T('toxin','a poison made by a living thing, like a plant, animal or bacteria')} is a poison made by a living thing. Some toxins block the messages nerves send to muscles. Those can cause numbness, slurred speech and weak muscles, and leave no marks you can see.`},
    {h:'Your job', html:`Look at the cookie left on Santa’s plate, then run every test on every sample. Read the results carefully.`},
  ],
  art:'cookie', hint:'Click each glowing circle to examine the cookie from Santa’s plate. Find all 3.',
  hotspots:[
    {x:400,y:190,r:22,title:'Dark disc', text:`A dark, shiny disc is baked into the cookie, right where a chocolate chip would be. It looks just like the discs from Santa’s stomach.`, ev:'Cookie from the plate has the same dark discs where chocolate chips should be.', sys:'Toxicology'},
    {x:453,y:242,r:20,title:'Two discs together', text:`Two discs are snapped tightly together inside the cookie, just like the pairs on the X-ray.`, ev:'Two discs snapped together inside the cookie.', sys:'Toxicology'},
    {x:330,y:280,r:22,title:'Cookie dough', text:`You scrape a sample of the cookie dough and send it to the lab.`, ev:'Cookie dough sample sent to the lab.', sys:'Toxicology'},
  ],
  samples:['Blood','Stomach contents','Liver','Cookie dough (from the plate)','Milk (from the glass)'],
  tests:['Alcohol','Common medicines and drugs','Carbon monoxide (smoke gas)','Nerve-message blocker screen'],
  results:{
    'Blood':['None found','None found','2%  (normal: under 3%)','POSITIVE'],
    'Stomach contents':['None found','None found','Not tested on this sample','POSITIVE (high amount)'],
    'Liver':['None found','None found','Not tested on this sample','POSITIVE'],
    'Cookie dough (from the plate)':['None found','None found','Not tested on this sample','POSITIVE'],
    'Milk (from the glass)':['None found','None found','Not tested on this sample','None found'],
  },
  compound:`The lab identifies the substance from the nerve-message blocker screen as <b>Frostroot extract</b> (a fictional plant toxin from the North Pole).`,
  questions:[
    {id:'t1', type:'mc', prompt:'Santa goes down a LOT of chimneys. The carbon monoxide (smoke gas) result was normal. What does that rule out?',
     options:['Poisoning from chimney smoke or a gas leak','A heart attack','Choking'], correct:0, hint:'Carbon monoxide comes from smoke and fires.'},
    {id:'t2', type:'check', prompt:'Where was the nerve-message blocker found? Tick all that apply.',
     options:['Blood','Stomach contents','Liver','Cookie dough','Milk'], correct:[0,1,2,3], hint:'Read the results table row by row.'},
    {id:'t3', type:'mc', prompt:'The substance was in the cookie dough but NOT in the milk. What does that suggest?',
     options:['It was in the milk all along','It was mixed into the cookies','Santa made it in his own body','It came from the chimney'], correct:1, hint:'Which item from the plate tested positive?'},
    {id:'t4', type:'write', prompt:'Connect the toxicology results to Santa’s symptoms: numb hands, slurred speech, trouble breathing, bluish lips and fluid-filled lungs. How could one substance cause all of these?',
     starters:['The lab found…','This substance blocks…','When nerves cannot send messages to the diaphragm…','That explains the bluish lips and petechiae because…'],
     words:['toxin','nerves','messages','muscles','diaphragm','breathing','oxygen','slurred speech'], minWords:30},
  ]},

/* ===================== 11. FINAL REPORT ===================== */
{ id:'final', nav:'Final report', custom:'final', title:'Station 11: The Medical Examiner’s Report', kicker:'Case conclusion',
  briefing:[
    {h:'Cause of death', html:`The ${T('cause of death','the injury or disease that started the chain of events leading to death')} is the injury or disease that started the chain of events.`},
    {h:'Mechanism of death', html:`The ${T('mechanism of death','what went wrong inside the body, step by step, that actually made the person die')} is what went wrong in the body, step by step.`},
    {h:'Manner of death', html:`The ${T('manner of death','one of five categories for how the death came about: natural, accident, suicide, homicide or undetermined')} is one of five categories: natural, accident, suicide, homicide or undetermined.`},
  ],
  questions:[
    {id:'f1', type:'write', prompt:'CAUSE OF DEATH: What injury or substance started the chain of events that killed Santa? You may name more than one if you think they worked together.',
     starters:['The cause of death was…','It worked together with…','The strongest evidence is…'],
     words:['toxin','nerve-message blocker','cookies','dark discs','intestine','holes','peritonitis'], minWords:20},
    {id:'f2', type:'write', prompt:'MECHANISM OF DEATH: Explain step by step what happened inside Santa’s body, from the first cookie to his death. Include at least THREE organ systems.',
     starters:['First, Santa ate…','In the digestive system…','The toxin traveled through the blood to…','The nervous system could not…','His breathing muscle…','Finally…'],
     words:['digestive','circulatory','nervous','respiratory','blood','diaphragm','oxygen','peritonitis','petechiae','cyanosis'], minWords:50},
    {id:'f3', type:'write', prompt:'What were the dark discs, really? Give your final answer and your two strongest pieces of evidence.',
     starters:['The dark discs were…','My strongest evidence is…','I also know this because…'],
     words:['X-ray','dense','steel probe','attract','pairs','squeezed','chocolate chip'], minWords:20},
    {id:'f4', type:'mc', record:true, prompt:'MANNER OF DEATH: Choose the manner of death you can best support.',
     options:['Natural','Accident','Suicide','Homicide','Undetermined']},
    {id:'f5', type:'write', prompt:'Explain why you chose that manner of death. Use evidence from the case file and the autopsy.',
     starters:['I chose this manner of death because…','The evidence that this was / was not done on purpose is…','A clue from the case file is…'],
     words:['secret admirer','unsigned card','hidden','on purpose','cookies','dough','discs'], minWords:25},
    {id:'f6', type:'write', prompt:'TIME OF DEATH: Give your final time-of-death window and the evidence that supports it.',
     starters:['Santa most likely died between…','The body temperature showed…, but…','The stomach contents showed…','He was last seen alive at…'],
     words:['body temperature','cold workshop','rigor mortis','partly digested','9:00 PM','window'], minWords:20},
    {id:'f7', type:'write', prompt:'RULE-OUTS: Name three causes of death you ruled out and the evidence that ruled out each one.',
     starters:['I ruled out… because…','I also ruled out… because…','Finally, I ruled out… because…'],
     words:['heart attack','choking','stroke','fatty liver','chimney smoke','wounds','red herring'], minWords:30},
  ]},
];
