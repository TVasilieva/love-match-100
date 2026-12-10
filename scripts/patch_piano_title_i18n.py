#!/usr/bin/env python3
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TITLES = {
    "ru": "Мечтательное пианино",
    "en": "Dreamy piano",
    "uk": "Мрійливе піаніно",
    "es": "Piano soñador",
    "ja": "夢みるピアノ",
    "ko": "몽환 피아노",
    "zh": "梦幻钢琴",
}

for code, title in TITLES.items():
    path = ROOT / "src" / "i18n" / "locales" / f"{code}.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    data["music"]["builtIn2"] = title
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(code, title)
