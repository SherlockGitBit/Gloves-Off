"""Rebuild index.html from src/. Run: python build.py"""
from pathlib import Path

ORDER = ["core", "audio", "engine", "players", "sprites", "view3d", "rush", "fight", "intro", "flow", "pad"]
root = Path(__file__).parent
shell = (root / "src/shell.html").read_text(encoding="utf-8")
js = "\n".join((root / f"src/{name}.js").read_text(encoding="utf-8") for name in ORDER)
(root / "index.html").write_text(shell.replace("/*@@GAME_JS@@*/", js), encoding="utf-8")
print("index.html rebuilt")
