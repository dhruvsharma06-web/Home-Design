# B4 Home Design: handoff

**Branch:** `feat/shades-kitchens-furniture-pool` (never push to `main` without the owner's word).

## Done
- Shades from `Shade selection.pdf`: Canterbury, Silver and Grey Oak only. Smooth Leaved Elm and dining model 2 are excluded on purpose.
- Floors: 1 = Ecru + Grey Oak, 2 = Mistry Grey + Canterbury Oak, 3 = Onyx Grey + Silver Oak. North-west bedrooms use a lighter oak (they get less light).
- One sofa, one dining table and the two bed designs per floor: sofa 1 / 2 / 3, dining 1 / 3 / 4.
- Pool on the west side of the terrace, directly north of the pergola.
- Spanish Beige marble on floors, worktops, table tops and steps; Morning Glory walls and ceilings.
- Customise: kitchens, oaks, marble, walls, frames, fins; place, recolour, swap, flip, duplicate and undo furniture. Saved in the browser (`b4-finish1`, `b4-theme4`, `b4-layout5-*`).

## Where things are
| File | Role |
|---|---|
| `js/finishes.js` | approved shades, which floor uses what, materials |
| `js/catalog.js` | furniture registry, shape helpers, footprints |
| `js/furn-*.js` | the designs (living, bed, dining, kitchen, outdoor) |
| `js/data.js` | rooms, walls, furniture positions |
| `js/build.js` | walls, stairs, levels, site |
| `js/world.js` | camera, lighting (`LOOKS`, `INDOOR`), lamps, placing, undo, Auto quality |
| `js/app.js`, `css/`, `index.html` | interface and AI guide |
| `tools/preview.html?item=sofa-1&wood=grey` | look at one design |
| `tools/make_textures.py` | regenerates the oak and marble textures |

## Verify
- `node --test tests/*.test.mjs` (26 tests, about 1 s)
- `start.bat`, or `node tools/serve.mjs 8080 --open`

## Open points
- The pool basin (0.9 m) hangs below the terrace slab above the third-floor bathroom and Bedroom 2. A structural engineer has to confirm it.
- The kitchen wall units cover the architect's east kitchen window from inside. The window is kept on the facade.
- Second and third floor Bedroom 1: only about 0.64 m between the bed and the TV wall.
- The AI guide needs `GEMINI_API_KEY` on the server. It was tested with stand-in replies only.
