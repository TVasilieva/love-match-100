import json
from pathlib import Path

root = Path(__file__).resolve().parents[1] / "src" / "i18n" / "locales"
for path in sorted(root.glob("*.json")):
    json.loads(path.read_text(encoding="utf-8"))
    print("ok", path.name)
