"""Run against a local or deployed studio with Playwright, Chrome and WebKit.

python3 tests/rotation.py http://localhost:8000
"""
import sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8000"

# Check which artwork is painted, not just whether the assets have loaded.
DECK = """() => {
  for (const tilt of [-70, -30, 0, 30, 70]) {
    for (let angle = 0; angle < 360; angle += 5) {
      pitch = tilt;
      yaw = angle;
      view();
      const bottom = angle > 90 && angle < 270;
      if (angle === 90 || angle === 270) {
        if (!cuts.some(({canvas}) => !canvas.hidden)) throw Error('No edge');
        continue;
      }
      const end = cards.at(bottom ? 0 : -1);
      const face = end.querySelector(bottom !== end.classList.contains('turned')
        ? '.front' : '.back');
      if (!face.getClientRects().length || end.file !== pick.value)
        throw Error('Missing artwork at ' + [angle, tilt]);
    }
  }
}"""

# Probe the exposed left margin at three heights to allow for rounded
# corners and overlap. Hit testing catches cards covered by a neighbour.
ARRANGEMENT = """() => {
  const rect = table.getBoundingClientRect();
  for (const tilt of [-58, 0, 58]) {
    for (let angle = 0; angle < 360; angle += 15) {
      pitch = tilt;
      yaw = angle;
      view();
      const width = geometry.width;
      const scale = new DOMMatrix(deck.style.transform).a;
      for (const card of cards) {
        const matrix = new DOMMatrix(card.style.transform);
        const surface = card.querySelector(card.classList.contains('turned') ? '.front' : '.back');
        const visible = [-.48, 0, .48].some(y => {
          const q = matrix.transformPoint({x: -width * .47, y: width * y});
          const sx = rect.x + rect.width / 2 + (q.x + width / 2) * scale;
          const sy = rect.y + rect.height / 2 + (q.y + width * .7) * scale;
          return document.elementFromPoint(sx, sy)?.closest('.card') === card;
        });
        if (!visible || !surface.getClientRects().length)
          throw Error('Covered ' + card.file + ' at ' + [angle, tilt]);
      }
    }
  }
}"""

with sync_playwright() as pw:
    for engine in (pw.chromium, pw.webkit):
        browser = engine.launch(**({"channel": "chrome"} if engine == pw.chromium else {}))
        page = browser.new_page(viewport={"width": 393, "height": 805},
                                device_scale_factor=2, is_mobile=True, has_touch=True)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(URL)
        page.wait_for_function("cards.length === 54 && [cards[0], cards[53]].every(c => c.url && c.frontKey)")
        for mode in range(3):
            if mode:
                page.locator("#modes button").nth(mode).click()
                page.wait_for_function("cards.every(c => c.url && c.frontKey && c.querySelector('.face').naturalWidth)")
            for faces in (False, True):
                page.evaluate("front => showSide(front)", faces)
                page.evaluate(ARRANGEMENT if mode else DECK)
        if errors:
            raise RuntimeError(errors)
        print(engine.name, "passed")
        browser.close()
