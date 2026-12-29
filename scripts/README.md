# PDF → content pipeline (private use)

1. Put paths in `.env.local` (`PHB_PDF_PATH`, `MM_PDF_PATH`) or pass them as CLI args.
2. Extract raw text:

```bash
npm run extract:phb
```

Output goes to `raw/phb/` (gitignored): per-page `.txt`, `full.txt`, and `index.json`.

3. Search the raw dump (e.g. spell names, monster headings) and build JSON matching the Zod schemas in `src/lib/types.ts`.

4. Merge / validate:

```bash
npx tsx scripts/curate-from-raw.ts spells staging/spells.partial.json
npx tsx scripts/curate-from-raw.ts monsters staging/my-monster.json
npx tsx scripts/curate-from-raw.ts validate-all
```

5. Fill missing `es`/`en` labels (names, schools, sizes, etc.) from bilingual glossaries:

```bash
npm run fill:i18n
```

Long rule-text descriptions are left on the language already present so the UI can fall back with “Sin traducir” instead of mixed machine swaps. The Spanish Monster Manual PDF in `Descargas` is scan-only (no text layer); Spanish monster names/types come from the glossary map in `staging/`.

Tables in rulebook PDFs often extract poorly — hand-edit JSON after merge.

## Monster Manual (503 monsters)

Two sources, both needing Python with PyMuPDF:

```bash
# 330 monsters from the SRD 5.2.1 PDFs (CC-BY-4.0, English and Spanish)
python -X utf8 scripts/mm/build_srd.py <SRD_en.pdf> <SRD_es.pdf> --write
# 173 monsters that are only in the book, transcribed in scripts/mm/extra/*.txt
python -X utf8 scripts/mm/build_extra.py --check   # checks averages, saves, DCs
python -X utf8 scripts/mm/build_extra.py
```

Don't run `extract:mm` or `parse:all`: the old OCR parser overwrites this data.
The site footer carries the attribution that the SRD licence requires.

## Ravenloft

- `node scripts/ravenloft/ch5-bestiary.mjs` writes the bestiary and the Darklords
  (`scripts/ravenloft/bestiary/b*.mjs`).
- `content/ravenloft/index.json` lists the domain and guide pages; the text is in
  `<slug>.es.md`, written by hand. They are our own summaries, not the book's text.
  `content:validate` checks their internal links.

## Magic items, Eberron, Faerûn, Arcana Unleashed, Heroes of Faerûn, World of Warcraft, Astarion's Book of Hungers and Lorwyn

```bash
python -X utf8 scripts/magic-items/build.py <SRD_en.pdf> <SRD_es.pdf>   # content/magic-items.json
python -X utf8 scripts/eberron/build.py      # class, subclasses, species, backgrounds, feats, spells
python -X utf8 scripts/eberron/monsters.py   # 25 stat blocks
python -X utf8 scripts/faerun/monsters.py    # 40 stat blocks
python -X utf8 scripts/arcana/build.py       # subclasses, backgrounds, feats, spells
python -X utf8 scripts/arcana/monsters.py    # 19 stat blocks
python -X utf8 scripts/heroes/build.py       # subclasses, backgrounds, feats, spells, 9 equipment items (reuses scripts/arcana/build.py)
python -X utf8 scripts/warcraft/build.py     # subclasses, species, feats, spells
python -X utf8 scripts/warcraft/monsters.py  # 84 stat blocks
python -X utf8 scripts/astarion/build.py     # backgrounds, feats (its dhampir is the Ravenloft one, not repeated)
python -X utf8 scripts/astarion/monsters.py  # 5 stat blocks
python -X utf8 scripts/lorwyn/build.py       # backgrounds, feats, species
python -X utf8 scripts/lorwyn/monsters.py    # 8 stat blocks
```

- Items in the SRD 5.2.1 keep its text; the rest are transcribed in `scripts/magic-items/extra`.
- Fix the `.txt` files in `scripts/eberron/`, `scripts/faerun/`, `scripts/arcana/`, `scripts/heroes/`, `scripts/warcraft/`, `scripts/astarion/` and `scripts/lorwyn/`, not `content/`.
- `content/dm-guide/`, `content/eberron/`, `content/faerun/`, `content/arcana/`, `content/heroes/`, `content/warcraft/`, `content/astarion/` and `content/lorwyn/` are hand-written summaries in Spanish
  (`index.json` plus `<slug>.es.md`). `content:validate` checks their links.
- `reparse:gear` rewrites `content/equipment.json`: run `scripts/heroes/build.py` again after it.

## Coverage checklist

- [ ] Spells
- [x] Monsters
- [ ] Classes
- [ ] Species
- [ ] Backgrounds
- [ ] Feats
- [ ] Weapons
- [ ] Equipment
- [ ] How to play / character creation guides
