import { useEffect, useRef, useState } from 'react'
import { Board } from './components/Board'
import { HoldPanel, InfoPanel } from './components/Panel'
import { useGame } from './hooks/useGame'

export default function App() {
  const { state, settings, start, pause, press, release, updateSettings } = useGame()
  const { phase } = state

  // Trigger the hard-drop impact shake by keying off the engine's counter.
  const [shake, setShake] = useState(false)
  const lastDrop = useRef(state.hardDropTick)
  useEffect(() => {
    if (state.hardDropTick !== lastDrop.current) {
      lastDrop.current = state.hardDropTick
      setShake(true)
      const t = setTimeout(() => setShake(false), 180)
      return () => clearTimeout(t)
    }
  }, [state.hardDropTick])

  return (
    <div className="app">
      <header className="title-bar">
        <h1 className="game-title">
          <span className="title-blocks">Blocks</span>
        </h1>
        <div className="tools">
          <button aria-pressed={settings.sound} onClick={e => {
            e.currentTarget.blur()
            updateSettings({ sound: !settings.sound })
          }}>Sound {settings.sound ? 'on' : 'off'}</button>
          <button aria-pressed={settings.ghost} onClick={e => {
            e.currentTarget.blur()
            updateSettings({ ghost: !settings.ghost })
          }}>Ghost {settings.ghost ? 'on' : 'off'}</button>
          <button disabled={phase !== 'playing' && phase !== 'paused'} onClick={e => {
            e.currentTarget.blur()
            pause()
          }}>{phase === 'paused' ? 'Resume' : 'Pause'}</button>
        </div>
      </header>

      <main className="layout">
        <HoldPanel state={state} />

        <div className={`stage ${shake ? 'shake' : ''}`}>
          <Board state={state} showGhost={settings.ghost} />

          {phase === 'ready' && (
            <Overlay>
              <h2 className="overlay-title">Blocks</h2>
              <p className="overlay-sub">Stack, clear, and chase a high score.</p>
              <button className="cta" onClick={start}>
                Start<span className="shortcut"> · Enter</span>
              </button>
            </Overlay>
          )}

          {phase === 'paused' && (
            <Overlay>
              <h2 className="overlay-title">Paused</h2>
              <p className="overlay-sub">
                Your game is on hold.
              </p>
              <button className="cta" onClick={pause}>Resume</button>
            </Overlay>
          )}

          {phase === 'over' && (
            <Overlay>
              <h2 className="overlay-title gameover">Game Over</h2>
              {state.isNewHighScore && <p className="new-high">★ New High Score! ★</p>}
              <p className="final-score">
                Score <strong>{state.score.toLocaleString()}</strong>
              </p>
              <p className="overlay-sub">
                Level {state.level} · {state.lines} lines
              </p>
              <Leaderboard scores={state.topScores} current={state.score} />
              <button className="cta" onClick={start}>
                Play again<span className="shortcut"> · Enter</span>
              </button>
            </Overlay>
          )}
        </div>

        <InfoPanel state={state} />
      </main>
      <div className="pad" role="group" aria-label="Game controls">
        {[
          ['ArrowLeft', '←', 'Move left'], ['ArrowDown', '↓', 'Soft drop'],
          ['ArrowRight', '→', 'Move right'], ['c', 'Hold', 'Hold'],
          ['z', '↶', 'Rotate left'], ['x', '↷', 'Rotate right'], [' ', 'Drop', 'Hard drop'],
        ].map(([key, label, name]) => (
          <button key={key} aria-label={name}
            disabled={phase !== 'playing' || (key === 'c' && !state.canHold)}
            onPointerDown={e => {
              if (e.button !== 0) return
              e.preventDefault()
              e.currentTarget.setPointerCapture(e.pointerId)
              press(key, String(e.pointerId))
            }}
            onLostPointerCapture={e => release(String(e.pointerId))}
            onClick={e => {
              if (e.detail === 0) {
                press(key, 'assist')
                release('assist')
              }
            }}
          >{label}</button>
        ))}
      </div>
    </div>
  )
}

/** Top-5 leaderboard shown on the game-over screen. */
function Leaderboard({ scores, current }: { scores: number[]; current: number }) {
  // Highlight the row for the run that just ended (first matching value).
  let highlighted = current > 0 ? scores.indexOf(current) : -1
  const rows = Array.from({ length: 5 }, (_, i) => scores[i])

  return (
    <ol className="leaderboard">
      {rows.map((value, i) => (
        <li
          key={i}
          className={`leaderboard-row ${i === highlighted ? 'you' : ''} ${
            value === undefined ? 'empty' : ''
          }`}
        >
          <span className="lb-rank">{i + 1}</span>
          <span className="lb-score">{value !== undefined ? value.toLocaleString() : '—'}</span>
        </li>
      ))}
    </ol>
  )
}

function Overlay({ children }: { children: React.ReactNode }) {
  return (
    <div className="overlay">
      <div className="overlay-card">{children}</div>
    </div>
  )
}
