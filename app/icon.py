# icon.py: makes the app icon: the po.wor P, big and black, on a white rounded square.
#   python3 app/icon.py   (build.sh runs it)
# The logo alone is a black P on nothing (see-through), and macOS puts such icons on a dark tile,
# so the P was hard to see. This gives it its own white tile.

from pathlib import Path
from AppKit import (NSImage, NSBitmapImageRep, NSGraphicsContext, NSColor, NSBezierPath,
                    NSMakeRect, NSPNGFileType, NSCompositingOperationSourceOver)

HERE = Path(__file__).resolve().parent
LOGO = HERE.parent / "images" / "logo.png"
OUT = HERE / "build" / "icon-1024.png"

SIZE = 1024     # macOS wants a 1024 x 1024 picture
TILE = 824      # the rounded square inside it (the same size as other Mac app icons)
ROUND = 185     # how round its corners are
P = 600         # how big the P is drawn

# A blank 1024 x 1024 picture to draw on
canvas = NSBitmapImageRep.alloc().initWithBitmapDataPlanes_pixelsWide_pixelsHigh_bitsPerSample_samplesPerPixel_hasAlpha_isPlanar_colorSpaceName_bytesPerRow_bitsPerPixel_(
    None, SIZE, SIZE, 8, 4, True, False, "NSCalibratedRGBColorSpace", 0, 0)
NSGraphicsContext.setCurrentContext_(NSGraphicsContext.graphicsContextWithBitmapImageRep_(canvas))

# 1. The white rounded square in the middle
edge = (SIZE - TILE) / 2
NSColor.whiteColor().setFill()
NSBezierPath.bezierPathWithRoundedRect_xRadius_yRadius_(NSMakeRect(edge, edge, TILE, TILE), ROUND, ROUND).fill()

# 2. The logo's P on top of it, in the middle
logo = NSImage.alloc().initWithContentsOfFile_(str(LOGO))
middle = (SIZE - P) / 2
logo.drawInRect_fromRect_operation_fraction_(NSMakeRect(middle, middle, P, P), NSMakeRect(0, 0, 0, 0),
                                             NSCompositingOperationSourceOver, 1.0)

# 3. Save it as a PNG
NSGraphicsContext.currentContext().flushGraphics()
OUT.parent.mkdir(exist_ok=True)
canvas.representationUsingType_properties_(NSPNGFileType, {}).writeToFile_atomically_(str(OUT), True)
print("made", OUT)
