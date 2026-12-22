import json, re, sys, os, unicodedata, pymupdf
sys.path.insert(0, ".")
from detect import regions
def norm(s):
    s = unicodedata.normalize("NFD", s); s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z]", "", s.lower())
P = r"D:/Descargas/Manual del Jugador 2024.pdf"
doc = pymupdf.open(P)
subs = json.load(open("sub_pages.json", encoding="utf8"))
names = {}
for f in os.listdir(r"D:/Workspaces/dnd-compendium/content/subclasses"):
    c = json.load(open(r"D:/Workspaces/dnd-compendium/content/subclasses/" + f, encoding="utf8"))
    if c["source"] == "phb2024": names[c["slug"]] = norm(c["name"]["es"])
caps = []
for i in range(50, 180):
    ls = []
    for b in doc[i].get_text("dict")["blocks"]:
        for l in b.get("lines", []):
            t = "".join(x["text"] for x in l["spans"]).strip()
            if t: ls.append((l["bbox"], norm(t)))
    for j, (bb, t) in enumerate(ls):
        if t.startswith("subclase") and not t.startswith("subclasesde"):
            txt = t; box = list(bb)
            for bb2, t2 in ls:
                if bb2 is bb: continue
                if 0 < bb2[1] - bb[1] < 45 and abs(bb2[0] - bb[0]) < 40:
                    txt += t2; box[3] = max(box[3], bb2[3])
            caps.append((i + 1, box, txt[8:]))
found = {}
for pg, bb, t in caps:
    best = max(names, key=lambda s: (names[s] in t, len(names[s]) if names[s] in t else 0))
    if names[best] in t: found.setdefault(best, (pg, bb))
print("captions matched", len(found), "missing", sorted(set(names) - set(found)))
specs = []
for slug, (pg, bb) in found.items():
    p = doc[pg - 1]; W, H = p.rect.width, p.rect.height
    cx, cy = (bb[0] + bb[2]) / 2 / W, (bb[1] + bb[3]) / 2 / H
    rs = [b for _, b in regions(p) if b[2]-b[0] >= 0.15 and b[3]-b[1] >= 0.15]
    if not rs: print("no region", slug, pg); continue
    d = lambda b: (max(b[0]-cx, 0, cx-b[2])**2 + max(b[1]-cy, 0, cy-b[3])**2)
    b = min(rs, key=d)
    specs.append({"pdf": P, "slug": slug, "page": pg, "width": 700, "box": [max(0,b[0]-.01), max(0,b[1]-.01), min(1,b[2]+.01), min(1,b[3]+.01)]})
json.dump(specs, open("sub.json", "w", encoding="utf8"), ensure_ascii=False)
print(len(specs))
