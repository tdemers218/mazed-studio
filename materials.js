// Keep the existing RGB proof independent of the satin preview's lighting.
const proofColors = {
  Gold: "#ce9220",
  Silver: "#a3abba",
  "Rose gold": "#d48973",
  Copper: "#bf612c",
  Sapphire: "#1c67be",
  Emerald: "#119471",
  Violet: "#9752ca",
  Holographic: "#96cbd9",
};
const metals = {
  Gold: ["#90743e", "#b49957", "#cfb36d", "#e3c983", "#f5df9e", "#fff4cb"],
  Silver: ["#777d86", "#989fa9", "#b6bdc6", "#cbd1d9", "#dee4eb", "#f9fbff"],
  "Rose gold": [
    "#965f58",
    "#b27b71",
    "#ce988a",
    "#e1ad9e",
    "#f2cabb",
    "#ffe8da",
  ],
  Copper: ["#854525", "#a96037", "#c17b4e", "#d89464", "#ecaf7f", "#ffdab2"],
  Sapphire: ["#244776", "#35649e", "#4f82bb", "#6d9cd2", "#96bde9", "#d1e6ff"],
  Emerald: ["#195b4a", "#2c7963", "#4a9980", "#69b198", "#96ceb3", "#d6f5df"],
  Violet: ["#62457d", "#8261a1", "#9c7bbc", "#b296d0", "#cdb7e8", "#eee3ff"],
  Holographic: [
    "#737990",
    "#979fb4",
    "#b1bdce",
    "#c8d3df",
    "#dae4ef",
    "#f3f6ff",
  ],
};
const satinStops = [1, 2, 3, 5, 3, 2, 1, 2];
const prismStops = [
  "#a7a4ce",
  "#b0d9e6",
  "#f6efff",
  "#efd2de",
  "#d9d7a8",
  "#a4d5cf",
  "#9fa4cf",
];
const finishes = {},
  textures = new Map();
function swatch(name) {
  const c = metals[name];
  if (name === "Holographic")
    return "linear-gradient(115deg," + prismStops.join(",") + ")";
  return `linear-gradient(115deg,${c[2]},${c[5]} 32%,${c[3]} 54%,${c[1]} 85%,${c[2]})`;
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
  // Soft studio reflection on satin foil. Keep the highlight wider than
  // the maze detail, with no periodic dark seams across the paper.
  function satinReflection(x, y, grain) {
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
      const l = Math.min(4.999, Math.max(0, satinReflection(x, y, grain) * 5));
      // A slower spectral shift keeps the broad highlight readable.
      const phase =
        name === "Holographic"
          ? 12 * x + 6 * y + 1.3 * Math.sin(4 * y - 2 * x)
          : 0;
      const a = Math.floor(l),
        t = l - a,
        k = (j * size + i) * 4;
      for (let n = 0; n < 3; n++) {
        let value = tones[a][n] * (1 - t) + tones[a + 1][n] * t;
        if (name === "Holographic")
          value += (32 - 2 * l) * Math.sin(phase + 2.094 * n);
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
  if (name) $(id).value = proofColors[name];
  else if (hex) $(id).value = hex;
  refreshSwatches();
  $(id).dispatchEvent(new Event("input"));
  view();
}
function closeMaterials() {
  if (editing) $(editing + "Swatch").setAttribute("aria-expanded", "false");
  editing = null;
  $("materialPicker").hidden = true;
  $("controls").classList.remove("picking");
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
      $("pickerTitle").textContent = colorNames[id] + " · Colors & foils";
      $("controls").append($("materialPicker"));
      $("controls").classList.add("picking");
      if (!smallScreen.matches) btn.parentElement.after($("materialPicker"));
      $("materialPicker").hidden = false;
      refreshSwatches();
      if (smallScreen.matches) $("controls").scrollTop = 0;
      else $("materialPicker").scrollIntoView({ block: "nearest" });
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
