# minhajurrahman.vercel.app

A portfolio as one flight through space. Plain JavaScript, three.js and Vite, no framework.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # writes dist/
npm run preview
```

## Where things are

| Path | What it is |
| --- | --- |
| `content/site.json` | Every text, project, post and link. Change words here. |
| `src/render.js` | Turns that file into HTML. The build uses it to write one page per address. |
| `src/main.js` | Scroll, navigation, star map, drift mode, sound question, speed test |
| `src/panels.js` | The glass panels: project and post details, the contact form |
| `src/space/engine.js` | Drawing: 3D pass, blur, glass cards, automatic picture sharpness |
| `src/space/journey.js` | The camera path and the 18 scenes |
| `src/space/console.js`, `term.js`, `cabin.js` | The rusty computer and what it can do |
| `api/contact.js` | Vercel function that sends the contact form through Brevo |

## Good to know

- `stops` in `site.json` is the order of the flight. There are 18 scenes, so keep 18 stops.
- One value, `sc`, moves both the camera and the cards. Never animate a card with its own timer.
- Add `?dev` to any address to see frame rate, picture size and the speed test.
- Without WebGL or JavaScript the same content appears as a plain page.
- The Milky Way picture is CC BY-SA 4.0. Its credit in the Credits box has to stay.
- The mail settings are listed in `.env.example` and live only on Vercel.
