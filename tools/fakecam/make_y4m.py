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
def seg(n, im, x0, y0, x1, y1):
    return [frame(im, x0 + (x1 - x0) * k / max(1, n - 1), y0 + (y1 - y0) * k / max(1, n - 1)) for k in range(n)]
frames = []
frames += seg(45, openh, .5, .55, .5, .55)
frames += seg(12, pinch, .5, .55, .5, .55)       # pinch, hold
frames += seg(18, pinch, .5, .55, .8, .55)       # camera-space move right == mirrored screen move LEFT -> forward
frames += seg(30, openh, .8, .55, .5, .55)
frames += seg(12, pinch, .5, .62, .5, .62)
frames += seg(24, pinch, .5, .62, .5, .32)       # pull up
frames += seg(20, pinch, .5, .32, .5, .32)       # hold the pop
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
