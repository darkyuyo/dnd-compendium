"""Read the "Magic Items A–Z" chapter of an SRD 5.2.1 PDF (English or Spanish edition).

Fonts: GillSans-SemiBold 12 item name | Cambria-Italic 10 type line (first lines after the name)
       Cambria 10 body text, Cambria-Bold run-in headings | GillSans <= 11 tables
Tables become "• cell — cell" lines, which RichText shows as a list.
"""
import re, sys, os
import pymupdf

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../mm"))
from srd_parse import clean, dehyphen, join  # noqa: E402


def rows(doc, first, last):
    for pno in range(first, last):
        out = []
        for b in doc[pno].get_text("dict")["blocks"]:
            for l in b.get("lines", []):
                sp = [s for s in l["spans"] if s["text"]]
                if not sp or l["bbox"][1] > 735 or not "".join(s["text"] for s in sp).strip():
                    continue
                s0 = next(s for s in sp if s["text"].strip())
                # the baseline is the only y shared by the two fonts
                out.append((0 if l["bbox"][0] < 305 else 1, s0["origin"][1], l["bbox"][0], sp))
        out.sort(key=lambda r: (r[0], round(r[1]), r[2]))
        merged = []
        for c, y, x, sp in out:
            if merged and merged[-1][0] == c and abs(merged[-1][1] - y) <= 2:
                merged[-1][2].append((x, sp))
            else:
                merged.append((c, y, [(x, sp)]))
        for c, y, cells in merged:
            cells.sort(key=lambda z: z[0])
            yield pno + 1, y, cells[0][0] - (63 if c == 0 else 313), cells


def parse(path, start_title, first, last):
    doc = pymupdf.open(path)
    vocab = set()
    for p in doc:
        for w in re.findall(r"[A-Za-zÀ-ÿ]+(?:-[A-Za-zÀ-ÿ]+)+(?!-)", p.get_text()):
            vocab.add(w.lower())
    items, cur, on, last_y, table, xs = [], None, False, 0, None, []
    prev = ""
    for page, y, indent, cells in rows(doc, first, last):
        spans = [s for _, sp in cells for s in sp]
        s0 = next(s for s in spans if s["text"].strip())
        font, size = s0["font"], s0["size"]
        text = "".join(s["text"] for s in spans)
        if "GillSans" in font and size > 13:
            on = on or start_title in text
            if on and start_title not in text and size > 17:
                cur = None
            continue
        if not on:
            continue
        gap, last_y = y - last_y, y
        if "SemiBold" in font and 11.5 < size < 12.5:
            if prev == "name" and cur:
                cur["name"] = join(cur["name"], text)
                continue
            cur = {"name": text, "type": "", "paras": [], "page": page}
            items.append(cur); prev = "name"; table = None
            continue
        if cur is None:
            continue
        if "Italic" in font and prev in ("name", "type") and not cur["paras"]:
            cur["type"] = join(cur["type"], text); prev = "type"
            continue
        if "GillSans" in font:
            head = "SemiBold" in font and size < 9.4
            texts = [("".join(s["text"] for s in sp), x) for x, sp in cells]
            if head:
                if prev == "head" and gap < 14:  # wrapped header
                    pass
                else:
                    table = True; cur["paras"].append({"k": "head", "cells": texts, "xs": [x for _, x in texts]})
                prev = "head"
            elif "SemiBold" in font and size > 9.8:
                cur["paras"].append({"k": "title", "t": text}); prev = "title"
            else:
                cur["paras"].append({"k": "row", "cells": texts, "gap": gap}); prev = "row"
            continue
        bold = "Bold" in font
        new = prev in ("type", "row", "head", "name", "title") or (indent > 5 and indent < 9.5 and prev_ind < 5) \
            or text.lstrip().startswith("•") or (bold and indent < 5) or text.startswith("\t")
        if new or not cur["paras"] or cur["paras"][-1]["k"] != "p":
            cur["paras"].append({"k": "p", "t": text})
        else:
            cur["paras"][-1]["t"] = join(cur["paras"][-1]["t"], text)
        prev, prev_ind = "p", indent
    for it in items:
        it["name"] = dehyphen(clean(it["name"]), vocab); it["type"] = dehyphen(clean(it["type"]), vocab)
        out, headxs = [], None
        for p in it["paras"]:
            if p["k"] == "p":
                out.append(dehyphen(clean(p["t"]), vocab)); headxs = None
            elif p["k"] == "title":
                out.append(clean(p["t"]))
            elif p["k"] == "head":
                headxs = [(clean(t), x) for t, x in p["cells"]]
            else:
                out.append(("row", [(clean(t), x) for t, x in p["cells"]], headxs, p["gap"]))
        it["body"] = out; del it["paras"]
    return items, vocab
