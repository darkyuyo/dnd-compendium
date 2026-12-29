# Book artwork for the compendium (private use)

The book PDFs are full-page scans, so every image is a crop of a rendered page.
`specs/<kind>.json` lists, per slug, the PDF, the page number (1-based) and the crop
box as fractions of the page `[x0, y0, x1, y1]`. Kinds: species, classes,
subclasses, backgrounds, monsters, magic-items and books (header art of the summary
pages, slug `<book>-<page>`).

Needs Python with PyMuPDF and numpy (`pip install pymupdf numpy`).

## Rebuild the images

```bash
cd scripts/content-images
python crop.py specs/monsters.json ../../public/images/monsters preview.png
python manifest.py        # rewrites src/lib/contentImages.ts
```

`preview.png` is a contact sheet of the crops. For a labelled one, use
`python sheet.py specs/monsters.json out 48` (writes out_0.png, out_1.png…).

To fix one crop, edit its box in the spec, run `crop.py` again, then `manifest.py`.
To drop one, remove it from the spec and delete its JPEG, then run `manifest.py`.

## How the specs were made

- **Species, classes, Ravenloft subclasses and Ravenloft backgrounds**: boxes set by
  hand from gridded page renders.
- **PHB backgrounds**: two per page (pages 180–187, alphabetical), the detector's
  top and bottom picture.
- **Multiverso monsters**: `mv_pages.py` reuses `scripts/multiverso/extract_bestiary.py`
  (read only, nothing is written to content/) to get each stat block's page and
  heading position. Then `assign.py mv_pages.json <pdf> out.json specs/multiverso-skip.txt` finds the
  art on that page (`detect.py`: colourful or dark pixels outside the OCR text
  blocks) and gives each picture to the monster whose heading is nearest.
- **Ravenloft monsters**: `rav_pages.py` finds pages by English name; boxes by hand.
- **Monster Manual monsters** (English PDF, "Manual de Monstruos - Ingles.pdf"): its OCR
  mangles the small-caps headings, so every stat block heading was indexed once
  (`mm_headings.json`) and its name transcribed by eye (`mm_headings.txt`, same order).
  `mm_pages.py` matches each content monster to a heading (`ALIAS`/`NONE` handle the
  ones without a heading of their own), then
  `assign_mm.py <pdf> out.json specs/mm-skip.txt` picks the art. `mm-skip.txt` lists the
  wrong automatic picks and the slugs set by hand in `specs/mm-manual.json`.
- **PHB subclasses**: `phb_captions.py` matches the "Subclase de …" caption printed
  on each picture; a few were set by hand.

- **Eberron, Adventures in Faerûn, Arcana Unleashed, Heroes of Faerûn, World of Warcraft, Astarion's Book of Hungers, Lorwyn and the DM guide**: boxes set by hand. Stat blocks that
  share one picture in the book share the crop here.
- **DM guide magic items**: many items sit on one white plate, so `crop.py` separates them:
  - `plate`: box of the whole picture. Keep every item of a plate in the same spec file.
  - `seeds`: boxes that surely belong to the item, when neighbours touch it.
  - `raw: true`: keep the neighbours, for items that overlap in the book.
  - A slug that starts with `_` is a neighbour to remove; it writes no image.

Without art: 324 Monster Manual, 67 Multiverso and 21 Ravenloft monsters (add boxes when
the PDFs are at hand), and the items the books do not illustrate.

Every crop was checked on a contact sheet. Bad or doubtful ones were left out
rather than kept.
