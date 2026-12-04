"""Shared PDF reading for the Monstruos del Multiverso extractors.

Reads the Spanish PDF (ClearScan OCR text layer) into lines that carry their
page, column, position, size and a stat-block/lore class guessed from the
synthetic fonts ClearScan assigns to each typeface.
"""
import collections
import re

import pymupdf

STAT_HINT = re.compile(
    r"(Clase de Armadura|Puntos de golpe|Ataque con arma|Ataque de conjuro|a impactar"
    r"|Bonificador por|Tiradas de salva|Percepci.n pasiva|Impacto:|Idiomas:|Sentidos:)"
)


class Line:
    __slots__ = ("page", "col", "x", "y", "y1", "size", "text", "cls", "fonts")

    def __init__(self, page, col, x, y, y1, size, text, fonts):
        self.page, self.col, self.x, self.y, self.y1 = page, col, x, y, y1
        self.size, self.text, self.fonts = size, text, fonts
        self.cls = None

    def __repr__(self):
        return f"<p{self.page}c{self.col} y{self.y:.0f} {self.cls} {self.size:.1f} {self.text!r}>"


def read_lines(pdf_path, first, last):
    """Lines of pages first..last (1-based, inclusive) in reading order."""
    doc = pymupdf.open(pdf_path)
    pages = []
    for n in range(first, last + 1):
        page = doc[n - 1]
        half = page.rect.width / 2
        lines = []
        for block in page.get_text("dict")["blocks"]:
            for raw in block.get("lines", []):
                text = "".join(sp["text"] for sp in raw["spans"])
                if not text.strip():
                    continue
                fonts = collections.Counter()
                for sp in raw["spans"]:
                    fonts[sp["font"]] += len(sp["text"].strip())
                x0, y0, _, y1 = raw["bbox"]
                size = max(sp["size"] for sp in raw["spans"])
                col = 0 if x0 < half - 15 else 1
                lines.append(Line(n, col, x0, y0, y1, size, text.strip(), fonts))
        lines.sort(key=lambda l: (l.col, round(l.y), l.x))
        pages.append(lines)
    classify(pages)
    return [l for page in pages for l in page]


def classify(pages):
    """Label each line 'stat' or 'lore' from per-font statistics."""
    stat, lore = collections.Counter(), collections.Counter()
    for lines in pages:
        after = 0
        for l in lines:
            if l.size > 17:
                after = 4
                continue
            if len(l.text) < 12:
                continue
            f = l.fonts.most_common(1)[0][0]
            if STAT_HINT.search(l.text):
                stat[f] += 1
            elif after > 0:
                lore[f] += 1
            after -= 1
    weight = {}
    for f in set(stat) | set(lore):
        s, o = stat[f], lore[f]
        if s + o >= 2:
            weight[f] = (s - o) / (s + o)
    for lines in pages:
        prev = "lore"
        for l in lines:
            score = sum(n * weight.get(f, 0) for f, n in l.fonts.items())
            l.cls = "stat" if score > 0 else "lore" if score < 0 else prev
            prev = l.cls
