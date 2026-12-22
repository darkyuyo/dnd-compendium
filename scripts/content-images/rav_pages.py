import json, os, re, pymupdf
C = r"D:/Workspaces/dnd-compendium/content/monsters"
mons = [json.load(open(os.path.join(C, f), encoding="utf8")) for f in os.listdir(C)]
mons = [m for m in mons if m["source"] == "ravenloft"]
doc = pymupdf.open(r"D:/Descargas/Ravenloft_ the Horrors within..pdf")
norm = lambda s: re.sub(r"[^a-z]", "", s.lower())
lines = []  # (page, x, y, size, text)
for i in range(150, doc.page_count):
    for b in doc[i].get_text("dict")["blocks"]:
        for l in b.get("lines", []):
            t = "".join(s["text"] for s in l["spans"]).strip()
            if t:
                lines.append((i + 1, l["bbox"][0], l["bbox"][1], max(s["size"] for s in l["spans"]), norm(t)))
out, miss = [], []
for m in mons:
    n = norm(m["name"]["en"])
    hits = [l for l in lines if l[4] == n and l[0] != 239]
    if not hits:
        miss.append(m["slug"] + " / " + m["name"]["en"]); continue
    h = max(hits, key=lambda l: (l[3], -l[0]))  # biggest font = heading
    out.append({"slug": m["slug"], "page": h[0], "x": h[1], "y": h[2], "name": m["name"]["en"]})
json.dump(out, open("rav_pages.json", "w", encoding="utf8"), ensure_ascii=False)
print(len(out), "found; missing:", miss)
print(sorted(set(o["page"] for o in out)))
