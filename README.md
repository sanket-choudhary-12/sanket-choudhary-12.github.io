# sanket-choudhary-12.github.io

My portfolio. Theme: still training, improving fast.

A speech model tries to hear my name and gets it wrong before it gets it right. The guesses are real: I ran Whisper tiny, base and small on my own recording, at several temperatures, and sorted the results from worst to best. The rest of the page is one body of about 55,000 particles that turns from a spectrogram of my voice into 45 public projects, my portrait (with a real 3 by 3 convolution in the vertex shader), a skills map, my main projects and a poster.

You can hum to scroll. Pitch is detected in the browser, and no audio leaves it.

Plain HTML, CSS, JavaScript and WebGL2. No framework and no build step.

```bash
python3 -m http.server
```

| File | What it does |
|---|---|
| `engine.js` | WebGL2 particle engine and shaders |
| `main.js` | scroll scenes, sound, pitch detection, filters, vacancy matcher |
| `voice.js` | spectrogram of my recording |
| `style.css`, `index.html` | layout and content |

Fonts: [Anybody](https://github.com/Etcetera-Type-Co/Anybody) and [Instrument Sans](https://github.com/Instrument/instrument-sans), SIL Open Font License.
