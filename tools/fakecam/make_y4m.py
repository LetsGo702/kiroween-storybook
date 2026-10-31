"""Build a fake-webcam clip (Y4M) of a hand for headless gesture tests.
usage: python tools/fakecam/make_y4m.py out.y4m
Timeline (30 fps, 640x480): open hand, pinch+swipe left, open, pinch+pull up, open."""
import sys, numpy as np
from PIL import Image
from pathlib import Path
SRC = Path(__file__).parent / 'src'
W, H, FPS = 640, 480, 30
openh = Image.open(SRC / 'pointing_up.jpg').convert('RGB')
pinch = Image.open(SRC / 'fist.jpg').convert('RGB')
def bg_of(im):
    a = np.asarray(im)
    return tuple(int(v) for v in a[:20, :20].reshape(-1, 3).mean(0))
def frame(im, cx, cy, scale=0.9):
    can = Image.new('RGB', (W, H), bg_of(im))
    h = int(H * scale); w = int(im.width * h / im.height)
    can.paste(im.resize((w, h)), (int(cx * W - w / 2), int(cy * H - h / 2)))
    return can
def seg(n, im, x0, y0, x1, y1, s0=0.9, s1=None):
    s1 = s0 if s1 is None else s1
    f = lambda k: k / max(1, n - 1)
    return [frame(im, x0 + (x1 - x0) * f(k), y0 + (y1 - y0) * f(k), s0 + (s1 - s0) * f(k)) for k in range(n)]
import os
frames = []
if os.environ.get('CLIP') == 'practice':
    # everything the hands practice asks for, in order, looping
    frames += seg(45, openh, .3, .55, .3, .55, .9)          # an open hand appears
    frames += seg(12, pinch, .3, .55, .3, .55, .9)          # pinch (popup side) ...
    frames += seg(36, pinch, .3, .55, .3, .55, .9, .6)      # ... and pull back
    frames += seg(14, pinch, .3, .55, .3, .55, .6)
    frames += seg(25, openh, .3, .55, .3, .55, .9)
    frames += seg(14, pinch, .35, .5, .35, .5, .9)          # pinch a character ...
    frames += seg(40, pinch, .35, .5, .14, .74, .9)         # ... carry it down to the right (mirrored) ...
    frames += seg(25, openh, .14, .74, .14, .74, .9)        # ... and let go
    frames += seg(12, pinch, .7, .55, .7, .55, .9)          # pinch the page side ...
    frames += seg(18, pinch, .7, .55, .98, .55, .9)         # ... and sweep (screen-left)
    frames += seg(30, openh, .6, .55, .6, .55, .9)
elif os.environ.get('CLIP') == 'swipe':
    # open-hand swipes (no pinch). camera-right == screen-left. Expected: exactly one forward, one back.
    blank = Image.new('RGB', (W, H), bg_of(openh))
    frames += [blank] * 30                                   # nobody there
    frames += seg(8, openh, 1.15, .55, .5, .55)              # a hand comes in fast from the side: must NOT turn
    frames += seg(30, openh, .5, .55, .5, .55)
    frames += seg(60, openh, .5, .55, .2, .55)               # slow drift: must NOT turn
    frames += seg(20, openh, .2, .55, .2, .55)
    frames += seg(9, openh, .2, .55, .8, .55)                # fast sweep, screen right-to-left: NEXT page
    frames += seg(50, openh, .8, .55, .8, .55)
    frames += seg(9, openh, .8, .55, .2, .55)                # fast sweep, screen left-to-right: PREVIOUS page
    frames += seg(50, openh, .2, .55, .2, .55)
    frames += [blank] * 30
elif os.environ.get('CLIP') == 'depth':
    # camera x 0.3 == screen right (mirrored) == the pop-up side; the hand shrinks = pulled back
    frames += seg(40, openh, .3, .55, .3, .55, .9)
    frames += seg(12, pinch, .3, .55, .3, .55, .9)
    frames += seg(36, pinch, .3, .55, .3, .55, .9, .6)    # pull back
    frames += seg(20, pinch, .3, .55, .3, .55, .6)        # hold
    frames += seg(20, pinch, .3, .55, .3, .55, .6, .8)    # push forward a bit (lowers)
    frames += seg(30, openh, .3, .55, .3, .55, .9)        # release
    frames += seg(12, pinch, .75, .55, .75, .55, .9)      # pinch on the page side (screen left)
    frames += seg(18, pinch, .7, .55, .98, .55, .9)       # camera-right == screen-left sweep -> next page
    frames += seg(40, openh, .6, .55, .6, .55, .9)
else:
    frames += seg(45, openh, .5, .55, .5, .55)
    frames += seg(12, pinch, .5, .55, .5, .55)
    frames += seg(18, pinch, .5, .55, .8, .55)
    frames += seg(30, openh, .8, .55, .5, .55)
    frames += seg(12, pinch, .5, .62, .5, .62)
    frames += seg(24, pinch, .5, .62, .5, .32)
    frames += seg(20, pinch, .5, .32, .5, .32)
    frames += seg(40, openh, .5, .55, .5, .55)
out = open(sys.argv[1], 'wb')
out.write(f'YUV4MPEG2 W{W} H{H} F{FPS}:1 Ip A1:1 C420jpeg\n'.encode())
for im in frames:
    ycc = np.asarray(im.convert('YCbCr'))
    y = ycc[:, :, 0]
    cb = ycc[::2, ::2, 1]; cr = ycc[::2, ::2, 2]
    out.write(b'FRAME\n'); out.write(y.tobytes()); out.write(cb.tobytes()); out.write(cr.tobytes())
out.close()
print(len(frames), 'frames')
