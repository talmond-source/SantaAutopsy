# Case NP-1218: The Autopsy of Santa Claus

A 3D guided autopsy for PLTW Principles of Biomedical Science, lesson 1.2.1.
Students act as the North Pole's medical examiner. The case unfolds as a storybook in 11 chapters:
the body on the table, time of death, a turnable X-ray, the Y-incision and organ map, the heart, lungs,
digestive system and brain on the dissection board, microscope slides, the toxicology lab and the
final verdict. Witness letters arrive along the way, and answers export as CSV or text at the end.

- `index.html` is the whole sim in one file. GitHub Pages serves it as the student link.
- `src/` holds the editable pieces: `src/app/content.js` (story and clues), `src/app/v1data.js` (questions),
  `src/models/` (the 3D models), `src/app/style.css` (the storybook look).
- Rebuild after an edit: `npm install`, then `npm run build`. After changing a 3D model, run `npm run bake` first
 .
- Student progress is saved in the browser, so a student can close the tab and pick up later.
- If the 3D is choppy on a Chromebook, the **Smooth mode** button at the top lowers the detail. The sim also switches it on by itself when it detects a slow computer.
