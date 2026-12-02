import { useEffect, useRef, useState } from 'react'
import { useLocalStorage } from '../hooks/useLocalStorage'
import './ReaderSettings.css'

const SIZES = [
  { value: 0.9, label: 'S' },
  { value: 1, label: 'M' },
  { value: 1.12, label: 'L' },
  { value: 1.25, label: 'XL' },
]
const FONTS = [
  { value: 'sans', label: 'Sans' },
  { value: 'serif', label: 'Serif' },
]
const WIDTHS = [
  { value: 'narrow', label: 'Narrow' },
  { value: 'wide', label: 'Wide' },
]
const DEFAULTS = { size: 1, font: 'sans', width: 'narrow' }

function Segmented({ label, options, value, onChange }) {
  return (
    <fieldset className="reader-segmented">
      <legend>{label}</legend>
      <div>
        {options.map((option) => (
          <button
            key={option.label}
            type="button"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

// "Aa" menu on article pages: text size, typeface and column width,
// remembered per browser. Applied as attributes/vars on <html> while a
// post is open (and removed on the way out) so the CSS can target the
// article from one place — see the reader-* rules in BlogPost.css.
export function ReaderSettings() {
  const [settings, setSettings] = useLocalStorage('reader-settings', DEFAULTS)
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)
  const { size, font, width } = { ...DEFAULTS, ...settings }

  useEffect(() => {
    const root = document.documentElement
    root.style.setProperty('--reader-scale', String(size))
    root.dataset.readerFont = font
    root.dataset.readerWidth = width
    return () => {
      root.style.removeProperty('--reader-scale')
      delete root.dataset.readerFont
      delete root.dataset.readerWidth
    }
  }, [size, font, width])

  useEffect(() => {
    if (!open) return undefined
    const onPointer = (event) => {
      if (!wrapRef.current?.contains(event.target)) setOpen(false)
    }
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const update = (key) => (value) => setSettings((prev) => ({ ...DEFAULTS, ...prev, [key]: value }))
  const isDefault = size === DEFAULTS.size && font === DEFAULTS.font && width === DEFAULTS.width

  return (
    <div className="reader-settings" ref={wrapRef}>
      <button
        type="button"
        className="reader-settings-toggle"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((value) => !value)}
      >
        <span aria-hidden="true">Aa</span> Display
      </button>
      {open && (
        <div className="reader-settings-panel" role="dialog" aria-label="Reading display settings">
          <Segmented label="Text size" options={SIZES} value={size} onChange={update('size')} />
          <Segmented label="Typeface" options={FONTS} value={font} onChange={update('font')} />
          <Segmented label="Line width" options={WIDTHS} value={width} onChange={update('width')} />
          <button
            type="button"
            className="reader-settings-reset"
            disabled={isDefault}
            onClick={() => setSettings(DEFAULTS)}
          >
            Reset to default
          </button>
        </div>
      )}
    </div>
  )
}
