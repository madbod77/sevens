"""The sleeper: mirrored so that the window light falls from the right side, with the true madbod.77 mark on the chest."""
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
im = Image.open('media/v3/_flip.png').convert('RGBA'); a = np.array(im).astype(float); x0, y0, x1, y1 = 1566, 142, 1632, 190
b = a[y0:y1, x0:x1, :3]; h, w = b.shape[:2]; u = np.linspace(0, 1, w)[None, :, None]; v = np.linspace(0, 1, h)[:, None, None]
L, R, T, B = b[:, :3].mean(1, keepdims=True), b[:, -3:].mean(1, keepdims=True), b[:3].mean(0, keepdims=True), b[-3:].mean(0, keepdims=True); f = ((L*(1-u) + R*u) + (T*(1-v) + B*v)) / 2
rng = np.random.default_rng(3); n = np.array(Image.fromarray((rng.random((h, w))*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.7)), float); n = (n - n.mean())/n.std()*2.2; e = np.minimum(np.minimum(u, 1-u)*w, np.minimum(v, 1-v)*h)/9; e = np.clip(e, 0, 1); e = e*e*(3-2*e); a[y0:y1, x0:x1, :3] = a[y0:y1, x0:x1, :3]*(1-e) + (f + n[..., None])*e
im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA'); k = 8; cx, cy, s = 1599, 166, .47; up = np.array([.985, -.17]); rt = np.array([.16, .72])
m = Image.new('L', (120*k, 90*k)); d = ImageDraw.Draw(m)
for p in ([[17,23],[98.6,23],[100.9,26.8],[61.5,101],[51.2,101],[88.2,31.2],[17,31.2]], [[17,37.8],[77,37.8],[43.5,101],[33.3,101],[62.4,46],[17,46]]): q = np.array(p); d.polygon([tuple(((60, 45) + ((x-59)*rt - (y-62)*up)*s)*k) for x, y in q], fill=255)
m = np.array(m.filter(ImageFilter.GaussianBlur(k*.55)).resize((120, 90), Image.LANCZOS), float)[..., None]/255*.92; a = np.array(im).astype(float); r = a[cy-45:cy+45, cx-60:cx+60, :3]; r[:] = r*(1-m) + np.array([196, 199, 206])*m
im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA'); im.save('media/v3/_sleeper.png'); im.save('site/assets/villa/sleeper.webp', quality=88, method=6, alpha_quality=90); im.resize((1082, 356), Image.LANCZOS).save('site/assets/villa/sleeper-m.webp', quality=86, method=6); print(im.size)
