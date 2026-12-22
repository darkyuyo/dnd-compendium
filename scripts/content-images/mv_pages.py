import sys, os, json
sys.path.insert(0, r"D:/Workspaces/dnd-compendium/scripts/multiverso")
import extract_bestiary as eb
pdf = r"D:/Descargas/Monstruos del Multiverso.pdf"
lines = eb.read_lines(pdf, eb.FIRST, eb.LAST)
raw_monsters, lore = eb.segment(lines)
hdr = [lines[i] for i in sorted(eb.find_headers(lines))]
assert len(hdr) == len(raw_monsters), (len(hdr), len(raw_monsters))
proper = eb.proper_nouns(lore)
texts = eb.lore_for(raw_monsters, lore)
taken = {}
for f in os.listdir(eb.OUT_DIR):
    if f.endswith(".json"):
        taken[f[:-5]] = json.load(open(os.path.join(eb.OUT_DIR, f), encoding="utf8"))["source"]
out, seen = [], set()
for raw, text, h in zip(raw_monsters, texts, hdr):
    mon, _ = eb.build(raw, proper, text)
    slug = eb.slugify(mon["name"]["es"])
    if slug in seen or (taken.get(slug) not in (None, "multiverso")):
        slug += "-multiverso"
    seen.add(slug)
    assert h.page == raw["page"]
    out.append({"slug": slug, "page": raw["page"], "name": mon["name"]["es"], "x": h.x, "y": h.y})
json.dump(out, open("mv_pages.json", "w", encoding="utf8"), ensure_ascii=False, indent=0)
have = {k for k, v in taken.items() if v == "multiverso"}
print(len(out), "missing from content:", [o["slug"] for o in out if o["slug"] not in have][:10], "content not found:", len(have - {o["slug"] for o in out}))
