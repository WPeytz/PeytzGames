import { useCallback, useEffect, useRef, useState } from 'react'
import { Sfx } from '../game/audio'
import { DEFAULT_SETTINGS, Engine } from '../game/engine'
import {
  loadHighScore,
  loadHighScores,
  loadSettings,
  saveHighScore,
  saveHighScores,
  saveSettings,
} from '../game/storage'
import type { GameState, Settings } from '../game/types'

/** Horizontal auto-shift input state, driven inside the RAF loop for DAS/ARR. */
interface InputState {
  dir: -1 | 0 | 1 // currently held horizontal direction (last pressed wins)
  charged: boolean // DAS delay elapsed → ARR repeating
  dasTimer: number
  arrTimer: number
  soft: boolean // soft-drop key held
  softTimer: number
}

function newInput(): InputState {
  return { dir: 0, charged: false, dasTimer: 0, arrTimer: 0, soft: false, softTimer: 0 }
}

export function useGame() {
  const engineRef = useRef<Engine | null>(null)
  const settingsRef = useRef<Settings>(DEFAULT_SETTINGS)
  const inputRef = useRef(newInput())
  const held = useRef(new Map<string, string>())

  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS)
  const [state, setState] = useState<GameState>(() => {
    // Lazy-create the engine so the first render already has a valid snapshot.
    const hs = loadHighScore()
    const top = loadHighScores()
    const loaded = loadSettings()
    settingsRef.current = loaded
    const engine = new Engine(hs, top)
    wireAudio(engine, settingsRef)
    engineRef.current = engine
    return engine.getState()
  })

  // Apply persisted settings to React state once on mount.
  useEffect(() => {
    setSettings(settingsRef.current)
  }, [])

  const sync = useCallback(() => {
    const engine = engineRef.current
    if (engine) setState(engine.getState())
  }, [])

  const start = useCallback(() => {
    held.current.clear()
    inputRef.current = newInput()
    engineRef.current?.start()
    sync()
  }, [sync])

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    const next = { ...settingsRef.current, ...patch }
    settingsRef.current = next
    saveSettings(next)
    setSettings(next)
  }, [])

  const pause = useCallback(() => {
    held.current.clear()
    inputRef.current = newInput()
    engineRef.current!.togglePause()
    sync()
  }, [sync])

  // Keyboard and multi-touch share repeat timers. The last direction wins.
  const press = useCallback((key: string, id: string) => {
    const engine = engineRef.current!
    const { phase, canHold } = engine.getState()
    if (phase !== 'playing') return
    const input = inputRef.current
    switch (key) {
      case 'ArrowLeft':
      case 'ArrowRight':
        held.current.set(id, key)
        input.dir = key === 'ArrowLeft' ? -1 : 1
        input.charged = false
        input.dasTimer = input.arrTimer = 0
        engine.move(input.dir)
        if (settingsRef.current.sound) Sfx.move()
        break
      case 'ArrowDown':
        held.current.set(id, key)
        input.soft = true
        input.softTimer = 0
        engine.softDrop()
        break
      case 'ArrowUp':
      case 'x':
      case 'z':
        engine.rotate(key === 'z' ? -1 : 1)
        if (settingsRef.current.sound) Sfx.rotate()
        break
      case ' ':
        engine.hardDrop()
        break
      case 'c':
      case 'Shift':
        if (!canHold) return
        engine.holdPiece()
        if (settingsRef.current.sound) Sfx.hold()
        break
      default: return
    }
    sync()
  }, [sync])

  const release = useCallback((id: string) => {
    if (!held.current.delete(id)) return
    const input = inputRef.current
    const keys = [...held.current.values()]
    input.soft = keys.includes('ArrowDown')
    const last = keys.reverse().find(key => key !== 'ArrowDown')
    const dir = last === 'ArrowLeft' ? -1 : last === 'ArrowRight' ? 1 : 0
    if (dir !== input.dir) {
      input.dir = dir
      input.charged = false
      input.dasTimer = input.arrTimer = 0
      if (dir) {
        engineRef.current!.move(dir)
        sync()
      }
    }
  }, [sync])

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.target instanceof HTMLButtonElement && ['Enter', ' '].includes(e.key)) return
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault()
      if (e.repeat) return
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
      const phase = engineRef.current!.getState().phase
      if (key === 'r' || (key === 'Enter' && (phase === 'ready' || phase === 'over'))) start()
      else if (key === 'p' || key === 'Escape' || (key === 'Enter' && phase === 'paused')) pause()
      else press(key, e.code || key)
    }
    const up = (e: KeyboardEvent) => release(e.code || e.key)
    const blur = () => {
      if (engineRef.current!.getState().phase === 'playing') pause()
    }
    const visibility = () => { if (document.hidden) blur() }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [start, pause, press, release])

  useEffect(() => {
    if (!state.clearingRows.length) return
    const timer = setTimeout(() => {
      engineRef.current!.clearFlash()
      sync()
    }, 280)
    return () => clearTimeout(timer)
  }, [state.clearTick, state.clearingRows, sync])

  // --- requestAnimationFrame game loop --------------------------------------
  useEffect(() => {
    const engine = engineRef.current!
    let raf = 0
    let last = performance.now()

    const frame = (now: number) => {
      const dt = Math.min(now - last, 100) // clamp to avoid huge catch-up jumps
      last = now
      const input = inputRef.current
      const s = settingsRef.current

      if (engine.getState().phase === 'playing') {
        // DAS/ARR horizontal auto-shift.
        if (input.dir !== 0) {
          if (!input.charged) {
            input.dasTimer += dt
            if (input.dasTimer >= s.das) {
              input.charged = true
              input.arrTimer = 0
              engine.move(input.dir)
            }
          } else {
            input.arrTimer += dt
            if (s.arr <= 0) {
              // Instant ARR: shift to the wall this frame.
              for (let i = 0; i < 32; i++) engine.move(input.dir)
              input.arrTimer = 0
            } else {
              while (input.arrTimer >= s.arr) {
                input.arrTimer -= s.arr
                engine.move(input.dir)
              }
            }
          }
        }

        // Soft-drop repeat while held.
        if (input.soft) {
          input.softTimer += dt
          while (input.softTimer >= s.softDrop) {
            input.softTimer -= s.softDrop
            engine.softDrop()
          }
        }

        engine.tick(dt)
        const next = engine.getState()
        // The engine replaces its active piece on every successful move or spawn.
        setState(prev => prev.active === next.active && prev.phase === next.phase ? prev : next)
      }

      raf = requestAnimationFrame(frame)
    }

    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])

  // Persist high score whenever it changes.
  useEffect(() => {
    saveHighScore(state.highScore)
  }, [state.highScore])

  // Persist the full leaderboard whenever it changes.
  useEffect(() => {
    saveHighScores(state.topScores)
  }, [state.topScores])

  // When embedded (e.g. on peytzgames.com), report the final score to the
  // host page so it can post it to the online leaderboard.
  useEffect(() => {
    if (state.phase === 'over' && window.parent !== window) {
      window.parent.postMessage(
        { type: 'blocks:gameover', score: state.score },
        '*',
      )
    }
  }, [state.phase])

  return { state, settings, start, updateSettings, pause, press, release }
}

/** Wire engine lifecycle callbacks to the Web Audio sound effects. */
function wireAudio(engine: Engine, settingsRef: React.MutableRefObject<Settings>) {
  engine.onLock = () => settingsRef.current.sound && Sfx.lock()
  engine.onHardDrop = () => settingsRef.current.sound && Sfx.hardDrop()
  engine.onClear = (lines) => settingsRef.current.sound && Sfx.clear(lines)
  engine.onLevelUp = () => settingsRef.current.sound && Sfx.levelUp()
  engine.onGameOver = () => settingsRef.current.sound && Sfx.gameOver()
}
