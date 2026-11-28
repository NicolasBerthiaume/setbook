from PIL import Image, ImageOps, ImageFilter, ImageDraw, ImageEnhance
import sys
src = ImageOps.exif_transpose(Image.open(sys.argv[1])).convert('RGB')
W,H = src.size
s = W/600
cx, cy = 288*s, 278*s          # crop center (face sits above it)
half = 112*s                   # half-size of visible crop

def darken_bg(img, ccx, ccy, rx, ry):
    # Darken + desaturate everything outside a soft ellipse around the person.
    w,h = img.size
    mask = Image.new('L', (w,h), 0)
    d = ImageDraw.Draw(mask)
    d.ellipse([ccx-rx, ccy-ry, ccx+rx, ccy+ry], fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(w*0.035))
    dark = ImageEnhance.Brightness(ImageEnhance.Color(img).enhance(0.45)).enhance(0.42)
    return Image.composite(img, dark, mask)

def crop(halfsize, out):
    box = (int(cx-halfsize), int(cy-halfsize), int(cx+halfsize), int(cy+halfsize))
    im = src.crop(box)
    w = im.size[0]
    # person ellipse relative to crop: head+torso, a bit below center
    k = w/(2*halfsize)
    im = darken_bg(im, w/2, w/2 + 0.05*half*k, 0.74*half*k, 0.98*half*k)
    im = ImageEnhance.Contrast(im).enhance(1.06)
    return im.resize((out,out), Image.LANCZOS)

icon = crop(half, 1024)
icon.save('icon/icon.png')
# Adaptive foreground: launcher shows roughly the middle 72/108; make that middle equal the icon crop.
fg = crop(half*108/72, 1024)
fg.save('icon/android-icon-foreground.png')
Image.new('RGB', (1024,1024), (14,16,19)).save('icon/android-icon-background.png')
# Monochrome (themed icons): alpha from brightness of the person, faded out at the edges.
g = ImageOps.grayscale(fg)
g = ImageOps.autocontrast(g, cutoff=2)
edge = Image.new('L', (1024,1024), 0)
ImageDraw.Draw(edge).ellipse([512-330,512-330,512+330,512+330], fill=255)
edge = edge.filter(ImageFilter.GaussianBlur(40))
from PIL import ImageChops
alpha = ImageChops.multiply(g, edge)
mono = Image.new('RGBA', (1024,1024), (255,255,255,0)); mono.putalpha(alpha)
mono.save('icon/android-icon-monochrome.png')
# Splash + favicon: round version on transparent.
def rounded(im, size):
    im = im.resize((size,size), Image.LANCZOS).convert('RGBA')
    m = Image.new('L', (size*4,size*4), 0); ImageDraw.Draw(m).ellipse([0,0,size*4-1,size*4-1], fill=255)
    im.putalpha(m.resize((size,size), Image.LANCZOS)); return im
rounded(icon, 512).save('icon/splash-icon.png')
rounded(icon, 48).save('icon/favicon.png')
# Preview: how launchers mask it (circle, squircle-ish rounded square), at small sizes.
prev = Image.new('RGB', (900, 330), (40,44,52))
x = 20
for shape in ['circle','rounded','square']:
    vis = fg.crop((int(1024*18/108),)*2 + (int(1024*90/108),)*2).resize((260,260), Image.LANCZOS).convert('RGBA')
    m = Image.new('L', (260,260), 0); d = ImageDraw.Draw(m)
    if shape=='circle': d.ellipse([0,0,259,259], fill=255)
    elif shape=='rounded': d.rounded_rectangle([0,0,259,259], 70, fill=255)
    else: d.rounded_rectangle([0,0,259,259], 20, fill=255)
    vis.putalpha(m); prev.paste(vis, (x,20), vis); x += 290
prev.save('icon/preview.png')
