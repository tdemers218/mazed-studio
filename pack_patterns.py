"""Run after editing customMazePatterns to update the static site's mask bundle."""
from pathlib import Path
import base64
import json

root = Path(__file__).resolve().parent
assets = {
    p.name: "data:image/png;base64," + base64.b64encode(p.read_bytes()).decode()
    for p in sorted((root / "customMazePatterns").glob("*.png"))
}
(root / "patterns.js").write_text("const patterns = " + json.dumps(assets, indent=2) + ";\n")
