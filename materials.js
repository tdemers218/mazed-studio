// Keep the existing RGB proof independent of the satin preview's lighting.
const goldProof = "#ce9220";
const metals = {
  Gold: ["#90743e", "#b49957", "#cfb36d", "#e3c983", "#f5df9e", "#fff4cb"],
  Silver: ["#161a22", "#555f71", "#a3abba", "#d6dce2", "#e9f2ff", "#ffffff"],
  "Rose gold": [
    "#451711",
    "#974735",
    "#d48973",
    "#f1b298",
    "#ffdfc9",
    "#fff8ef",
  ],
  Copper: ["#3e1205", "#86320c", "#bf612c", "#ee8b45", "#ffc38c", "#fff2de"],
  Sapphire: ["#030d39", "#0b3175", "#1c67be", "#5ca5fd", "#92defe", "#f3feff"],
  Emerald: ["#011d1d", "#035442", "#119471", "#49d5a6", "#8effda", "#eefff7"],
  Violet: ["#220c40", "#532481", "#9752ca", "#cb8afa", "#eec2ff", "#fff4ff"],
  Holographic: [
    "#302748",
    "#846ca1",
    "#96cbd9",
    "#b9edfa",
    "#ffdaf8",
    "#ffffff",
  ],
};
const finishes = {},
  textures = new Map();
