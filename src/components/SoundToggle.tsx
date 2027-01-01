import React from 'react'
import { installClickSound, onSoundChange, playSound, setSound, soundOn } from './click-sound'

/* Speaker button beside the theme toggle: interface sounds and the quiet
   background music together. Off until the visitor opts in; preference is remembered. The sound waves fold away when muted and a slash draws across. */
export function SoundToggle() {
  const on = React.useSyncExternalStore(onSoundChange, soundOn, () => false)

  React.useEffect(() => installClickSound(), [])

  const toggle = () => {
    const next = !on
    setSound(next)
    if (next) playSound('mouse', true)
  }

  return (
    <button
      type="button"
      className="sound-toggle"
      data-on={on}
      data-sound="off"
      onClick={toggle}
      aria-pressed={on}
      title={on ? 'Mute sound and music' : 'Turn sound and music on'}
    >
      <span className="visually-hidden">Sound and music</span>
      <svg className="sound-toggle__icon" viewBox="0 0 24 24" aria-hidden="true">
        <path className="sound-toggle__speaker" d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" />
        <path className="sound-toggle__wave sound-toggle__wave--1" d="M15 9.2a4 4 0 0 1 0 5.6" />
        <path className="sound-toggle__wave sound-toggle__wave--2" d="M17.6 6.8a7.4 7.4 0 0 1 0 10.4" />
        <path className="sound-toggle__slash" d="M15 9l5 6" />
      </svg>
    </button>
  )
}
