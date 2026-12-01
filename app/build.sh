#!/bin/sh
# build.sh: makes po.wor.app and puts it in Applications.
#   sh app/build.sh
# Run it again only if you change setup.py or the icon. Changes to powor.py need no rebuild:
# the app runs powor.py from this folder, so just quit and reopen the app.

set -e                       # stop at the first error
cd "$(dirname "$0")"         # work inside app/, wherever you run this from

# 1. The icon: the P on a white tile (icon.py draws it), in the sizes macOS wants, packed into one .icns file
mkdir -p build/po.wor.iconset
python3 icon.py > /dev/null
for size in 16 32 128 256 512; do
  sips -z $size $size build/icon-1024.png --out build/po.wor.iconset/icon_${size}x${size}.png > /dev/null
  double=$((size * 2))
  sips -z $double $double build/icon-1024.png --out build/po.wor.iconset/icon_${size}x${size}@2x.png > /dev/null
done
iconutil -c icns build/po.wor.iconset -o build/po.wor.icns

# 2. The app (py2app makes dist/po.wor.app)
rm -rf dist
python3 setup.py py2app > build/py2app.log 2>&1 || { echo "py2app failed, see app/build/py2app.log"; exit 1; }

# 3. Into Applications (replacing an older one)
rm -rf "/Applications/po.wor.app"
cp -R "dist/po.wor.app" /Applications/
echo "done: /Applications/po.wor.app"
