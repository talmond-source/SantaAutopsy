# Case NP-1218: The Autopsy of Santa Claus

A guided autopsy simulation for PLTW Principles of Biomedical Science, lesson 1.2.1.
Students act as the North Pole's medical examiner, work through 11 stations
(external exam, time of death, X-ray, organ map, heart, lungs, digestive system,
brain, histology, toxicology, final report), and export their answers at the end.

- `index.html` is the whole sim in one file. GitHub Pages serves it as the student link.
- `src/` holds the editable pieces. Run `python3 src/build.py index.html` to rebuild.
- Student progress is saved in the browser, so a student can close the tab and pick up later.
