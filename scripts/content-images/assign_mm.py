"""Pick art for the MM monsters located by mm_pages.py.
On the monster's page each art region goes to the nearest stat block heading. A
monster with none takes one from a sibling on its page (a heading that shares a
word with its own, e.g. the other Bugbear), else the largest picture of the nearest
full-art page (no stat block on it) within two pages, looking forward first.
usage: assign_mm.py <pdf> out_specs.json [skip.txt]"""
import json, sys, os, re, pymupdf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from detect import regions
from mm_pages import allh
pdf, out_f = sys.argv[1], sys.argv[2]
skip = set(open(sys.argv[3]).read().split()) if len(sys.argv) > 3 and os.path.exists(sys.argv[3]) else set()
doc = pymupdf.open(pdf)
by_page = {}
for h in allh:
    by_page.setdefault(h["page"], []).append(h)
cache = {}
def regs(pg):
    if pg not in cache:
        rs = regions(doc[pg - 1]) if 1 <= pg <= doc.page_count else []
        cache[pg] = [b for _, b in rs if b[2]-b[0] >= 0.15 and b[3]-b[1] >= 0.15]
    return cache[pg]
def dist(h, b, W, H):
    x, y = h["x"]/W, h["y"]/H
    dx = max(b[0]-x, 0, x-b[2]); dy = max(b[1]-y, 0, y-b[3])
    return (dx*dx + dy*dy) ** 0.5
area = lambda b: (b[2]-b[0])*(b[3]-b[1])
words = lambda s: set(re.findall(r"[a-z]+", s.lower())) - {"of", "the", "giant", "swarm", "young", "adult", "ancient"}
specs = []
for m in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "mm_pages.json"), encoding="utf8")):
    if m["slug"] in skip: continue
    pg = m["page"]; W, H = doc[pg-1].rect.width, doc[pg-1].rect.height
    hs = by_page.get(pg, [])
    owner = {}
    for b in regs(pg):
        if hs: owner.setdefault(id(min(hs, key=lambda h: dist(h, b, W, H))), []).append(b)
    best = None
    me = next((h for h in hs if h["x"] == m["x"] and h["y"] == m["y"]), None)
    if me and id(me) in owner:
        best = (pg, max(owner[id(me)], key=area))
    elif me:
        sib = [b for h in hs if h is not me and words(h["name"]) & words(me["name"]) for b in owner.get(id(h), [])]
        if sib: best = (pg, max(sib, key=area))
    elif not hs and regs(pg):
        best = (pg, max(regs(pg), key=area))
    if not best:
        for d in (1, 2):
            for q in (pg + d, pg - d):
                if not best and q not in by_page and regs(q):
                    best = (q, max(regs(q), key=area))
    if not best: continue
    q, b = best; p = 0.01
    specs.append({"pdf": pdf, "slug": m["slug"], "page": q, "width": 700,
                  "box": [max(0,b[0]-p), max(0,b[1]-p), min(1,b[2]+p), min(1,b[3]+p)]})
json.dump(specs, open(out_f, "w", encoding="utf8"), ensure_ascii=False)
print(len(specs), "with art")
