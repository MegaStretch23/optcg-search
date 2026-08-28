# OPTCG Card Search

A static, no-backend search over **2,689 One Piece Card Game cards** — full-text
search across card names and effect text, plus color / type / cost / set filters and
deep-linkable card pages.

**Unofficial fan-made database, not affiliated with Bandai.**

## Data

Card text comes from a local cache scraped from the community database
[onepiece.limitlesstcg.com](https://onepiece.limitlesstcg.com). Fields per card:
`id, name, category, colors, cost, power, counter, life, attribute, traits, effect`.

**Text only — no card images.** The cache contains no image files or URLs, and
hotlinking official art is deliberately not done here.

## Build

```
uv run build.py                 # cache -> site/
uv run build.py --selfcheck     # field-projection check
uv run build.py --cache <path>  # alternate cache location
```

`site/` is fully generated: `cards.json` (minified, ~900 KB) plus the three static
files copied from `src/`. Edit `src/`, never `site/`.

## Serve

Any static host. `site/` is plain HTML/CSS/JS with one `fetch` for `cards.json` —
no framework, no build step at runtime.
