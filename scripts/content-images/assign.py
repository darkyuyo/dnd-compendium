"""Assign detected art regions to monsters by header proximity.
usage: assign.py pages.json pdf out_specs.json [skip.txt]"""
import json, sys, os, pymupdf
from collections import defaultdict
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from detect import regions
pages_f, pdf, out_f = sys.argv[1:4]
skip = set(open(sys.argv[4]).read().split()) if len(sys.argv) > 4 and os.path.exists(sys.argv[4]) else set()
doc = pymupdf.open(pdf)
mons = json.load(open(pages_f, encoding="utf8"))
by_page = defaultdict(list)
for m in mons: by_page[m["page"]].append(m)
statpages = set(by_page)
cache = {}
def regs(pg):
    if pg not in cache:
        rs = regions(doc[pg - 1])
        cache[pg] = [b for _, b in rs if b[2]-b[0] >= 0.15 and b[3]-b[1] >= 0.15]
    return cache[pg]
def dist(m, b, W, H):
    x, y = m["x"]/W, m["y"]/H
    dx = max(b[0]-x, 0, x-b[2]); dy = max(b[1]-y, 0, y-b[3])
    return (dx*dx + dy*dy) ** 0.5
pick = {}
for pg, ms in by_page.items():
    W, H = doc[pg-1].rect.width, doc[pg-1].rect.height
    for b in regs(pg):
        m = min(ms, key=lambda m: dist(m, b, W, H))
        area = (b[2]-b[0])*(b[3]-b[1])
        if m["slug"] not in pick or pick[m["slug"]][2] < area:
            pick[m["slug"]] = (pg, b, area)
    first = min(ms, key=lambda m: (m["x"] > W/2, m["y"]))
    if first["slug"] not in pick and pg-1 not in statpages and regs(pg-1):
        b = regs(pg-1)[0]; pick[first["slug"]] = (pg-1, b, 0)
specs = []
for m in mons:
    if m["slug"] in skip or m["slug"] not in pick: continue
    pg, b, _ = pick[m["slug"]]; p = 0.01
    specs.append({"pdf": pdf, "slug": m["slug"], "page": pg, "width": 700,
                  "box": [max(0,b[0]-p), max(0,b[1]-p), min(1,b[2]+p), min(1,b[3]+p)]})
json.dump(specs, open(out_f, "w", encoding="utf8"), ensure_ascii=False)
print(len(specs), "of", len(mons))
