# Version 2: step inside my mind

- **A nerve on the last portrait** (`nerve.js`): click it and the camera zooms in until the photo turns into its own pixel values, then flies between the numbers into a nervous system made of streaming digits. Three neurons each spell out a trait. The whole flight depends on one number, so leaving is the same flight backwards.
- **A network that learns my portrait** (`mind.js`): 84,513 weights, trained from random values with Adam in a web worker. Drag across the face to damage its memory and it learns again.
- **Neural cursor** (`cursor.js`): a softmax over distance and direction guesses the next click. Each click updates its weights.
- **Particles** (`engine.js`): one WebGL2 body of about 47,000 points for every scene.

No frameworks and no build step.
