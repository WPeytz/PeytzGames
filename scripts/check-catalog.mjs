// Run after the Astro build. Update this list when intentionally changing the lineup.
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'

const home = readFileSync('dist/index.html', 'utf8')
const grid = home.split('id="games"')[1].split('</section>')[0]
const links = [...grid.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].map(m => m[1])
assert.deepEqual(links, [
  '/play/blocks', '/play/chess-lab',
  '/play/blackjack', '/play/worldforge', '/poker/', '/play/quickmind', '/play/labyrinth-escape',
  '/play/worldeater', '/play/gravityflipper', '/games/liferunner/',
  '/play/lastnamelegacy', '/play/liftoffjump',
])
for (const path of links) assert.ok(existsSync('dist' + path + '/index.html'), path)
for (const [, image] of grid.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g)) {
  assert.ok(existsSync('dist' + image), image)
}
for (const slug of ['buildthefuture', 'peytzpvp', 'eloquiz', 'arena-of-ash']) {
  assert.ok(!existsSync('dist/play/' + slug + '/index.html'), slug)
}
for (const slug of ['worldforge', 'quickmind', 'blocks', 'blackjack']) {
  const page = readFileSync('dist/play/' + slug + '/index.html', 'utf8')
  assert.ok(page.includes('/games/' + slug + '/'), slug)
  const base = 'dist/games/' + slug + '/'
  const html = readFileSync(base + 'index.html', 'utf8')
  for (const [, asset] of html.matchAll(/(?:src|href)="([./][^"]+)"/g)) {
    assert.ok(existsSync((asset.startsWith('/') ? 'dist' : base) + asset), asset)
  }
}
console.log('Catalog verified: 12 games, hidden routes excluded, game links and assets present.')
