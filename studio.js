const $ = (id) => document.getElementById(id),
  deck = $("deck"),
  table = $("table"),
  pick = $("pick");
const cards = [],
  root = document.documentElement.style;
let mode = 0,
  pitch = 36,
  yaw = -34,
  roll = -8,
  revision = 0;
let renderer;
const pending = new Set();
function markup(file) {
  const maze = getMazeForCard(file);
  if (renderer === undefined) {
    try {
      renderer = new Worker("renderer.js");
      renderer.onerror = () => {
        renderer.terminate();
        renderer = null;
        for (const reject of pending) reject();
        pending.clear();
      };
    } catch {
      renderer = null;
    }
  }
  if (!renderer) return renderLabyrinthBack(maze);
  const style = mazeStrokeStyle;
  return new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel();
    const fallback = () => {
      port1.close();
      resolve(renderLabyrinthBack(maze, style));
    };
    pending.add(fallback);
    port1.onmessage = (e) => {
      pending.delete(fallback);
      port1.close();
      resolve(e.data);
    };
    renderer.postMessage({ maze, style, ink: BACK_MAZE, paper: BACK_BG }, [
      port2,
    ]);
  });
}
async function svg(file, width, height, bleed = 0) {
  const dx = (55 * bleed) / (width - 2 * bleed),
    dy = (77 * bleed) / (height - 2 * bleed);
  return (await markup(file))
    .replace(
      "<svg ",
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" `,
    )
    .replace("0 0 55 77", [-dx, -dy, 55 + 2 * dx, 77 + 2 * dy].join(" "))
    .replace(/<rect x="0" y="0" width="55" height="77" fill="[^"]+"\s*\/>/, "");
}
async function imageFrom(source) {
  const img = new Image(),
    url = typeof source === "string" ? source : URL.createObjectURL(source);
  try {
    img.src = url;
    await img.decode();
    return img;
  } finally {
    if (typeof source !== "string") URL.revokeObjectURL(url);
  }
}
async function art(file, w, h, b) {
  return imageFrom(
    new Blob([await svg(file, w, h, b)], { type: "image/svg+xml" }),
  );
}
const sources = new Map();
async function faceBlob(file, mask) {
  if (!sources.has(file))
    sources.set(
      file,
      fetch("img/cards/" + file).then((r) => {
        if (!r.ok) throw Error(file);
        return r.text();
      }),
    );
  const source = await sources.get(file);
  const colors = {
    "#ffffff": $("facePaper").value,
    "#000000": $("blackInk").value,
    "#c8102e": $("redInk").value,
    "#d40000": $("redInk").value,
  };
  if (mask) {
    // White selects just one separation. Preserve transparent regions and
    // keep the remaining court artwork opaque black in the luminance mask.
    const white = mask === "facePaper" ? "#fff" : "#000";
    const black = mask === "blackInk" ? "#fff" : "#000";
    const red = mask === "redInk" ? "#fff" : "#000";
    const data = source
      .replace(
        /(fill:|stroke:|fill="|stroke=")(#[a-f0-9]{6})/gi,
        (_, prefix, hex) =>
          prefix +
          (hex === "#ffffff"
            ? white
            : hex === "#000000"
              ? black
              : ["#c8102e", "#d40000"].includes(hex)
                ? red
                : "#000"),
      )
      .replace(/<svg\s/, '<svg fill="' + black + '" ');
    return new Blob([data], { type: "image/svg+xml" });
  }
  const data = source
    .replace(
      /#(?:ffffff|000000|c8102e|d40000)\b/gi,
      (key) => colors[key.toLowerCase()],
    )
    .replace("<svg ", '<svg fill="' + $("blackInk").value + '" ')
    .replace("<svg\n", '<svg fill="' + $("blackInk").value + '"\n');
  return new Blob([data], { type: "image/svg+xml" });
}
// Resolve the SVG against an untransformed poker-size surface. The browser
// never has to pick an SVG viewport from a nearly edge-on projected card.
async function faceBitmap(file, width, mask) {
  const image = await imageFrom(await faceBlob(file, mask));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = (width * 7) / 5;
  const scale = Math.max(
    width / image.naturalWidth,
    canvas.height / image.naturalHeight,
  );
  const w = image.naturalWidth * scale,
    h = image.naturalHeight * scale;
  canvas
    .getContext("2d")
    .drawImage(image, (width - w) / 2, (canvas.height - h) / 2, w, h);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => {
      canvas.width = canvas.height = 0;
      if (blob) resolve(blob);
      else reject(new Error("Could not draw card face"));
    }),
  );
}
let faceGeneration = 0;
async function refreshFaces() {
  const gen = ++faceGeneration;
  const compact = compactDeck();
  const visible = compact
    ? [cards.at(-1), cards[0]].filter(Boolean)
    : [...cards].reverse();
  // Keep a source image visible until the high-resolution proof is decoded.
  for (const card of visible) {
    if (!card.faceURL)
      card.querySelector(".face").src = "img/cards/" + card.file;
  }
  if (compact) {
    // Release large bitmaps as they leave either end of the pile.
    for (const c of cards) {
      if (visible.includes(c) || !c.faceURL) continue;
      URL.revokeObjectURL(c.faceURL);
      for (const url of c.maskUrls || []) URL.revokeObjectURL(url);
      c.maskUrls = [];
      c.faceURL = null;
      c.frontKey = null;
      c.querySelector(".face").removeAttribute("src");
      c.querySelectorAll(".front i").forEach((el) => el.remove());
    }
  }
  const ids = ["facePaper", "blackInk", "redInk"];
  const masks = ids.filter((id) => finishes[id]);
  async function drawNext() {
    while (visible.length && gen === faceGeneration) {
      const card = visible.shift();
      const width = compact ? 1200 : card === cards.at(-1) ? 900 : 405;
      const key = [width, ...ids.map((id) => $(id).value), ...masks].join("/");
      if (card.frontKey === key) continue;
      const [base, ...layers] = await Promise.all(
        [undefined, ...masks].map((id) => faceBitmap(card.file, width, id)),
      );
      if (gen !== faceGeneration) return;
      if (card.faceURL) URL.revokeObjectURL(card.faceURL);
      for (const url of card.maskUrls || []) URL.revokeObjectURL(url);
      const front = card.querySelector(".front");
      front.querySelectorAll("i").forEach((el) => el.remove());
      card.faceURL = URL.createObjectURL(base);
      card.querySelector(".face").src = card.faceURL;
      card.maskUrls = layers.map((data, i) => {
        const url = URL.createObjectURL(data),
          layer = document.createElement("i");
        layer.style.maskImage = "url(" + url + ")";
        layer.style.backgroundImage = "var(--metal-" + masks[i] + ")";
        front.append(layer);
        return url;
      });
      card.frontKey = key;
    }
  }
  await Promise.all([drawNext(), drawNext(), drawNext()]);
}
function updatePanel(front) {
  closeMaterials();
  $("facePanel").hidden = !front;
  $("backPanel").hidden = front;
  $("faces").setAttribute("aria-pressed", front);
  $("backs").setAttribute("aria-pressed", !front);
}
function showSide(front) {
  updatePanel(front);
  cards.forEach((c) => c.classList.toggle("turned", front !== underside()));
  drawCuts();
}
$("faces").onclick = () => showSide(true);
$("backs").onclick = () => showSide(false);
buildMaterials();
function labels() {
  refreshSwatches();
}
let colorTimer, inkTimer;
for (const id of ["blackInk", "redInk", "facePaper"])
  $(id).oninput = () => {
    labels();
    clearTimeout(colorTimer);
    colorTimer = setTimeout(refreshFaces, 70);
  };
