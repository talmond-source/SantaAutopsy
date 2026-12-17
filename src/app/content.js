// The case, told as a story in chapters. Exam wording and questions come from the first version (v1data.js);
// this file adds the story pages, the witness notes, and where each finding sits on the 3D model.
import { STATIONS, T } from './v1data.js';
const S = Object.fromEntries(STATIONS.map(s => [s.id, s]));
const hs = (id, i, extra) => Object.assign({ id: `${id}${i}` }, S[id].hotspots[i], extra);

export { T };
export const CHAPTERS = [
/* --------------------------------------------------------------- */
{ id: 'prologue', title: 'A Telegram at Dawn', short: 'The telegram',
  pages: [
    { html: `<p class="drop">It was the eighteenth of December, one week before the busiest night of the year, and the North Pole should have been humming with hammers and carols. Instead, it was silent.</p>
      <p>At a quarter past seven in the morning, a reindeer courier skidded up to your cabin door with a telegram.</p>`,
      telegram: `MEDICAL EXAMINER COME AT ONCE STOP SANTA FOUND AT HIS DESK THIS MORNING STOP HE IS GONE STOP SOMETHING IS NOT RIGHT STOP<br><br>MRS. CLAUS` },
    { html: `<p class="drop">You are the North Pole’s ${T('medical examiner', 'a doctor who investigates deaths to find out why and how a person died')}. When someone dies suddenly or strangely, it is your job to find out <b>why</b>.</p>
      <p>You will do it the way real examiners do: carefully, respectfully, and one clue at a time. You will look at the outside of the body, take an X-ray, examine the organs, and send samples to the lab.</p>
      <p>Along the way, the elves and Mrs. Claus will send you notes about what they saw. Some clues will lead you to the truth. Some will try to lead you astray.</p>` },
  ],
  station: { id: 'intro', view: 'room', signIn: true, guide: [
      { h: 'Three big questions', html: `By the end you must report the ${T('cause of death', 'the injury or disease that started the chain of events leading to death')}, the ${T('mechanism of death', 'what went wrong inside the body, step by step, that made the person die')}, and the ${T('manner of death', 'one of five categories: natural, accident, suicide, homicide or undetermined')}.` },
      { h: 'Tricky words', html: `Tap any <span class="term-demo">underlined word</span> to see what it means.` } ],
    questions: S.intro.questions } },
/* --------------------------------------------------------------- */
{ id: 'external', title: 'The Body on the Table', short: 'Outside of the body',
  note: { from: 'Pepper, head elf', when: 'December 18, 7:40 AM', html: `I found him at seven o’clock this morning, slumped over his workshop desk. I thought he was asleep at first.<br><br>On the desk there was a plate with two cookies left on it, half a glass of milk, and a little card with no name signed on it. We put all three in evidence bags, the way you taught us.<br><br>Please find out what happened to him.` },
  pages: [{ html: `<p class="drop">The exam room smells of pine and cold steel. Santa lies on the table beneath a white sheet, his red hat set gently beside him.</p>
    <p>Every autopsy begins on the <b>outside</b>. The skin, the face and the hands can whisper about what happened inside.</p>` }],
  station: Object.assign({}, S.external, { view: 'body',
    howto: 'Turn Santa by dragging. Zoom with the scroll wheel or two fingers. Click a part of the body to examine it. If you get stuck, click a name in the list and I will show you where to look.',
    items: [
      hs('external', 0, { title: 'Eyes and face', at: { mesh: 'head', drop: [-0.785, 0.034] }, cam: { dir: [-0.2, 1, 0.5], dist: 0.32 } }),
      hs('external', 1, { at: { mesh: 'head', drop: [-0.735, 0.0] }, cam: { dir: [0.1, 1, 0.6], dist: 0.3 } }),
      hs('external', 2, { at: { mesh: 'handR', drop: [0.07, 0.322] }, cam: { dir: [0.1, 1, 0.8], dist: 0.38 } }),
      hs('external', 3, { at: { mesh: 'beard', drop: [-0.6, 0.05] }, cam: { dir: [0.2, 1, 0.6], dist: 0.38 } }),
      hs('external', 4, { at: { mesh: 'torso', drop: [-0.05, 0.03] }, cam: { dir: [0.1, 1, 0.9], dist: 0.75 } }),
      hs('external', 5, { at: { mesh: 'torso', drop: [-0.44, 0.14] }, cam: { dir: [-0.1, 1, 0.8], dist: 0.7 } }),
    ] }) },
/* --------------------------------------------------------------- */
{ id: 'tod', title: 'A Long, Cold Night', short: 'Time of death',
  note: { from: 'Jingle, workshop elf', when: 'December 18', html: `Santa was at his desk at nine o’clock last night, eating cookies with his milk. He was puffing like he’d just climbed up a chimney, and he said he was “just tired.”<br><br>At half past nine I turned off the workshop heaters for the night, same as always. The North Pole gets awfully cold after dark.` },
  pages: [{ html: `<p class="drop">When did Santa die? A body keeps clues about time: how warm it still is, and how stiff its muscles have become.</p>
    <p>But clues about time can be tricked by the weather. And the North Pole is not an ordinary room.</p>` }],
  station: Object.assign({}, S.tod, { view: 'body', props: ['thermo'],
    howto: 'Click the red probe thermometer, the thermometer on the wall, the window, and Santa’s jaw to take your readings.',
    items: [
      hs('tod', 0, { at: { node: 'bodyThermo', off: [0, 0.03, 0] }, r: 0.06, cam: { dir: [0.3, 1, 0.9], dist: 0.42 }, show: 'thermo' }),
      hs('tod', 1, { at: { node: 'wallThermo', off: [0, 0, 0.02] }, r: 0.16, cam: { pos: [0.3, 0.55, -1.2], target: [0.45, 0.7, -2.38] } }),
      hs('tod', 2, { at: { mesh: 'head', drop: [-0.7, 0.0] }, r: 0.07, cam: { dir: [0.5, 0.9, 0.7], dist: 0.55 } }),
      hs('tod', 3, { at: { node: 'window' }, r: 0.4, cam: { pos: [-0.5, 0.65, -0.8], target: [-0.6, 0.85, -2.38] } }),
    ] }) },
/* --------------------------------------------------------------- */
{ id: 'xray', title: 'Shadows and Light', short: 'X-ray',
  pages: [{ html: `<p class="drop">Before a single cut is made, a careful examiner looks inside with X-rays, so that nothing is missed or moved.</p>
    <p>On an X-ray, dense, hard things glow <b>white</b>. Soft parts look <b>grey</b>. Air looks <b>black</b>. This X-ray machine lets you turn the picture around, almost like a CT scan.</p>` }],
  station: Object.assign({}, S.xray, { view: 'xray',
    howto: 'Drag to turn the X-ray and look from different sides. Click anything that looks strange, white or black.',
    items: [
      hs('xray', 0, { at: { xray: 'stack' }, r: 0.03, cam: { dir: [0, 1, 0.15], dist: 0.42 } }),
      hs('xray', 1, { at: { xray: 'pair0' }, r: 0.03, cam: { dir: [0, 1, 0.3], dist: 0.4 } }),
      hs('xray', 2, { at: { xray: 'pair1' }, r: 0.03, cam: { dir: [0, 1, 0.3], dist: 0.4 } }),
      hs('xray', 3, { at: { node: 'freeAir' }, r: 0.07, cam: { dir: [0, 1, 0.15], dist: 0.5 } }),
      hs('xray', 4, { at: { p: [-0.2, 0.07, 0] }, r: 0.12, cam: { dir: [0, 1, 0.5], dist: 1.1 } }),
    ],
    tools: [Object.assign({}, S.xray.tools[0], { run: 'countDiscs' })] }) },
/* --------------------------------------------------------------- */
{ id: 'organs', title: 'The Y', short: 'Opening the body',
  pages: [{ html: `<p class="drop">Mrs. Claus has given her permission. Now the examination moves inside.</p>
    <p>An autopsy is done slowly and with great respect. The examiner makes one long ${T('Y-incision', 'a cut shaped like the letter Y, from each shoulder to the middle of the chest and then down the belly')}, opens the chest and belly, and studies each organ where it lies before lifting it out.</p>` }],
  station: Object.assign({}, S.organs, { view: 'body', opening: true,
    howto: 'First use your tools to make the Y-incision and open the body. Then click an organ name in the list, and click that organ on Santa.',
    tools: [
      { id: 'incise', label: 'Make the Y-incision', run: 'incise', result: 'A neat Y-shaped cut from each shoulder to the breastbone, then down the middle of the belly.' },
      { id: 'open', label: 'Open the chest and belly', run: 'openBody', needs: 'incise', result: 'The chest plate and the belly wall are lifted away. The organs are in view.' },
    ] }) },
/* --------------------------------------------------------------- */
{ id: 'heart', title: 'The Heart of the Matter', short: 'Heart',
  note: { from: 'Mrs. Claus', when: 'December 18, afternoon', html: `Doctor Holly told Kris last spring that his heart “wasn’t what it used to be.” All those cookies, she said. He only laughed and had another.<br><br>Do you think it was his heart? Please, tell me the truth.` },
  pages: [{ html: `<p class="drop">The heart is lifted out and set on the steel board. It is the first organ everyone suspects in a man of Santa’s age and size.</p>
    <p>But a good examiner tests every suspicion before believing it.</p>` }],
  station: Object.assign({}, S.heart, { view: 'tray', tray: 'heart',
    howto: 'Turn the heart and look closely. Click the arteries on its surface, the sliced artery beside it, the muscle and the big aorta. Then weigh it.',
    items: [
      hs('heart', 0, { at: { obj: 'heart', spot: 'coronary' }, r: 0.025 }),
      hs('heart', 1, { at: { node: 'artery', off: [0, 0.004, 0] }, r: 0.025, cam: { dir: [0.2, 1, 0.4], dist: 0.22 } }),
      hs('heart', 2, { at: { obj: 'heart', spot: 'muscle' }, r: 0.03 }),
      hs('heart', 3, { at: { obj: 'heart', spot: 'aorta' }, r: 0.025 }),
    ],
    tools: [Object.assign({}, S.heart.tools[0], { run: 'weigh:heart:420 g' })] }) },
/* --------------------------------------------------------------- */
{ id: 'lungs', title: 'Every Breath', short: 'Lungs',
  note: { from: 'Tinsel, toy-painting elf', when: 'December 18', html: `Around six o’clock yesterday evening, Santa told me his hands felt tingly and numb, “like I forgot my mittens.”<br><br>And his words came out funny. Slurred and mushy, like his mouth was half asleep. I thought he was just tired.` },
  pages: [{ html: `<p class="drop">The lungs come out next, with the windpipe still attached.</p>
    <p>Healthy lungs are light, pink and spongy, like a dry sponge full of air. Let us see what Santa’s lungs can tell us.</p>` }],
  station: Object.assign({}, S.lungs, { view: 'tray', tray: 'lungs', views: ['tray', 'open'],
    howto: 'Examine the windpipe, the airway branches, the lung tissue and its surface on the board. Then switch to “Inside the body” to check the diaphragm. Weigh the lungs.',
    items: [
      hs('lungs', 0, { at: { obj: 'lungs', spot: 'trachea' }, r: 0.03 }),
      hs('lungs', 1, { at: { obj: 'lungs', spot: 'bronchi' }, r: 0.03 }),
      hs('lungs', 2, { at: { obj: 'lungs', spot: 'tissue' }, r: 0.04 }),
      hs('lungs', 3, { at: { obj: 'lungs', spot: 'surface' }, r: 0.035 }),
      hs('lungs', 4, { at: { p: [-0.298, 0.16, 0.07] }, r: 0.06, noOcc: true, view: 'open', cam: { dir: [-0.4, 1, 0.6], dist: 0.55 } }),
    ],
    tools: [Object.assign({}, S.lungs.tools[0], { run: 'weigh:lungs:960 g' })] }) },
/* --------------------------------------------------------------- */
{ id: 'digest', title: 'Cookies and Consequences', short: 'Stomach and intestines',
  note: { from: 'Mrs. Claus', when: 'December 18, evening', html: `I remembered something. On the fifteenth, a tin of homemade cookies arrived at the workshop. There was no return address.<br><br>Kris ate some every evening. On the sixteenth he had a terrible stomach ache and skipped his supper. “Just too many cookies,” he joked. That was not like him at all.` },
  pages: [{ html: `<p class="drop">Now for the belly, which was swollen and hard on the outside.</p>
    <p>Food travels from the mouth to the stomach, then through the long, coiled small intestine and the wider large intestine. Look at the loops where they lie, then examine the stomach on the board.</p>` }],
  station: Object.assign({}, S.digest, { view: 'open', tray: 'digest', views: ['open', 'tray'],
    howto: 'Inside the body: examine the coiled intestines, the fluid in the belly and the liver. On the board: examine the opened stomach and what was inside it. Then use all three tools.',
    items: [
      hs('digest', 0, { at: { node: 'stomachOpen', off: [-0.02, 0.0, -0.01] }, r: 0.035, view: 'tray', cam: { dir: [0.3, 1, 0.5], dist: 0.3 } }),
      hs('digest', 1, { at: { node: 'stomachDiscs' }, r: 0.025, view: 'tray', cam: { dir: [0.3, 1, 0.5], dist: 0.18 } }),
      hs('digest', 2, { at: { obj: 'intestines', spot: 'touch' }, r: 0.025, view: 'open', cam: { dir: [0.2, 1, 0.4], dist: 0.3 } }),
      hs('digest', 3, { at: { obj: 'intestines', spot: 'hole' }, r: 0.025, view: 'open', cam: { dir: [0.2, 1, 0.4], dist: 0.3 } }),
      hs('digest', 4, { at: { p: [0.12, 0.17, 0.0] }, r: 0.05, noOcc: true, view: 'open', cam: { dir: [0.5, 1, 0.3], dist: 0.5 } }),
      hs('digest', 5, { at: { obj: 'liver', drop: true }, r: 0.06, view: 'open', cam: { dir: [0, 1, 0.6], dist: 0.5 } }),
    ],
    tools: [
      Object.assign({}, S.digest.tools[0], { run: 'probe', view: 'tray' }),
      Object.assign({}, S.digest.tools[1], { run: 'measure', view: 'tray' }),
      Object.assign({}, S.digest.tools[2], { run: 'weigh:liver:2,300 g', view: 'tray' }),
    ] }) },
/* --------------------------------------------------------------- */
{ id: 'brain', title: 'The Quiet Brain', short: 'Brain and nerves',
  pages: [{ html: `<p class="drop">Numb hands. Slurred words. Trouble breathing. These are all problems with <b>messages</b>: the messages that nerves carry between the brain and the body.</p>
    <p>A doctor might first suspect a ${T('stroke', 'when blood stops reaching part of the brain, from a clot or a burst blood vessel; it can cause slurred speech and numbness')}. The brain is lifted out and set on the board.</p>` }],
  station: Object.assign({}, S.brain, { view: 'tray', tray: 'brain',
    howto: 'Turn the brain to see its surface, the cerebellum at the back and the brainstem underneath. Then examine the slice beside it.',
    items: [
      hs('brain', 0, { at: { obj: 'brain', spot: 'surface' }, r: 0.04 }),
      hs('brain', 1, { at: { node: 'brainSlice', off: [0, 0.006, 0] }, r: 0.045, cam: { dir: [0.1, 1, 0.3], dist: 0.3 } }),
      hs('brain', 2, { at: { obj: 'brain', spot: 'cerebellum' }, r: 0.035, noOcc: true, cam: { dir: [0.9, 0.55, 0.5], dist: 0.32 } }),
      hs('brain', 3, { at: { obj: 'brain', spot: 'stem' }, r: 0.03, noOcc: true, cam: { dir: [0.7, 0.25, 0.7], dist: 0.3 } }),
    ] }) },
/* --------------------------------------------------------------- */
{ id: 'histo', title: 'Under the Glass', short: 'Microscope slides',
  pages: [{ html: `<p class="drop">Some secrets are too small for the eye. Thin slices of each organ have been stained pink and purple and laid on glass slides.</p>
    <p>Under the microscope, every tiny purple dot is the center of a cell. Look carefully: the crowds of cells may tell you <b>when</b> the trouble began.</p>` }],
  station: Object.assign({}, S.histo, { view: 'micro',
    howto: 'Choose a slide from the slide box. Drag to move around the slide and use the zoom slider to look closer.' }) },
/* --------------------------------------------------------------- */
{ id: 'tox', title: 'The Cookie Plate', short: 'Toxicology lab',
  note: { from: 'Pepper, head elf', when: 'December 19', html: `Here are the evidence bags from Santa’s desk: the plate of cookies, the glass of milk, and the card.<br><br>The card says the cookies came from a “Secret Admirer.” Nobody at the workshop knows who that is.` },
  pages: [{ html: `<p class="drop">Some harm leaves no mark you can see. To find it, the examiner sends samples to the ${T('toxicology', 'tox-ih-KOL-uh-jee: the study of poisons, drugs and other harmful substances in the body')} lab.</p>
    <p>Pepper has brought the plate from Santa’s desk. Examine it first, then run every test on every sample.</p>` }],
  station: Object.assign({}, S.tox, { view: 'cookie',
    howto: 'Turn the plate and examine the cookie closely. Read the card. Then run the lab tests in the table below.',
    items: [
      hs('tox', 0, { at: { node: 'cookieDisc' }, r: 0.015, cam: { dir: [0.2, 1, 0.5], dist: 0.16 } }),
      hs('tox', 1, { at: { node: 'cookiePair' }, r: 0.015, cam: { dir: [0.5, 1, 0.5], dist: 0.16 } }),
      hs('tox', 2, { at: { node: 'cookie', off: [0.01, 0.012, 0.022] }, r: 0.02, cam: { dir: [0.2, 1, 0.5], dist: 0.2 } }),
      { id: 'card', title: 'The unsigned card', text: `The card reads: <i>“Enjoy these extra-special cookies! From, a Secret Admirer.”</i> There is no name, and no return address on the tin.`, ev: 'Card with the cookies: “From, a Secret Admirer.” No name.', sys: 'Toxicology', at: { node: 'card', off: [0, 0.002, 0] }, r: 0.04, cam: { dir: [0, 1, 0.25], dist: 0.22 } },
    ] }) },
/* --------------------------------------------------------------- */
{ id: 'final', title: 'The Verdict', short: 'Final report',
  pages: [{ html: `<p class="drop">The snow has stopped. The elves have gathered outside your office, waiting. Mrs. Claus sits by the fire with a cup of cocoa she has not touched.</p>
    <p>You have every clue you need. Lay them out, think it through, and write the report that will tell the North Pole the truth.</p>` }],
  station: Object.assign({}, S.final, { view: 'board' }) },
];
