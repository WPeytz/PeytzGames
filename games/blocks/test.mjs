import { build } from 'esbuild'
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { renderToStaticMarkup } from 'react-dom/server'
import { createElement } from 'react'

const require = createRequire(import.meta.url)
const options = { bundle: true, write: false, platform: 'node', format: 'cjs',
  external: ['react'], jsx: 'automatic' }
const source = await build({ ...options, stdin: { resolveDir: process.cwd(), contents: `
  export { Board } from './src/components/Board'
  export { Engine } from './src/game/engine'
  export { loadSettings } from './src/game/storage'
  export { useGame } from './src/hooks/useGame'
` } })
const states = []
const effects = []
const hooks = {
  useMemo: require("react").useMemo,
  useRef: current => ({current}),
  useCallback: fn => fn,
  useState(initial) {
    const i = states.length
    states.push(typeof initial === 'function' ? initial() : initial)
    return [states[i], next => {
      states[i] = typeof next === 'function' ? next(states[i]) : next
    }]
  },
  useEffect: fn => effects.push(fn)
}
const mod = {}
new Function('module', 'require', source.outputFiles[0].text)(mod, id => id === 'react' ? hooks : require(id))
const { Engine, Board, useGame, loadSettings } = mod.exports
const engine = new Engine()
engine.start()
for (const type of 'IJLOSTZ') {
  const state = engine.getState()
  state.active = { ...state.active, type }
  const html = renderToStaticMarkup(createElement(Board, {state, showGhost: true}))
  assert.equal(html.match(/class="cell /g).length, 220)
  assert.doesNotMatch(html, /class="cell spawn/)
  assert.equal(html.match(/ active"/g).length, 4)
  assert.equal(html.match(/ ghost"/g).length, 4)
}
console.log('All seven spawn shapes and ghost placements render')
globalThis.localStorage = {getItem: () => '{"softDrop":0,"arr":-1}', setItem() {}}
assert.equal(loadSettings().softDrop, 25)
assert.equal(loadSettings().arr, 30)
globalThis.window = new EventTarget()
globalThis.document = new EventTarget()
globalThis.HTMLButtonElement = class {}
let frame
globalThis.requestAnimationFrame = fn => { frame = fn; return 1 }
globalThis.cancelAnimationFrame = () => {}
const game = useGame()
const cleanup = effects.map(fn => fn())
const current = () => states[1]
const key = (key, type = 'keydown') => window.dispatchEvent(Object.assign(new Event(type), {key}))
key('Enter')
const x = current().active.x
key('ArrowLeft')
assert.equal(current().active.x, x - 1)
key('ArrowRight')
assert.equal(current().active.x, x)
key('ArrowRight','keyup')
assert.equal(current().active.x, x - 1)
key('ArrowDown')
window.dispatchEvent(new Event('blur'))
assert.equal(current().phase, 'paused')
document.hidden = true
document.dispatchEvent(new Event('visibilitychange'))
assert.equal(current().phase, 'paused')
document.hidden = false
key('p')
const before = current().active
const now = performance.now()
for (let i=1;i<=4;i++) frame(now + i * 70)
assert.deepEqual(current().active, before)
console.log('Overlapping keys, blur, resume and input reset pass')
game.press('ArrowDown', '1')
game.release('1')
assert.equal(current().active.y, before.y + 1)
key('c')
const next = current().active
key('c')
assert.equal(current().active, next)
key(' ')
assert.equal(current().canHold,true)
for (let i=0;i<30 && current().phase==='playing';i++) key(' ')
assert.equal(current().phase,'over')
assert.equal(current().score,current().highScore)
key('Enter')
assert.equal(current().score,0)
assert.equal(current().phase,'playing')
assert.ok(current().highScore>0)
cleanup.forEach(fn=>fn?.())
console.log('Single-step drop, hold limit, game over, high score and replay pass')

// A square fills the top row. The next square must spawn above it, still playable.
function crowded() {
  const game = new Engine()
  game.start()
  game.grid[2][4] = 'T'
  game.queue[0] = 'O'
  game.placeNewPiece('O')
  game.hardDrop()
  assert.equal(game.getState().grid[0][4], 'O')
  assert.equal(game.getState().phase, 'playing')
  assert.equal(game.getState().active.y, -2)
  return game
}
const escape = crowded()
const preview = renderToStaticMarkup(createElement(Board, {state: escape.getState(), showGhost: false}))
assert.equal(preview.match(/<span/g).length, 4)
escape.tick(1000)
escape.move(-1)
escape.move(-1)
escape.hardDrop()
assert.equal(escape.getState().phase, 'playing')
assert.equal(escape.getState().grid.at(-1)[2], 'O')

const timeout = crowded()
let endings = 0
timeout.onGameOver = () => endings++
timeout.tick(1499)
assert.equal(timeout.getState().phase, 'playing')
timeout.tick(1)
timeout.tick(1600)
assert.equal(timeout.getState().phase, 'over')
assert.equal(endings, 1)

const partial = new Engine()
partial.start()
partial.grid[1][4] = 'T'
partial.placeNewPiece('O')
assert.equal(partial.getState().active.y, -1)
partial.hardDrop()
assert.equal(partial.getState().phase, 'over')
assert.equal(partial.getState().grid[0][4], null)

// A horizontal I at anchor -1 has all four cells in row zero.
const line = new Engine()
line.start()
line.grid[1][4] = 'T'
line.placeNewPiece('I')
assert.equal(line.getState().active.y, -1)
line.hardDrop()
assert.equal(line.getState().phase, 'playing')
assert.equal(line.getState().grid[0][4], 'I')
line.holdPiece()
assert.equal(line.getState().phase, 'playing')
assert.equal(line.getState().canHold, false)
console.log('Top row, overflow preview, escape, lock delay, partial lock and hold pass')
