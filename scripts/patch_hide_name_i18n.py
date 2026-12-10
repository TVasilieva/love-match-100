#!/usr/bin/env python3
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
KEYS = {
    "en": ("Hide name", "Show name"),
    "uk": ("Сховати ім'я", "Показати ім'я"),
    "es": ("Ocultar nombre", "Mostrar nombre"),
    "ja": ("名前を隠す", "名前を表示"),
    "ko": ("이름 숨기기", "이름 보이기"),
    "zh": ("隐藏名字", "显示名字"),
}

for code, (hide, show) in KEYS.items():
    path = ROOT / "src" / "i18n" / "locales" / f"{code}.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    data["game"]["hideNameLetters"] = hide
    data["game"]["showNameLetters"] = show
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(code)
