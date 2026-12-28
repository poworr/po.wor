# icon.py: draws the notebook's icon, an open book with a pen on it.
#   python3 app/icon.py   (build.sh runs it)
#
# The Mac icon is app/po.wor.icon: a macOS 26 "Liquid Glass" icon, the kind Icon Composer makes.
# It is two white pictures on a glass background, the pen floating above the book, and macOS draws
# them to match your icon style (System Settings > Appearance: default, dark, clear or tinted).
# You can open app/po.wor.icon in Icon Composer to change it.
#
# This file draws those two pictures and the black one for the browser tab and the phone's home screen.

from pathlib import Path
from AppKit import (NSAffineTransform, NSBezierPath, NSBitmapImageRep, NSColor, NSCompositingOperationClear,
                    NSCompositingOperationSourceOver, NSGraphicsContext, NSMakePoint, NSMakeRect,
                    NSRoundLineJoinStyle, NSPNGFileType)

HERE = Path(__file__).resolve().parent


def shape(start, *steps):
    """A closed outline: a step is a point (straight line) or (end, control1, control2)."""
    path = NSBezierPath.bezierPath()
    path.moveToPoint_(NSMakePoint(*start))
    for step in steps:
        if isinstance(step[0], tuple):
            end, one, two = step
            path.curveToPoint_controlPoint1_controlPoint2_(NSMakePoint(*end), NSMakePoint(*one), NSMakePoint(*two))
        else:
            path.lineToPoint_(NSMakePoint(*step))
    path.closePath()
    path.setLineJoinStyle_(NSRoundLineJoinStyle)
    return path


def solid(path, soft):
    path.setLineWidth_(soft)   # the stroke rounds the corners
    path.fill()
    path.stroke()


def book():
    for side in (lambda x: x, lambda x: 1024 - x):   # the left page, then its mirror
        at = lambda x, y: (side(x) - 40, y)           # y goes up; a little left, to leave the pen room
        solid(shape(at(192, 720), (at(468, 690), at(280, 765), at(390, 755)), at(468, 270),
                    (at(192, 300), at(390, 335), at(280, 345))), 40)


def pen():
    """Drawn lying flat with the tip at 0,0: nib, barrel, cap."""
    return (shape((0, 0), (118, 60), (118, -60)),
            shape((150, 64), (470, 64), (470, -64), (150, -64)),
            shape((500, 64), (556, 64), ((556, -64), (624, 64), (624, -64)), (500, -64)))


def draw(out, size, ink, parts, paper=None):
    canvas = NSBitmapImageRep.alloc().initWithBitmapDataPlanes_pixelsWide_pixelsHigh_bitsPerSample_samplesPerPixel_hasAlpha_isPlanar_colorSpaceName_bytesPerRow_bitsPerPixel_(
        None, size, size, 8, 4, True, False, "NSCalibratedRGBColorSpace", 0, 0)
    context = NSGraphicsContext.graphicsContextWithBitmapImageRep_(canvas)
    NSGraphicsContext.setCurrentContext_(context)

    zoom = NSAffineTransform.transform()   # drawn as if the picture were 1024 wide
    zoom.scaleBy_(size / 1024)
    zoom.concat()
    if paper:
        paper.set()
        NSBezierPath.fillRect_(NSMakeRect(0, 0, 1024, 1024))
    ink.set()
    if "book" in parts:
        book()

    tilt = NSAffineTransform.transform()   # the pen's tip rests on the right page
    tilt.translateXBy_yBy_(556, 300)
    tilt.rotateByDegrees_(48)
    tilt.concat()
    if "book" in parts:   # a gap round the pen, so the two stay apart when small
        if paper:
            paper.set()
        else:
            context.setCompositingOperation_(NSCompositingOperationClear)
        for path in pen():
            solid(path, 68)
        context.setCompositingOperation_(NSCompositingOperationSourceOver)
        ink.set()
    if "pen" in parts:
        for path in pen():
            solid(path, 12)

    context.flushGraphics()
    out.parent.mkdir(parents=True, exist_ok=True)
    canvas.representationUsingType_properties_(NSPNGFileType, {}).writeToFile_atomically_(str(out), True)
    print("made", out)


assets = HERE / "po.wor.icon" / "Assets"
white = NSColor.colorWithCalibratedWhite_alpha_(1, 1)
draw(assets / "book.png", 1024, white, ("book",))
draw(assets / "pen.png", 1024, white, ("pen",))
draw(HERE.parent / "images" / "notebook-icon-180.png", 180, NSColor.colorWithCalibratedWhite_alpha_(0.07, 1),
     ("book", "pen"), NSColor.colorWithCalibratedWhite_alpha_(0.96, 1))
