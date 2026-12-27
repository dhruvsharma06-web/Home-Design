# B4 Home Design: handoff

**Branch:** `main` (work was done on `feat/shades-kitchens-furniture-pool`; the owner asked for the push to `main` on 2026-12-28). Ask before the next push to `main`.

## Done
- Shades from `Shade selection.pdf`: Canterbury, Silver and Grey Oak only. Smooth Leaved Elm and dining model 2 are excluded on purpose.
- Floors: 1 = Ecru + Grey Oak, 2 = Mistry Grey + Canterbury Oak, 3 = Onyx Grey + Silver Oak. Bedrooms take the other two oaks (1: Canterbury / Silver, 2: Silver / Grey, 3: Grey / Canterbury for Bedroom 1 / 2), so every floor shows all three.
- One sofa, one dining table and the two bed designs per floor: sofa 1 / 2 / 3, dining 1 / 3 / 4.
- Bathrooms: Kota Brown stone (Stones BOQ), Kohler fittings. Floor 1 bathtub on the glass partition plus the architect's walk-in wardrobe, floor 2 jacuzzi, floor 3 shower system.
- Wardrobes open on click and show Godrej-style interiors. Doors have a hinge, side and angle (`js/data.js`), so no leaf cuts into furniture.
- One Undo button (and Ctrl+Z) for furniture, kitchens, oaks, marble and house colours.
- Pool on the west side of the terrace, directly north of the pergola.
- Spanish Beige marble on floors, worktops, table tops and steps; Morning Glory walls and ceilings.
- Customise: kitchens, oaks, marble, walls, frames, fins; place, recolour, swap, flip, duplicate and undo furniture. Saved in the browser (`b4-finish1`, `b4-theme4`, `b4-layout6-*`).

## Where things are
| File | Role |
|---|---|
| `js/finishes.js` | approved shades, which floor uses what, materials |
| `js/catalog.js` | furniture registry, shape helpers, footprints |
| `js/furn-*.js` | the designs (living, bed, wardrobe, bath, dining, kitchen, outdoor) |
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
