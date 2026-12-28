"""Locate the Monster Manual stat blocks of the content monsters (source "mm").
The PDF's OCR mangles the small-caps headings, so the headings were indexed once
(mm_headings.json: page and position of the line above each "Size Type" or "AC"
line) and their names transcribed by eye (mm_headings.txt, same order, "-" = not a
heading). Each monster takes the heading with the closest name; ALIAS sends the
ones with no stat block heading of their own to a sibling in the same entry, and
NONE leaves them to the page their "libro p.N" points at (+3 = PDF page).
usage: mm_pages.py  -> writes mm_pages.json"""
import json, os, re, difflib
D = os.path.dirname(os.path.abspath(__file__))
C = os.path.join(D, "../../content/monsters")
OFFSET = 3
ALIAS = {
    "bandit-crime-lord": "Bandit Deceiver", "bugbear-stalker": "Bugbear Warrior",
    "thri-kreen-psion": "Thri-kreen Marauder", "warrior-infantry": "Warrior Veteran",
    "aarakocra-skirmisher": "Aarakocra Aeromancer", "owl": "Owl", "troll": "Troll Limb",
    "animated-rug-of-smothering": "Animated Rug of Smothering", "mummy-lord": "Mummy",
    "cockatrice": "Cockatrice Regent", "ancient-white-dragon": "Adult White Dragon",
    "ancient-silver-dragon": "Adult Silver Dragon", "ancient-bronze-dragon": "Adult Bronze Dragon",
    "ancient-blue-dragon": "Adult Blue Dragon", "ancient-red-dragon": "Adult Red Dragon",
    "grell": "Grell", "hobgoblin-warlord": "Hobgoblin Captain",
    "dust-mephit": "Dust Mephit",
}
NONE = {"pegasus", "blood-hawk", "efreeti", "black-bear", "hyena", "panther", "kraken",
        "wight", "winter-wolf", "giant-frog", "giant-rat", "red-slaad", "magma-mephit"}
tr = str.maketrans("1824096", "lbzaogg")
norm = lambda s: re.sub(r"[^a-z]", "", s.lower().translate(tr))
names = open(os.path.join(D, "mm_headings.txt"), encoding="utf8").read().split("\n")
allh = [dict(h, name=n) for h, n in zip(json.load(open(os.path.join(D, "mm_headings.json"))), names) if n != "-"]
if __name__ == "__main__":
    out = []
    for f in sorted(os.listdir(C)):
        m = json.load(open(os.path.join(C, f), encoding="utf8"))
        if m["source"] != "mm":
            continue
        # Only the old OCR entries carry a "libro p.N" note.
        ref = re.search(r"libro p\.\s*(\d+)", (m.get("description") or {}).get("es", ""))
        if not ref and m["slug"] in NONE:
            continue
        cpage = int(ref.group(1)) + OFFSET if ref else 0
        if m["slug"] in NONE:
            out.append({"slug": m["slug"], "page": cpage, "x": None, "y": None, "heading": None}); continue
        want = norm(ALIAS.get(m["slug"], m["name"]["en"]))
        h = max(allh, key=lambda h: (difflib.SequenceMatcher(None, want, norm(h["name"])).ratio(),
                                     -abs(h["page"] - cpage)))
        out.append({"slug": m["slug"], "page": h["page"], "x": h["x"], "y": h["y"], "heading": h["name"]})
    json.dump(out, open(os.path.join(D, "mm_pages.json"), "w", encoding="utf8"), ensure_ascii=False, indent=0)
    print(len(out), "monsters")