function swatch(name) {
  const c = metals[name];
  if (name === "Gold")
    return `linear-gradient(115deg,${c[2]},${c[5]} 32%,${c[3]} 54%,${c[1]} 85%,${c[2]})`;
  return `linear-gradient(128deg,${[c[1], c[3], c[5], c[2], c[0], c[3], c[4]].join(",")})`;
}
// Sample a studio environment once. The camera moves the reflection across
// the masked print areas rather than rebuilding the texture on every frame.
function metalTexture(name) {
  if (textures.has(name)) return textures.get(name);
  const canvas = document.createElement("canvas"),
    size = 768;
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d"),
    image = ctx.createImageData(size, size);
  const tones = metals[name].map((hex) =>
    hex
      .slice(1)
      .match(/../g)
      .map((s) => parseInt(s, 16)),
  );
  const bell = (t) => Math.exp(-t * t);
  let seed = 6121;
  const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296 - 0.5;
  // Soft studio reflection on satin gold. Keep the highlight wider than
  // the maze detail, with no periodic dark seams across the paper.
  function satinGold(x, y, grain) {
    const u = x + 0.34 * y - 0.655;
    const v = y - 0.3 * x - 0.32;
    const reflection = bell(u / 0.136) * bell(v / 0.62);
    const fill = bell((u + 0.34) / 0.21);
    return (
      0.38 +
      0.43 * reflection +
      0.09 * bell(u / 0.047) +
      0.21 * fill -
      0.18 * bell((u - 0.245) / 0.126) +
      0.065 * Math.cos(7 * v) +
      grain * 0.18 +
      rand() * 0.036
    );
  }
  for (let j = 0; j < size; j++) {
    const y = j / size,
      grain = rand() * 0.045;
    for (let i = 0; i < size; i++) {
      const x = i / size;
      let l, u, v;
      if (name === "Gold") l = satinGold(x, y, grain);
      else {
        u = x + 0.36 * y + 0.028 * Math.sin(7 * y + 4 * x) + 0.001 * rand();
        v = y - 0.46 * x;
        const band = (u * 2.6) % 1;
        // A wide softbox, a narrow kicker and the dark gaps between panels.
        const panel = bell((band - 0.26) / 0.148);
        const strip = bell((band - 0.68) / 0.047);
        const shine = bell((v - 0.225) / 0.083);
        l =
          0.43 +
          0.18 * Math.cos(17 * v + 2 * x) +
          0.49 * panel +
          0.37 * strip -
          0.29 * bell((band - 0.56) / 0.077) +
          0.28 * shine +
          0.16 * bell((band - 0.31) / 0.016) +
          grain +
          rand() * 0.085;
      }
      l = Math.min(4.999, Math.max(0, l * 5));
      const a = Math.floor(l),
        t = l - a,
        k = (j * size + i) * 4;
      for (let n = 0; n < 3; n++) {
        let value = tones[a][n] * (1 - t) + tones[a + 1][n] * t;
        if (name === "Holographic")
          value += 76 * Math.sin(36 * u + 11 * Math.sin(5 * v) + 2.094 * n);
        image.data[k + n] = value;
      }
      image.data[k + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  const bytes = Uint8Array.from(
    atob(canvas.toDataURL("image/jpeg", 0.95).split(",")[1]),
    (c) => c.charCodeAt(0),
  );
  const result =
    "url(" +
    URL.createObjectURL(new Blob([bytes], { type: "image/jpeg" })) +
    ")";
  textures.set(name, result);
  return result;
}
const colorNames = {
  ink: "Maze ink",
  paper: "Paper",
  blackInk: "♠ ♣",
  redInk: "♥ ♦",
  facePaper: "Face paper",
  edge: "Edge",
};
const colorKeys = Object.keys(colorNames);
let editing;
function refreshSwatches() {
  for (const id of colorKeys) {
    const btn = $(id + "Swatch"),
      name = finishes[id];
    btn.querySelector("b").style.background = name ? swatch(name) : $(id).value;
    btn.querySelector("small").textContent = name
      ? name + " foil"
      : $(id).value.toUpperCase();
    root.setProperty("--metal-" + id, name ? metalTexture(name) : "");
  }
  deck.classList.toggle("gilt", !!finishes.ink);
  if (editing) {
    $("solidColor").value = $(editing).value;
    $("hexColor").value = $(editing).value.toUpperCase();
    for (const btn of $("metalChoices").children)
      btn.setAttribute(
        "aria-pressed",
        String((finishes[editing] || "") === btn.value),
      );
  }
}
function chooseColor(name, hex) {
  const id = editing;
  if (!id) return;
  finishes[id] = name;
  if (name) $(id).value = name === "Gold" ? goldProof : metals[name][2];
  else if (hex) $(id).value = hex;
  refreshSwatches();
  $(id).dispatchEvent(new Event("input"));
  view();
}
function closeMaterials() {
  if (editing) $(editing + "Swatch").setAttribute("aria-expanded", "false");
  editing = null;
  $("materialPicker").hidden = true;
}
function buildMaterials() {
  for (const id of colorKeys) {
    const btn = $(id + "Swatch");
    btn.innerHTML = "<b></b><span>" + colorNames[id] + "<small></small></span>";
    btn.title = "Choose a solid color or foil";
    btn.setAttribute("aria-expanded", "false");
    btn.onclick = () => {
      const open = editing !== id;
      closeMaterials();
      if (!open) return;
      editing = id;
      btn.setAttribute("aria-expanded", "true");
      btn.parentElement.after($("materialPicker"));
      $("materialPicker").hidden = false;
      refreshSwatches();
      $("materialPicker").scrollIntoView({ block: "nearest" });
    };
  }
  for (const name of ["", ...Object.keys(metals)]) {
    const b = document.createElement("button");
    b.value = name;
    b.innerHTML = "<i></i>" + (name || "Solid");
    if (name) b.firstChild.style.background = swatch(name);
    b.onclick = () => chooseColor(name);
    $("metalChoices").append(b);
  }
  $("solidColor").oninput = (e) => chooseColor("", e.target.value);
  $("hexColor").onkeydown = (e) => {
    if (e.key === "Enter") e.target.blur();
  };
  $("hexColor").onchange = (e) => {
    const hex = e.target.value.trim().replace(/^#/, "");
    if (/^[a-f0-9]{6}$/i.test(hex)) chooseColor("", "#" + hex);
    else refreshSwatches();
  };
  $("doneColor").onclick = closeMaterials;
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeMaterials();
  });
}
