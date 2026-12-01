# icon.py: makes the white P for the app icon.
#   python3 app/icon.py   (build.sh runs it)
#
# The icon itself is app/po.wor.icon: a macOS 26 "Liquid Glass" icon, the kind Icon Composer makes.
# It is one white P on a glass background, and macOS draws it to match your icon style
# (System Settings > Appearance: default, dark, clear or tinted).
# You can open app/po.wor.icon in Icon Composer to change it.
#
# This file draws the P: the logo (images/logo.png, a black P) turned white, at 1024 x 1024.
# The logo is small (256 x 256), so it is blown up smoothly and its edges are made sharp again.

from pathlib import Path
from AppKit import (NSImage, NSBitmapImageRep, NSGraphicsContext, NSMakeRect,
                    NSCompositingOperationSourceOver, NSImageInterpolationHigh, NSPNGFileType)

HERE = Path(__file__).resolve().parent
LOGO = HERE.parent / "images" / "logo.png"
OUT = HERE / "po.wor.icon" / "Assets" / "P.png"

SIZE = 1024     # macOS wants a 1024 x 1024 picture
P = 1024        # how big the logo is drawn (its own picture has space around the P;
                # the size of the P in the icon is set in po.wor.icon/icon.json, "scale")

# A blank see-through 1024 x 1024 picture to draw on
canvas = NSBitmapImageRep.alloc().initWithBitmapDataPlanes_pixelsWide_pixelsHigh_bitsPerSample_samplesPerPixel_hasAlpha_isPlanar_colorSpaceName_bytesPerRow_bitsPerPixel_(
    None, SIZE, SIZE, 8, 4, True, False, "NSCalibratedRGBColorSpace", 0, 0)
context = NSGraphicsContext.graphicsContextWithBitmapImageRep_(canvas)
NSGraphicsContext.setCurrentContext_(context)
context.setImageInterpolation_(NSImageInterpolationHigh)   # blow it up smoothly

# 1. The logo, blown up
logo = NSImage.alloc().initWithContentsOfFile_(str(LOGO))
edge = (SIZE - P) / 2
logo.drawInRect_fromRect_operation_fraction_(NSMakeRect(edge, edge, P, P), NSMakeRect(0, 0, 0, 0),
                                             NSCompositingOperationSourceOver, 1.0)
context.flushGraphics()

# 2. Every pixel white, and the soft edge made sharp:
#    each pixel is 4 numbers (red, green, blue, see-through), 0 to 255.
#    The see-through number is pushed away from the middle, so a blurry edge becomes a clean one.
pixels = canvas.bitmapData()
for i in range(0, SIZE * SIZE * 4, 4):
    a = pixels[i + 3]
    a = max(0, min(255, (a - 128) * 2 + 128))   # sharper edge
    pixels[i:i + 4] = bytes((a, a, a, a))       # white (the colour is stored times the see-through)

# 3. Save it
OUT.parent.mkdir(parents=True, exist_ok=True)
canvas.representationUsingType_properties_(NSPNGFileType, {}).writeToFile_atomically_(str(OUT), True)
print("made", OUT)
