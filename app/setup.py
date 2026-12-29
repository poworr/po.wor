# setup.py: tells py2app how to make Notebook.app (build.sh runs it).
from setuptools import setup

setup(
    name="Notebook",                   # the app's name in the Dock and in Applications
    app=["powor.py"],                  # the Python file the app runs
    options={
        "py2app": {
            "alias": True,             # the app runs powor.py from this folder: edit it, reopen the app
            "iconfile": "build/icon/po.wor.icns",    # the plain picture (build.sh makes it)
            "resources": ["build/icon/Assets.car"],  # the glass icon
            "plist": {
                "CFBundleIdentifier": "io.github.poworr.powor",
                "CFBundleDisplayName": "Notebook",
                "CFBundleIconName": "po.wor",          # use the glass icon in Assets.car
                "NSHumanReadableCopyright": "© 2026 po.wor",
                # what macOS shows when it asks you to allow them (app/apple.py)
                "NSCalendarsFullAccessUsageDescription": "Notebook keeps your events (○) and Apple Calendar the same.",
                "NSRemindersFullAccessUsageDescription": "Notebook keeps your tasks (•) and Apple Reminders the same.",
            },
        }
    },
)
