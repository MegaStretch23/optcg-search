#!/usr/bin/env -S uv run
# /// script
# requires-python = ">=3.11"
# dependencies = []
# ///
"""Generate the static OPTCG search site from the local jarvis card-text cache.

    uv run build.py [--cache <path>] [--out site]
    uv run build.py --selfcheck

Source of truth: jarvis/scripts/cache/optcg_card_text.json, itself scraped from
onepiece.limitlesstcg.com by jarvis/scripts/optcg_card_text.py. The cache carries a
`_raw` HTML blob per card that we drop; everything else ships as-is.

No images: the cache holds none, and hotlinking Bandai art is not on the table.
"""
from __future__ import annotations

import argparse
import json
import shutil
import sys
from pathlib import Path

HERE = Path(__file__).parent
DEFAULT_CACHE = Path(
    r"C:\Users\johnv\projects\jarvis\scripts\cache\optcg_card_text.json"
)
FIELDS = (
    "id name category colors cost power counter life attribute traits effect"
).split()


def load_cards(cache: Path) -> list[dict]:
    raw = json.loads(cache.read_text(encoding="utf-8"))
    cards = []
    for cid, v in raw.items():
        if cid.startswith("_") or not isinstance(v, dict):
            continue  # `_sweeps` bookkeeping key, not a card
        if not v.get("name"):
            raise SystemExit(f"card {cid} has no name -- cache is incomplete")
        cards.append({k: v[k] for k in FIELDS if v.get(k) not in (None, [], "")})
    cards.sort(key=lambda c: c["id"])
    return cards


def build(cache: Path, out: Path) -> int:
    cards = load_cards(cache)
    out.mkdir(parents=True, exist_ok=True)
    (out / "cards.json").write_text(
        json.dumps(cards, separators=(",", ":"), ensure_ascii=False),
        encoding="utf-8",
    )
    for name in ("index.html", "app.js", "style.css"):
        shutil.copyfile(HERE / "src" / name, out / name)
    return len(cards)


def selfcheck() -> None:
    """One runnable check: the field projection must not lose or invent data."""
    sample = {
        "_sweeps": [{"colors": "red"}],
        "OP01-001": {
            "_raw": "<div>drop me</div>",
            "id": "OP01-001",
            "name": "Roronoa Zoro",
            "category": "Leader",
            "colors": ["Red"],
            "cost": None,
            "power": 5000,
            "counter": None,
            "life": 5,
            "attribute": "Slash",
            "traits": ["Supernovas", "Straw Hat Crew"],
            "effect": "[DON!! x1] [Your Turn] All of your Characters gain +1000 power.",
        },
    }
    tmp = HERE / ".selfcheck.json"
    tmp.write_text(json.dumps(sample), encoding="utf-8")
    try:
        cards = load_cards(tmp)
    finally:
        tmp.unlink()
    assert len(cards) == 1, cards
    c = cards[0]
    assert "_raw" not in c, "raw HTML must not ship"
    assert "cost" not in c and "counter" not in c, "nulls must be dropped"
    assert c["life"] == 5 and c["power"] == 5000
    assert c["traits"] == ["Supernovas", "Straw Hat Crew"]
    assert set(c) <= set(FIELDS), set(c) - set(FIELDS)
    print("selfcheck OK")


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    ap = argparse.ArgumentParser()
    ap.add_argument("--cache", type=Path, default=DEFAULT_CACHE)
    ap.add_argument("--out", type=Path, default=HERE / "site")
    ap.add_argument("--selfcheck", action="store_true")
    a = ap.parse_args()
    if a.selfcheck:
        return selfcheck()
    n = build(a.cache, a.out)
    print(f"wrote {n} cards -> {a.out}")


if __name__ == "__main__":
    main()