$("original").onclick = () => {
  for (const id of ["blackInk", "redInk", "facePaper"]) {
    finishes[id] = "";
    $(id).value = $(id).defaultValue;
  }
  labels();
  refreshFaces();
};
function setPair(a, b, ink = "", paper = "") {
  finishes.ink = ink;
  finishes.paper = paper;
  $("ink").value = a;
  $("paper").value = b;
  labels();
  paint();
  view();
}
$("swap").onclick = () =>
  setPair($("paper").value, $("ink").value, finishes.paper, finishes.ink);
for (const [name, a, b] of [
  ["Original", "#1a2433", "#f5f1e8"],
  ["Bordeaux", "#842139", "#ffecdd"],
  ["Evergreen", "#154839", "#deefcc"],
  ["Porcelain", "#2057ab", "#fafafa"],
  ["Copper", "#ecc1a1", "#482536"],
  ["Midnight gold", proofColors.Gold, "#101823"],
]) {
  const btn = document.createElement("button");
  btn.title = name;
  btn.setAttribute("aria-label", name);
  btn.style.background = "linear-gradient(135deg," + a + " 50%," + b + " 50%)";
  btn.onclick = () => setPair(a, b, name === "Midnight gold" ? "Gold" : "");
  $("palettes").append(btn);
}
labels();
// Straight runs with round caps have the same silhouette as the print paths.
// Use one scalable mask per card instead of encoding and decoding preview PNGs.
function classicMask(file) {
  const maze = getMazeForCard(file);
  let d = "";
  for (let axis = 0; axis < 2; axis++) {
    const size = axis ? 77 : 55,
      count = axis ? 55 : 77;
    for (let j = 0; j < count; j++) {
      const wall = (i) => (axis ? !maze[i][j] : !maze[j][i]);
      for (let i = 0; i < size; i++) {
        if (!wall(i)) continue;
        const start = i;
        while (i + 1 < size && wall(i + 1)) i++;
        const from = start === 0 ? 0 : start + 0.5,
          to = i === size - 1 ? size : i + 0.5;
        if (axis && from === to) continue;
        d += axis ? `M${j + 0.5} ${from}V${to}` : `M${from} ${j + 0.5}H${to}`;
      }
    }
  }
  return new Blob(
    [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 55 77"><path d="${d}" fill="none" stroke="black" stroke-linecap="round"/></svg>`,
    ],
    { type: "image/svg+xml" },
  );
}
// The four cut planes share the deck transform. One texture row represents one
// card. Only artwork and order changes invalidate the texture, never the camera.
const cuts = ["top", "bottom", "left", "right"].map((side, i) => {
  const canvas = document.createElement("canvas");
  canvas.className = "cut";
  canvas.dataset.side = side;
  canvas.setAttribute("aria-hidden", "true");
  const vertical = i >= 2,
    sign = i % 2 ? 1 : -1;
  const cells = vertical ? 77 : 55;
  // Clip at the tangent points of the rounded corners (5.2% of card width).
  canvas.width = Math.round((cells - 2 * 0.052 * 55) * 16);
  canvas.height = CARD_COUNT * 8;
  return { canvas, vertical, sign, cells };
});
let cutKey = "",
  edgeLight = 0;
