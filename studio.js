const $ = (id) => document.getElementById(id),
  deck = $("deck"),
  table = $("table"),
  pick = $("pick");
const cards = [],
  root = document.documentElement.style;
let mode = 0,
  pitch = 31,
  yaw = -19,
  roll = -12,
  revision = 0;
function svg(file, width, height, bleed = 0) {
  const dx = (55 * bleed) / (width - 2 * bleed),
    dy = (77 * bleed) / (height - 2 * bleed);
  return renderLabyrinthBack(getMazeForCard(file))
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
function art(file, w, h, b) {
  return imageFrom(new Blob([svg(file, w, h, b)], { type: "image/svg+xml" }));
}
async function paint() {
  const current = ++revision;
  BACK_MAZE = $("ink").value;
  BACK_BG = $("paper").value;
  mazeStrokeStyle = $("stylePick").value;
  $("ink").disabled = mazeStrokeStyle === "bevel";
  root.setProperty("--paper", BACK_BG);
  const canvas = document.createElement("canvas");
  for (const card of [...cards].reverse()) {
    const w = card === cards.at(-1) ? 1000 : 450;
    canvas.width = w;
    canvas.height = w * 1.4;
    const img = await art(card.file, w, canvas.height, 0);
    if (current !== revision) return;
    canvas.getContext("2d").drawImage(img, 0, 0);
    const blob = await new Promise((r) => canvas.toBlob(r));
    if (current !== revision) return;
    if (card.url) URL.revokeObjectURL(card.url);
    card.url = URL.createObjectURL(blob);
    card.querySelector("img").src = card.url;
    card.querySelector("i").style.maskImage = "url(" + card.url + ")";
  }
}
const foils = [
  "none",
  "#67411b,#ffe498,#af762f,#fffbd3,#bd8133,#fff1a2,#755121",
  "#565963,#fff,#868b94,#fcffff,#7d8595,#fff,#444",
  "#b997fa,#8bfff4,#ffffac,#ffa7c9,#aeaaff,#8affeb,#fff6aa",
];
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
    ? Math.min(145, W / 2 - 24) * z
    : Math.min(W / (span + x + 0.75), H / (1.85 + y + mode * 0.12), 410) * z;
  const t = (width * $("stock").value) / 63.5;
  $("mm").value = $("stock").value + " mm";
  $("amount").value = $("gap").value + "%";
  $("scale").value = $("zoom").value + "%";
  root.setProperty("--cw", width + "px");
  root.setProperty("--half", t / 2 + "px");
  root.setProperty("--edge", $("edge").value);
  root.setProperty("--light", 50 + yaw * 0.6 + pitch * 0.3 + "%");
  let foil = foils[$("finish").selectedIndex];
  root.setProperty(
    "--foil",
    foil === "none" ? foil : "linear-gradient(118deg," + foil + ")",
  );
  table.classList.toggle("flat", flat);
  deck.style.transform = flat
    ? "none"
    : `rotateX(${pitch}deg) rotateY(${yaw}deg) rotateZ(${roll}deg)`;
  cards.forEach((card, i) => {
    const u = i / 53 - 0.5,
      a = mode === 1 ? u * s * 2.65 : 0;
    const dx =
      (x * u + Math.sin(a) * 1.45 + (mode === 2 ? u * s * 5 : 0)) * width;
    const dy =
      (-y * u + (1 - Math.cos(a)) * 1.45 - (mode === 1 ? s * 0.18 : 0)) * width;
    card.style.transform = flat
      ? `translate(${card.dx}px,${card.dy}px) rotate(${card.rot}deg)`
      : `translate3d(${dx - width / 2}px,${dy - width * 0.7}px,${u * 53 * t}px) rotate(${(a * 180) / Math.PI + card.rot}deg)`;
  });
  pick.value = cards.at(-1)?.file || "";
}
function setMode(m) {
  mode = m;
  pitch = [31, 12, 8, 0][m];
  yaw = m ? 0 : -19;
  roll = [-12, -6, -8, 0][m];
  Array.from($("modes").children).forEach((b, i) =>
    b.classList.toggle("active", i === m),
  );
  $("hint").textContent =
    m === 3
      ? "Drag cards to move. Tap to flip. Right-click to rotate."
      : "Drag to tilt. Tap a card to flip it.";
  layout();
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
for (let id of ["edge", "stock", "finish", "zoom", "gap"])
  $(id).oninput = layout;
for (let id of ["side", "bottom"])
  $(id).onchange = () => (mode === 3 ? setMode(0) : layout());
for (let id of ["ink", "stylePick"]) $(id).onchange = paint;
$("paper").oninput = () =>
  root.setProperty("--paper", (BACK_BG = $("paper").value));
$("flip").onclick = () => cards.forEach((c) => c.classList.toggle("turned"));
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
    ...cards.splice(0, cards.findIndex((c) => c.file === pick.value) + 1),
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
    c.rot = c.dx = c.dy = 0;
    c.classList.remove("turned");
    c.style.zIndex = "";
  });
  $("side").checked = $("bottom").checked = false;
  $("gap").value = 42;
  $("zoom").value = 100;
  setMode(0);
  reorder();
};
let drag,
  layer = 1;
table.onpointerdown = (e) => {
  if (e.button) return;
  let c = e.target.closest(".card");
  if (mode === 3 && !c) return;
  drag = { x: e.clientX, y: e.clientY, c, yaw, pitch, x0: c?.dx, y0: c?.dy };
  table.setPointerCapture(e.pointerId);
};
table.onpointermove = (e) => {
  if (!drag) return;
  const { c, x, y, x0, y0 } = drag,
    dx = e.clientX - x,
    dy = e.clientY - y;
  if (Math.hypot(dx, dy) < 4 && !drag.moved) return;
  drag.moved = true;
  if (mode === 3) {
    c.dx = x0 + dx;
    c.dy = y0 + dy;
    c.style.zIndex = ++layer;
  } else {
    yaw = drag.yaw + dx * 0.4;
    pitch = Math.max(-85, Math.min(85, drag.pitch - dy * 0.4));
  }
  layout();
};
table.onpointerup = () => {
  if (drag && !drag.moved) drag.c?.classList.toggle("turned");
  drag = null;
};
table.onpointercancel = () => (drag = null);
table.oncontextmenu = (e) => {
  e.preventDefault();
  let c = e.target.closest(".card");
  if (c) {
    c.rot += 180;
    layout();
  }
};
window.onresize = layout;
async function init() {
  await loadCustomPatternAssets();
  if (!hasCustomPatterns || !hasStackPositionPatterns)
    throw Error("Missing maze assets");
  CARD_FACE_FILES.forEach((file, index) => {
    const c = document.createElement("div");
    Object.assign(c, { file, index, dx: 0, dy: 0, rot: 0, className: "card" });
    c.innerHTML = `<div class="leaf"><div class="core"></div><div class="surface back"><img alt=""><i></i></div><img class="surface face" alt="${file}" src="img/cards/${file}"></div>`;
    cards.push(c);
    deck.append(c);
    pick.add(new Option(file.slice(0, -4).replace("-", " "), file));
  });
  setMode(0);
  $("save").disabled = false;
  await paint();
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
        ctx.fillStyle = back ? BACK_BG : "#ffffff";
        ctx.fillRect(0, 0, w, h);
        if (back) ctx.drawImage(await art(file, w, h, b), 0, 0);
        else {
          const img = await imageFrom("img/cards/" + file);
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
