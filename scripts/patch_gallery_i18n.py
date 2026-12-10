#!/usr/bin/env python3
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

PATCH = {
    "ru": {
        "icons": "Иконки",
        "iconButtons": "IconButton",
        "iconButtonsHeader": "Header variant",
        "iconButtonsToolbar": "Toolbar variant (игра)",
        "gameToolbarIcons": "Кнопки тулбара игры по стейтам",
        "cellStates": "Стейты ячеек",
        "variant": {
            "primary": "Primary",
            "secondary": "Secondary",
            "ghost": "Ghost",
            "gold": "Gold",
            "danger": "Danger",
        },
        "state": {
            "default": "default",
            "hover": "hover",
            "pressed": "clicked",
            "disabled": "disabled",
            "loading": "loading",
            "selected": "selected",
            "hinted": "hinted",
            "crossed": "crossed",
        },
    },
    "en": {
        "icons": "Icons",
        "iconButtons": "IconButton",
        "iconButtonsHeader": "Header variant",
        "iconButtonsToolbar": "Toolbar variant (game)",
        "gameToolbarIcons": "Game toolbar buttons by state",
        "cellStates": "Cell states",
        "variant": {
            "primary": "Primary",
            "secondary": "Secondary",
            "ghost": "Ghost",
            "gold": "Gold",
            "danger": "Danger",
        },
        "state": {
            "default": "default",
            "hover": "hover",
            "pressed": "clicked",
            "disabled": "disabled",
            "loading": "loading",
            "selected": "selected",
            "hinted": "hinted",
            "crossed": "crossed",
        },
    },
}

for code, patch in PATCH.items():
    path = ROOT / "src" / "i18n" / "locales" / f"{code}.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    gallery = data.setdefault("gallery", {})
    gallery.update(patch)
    # Drop old one-line captions that are replaced by variant.* keys usage
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(code)

# Mirror EN gallery extras into other locales as fallback English labels
for code in ("uk", "es", "ja", "ko", "zh"):
    path = ROOT / "src" / "i18n" / "locales" / f"{code}.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    gallery = data.setdefault("gallery", {})
    for key, value in PATCH["en"].items():
        gallery.setdefault(key, value)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("fallback", code)
