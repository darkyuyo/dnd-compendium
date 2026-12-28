"""Turn the table rows of srd_items.parse() into "• a — b" lines for RichText."""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../mm"))
from srd_parse import join, clean  # noqa: E402


def flatten(body):
    out, i = [], 0
    while i < len(body):
        if isinstance(body[i], str):
            out.append(body[i].strip()); i += 1
            continue
        heads = body[i][2]
        rows = []
        while i < len(body) and not isinstance(body[i], str) and body[i][2] == heads:
            rows.append(body[i]); i += 1
        out += table(rows, heads)
    return [p.replace("\u00ad", "") for p in out if p]


def table(rows, heads):
    heads = heads or [("", x) for _, x in rows[0][1]]
    n = len(heads)
    # "1d8 | Creature | 1d8 | Creature" is one table printed side by side
    half = n // 2 if n % 2 == 0 and n >= 4 and heads[0][0] == heads[n // 2][0] else n
    groups = [[] for _ in range(n // half)]
    for _, cells, _, gap in rows:
        cols = {}
        for t, x in cells:
            c = min(range(n), key=lambda k: abs(heads[k][1] - x))
            cols[c] = join(cols[c], t) if c in cols else t
        for g in range(len(groups)):
            part = [cols.get(g * half + k, "") for k in range(half)]
            if not any(part):
                continue
            if gap < 14 and groups[g] :
                groups[g][-1] = [join(a, b) if a and b else a or b for a, b in zip(groups[g][-1], part)]
            else:
                groups[g].append(part)
    out = []
    for g in groups:
        for r in g:
            if half <= 2:
                out.append("• " + " — ".join(c for c in r if c))
            else:
                rest = [f"{heads[k][0]}: {r[k]}" if heads[k][0] else r[k] for k in range(1, half) if r[k]]
                out.append(f"• {r[0]} — " + "; ".join(rest))
    return [clean(x) for x in out]
