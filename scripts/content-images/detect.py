"""Find art regions on a scanned page: colourful/dark pixels outside OCR text blocks."""
import numpy as np, pymupdf

def regions(page, min_frac=0.05, tw=240):
    W, H = page.rect.width, page.rect.height
    z = tw / W
    pix = page.get_pixmap(matrix=pymupdf.Matrix(z, z), colorspace=pymupdf.csRGB)
    a = np.frombuffer(pix.samples, np.uint8).reshape(pix.height, pix.width, pix.n)[:, :, :3].astype(float) / 255
    mx, mn = a.max(2), a.min(2)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    art = ((sat > 0.35) & (mx < 0.95)) | (mx < 0.40)
    lum = a.mean(2)
    # mask text blocks
    for b in page.get_text("blocks"):
        x0, y0, x1, y1 = [int(v * z) for v in b[:4]]
        if b[6] == 0 and (x1 - x0) * (y1 - y0) < 0.5 * pix.width * pix.height:
            art[max(0, y0 - 2):y1 + 2, max(0, x0 - 2):x1 + 2] = False
    # margins (page edges, scan shadow)
    m = int(0.02 * pix.width); art[:, :m] = False; art[:, -m:] = False; art[-int(0.06*pix.height):, :] = False; art[:int(0.015*pix.height), :] = False
    c = 6
    gh, gw = pix.height // c, pix.width // c
    cellv = lum[:gh * c, :gw * c].reshape(gh, c, gw, c).transpose(0, 2, 1, 3).reshape(gh, gw, -1)
    g = (art[:gh * c, :gw * c].reshape(gh, c, gw, c).mean((1, 3)) > 0.3) & (cellv.std(2) > 0.05)
    # dilate once
    d = g.copy(); d[1:] |= g[:-1]; d[:-1] |= g[1:]; d[:, 1:] |= g[:, :-1]; d[:, :-1] |= g[:, 1:]
    lab = np.zeros(d.shape, int); n = 0; out = []
    for sy in range(gh):
        for sx in range(gw):
            if d[sy, sx] and not lab[sy, sx]:
                n += 1; st = [(sy, sx)]; lab[sy, sx] = n; cells = []
                while st:
                    y, x = st.pop(); cells.append((y, x))
                    for yy, xx in ((y+1,x),(y-1,x),(y,x+1),(y,x-1)):
                        if 0 <= yy < gh and 0 <= xx < gw and d[yy, xx] and not lab[yy, xx]:
                            lab[yy, xx] = n; st.append((yy, xx))
                ys = [p[0] for p in cells]; xs = [p[1] for p in cells]
                box = [min(xs)/gw, min(ys)/gh, (max(xs)+1)/gw, (max(ys)+1)/gh]
                area = (box[2]-box[0])*(box[3]-box[1])
                fill = len(cells) / max(1, (max(xs)-min(xs)+1)*(max(ys)-min(ys)+1))
                if area >= min_frac and fill > 0.3:
                    out.append((len(cells)/(gw*gh), [round(v, 3) for v in box]))
    out.sort(reverse=True)
    return out
