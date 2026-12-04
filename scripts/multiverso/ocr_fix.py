"""Cleanup of the ClearScan OCR text of Monstruos del Multiverso."""
import re

# Whole-word OCR misreads seen in the book. Checked against page renders.
WORDS = {
    "lnt": "Int", "dailo": "daño", "dai'lo": "daño", "daflo": "daño", "dano": "daño",
    "frfo": "frío", "telepatfa": "telepatía", "DesafTo": "Desafío", "Desafio": "Desafío",
    "OesafTo": "Desafío", "Oesafío": "Desafío", "DesafTo:": "Desafío:", "genera/": "general",
    "/ego/": "legal", "lega/": "legal", "M6gica": "Mágica", "PequeRo": "Pequeño",
    "Pequeflo": "Pequeño", "Feüico": "Feérico", "Humonoide": "Humanoide", "Humanoíde": "Humanoide",
    "Jo": "lo", "fa": "la", "AcciONES": "ACCIONES", "mogo": "mago", "genero/": "general",
    "Bestl": "Besti", "dfa": "día", "Dfa": "Día", "Ufa": "día", "inmecliatamente": "inmediatamente",
    "Medjante": "Mediante", "dallo": "daño", "dallo:": "daño:", "apt1tud": "aptitud",
}

SUBS = [
    (r"/ego/", "legal"), (r"\blega/", "legal"), (r"\bgenera/ ?", "general "), (r"\bgenero/ ?", "general "),
    (r"\bcuerpo o cuerpo\b", "cuerpo a cuerpo"), (r"\bu n\b", "un"), (r"\b([aA]) O\b", r"\1 0"), (r"\bMangua[/)l]", "Mangual"), (r"\bmangua[/)]", "mangual"),
    (r"\bmolvad", "malvad"), (r"\bpasiva (\d) ?S\b", r"pasiva \g<1>5"),
    (r"[{]", "("), (r"[}]", ")"), (r"CJ", "u"), (r"\bMedio no\b", "Mediano"),
    (r"­", ""),
    # 1jdía, 3fdfa, 2/dfa, 3jdía → n/día
    (r"(\d)\s?[/fjJl]\s?d[íif�]a", r"\1/día"),
    (r"(\d)J(\d)", r"\1/\2"),
    (r"\bl\s?[/fjJ]\s?d[íif]a", "1/día"),
    (r"\bl(?=n[a-záéíóú])", "I"),
    (r"(?<![\w/])/(?=[a-zñáéíóú]{3})", "I"),
    (r"\+S\b", "+5"),
    (r"\bShadar-K\.?ai\b", "shadar-kai"),
    # ld8, Id6 → 1d8
    (r"\b[lI]d(\d)", r"1d\1"),
    (r"(\d)d1 ?[O0o]\b", r"\1d10"),
    (r"(\d)d1 (\d)\b", r"\1d1\2"),
    (r"(\d) ?, ?[S5]\b", r"\1,5"),
    (r"(?<=\d)S(?=d|\d)", "5"),
    (r"\bS(?=d\d)", "5"),
    (r"\bSO\b", "50"),
    (r"(?<=\d)[O]\b", "0"),
    (r"\b[O](?=\d)", "0"),
    (r"\b1 [O0]\b", "10"),
    (r"(?<=[\s(+-])1 (\d)\b(?! ?(?:de|d\d))", r"1\1"),
    (r"\+ (\d)", r"+\1"),
    (r"\bS(?= (?:o m|m\b|\())", "5"),
    (r"\bl(?=\d)", "1"),
    (r"(?<=\d)l\b", "1"),
    (r"\b[lI](?= ?(?:minuto|hora|asalto|acci|día|vez|uso)\b)", "1"),
    (r"([a-záéíóúñ])6n\b", r"\1ón"),
    (r"([a-záéíóúñ])6([a-záéíóúñ])", r"\1ó\2"),
    (r"(\d)\s+000\b", r"\g<1>000"),
    (r"\s+([,.;:)])", r"\1"),
    (r"\(\s+", "("),
    (r"\s{2,}", " "),
]


def fix(text):
    for pat, rep in SUBS:
        text = re.sub(pat, rep, text)
    words = text.split(" ")
    text = " ".join(WORDS.get(w, w) for w in words)
    return text.strip()


def join_lines(lines):
    """Join wrapped lines, undoing the book's end-of-line hyphenation."""
    out = ""
    for t in lines:
        t = t.strip()
        if not out:
            out = t
        elif out[-1] in "·­¬" or (out[-1] == "-" and t[:1].islower() and not re.search(r"\w-\w+-$", out)):
            out = out[:-1] + t if out[-1] != "-" else out + t
        else:
            out += " " + t
    return out


WORD_RE = re.compile(r"[A-Za-zÁÉÍÓÚÑÜáéíóúñü0-9]+")
CONFUSIONS = [
    ("f", "í"), ("6", "ó"), ("l", "i"), ("i", "l"), ("1", "l"), ("1", "i"), ("I", "l"), ("l", "I"),
    ("rn", "m"), ("fl", "ñ"), ("il", "ñ"), ("l'l", "ñ"), ("n", "ñ"), ("R", "ñ"),
    ("i", "í"), ("0", "o"), ("j", "i"), ("tl", "d"), ("ii", "ü"), ("li", "h"), ("$", "s"),
]


class Corrector:
    """Fixes one-confusion OCR misspellings using the book's own word counts."""

    def __init__(self, texts, extra=()):
        self.freq = {}
        for t in list(texts) + list(extra):
            for w in WORD_RE.findall(t):
                lw = w.lower()
                self.freq[lw] = self.freq.get(lw, 0) + 1

    def good(self, w):
        return self.freq.get(w.lower(), 0) >= 5

    def word(self, w):
        if self.good(w) or re.fullmatch(r"\d+(d\d+)?|\d+d|[A-ZÁÉÍÓÚÑ]{2,}", w) or len(w) < 3:
            return w
        own = self.freq.get(w.lower(), 0)
        best, score = None, 0
        for a, b in CONFUSIONS:
            start = 0
            while (i := w.find(a, start)) >= 0:
                cand = w[:i] + b + w[i + len(a):]
                f = self.freq.get(cand.lower(), 0)
                if f > score:
                    best, score = cand, f
                start = i + 1
        if best and score >= max(5, 3 * own):
            if w[:1].isupper() and not best[:1].isupper():
                best = best[:1].upper() + best[1:]
            return best
        return w

    def text(self, s):
        s = WORD_RE.sub(lambda m: self.word(m[0]), s)
        # words split by a stray space: "perforan te" → "perforante"
        def join(m):
            a, b = m[1], m[2]
            if self.good(a + b) and (not self.good(a) or not self.good(b)):
                return a + b
            return m[0]
        s = re.sub(r"\b([a-záéíóúñ]{2,}) ([a-záéíóúñ]{1,5})\b", join, s)
        # a lone letter split off a word: "i nterpretación", "mol ideo"
        return re.sub(
            r"\b([b-df-hj-np-tv-zñ]|i) ([a-záéíóúñ]{3,})\b",
            lambda m: m[1] + m[2] if self.good(m[1] + m[2]) else m[0],
            s,
        )
