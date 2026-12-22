// Manufacturer descriptions: https://www.makeplayingcards.com/pops/card-types.html
// https://legendsplayingcards.com/pages/print-techniques
// Thicknesses model relative deck depth. They are not production tolerances.
const papers = [
  ["MPC", "S30", "Standard Smooth", 0.3, "Smooth · blue core", "smooth"],
  [
    "MPC",
    "S33",
    "Superior Smooth",
    0.32,
    "Extra smooth · black core",
    "polished",
  ],
  ["MPC", "M29", "Standard Linen", 0.3, "Linen · blue core", "linen"],
  ["MPC", "M30", "Linen Air Light", 0.285, "Light linen · black core", "light"],
  ["MPC", "M31", "Casino Linen", 0.32, "Air pockets · black core", "casino"],
  ["MPC", "M32", "Master Linen", 0.33, "Deep emboss · black core", "master"],
  ["MPC", "S20", "Ultra-thin", 0.15, "Smooth · manipulation stock", "smooth"],
  ["MPC", "P10", "Plastic", 0.3302, "White plastic · 13 pt", "plastic"],
  [
    "Legends",
    "Classic",
    "Classic Finish",
    0.31,
    "Soft paper · black core",
    "classic",
  ],
  [
    "Legends",
    "Viper",
    "Viper Finish",
    0.27,
    "Fine raised texture · black core",
    "viper",
  ],
].map(([brand, id, name, mm, detail, surface]) => ({
  brand,
  id,
  name,
  mm,
  detail,
  surface,
  core: detail.includes("blue")
    ? "#23386573"
    : surface === "plastic"
      ? "#fff8"
      : "#1c191774",
}));
const smallScreen = matchMedia(
  "(max-width: 760px), (max-height: 540px) and (pointer: coarse)",
);
function activeStock() {
  return papers[$("stock").selectedIndex] || papers[0];
}
function applyStock() {
  const p = activeStock();
  $("stockName").textContent =
    p.brand === "MPC" ? "MakePlayingCards" : "Legends Playing Card Co.";
  $("stockDetails").textContent = p.detail;
  $("stackSize").textContent =
    "54 cards · ≈ " + (p.mm * 54).toFixed(1) + " mm stacked";
  document.body.dataset.paper = p.surface;
  layout();
}
function setupTools() {
  const stock = $("stock");
  let group;
  for (const p of papers) {
    if (group?.label !== p.brand) {
      group = document.createElement("optgroup");
      group.label = p.brand;
      stock.append(group);
    }
    group.append(
      new Option(
        p.brand === "MPC" ? p.id + " · " + p.name : "Legends · " + p.id,
        p.id,
      ),
    );
  }
  stock.onchange = applyStock;
  function step(n) {
    stock.selectedIndex =
      (stock.selectedIndex + papers.length + n) % papers.length;
    applyStock();
  }
  $("stockPrev").onclick = () => step(-1);
  $("stockNext").onclick = () => step(1);
  applyStock();
  const tray = $("controls"),
    toggle = $("collapse");
  function fold(closed) {
    closeMaterials();
    document.body.classList.toggle("folded", closed);
    toggle.setAttribute("aria-expanded", !closed);
    toggle.setAttribute(
      "aria-label",
      closed ? "Show controls" : "Hide controls",
    );
  }
  toggle.onclick = () => fold(!document.body.classList.contains("folded"));
  const tabs = $("tools").querySelectorAll("[data-tool]");
  for (const btn of tabs)
    btn.onclick = () => {
      fold(false);
      tray.dataset.active = btn.dataset.tool;
      for (const tab of tabs) tab.setAttribute("aria-pressed", tab === btn);
      tray.scrollTop = 0;
    };
  smallScreen.addEventListener("change", () => fold(false));
}
