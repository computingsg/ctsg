#!/bin/sh
# Stamps index.html with a version of the scripts and styles, so that browsers never mix old and new files.
# Usage: sh tools/stamp.sh   (run it before every push that changes a .js or .css file)
cd "$(dirname "$0")/.." || exit 1
v=$(cat content.js play.js ai.js think.js labs.js practice.js checks.js missions.js packs.js code.js code-worker.js app.js style.css | sha256sum | cut -c1-8)
sed -i.bak -E "s#(src|href)=\"((content|play|ai|think|labs|practice|checks|missions|packs|code|app)\.js|style\.css)(\?v=[0-9a-z]+)?\"#\1=\"\2?v=$v\"#" index.html && rm index.html.bak
