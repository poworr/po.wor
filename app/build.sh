#!/bin/sh
# build.sh: makes Notebook.app and puts it in Applications.
#   sh app/build.sh
# Run it again only if you change setup.py or the icon. Changes to powor.py need no rebuild:
# the app runs powor.py from this folder, so just quit and reopen the app.

set -e                       # stop at the first error
cd "$(dirname "$0")"         # work inside app/, wherever you run this from
PATH="/Library/Frameworks/Python.framework/Versions/3.14/bin:$PATH"   # the Python that has the Mac parts (py2app, pywebview)

# 1. The icon: po.wor.icon (a Liquid Glass icon, like Icon Composer makes) with the white book
#    from icon.py. Xcode's actool turns it into Assets.car (the glass icon) and po.wor.icns
#    (a plain picture of it, for older places that can't draw glass).
#    Full paths: actool keeps running for a while and remembers the folder of its first use.
python3 icon.py > /dev/null
rm -rf build/icon && mkdir -p build/icon
xcrun actool "$PWD/po.wor.icon" --compile "$PWD/build/icon" --app-icon po.wor --platform macosx \
  --minimum-deployment-target 11.0 --target-device mac \
  --output-partial-info-plist "$PWD/build/icon/partial.plist" > /dev/null

# 2. The app (py2app makes dist/Notebook.app)
rm -rf dist
python3 setup.py py2app > build/py2app.log 2>&1 || { echo "py2app failed, see app/build/py2app.log"; exit 1; }

# 3. Into Applications (replacing an older one; the app from before the rename is moved aside, not deleted)
if [ -e "/Applications/po.wor.app" ]; then
  mkdir -p "$HOME/.claude/old-apps"
  mv "/Applications/po.wor.app" "$HOME/.claude/old-apps/po.wor-$(date +%Y%m%d-%H%M%S).app"
fi
rm -rf "/Applications/Notebook.app"
cp -R "dist/Notebook.app" /Applications/
echo "done: /Applications/Notebook.app"
