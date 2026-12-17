#!/bin/bash
# Builds the app and runs every automated check. Exit code != 0 on any failure.
set -eo pipefail
cd "$(dirname "$0")"
node ../build.mjs > /dev/null
mkdir -p out
node t_dyn.js | tail -1
node t_dxf.js > /dev/null && python3 -I dxfcheck.py out/plain.dxf | tail -1 && python3 -I dxfcheck.py out/frame.dxf | tail -1
node t_regress.js | tail -1
node t_theme.js | tail -1
node t_shell.js | tail -1
node t_holes.js | tail -1
node t_bolts.js | tail -1
node t_keyboard.js | tail -1
node t_keyeditor.js | tail -1
node t_recovery.js | tail -1
node t_hatchcheck.js | tail -1
node t_print_range.js | tail -1
node t_dialog_reopen.js | tail -1
node t_desktop_dxf.js | tail -1
node t_nest.js | tail -1
node t_nest_ui.js | tail -1
node t_svg.js | tail -1
node t_svg2.js | tail -1
node t_firstrun.js | tail -1
node t_migrate.js | tail -1
node t_uiscale_desktop.js | tail -1
node t_zoomemu.js | tail -1
node t_main_mock.js | tail -1
echo "ALL PASS"
