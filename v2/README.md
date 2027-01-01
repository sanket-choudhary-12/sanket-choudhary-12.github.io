# Version 2: breathe to scroll

- **Breath control** (`breath.js`): breathing out scrolls down, a long breath in scrolls up. Two sample breaths teach it the visitor's own sound (a nearest-centroid classifier over 8 frequency bands). Audio never leaves the browser.
- **A network that learns my portrait** (`mind.js`): 84,513 weights, trained from random values with Adam in a web worker. Drag across the face to damage its memory and it learns again.
- **Neural cursor** (`cursor.js`): a softmax over distance and direction guesses the next click. Each click updates its weights.
- **Particles** (`engine.js`): one WebGL2 body of about 47,000 points for every scene.

No frameworks and no build step.