function drawCuts() {
  if (mode !== 0 || cards.length !== CARD_COUNT) return;
  const ink = $("ink").value;
  const key =
    String($("marks").checked) +
    activeStock().id +
    ink +
    (finishes.edge || finishes.ink ? edgeLight : 0) +
    (finishes.edge || "") +
    (finishes.ink || "") +
    $("edge").value +
    cards
      .map(
        (c) =>
          c.index + ":" + c.rot + ":" + Number(c.classList.contains("turned")),
      )
      .join(",");
  if (cutKey === key) return;
  cutKey = key;
  const rows = [...cards].reverse().map((card) => ({
    maze: getMazeForCard(card.file),
    flip: card.classList.contains("turned"),
    rot: card.rot % 360 !== 0,
  }));
  for (const { canvas, vertical, sign, cells } of cuts) {
    const ctx = canvas.getContext("2d");
    const edgePaint = (id) => {
      const name = finishes[id];
      if (!name) return $(id).value;
      const shift =
        edgeLight * canvas.width + (vertical ? canvas.width * 0.12 : 0);
      const grad = ctx.createLinearGradient(
        shift - canvas.width * 0.35,
        0,
        shift + canvas.width * 1.45,
        canvas.height * 0.5,
      );
      const stops =
        name === "Holographic"
          ? prismStops
          : satinStops.map((i) => metals[name][i]);
      stops.forEach((color, i) =>
        grad.addColorStop(i / (stops.length - 1), color),
      );
      return grad;
    };
    const mark = edgePaint("ink");
    ctx.fillStyle = edgePaint("edge");
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    rows.forEach(({ maze, flip, rot }, i) => {
      const y = i * 8;
      ctx.fillStyle = activeStock().core;
      ctx.fillRect(0, y + 7, canvas.width, 1);
      if (!$("marks").checked) return;
      ctx.fillStyle = mark;
      for (let j = 2; j < cells - 2; j++) {
        // Invert the card's Z rotation, then the Y flip, to read the source back.
        let col = vertical ? (sign > 0 ? 54 : 0) : j;
        let row = vertical ? j : sign > 0 ? 76 : 0;
        if (rot) row = 76 - row;
        if (rot !== flip) col = 54 - col;
        if (!maze[row][col])
          ctx.fillRect(
            Math.round((j - 0.052 * 55) * 16),
            y + (flip ? 3 : 0),
            16,
            5,
          );
      }
    });
    const shade = ctx.createLinearGradient(0, 0, 0, canvas.height);
    shade.addColorStop(0, "rgba(255,255,255,.05)");
    shade.addColorStop(1, vertical ? "rgba(28,16,6,.24)" : "rgba(28,16,6,.14)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
}
function positionCuts() {
  const enabled = mode === 0 && cards.length === CARD_COUNT;
  const selected = $("inspect").value;
  const inspect = enabled && selected !== "deck";
  deck.classList.toggle("inspecting", inspect);
  if (mode === 0)
    $("hint").textContent = inspect
      ? "Zoom to compare marks. Drag to rotate out of edge view. Ink depth is exaggerated for visibility."
      : "Drag to tilt. Scroll or pinch to zoom. Choose an edge to inspect its markings.";
  for (const { canvas } of cuts) {
    if (!enabled) canvas.remove();
    else if (!canvas.isConnected) deck.append(canvas);
  }
  drawCuts();
}
$("marks").onchange = () => {
  if ($("inspect").value !== "deck") {
    $("inspect").value = "deck";
    $("inspect").onchange();
  } else layout();
};
$("inspect").onchange = () => {
  const selected = $("inspect").value;
  if (selected !== "deck") $("marks").checked = true;
  if (mode !== 0) setMode(0);
  $("inspect").value = selected;
  const [p, y, r] = {
    deck: [36, -34, -8],
    left: [0, 90, 0],
    right: [0, -90, 0],
    top: [-90, 0, 0],
    bottom: [90, 0, 0],
  }[selected];
  pitch = p;
  yaw = y;
  roll = r;
  $("zoom").value = 100;
  layout();
};

function compactDeck() {
  return !mode && !$("side").checked && !$("bottom").checked;
}
function applyPreview(card, url, key) {
  if (card.url && card.url !== card.classic) URL.revokeObjectURL(card.url);
  card.key = key;
  card.classList.toggle("classic", key === "solid");
  card.url = url;
  const img = card.querySelector(".back img");
  if (url === card.classic) img.removeAttribute("src");
  else img.src = url;
  card.querySelector("i").style.maskImage = "url(" + url + ")";
}
async function paint() {
  refreshFaces();
  const current = ++revision;
  BACK_MAZE = $("ink").value;
  BACK_BG = $("paper").value;
  mazeStrokeStyle = $("stylePick").value;
  root.setProperty("--ink", BACK_MAZE);
  drawCuts();
  root.setProperty("--paper", BACK_BG);
  const solid = mazeStrokeStyle === "solid";

  const order = compactDeck() ? [cards.at(-1), cards[0]] : [...cards].reverse();
  // A textured style can take several frames to render. Show the same
  // card's encoded classic design until its replacement is ready.
  for (const card of order) {
    if (card && (!card.url || (solid && card.key !== "solid"))) {
      card.classic ??= URL.createObjectURL(classicMask(card.file));
      applyPreview(card, card.classic, "solid");
    }
  }
  if (!solid) {
    // Overlap the worker, SVG decoding and PNG encoding, with a fixed memory bound.
    async function renderQueue() {
      const canvas = document.createElement("canvas");
      while (order.length && current === revision) {
        const card = order.shift();
        if (!card) continue;
        const w = card === cards.at(-1) ? 1200 : 385;
        const key = mazeStrokeStyle + BACK_MAZE + w;
        if (card.key === key) continue;
        canvas.width = w;
        canvas.height = Math.round(w * 1.4);
        const img = await art(card.file, w, canvas.height, 0);
        if (current !== revision) return;
        canvas.getContext("2d").drawImage(img, 0, 0);
        const blob = await new Promise((r) => canvas.toBlob(r));
        if (current !== revision) return;
        applyPreview(card, URL.createObjectURL(blob), key);
      }
    }
    return Promise.all(
      Array.from({ length: Math.min(order.length, 3) }, renderQueue),
    );
  }
}
let frame;
let lightTimer,
  lastLight = 0;
const isArrangement = () => mode === 1 || mode === 2;
const radians = Math.PI / 180;
const maxTilt = 58;
const corners = [];
let halfWidth, halfHeight;

// Fit the rotated spread at 100% without reading layout during a drag.

function arrangementFit(angle, tilt) {
  const cos = Math.cos(angle),
    sin = Math.sin(angle);
  const ct = Math.cos(tilt),
    st = Math.sin(tilt);
  let extent = 1;
  for (let i = 0; i < corners.length; i += 3) {
    const x = corners[i],
      y = corners[i + 1],
      z = corners[i + 2];
    const across = x * cos - y * sin;
    const along = x * sin + y * cos;

    extent = Math.max(
      extent,
      Math.max(
        Math.abs(across) / halfWidth,
        Math.abs(along * ct - z * st) / halfHeight,
      ),
    );
  }
  return 1 / extent;
}

let geometry;
// Project the three deck axes onto the screen once per camera change.
// All cards are parallel, so their depth order is exact from either side.
// Compositing each card as one plane avoids coplanar faces fighting in CSS 3D.
function projectCards(angle, tilt, turn, zoom) {
  if (mode === 3 || !cards.length) return;
  const ca = Math.cos(angle),
    sa = Math.sin(angle),
    ct = Math.cos(tilt),
    st = Math.sin(tilt),
    cy = Math.cos(turn),
    sy = Math.sin(turn);
  const xx = ca * cy,
    xy = sa * ct + ca * sy * st;
  const yx = -sa * cy,
    yy = ca * ct - sa * sy * st;
  const zx = sy,
    zy = -st * cy;
  const side = underside() ? -1 : 1;
  const thickness = geometry.t;
  deck.style.transform = "scale(" + zoom + ")";
  for (const card of cards) {
    const { dx, dy, depth, cos, sin } = card.pose;
    // Looking through the bottom reverses the local X axis of the printed face.
    const a = (xx * cos + yx * sin) * side,
      b = (xy * cos + yy * sin) * side;
    const c = yx * cos - xx * sin,
      d = yy * cos - xy * sin;
    const z = depth + (side * thickness) / 2;
    const tx = xx * dx + yx * dy + zx * z - geometry.width / 2;
    const ty = xy * dx + yy * dy + zy * z - geometry.width * 0.7;
    card.style.transform = `matrix(${a},${b},${c},${d},${tx},${ty})`;
    // Express the stock's rear edge in the face's own axes. Only the
    // exposed lip is visible; the nearer card covers the rest.
    if (!geometry.compact) {
      const det = Math.max(0.12, a * d - b * c);
      const sx = ((c * zy - d * zx) * side * thickness) / det;
      const sy = ((b * zx - a * zy) * side * thickness) / det;
      card.core.style.transform = `translate(${sx}px,${sy}px)`;
    }
  }
  if (mode !== 0) return;
  const { width, x, y } = geometry;
  const depth = thickness * CARD_COUNT;
  const dx = (x * width * CARD_COUNT) / (CARD_COUNT - 1),
    dy = (-y * width * CARD_COUNT) / (CARD_COUNT - 1);
  for (const { canvas, vertical, sign } of cuts) {
    const span = width * ((vertical ? 1.4 : 1) - 0.104);
    const startX = dx / 2 + (vertical ? (sign * width) / 2 : -span / 2);
    const startY = dy / 2 + (vertical ? -span / 2 : sign * width * 0.7);
    const u = span / canvas.width;
    const a = (vertical ? yx : xx) * u,
      b = (vertical ? yy : xy) * u;
    const c = -(xx * dx + yx * dy + zx * depth) / canvas.height;
    const d = -(xy * dx + yy * dy + zy * depth) / canvas.height;
    const tx = xx * startX + yx * startY + (zx * depth) / 2;
    const ty = xy * startX + yy * startY + (zy * depth) / 2;
    const facing = (a * d - b * c) * sign * (vertical ? -1 : 1);
    canvas.hidden =
      $("inspect").value !== "deck"
        ? canvas.dataset.side !== $("inspect").value
        : facing <= 0;
    canvas.style.transform = `matrix(${a},${b},${c},${d},${tx},${ty})`;
  }
}

function underside() {
  return mode === 0 && Math.cos(yaw * radians) < 0;
}
function view() {
  const reversed = underside();
  const exposed = cards.at(reversed ? 0 : -1);
  if (exposed && pick.value !== exposed.file) pick.value = exposed.file;
  if (
    exposed &&
    (deck.classList.contains("underside") !== reversed ||
      (mode === 0 && exposed.file !== pick.dataset.last))
  ) {
    updatePanel(exposed.classList.contains("turned") !== reversed);
  }
  if (exposed && pick.dataset.last !== exposed.file)
    pick.dataset.last = exposed.file;
  deck.classList.toggle("underside", reversed);

  const orbit = isArrangement();
  const angle = orbit ? roll + yaw : roll;
  const tilt = orbit ? Math.max(-maxTilt, Math.min(maxTilt, pitch)) : pitch;
  if (colorKeys.some((id) => finishes[id])) {
    const az = (orbit ? angle : yaw) * radians,
      el = tilt * radians;
    const mx = 50 + 39 * Math.sin(az) * Math.cos(el) + 9 * Math.sin(2 * el);
    const my = 50 + 39 * Math.sin(el) + 8 * Math.cos(az);
    const light = mx + "% " + my + "%";
    // Keep the exposed card responsive without repainting 53 gradients on each pointer event.
    const top = exposed;
    const position = (c) =>
      Math.max(0, Math.min(100, mx + (c.foilOffset || 0))) + "% " + my + "%";
    if (top) top.style.setProperty("--light", position(top));
    clearTimeout(lightTimer);
    const settle = () => {
      if (orbit)
        for (const card of cards)
          card.style.setProperty("--light", position(card));
      else deck.style.setProperty("--light", light);
      if (!mode && (finishes.ink || finishes.edge)) {
        edgeLight = Math.round((mx + my - 100) * 0.25) / 60;
        drawCuts();
      }
      lastLight = performance.now();
    };
    if (performance.now() - lastLight > 110) settle();
    else lightTimer = setTimeout(settle, 110);
  }
  const fit = orbit ? arrangementFit(angle * radians, tilt * radians) : 1;
  const z = (fit * $("zoom").value) / 100;
  projectCards(angle * radians, tilt * radians, (orbit ? 0 : yaw) * radians, z);
}
function updateZoom() {
  if (mode === 3) return layout();
  $("scale").textContent = $("zoom").value + "%";
  view();
}
$("zoom").oninput = updateZoom;
function zoomTo(n) {
  $("zoom").value = Math.round(n);
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(updateZoom);
}
$("plus").onclick = () => zoomTo(+$("zoom").value + 25);
$("minus").onclick = () => zoomTo(+$("zoom").value - 25);
$("scale").onclick = () => {
  zoomTo(100);
};
table.addEventListener(
  "wheel",
  (e) => {
    if (mode === 3 && !e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    zoomTo(
      $("zoom").value *
        Math.exp(
          -e.deltaY * (e.ctrlKey ? 0.009 : e.deltaMode ? 0.045 : 0.0016),
        ),
    );
  },
  { passive: false },
);
function layout() {
  const flat = mode === 3,
    s = +$("gap").value / 100,
    z = $("zoom").value / 100;
  const W = table.clientWidth,
    H = table.clientHeight;
  const x = $("side").checked ? s * 0.65 : 0,
    y = $("bottom").checked ? s * 0.65 : 0;
  const span = mode === 2 ? 1 + s * 5 : mode === 1 ? 1 + s * 4.2 : 1;
  const width = flat
    ? Math.min(W - 22, Math.min(145, W / 2 - 24) * z)
    : Math.min(W / (span + x + 0.75), H / (1.85 + y + mode * 0.12), 410);
  const t = (width * activeStock().mm) / 63.5;
  $("gap").disabled = flat || (!mode && !x && !y);
  $("amount").value = $("gap").disabled ? "—" : $("gap").value + "%";
  $("scale").textContent = $("zoom").value + "%";
  root.setProperty("--cw", width + "px");

  root.setProperty("--edge", $("edge").value);

  table.classList.toggle("flat", flat);
  deck.classList.toggle("compact", compactDeck());
  geometry = { width, t, x, y, compact: compactDeck() };
  if (flat) deck.style.transform = "none";
  corners.length = 0;
  halfWidth = Math.max(1, W / 2 - 10);
  halfHeight = Math.max(1, H / 2 - 10);
  cards.forEach((card, i) => {
    if (!isArrangement() && i !== 53 && card.style.getPropertyValue("--light"))
      card.style.removeProperty("--light");
    const u = i / 53 - 0.5,
      a = mode === 1 ? u * s * 2.65 : 0;
    const dx =
      (x * u + Math.sin(a) * 1.45 + (mode === 2 ? u * s * 5 : 0)) * width;
    const dy =
      (-y * u + (1 - Math.cos(a)) * 1.45 - (mode === 1 ? s * 0.18 : 0)) * width;
    card.foilOffset = isArrangement()
      ? Math.max(-18, Math.min(18, (dx / width) * 15))
      : 0;
    const depth = u * 53 * t;
    if (isArrangement()) {
      const cos = Math.cos(a),
        sin = Math.sin(a);
      for (const cx of [-width / 2, width / 2]) {
        for (const cy of [-width * 0.7, width * 0.7]) {
          corners.push(
            dx + cx * cos - cy * sin,
            dy + cx * sin + cy * cos,
            depth,
          );
        }
      }
    }
    const rotation = a + card.rot * radians;
    card.pose = {
      dx,
      dy,
      depth,
      cos: Math.cos(rotation),
      sin: Math.sin(rotation),
    };
    card.style.setProperty("--order", i + 1);
    if (flat || geometry.compact) card.core.style.transform = "";
    if (flat) card.style.transform = `rotate(${card.rot}deg)`;
  });
  positionCuts();
  view();
}
// Remember the user's spacing independently of the bevelled pile.
const spacing = [42, 75, 82, 42];
function setMode(m) {
  spacing[mode] = +$("gap").value;
  mode = m;
  $("gap").value = spacing[m];
  $("inspect").value = "deck";
  $("marks").disabled = m !== 0;
  pitch = [36, 12, 8, 0][m];
  yaw = m ? 0 : -34;
  roll = [-8, -6, -8, 0][m];
  Array.from($("modes").children).forEach((b, i) =>
    b.classList.toggle("active", i === m),
  );
  $("hint").textContent =
    m === 3
      ? "Tap to flip. Right-click to rotate."
      : "Drag sideways to spin or up and down to tilt. Scroll or pinch to zoom.";
  layout();
  paint();
}
function reorder() {
  deck.replaceChildren(...cards);
  layout();
  paint();
  if (mode === 3) cards.at(-1).scrollIntoView({ block: "nearest" });
}
Array.from($("modes").children).forEach(
  (b, i) => (b.onclick = () => setMode(i)),
);
for (let id of ["edge", "gap"]) $(id).oninput = layout;
for (let id of ["side", "bottom"])
  $(id).onchange = () => {
    if (mode === 3) setMode(0);
    else {
      layout();
      paint();
    }
  };
$("stylePick").onchange = () => {
  if (
    $("stylePick").value === "bevel" &&
    $("ink").value === "#1a2433" &&
    $("paper").value === "#f5f1e8"
  )
    setPair("#285a39", "#eee2c9");
  else paint();
};
$("ink").oninput = () => {
  labels();
  BACK_MAZE = $("ink").value;
  root.setProperty("--ink", BACK_MAZE);
  drawCuts();
  clearTimeout(inkTimer);
  inkTimer = setTimeout(paint, 75);
};
$("paper").addEventListener("input", labels);
$("paper").oninput = () =>
  root.setProperty("--paper", (BACK_BG = $("paper").value));
$("flip").onclick = () => {
  cards.forEach((c) => c.classList.toggle("turned"));
  updatePanel(
    cards.at(underside() ? 0 : -1).classList.contains("turned") !== underside(),
  );
  drawCuts();
};
$("rotate").onclick = () => {
  cards.forEach((c) => (c.rot += 180));
  layout();
};
$("shuffle").onclick = () => {
  for (let i = 53; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  reorder();
  $("flip").click();
};
pick.onchange = () => {
  cards.push(
    ...cards.splice(
      0,
      cards.findIndex((c) => c.file === pick.value) + (underside() ? 0 : 1),
    ),
  );
  reorder();
};
$("next").onclick = () => {
  cards.push(cards.shift());
  reorder();
};
$("prev").onclick = () => {
  cards.unshift(cards.pop());
  reorder();
};
$("reset").onclick = () => {
  cards.sort((a, b) => a.index - b.index);
  cards.forEach((c) => {
    c.rot = 0;
    c.classList.remove("turned");
  });
  $("side").checked = $("bottom").checked = false;
  spacing.splice(0, 4, 42, 75, 82, 42);
  $("gap").value = spacing[mode];
  $("zoom").value = 100;
  setMode(0);
  showSide(false);
  reorder();
};
let drag;
const pointers = new Map();
let pinch;
function distance() {
  const [a, b] = pointers.values();
  return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1;
}
table.onpointerdown = (e) => {
  if (e.button) return;
  pointers.set(e.pointerId, e);
  table.setPointerCapture(e.pointerId);
  if (pointers.size >= 2) {
    drag = null;
    pinch = $("zoom").value / distance();
    return;
  }
  let c = e.target.closest(".card");
  if (mode === 3 && !c) return;
  drag = {
    x: e.clientX,
    y: e.clientY,
    c,
    yaw,
    pitch,
  };
};
table.onpointermove = (e) => {
  if (pointers.has(e.pointerId)) pointers.set(e.pointerId, e);
  if (pointers.size === 2) {
    zoomTo(pinch * distance());
    return;
  }
  if (!drag) return;
  const { x, y } = drag,
    dx = e.clientX - x,
    dy = e.clientY - y;
  if (Math.hypot(dx, dy) < 4 && !drag.moved) return;
  drag.moved = true;
  if (mode === 3) return;
  if ($("inspect").value !== "deck") {
    $("inspect").value = "deck";
    layout();
  }
  yaw = drag.yaw + dx * 0.4;
  const limit = isArrangement() ? maxTilt : 90;
  pitch = Math.max(-limit, Math.min(limit, drag.pitch - dy * 0.4));
  // Reverse immediately when dragging away from either tilt limit.
  if (Math.abs(pitch) === limit) {
    drag.pitch = pitch;
    drag.y = e.clientY;
  }
  view();
};
table.onpointerup = (e) => {
  pointers.delete(e.pointerId);
  if (drag && !drag.moved) {
    drag.c?.classList.toggle("turned");
    if (!mode && drag.c)
      updatePanel(drag.c.classList.contains("turned") !== underside());
    drawCuts();
  }
  drag = null;
};
table.onpointercancel = (e) => {
  pointers.delete(e.pointerId);
  drag = null;
};
table.oncontextmenu = (e) => {
  e.preventDefault();
  let c = e.target.closest(".card");
  if (c) {
    c.rot += 180;
    layout();
  }
};
new ResizeObserver(() => layout()).observe(table);
setupTools();
async function init() {
  await loadCustomPatternAssets();
  if (!hasCustomPatterns || !hasStackPositionPatterns)
    throw Error("Missing maze assets");
  CARD_FACE_FILES.forEach((file, index) => {
    const c = document.createElement("div");
    Object.assign(c, { file, index, rot: 0, className: "card" });
    c.innerHTML = `<div class="leaf"><div class="core"></div><div class="surface back"><img alt=""><i></i></div><div class="surface front"><img class="face" alt="${file}"></div></div>`;
    c.core = c.querySelector(".core");
    cards.push(c);
    deck.append(c);
    pick.add(new Option(file.slice(0, -4).replace("-", " "), file));
  });
  setMode(0);
  showSide($("faces").getAttribute("aria-pressed") === "true");
  $("save").disabled = false;
}
init().catch((e) => {
  $("hint").textContent = e.message;
  console.error(e);
});
$("save").onclick = () => $("modal").showModal();
$("cancel").onclick = () => $("modal").close();
$("vendor").onchange = () => {
  const custom = $("vendor").selectedIndex === 1;
  $("spec").hidden = custom;
  $("custom").hidden = $("custom").disabled = !custom;
};
$("exportForm").onsubmit = async (e) => {
  e.preventDefault();
  const legends = $("vendor").selectedIndex === 1;
  const px = (id) => Math.round((+$(id).value * 600) / 25.4);
  const b = legends ? px("b") : 72,
    tw = legends ? px("w") : 1500,
    th = legends ? px("h") : 2100;
  const canvas = document.createElement("canvas"),
    ctx = canvas.getContext("2d");
  const w = (canvas.width = tw + 2 * b),
    h = (canvas.height = th + 2 * b);
  const files = {},
    status = $("statusText");
  const lock = (e) => e.preventDefault();
  $("modal").oncancel = lock;
  for (const id of ["download", "cancel", "vendor", "custom"])
    $(id).disabled = true;
  try {
    for (const [index, file] of CARD_FACE_FILES.entries()) {
      status.textContent = "Rendering " + (index + 1) + " of 54";
      const name =
        String(index + 1).padStart(2, "0") + "-" + file.slice(0, -4) + ".png";
      for (const back of [false, true]) {
        ctx.fillStyle = back ? BACK_BG : $("facePaper").value;
        ctx.fillRect(0, 0, w, h);
        if (back) ctx.drawImage(await art(file, w, h, b), 0, 0);
        else {
          const img = await imageFrom(await faceBlob(file));
          const ratio = Math.max(tw / img.width, th / img.height);
          ctx.save();
          ctx.beginPath();
          ctx.rect(b, b, tw, th);
          ctx.clip();
          ctx.drawImage(
            img,
            (w - img.width * ratio) / 2,
            (h - img.height * ratio) / 2,
            img.width * ratio,
            img.height * ratio,
          );
          ctx.restore();
        }
        const blob = await new Promise((r) => canvas.toBlob(r));
        // Insert the 600 dpi pHYs chunk after IHDR. Drop any browser-supplied density.
        const png = new Uint8Array(await blob.arrayBuffer());
        const view = new DataView(png.buffer);
        const parts = [
          png.subarray(0, 33),
          Uint8Array.of(
            0,
            0,
            0,
            9,
            112,
            72,
            89,
            115,
            0,
            0,
            92,
            70,
            0,
            0,
            92,
            70,
            1,
            20,
            148,
            67,
            65,
          ),
        ];
        for (let i = 33; i < png.length;) {
          const end = i + 12 + view.getUint32(i);
          if (view.getUint32(i + 4) !== 0x70485973)
            parts.push(png.subarray(i, end));
          i = end;
        }
        files[(back ? "backs/" : "fronts/") + name] = new Uint8Array(
          await new Blob(parts).arrayBuffer(),
        );
      }
    }
    const url = URL.createObjectURL(
      new Blob([fflate.zipSync(files, { level: 0 })], {
        type: "application/zip",
      }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "Mazed-" + (legends ? "Legends-template" : "MPC") + ".zip";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 120000);
    status.textContent = "108 PNGs · " + w + " × " + h + " px each";
  } catch (err) {
    status.textContent = "Export failed. " + err.message;
  } finally {
    $("modal").oncancel = null;
    for (const id of ["download", "cancel", "vendor"]) $(id).disabled = false;
    $("vendor").onchange();
  }
};
