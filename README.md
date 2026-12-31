<div align="center">

# Şaşkın Berber

**You are the only barber in an old neighbourhood shop, and the queue is getting impatient.**<br>
A browser game about shaving, cutting hair and keeping up the small talk.

**[Play it: codedbyemre.github.io/saskin-berber](https://codedbyemre.github.io/saskin-berber/)**

![Three.js](https://img.shields.io/badge/Three.js-12404F?logo=threedotjs&logoColor=white) ![JavaScript](https://img.shields.io/badge/JavaScript-12404F?logo=javascript) ![WebGL 2](https://img.shields.io/badge/WebGL_2-12404F?logo=webgl) ![Vite](https://img.shields.io/badge/Vite-12404F?logo=vite)

<img src="docs/title.webp" width="800" alt="Title screen: a barber shop built into a shaving mug with a roof of foam">

The game speaks Turkish and English.

</div>

## The game

One working day lasts five minutes, and five customers want your chair. Ask each of them what it will be: hair, beard or both. Good work earns money, tips and extra seconds. Keep the others waiting too long and they walk out.

| Hot towel | Small talk | Haircut |
|:---:|:---:|:---:|
| <img src="docs/towel.webp" alt="A hot towel wrapped round a customer's face, steaming"> | <img src="docs/chat.webp" alt="A customer tells a story while three answers wait beside his face"> | <img src="docs/haircut.webp" alt="Scissors cutting the hair on top of a customer's head"> |
| **Ear flame** | **Cologne** | **The mirror** |
| <img src="docs/flame.webp" alt="A small flame singeing the hairs on a customer's ear"> | <img src="docs/cologne.webp" alt="Two hands patting lemon cologne onto a customer's cheeks"> | <img src="docs/mirror.webp" alt="A hand mirror shows the customer his finished shave"> |

- **The whole ritual.** Hot towel, lather and razor, clippers and scissors, ear flame, lemon cologne and the hand mirror.
- **A customer who will not stop talking.** Listening raises the tip, but his jokes make him laugh, and a laughing face and a razor do not mix.
- **A queue with little patience.** The people waiting grumble in speech bubbles. Calm them down or order tea. More of them walk in during the day.
- **One of them falls asleep.** Wake him, or lift the razor before he jerks awake.
- **A short tutorial** for the first customer, with the clock stopped.
- **A picture of the day** to save or share: every customer as he left your chair.
- **A living shop.** A radio with a folk song, a television, a ceiling fan, and a street with passers-by outside the window.
- **One-handed play.** Press and hold to work. The next tool picks itself and his head turns by itself.
- **Its own music and sounds**, made in code for this game.

It runs with a mouse or a finger, and on a phone held either way.

<div align="center">
<img src="docs/phone.webp" width="800" alt="The game on a phone: towel, ear flame, chat answers, cologne and mirror">
</div>

<details>
<summary><b>Keyboard controls</b></summary>

| Action | Key |
|---|---|
| Turn his head | <kbd>A</kbd> <kbd>D</kbd> or the arrow keys |
| Choose a tool | <kbd>1</kbd> <kbd>2</kbd> |
| Order tea | <kbd>3</kbd> |
| Calm the most impatient customer | <kbd>Space</kbd> |
| Answer the small talk | <kbd>Z</kbd> <kbd>X</kbd> <kbd>C</kbd> |
| Look around the shop | <kbd>E</kbd> |
| Pause and settings | <kbd>Esc</kbd> or <kbd>P</kbd> |
| Music on and off | <kbd>M</kbd> |

</details>

## Technology

Plain JavaScript modules on top of Three.js. There is no game engine and no UI framework.

| Area | What is used |
|---|---|
| Rendering | [Three.js](https://threejs.org) on WebGL 2, with its own GLSL shaders for skin, hair, foam and flame |
| Build | [Vite](https://vite.dev) |
| Interface | Hand-written HTML and CSS |
| Sound | Web Audio API: effects synthesized in code; the music is rendered by a script |
| Assets | glTF with Meshopt, WebP textures and packed head and people data, prepared with glTF-Transform and sharp |

### Under the hood

- **One head, many faces.** A single head with expressions from ICT-FaceKit wears the skins of several avatars.
- **Rules apart from pictures.** Shaving, cutting, waiting, the day, the ritual and the chat are plain modules, tested in Node.
- **Baked light.** The light of the room is worked out ahead of time by a script in this repository.

## Run it locally

Needs Node.js 20.19+ or 22.12+.

```bash
git clone https://github.com/codedbyEmre/saskin-berber.git
cd saskin-berber
npm install
npm run dev
```

Then open http://localhost:5174.

| Command | What it does |
|---|---|
| `npm run dev` | Development server on port 5174 |
| `npm run build` | Production build in `dist/` |
| `npm run phone` | Builds and serves on your network, to play on a phone on the same Wi-Fi |
| `npm test` | Tests of the game's rules |

## Project layout

```text
src/       the game: customers, tools, shop, street, rules, sound, interface
public/    packed assets, baked light, music, portraits
tools/     asset pipeline, light baking, tests
docs/      pictures for this page
```

## Credits and license

The head comes from ICT-FaceKit, the people and their movements from Microsoft Rocketbox, the furniture and surfaces from Poly Haven. Every asset is listed with its license in [`CREDITS.txt`](public/assets/CREDITS.txt). All people, shops and clubs in the game are invented.

The code has no open-source license, so all rights are reserved. The third-party assets keep their own licenses.
