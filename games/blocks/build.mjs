import { build } from 'esbuild'
import { writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'

const dir = process.argv[2] || '../../public/games/blocks'
const result = await build({
  entryPoints: ['src/main.tsx'],
  outdir: join(dir, 'assets'),
  entryNames: 'blocks-[hash]',
  jsx: 'automatic',
  bundle: true,
  minify: true,
  metafile: true,
  format: 'esm',
  target: 'es2020',
})
const asset = ext => basename(Object.keys(result.metafile.outputs).find(file => file.endsWith(ext)))
await writeFile(join(dir, 'index.html'), `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="dark" />
    <title>Blocks</title>
    <script type="module" src="./assets/${asset('.js')}"></script>
    <link rel="stylesheet" href="./assets/${asset('.css')}">
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>
`)
