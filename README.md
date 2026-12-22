# Mazed Cards

Interactive 54-card maze deck. Import this repository in Vercel using Other, with the repository root as the static site and no build command. For local use run `python3 -m http.server 8000` and open http://localhost:8000.

In Fan and Spread, drag sideways to spin the arrangement through 360° and vertically to tilt up to 58° in either direction. At 100% zoom the cards fit the viewport as they turn. Deck retains full side and edge views. Click to flip and right-click to rotate an individual card. The two bevels combine. Material, foil, lighting, arrangement and rotation are previews. Maze style, ink and paper affect printed backs. Choose Backs to set the maze and paper colors or swap them. Choose Faces to set face paper and the two suit colors. Court accents and Joker shading stay intact. These colors apply to both preview and export.

Click any color swatch to choose a solid RGB color or a foil. The Midnight gold palette pairs gold foil with dark navy paper. Foils simulate studio reflections as you tilt the deck. Print PNGs use each selected base RGB color without reflections. Edge finishes are preview only.

Zoom from 35% to 400% with the mouse wheel, two-finger pinch or zoom buttons. Click the percentage to center at 100%. The deck stays centered. Drag anywhere on the table to rotate at any zoom level. Grid uses ordinary scrolling and Ctrl or Command with the wheel for zoom. Changes last for the current session.

Save deck generates paired, numbered RGB PNGs locally. Upload using matching numbers for unique backs. [MPC poker](https://www.makeplayingcards.com/pops/faq-photo.html) uses double the minimum pixel dimensions with identical bleed for all cards. Edge markings can shift or disappear with cutting tolerances. Order a proof.

[Legends](https://legendsplayingcards.com/pages/custom) provides project templates. The custom option generates 600 dpi PNG proofs from trim and bleed measurements. Use a poker aspect ratio to avoid distortion. Confirm file type, color space, foil plates and imposition with prepress before production. No foil separations are generated.

Card artwork retains embedded credits and license information. See also the original [source inventory](img/cards/attributions.json). ZIP compression uses [fflate](fflate-LICENSE).

## Maintaining the artwork

After editing PNG masks in `customMazePatterns`, run `python3 pack_patterns.py` and commit the updated `patterns.js`. The browser loads this bundle in a single request. No build step is needed on Vercel.

## Edge inspection

In Deck, turn on Edge marks and select a side from the 3D view menu. Zoom to inspect the straight portion of the cut, or return to 3D view to see both bevels. Four cached textures follow the card order, flips and rotations. Each row samples the outermost maze cells of one card. The preview exaggerates ink depth and approximates foil color. Actual edge visibility depends on cutting and stock. This overlay never enters print exports.

## Stock previews

On a phone, open Stock and use the arrows to compare the papers, or choose one from the menu. Collapse the tools with the chevron for a larger preview. The initial stock is MakePlayingCards S30. The selected stock changes the simulated surface, sheen, edge core and deck depth. It does not select a printer, change export geometry or place an order.

Preset names and finish characteristics follow the [MakePlayingCards catalog](https://www.makeplayingcards.com/pops/card-types.html) and [Legends print guide](https://legendsplayingcards.com/pages/print-techniques). Surface relief is illustrative. Thickness values are modeling estimates, except for the conversion of P10's published 13 pt. S20 is modeled at half the S30 thickness. Check physical samples before sizing a tuck box.
