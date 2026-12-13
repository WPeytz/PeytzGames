# Blocks web build

Adapted from the web source at WPeytz/blocks commit c38063d1850da9a9ed2fc475de0cb039fb816536. This directory is independent of the desktop app. PeytzGames serves the static output in public/games/blocks.

Run npm install, npm test and npm run build from this directory. The build writes the HTML and hashed assets into public/games/blocks. Keep older bundles until cached pages have expired.

Keyboard and touch share the same game engine. All 22 rows share the same background, including the spawn area. The underlying collision grid, drop distances and scoring rules are unchanged. Blur and tab hiding pause the game. Resume explicitly with the button, Enter, P or Escape.

The test harness uses React server rendering and simulates inputs and animation frames. For browser checks, play at /play/blocks, test overlapping arrows, hold a direction while switching tabs, resume and confirm no movement, then try simultaneous move and rotate touches in portrait mode. Check that the host receives one blocks:gameover message at the end of a run.
