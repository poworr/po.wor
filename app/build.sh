#!/bin/sh
# build.sh: makes po.wor.app and puts it in Applications.
#   sh app/build.sh
# Run it again only if you change setup.py or the icon. Changes to powor.py need no rebuild:
# the app runs powor.py from this folder, so just quit and reopen the app.

set -e                       # stop at the first error
cd "$(dirname "$0")"         # work inside app/, wherever you run this from

# 1. The icon: po.wor.icon (a Liquid Glass icon, like Icon Composer makes) with the white P
#    from icon.py. Xcode's actool turns it into Assets.car (the glass icon) and po.wor.icns
#    (a plain picture of it, for older places that can't draw glass).
python3 icon.py > /dev/null
rm -rf build/icon && mkdir -p build/icon
xcrun actool po.wor.icon --compile build/icon --app-icon po.wor --platform macosx \
  --minimum-deployment-target 11.0 --target-device mac \
  --output-partial-info-plist build/icon/partial.plist > /dev/null

# 2. The app (py2app makes dist/po.wor.app)
rm -rf dist
python3 setup.py py2app > build/py2app.log 2>&1 || { echo "py2app failed, see app/build/py2app.log"; exit 1; }

# 3. Into Applications (replacing an older one)
rm -rf "/Applications/po.wor.app"
cp -R "dist/po.wor.app" /Applications/
echo "done: /Applications/po.wor.app"
