import { useEffect, useRef } from 'react'
import { Dot, Icon, Key, MOD, parseNum } from './lib.jsx'
import { useKeys, useStore } from './store.jsx'

export function ModHead({ mod, l, title, sub, children }) {
  return (
    <div className="modhead">
      <Dot mod={mod} l={l} />
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {children && <div className="acts">{children}</div>}
    </div>
  )
}

// Ventana: franja del color de la línea, Esc cierra, Enter confirma.
export function Modal({ mod, l, title, sub, onEnter, wide, children, escLabel = 'Cancelar', bare }) {
  const { closeModal } = useStore()
  const box = useRef(null)
  useKeys((e) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      closeModal()
    } else if (e.key === 'Enter' && onEnter && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'TEXTAREA') {
      e.preventDefault()
      onEnter()
    }
  })
  useEffect(() => {
    if (!box.current?.contains(document.activeElement)) (box.current?.querySelector('[data-auto], input') || box.current)?.focus()
  }, [])
  return (
    <div className="scrim" onMouseDown={(e) => e.target === e.currentTarget && closeModal()}>
      <div className={'modal acc' + (wide ? ' wide' : '')} style={{ '--acc': MOD[mod].c }} ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title}>
        <div className="top" />
        {bare ? (
          children
        ) : (
          <div className="in">
            <div className="mh">
              <Dot mod={mod} l={l} />
              <div className="grow">
                <h2>{title}</h2>
                {sub && <p>{sub}</p>}
              </div>
              <button className="esc" onClick={closeModal}>
                <Key k="Esc" /> {escLabel}
              </button>
            </div>
            {children}
          </div>
        )}
      </div>
    </div>
  )
}

// Campo de plata: muestra $12.340 y entrega el número.
export function MoneyInput({ value, onChange, big, auto, id, className = '', onFocus, placeholder = '$0', ...rest }) {
  const shown = value === '' || value == null ? '' : '$' + Number(value).toLocaleString('es-AR')
  const input = (
    <input
      id={id}
      inputMode="numeric"
      autoComplete="off"
      data-auto={auto ? '' : undefined}
      value={shown}
      placeholder={placeholder}
      onFocus={(e) => {
        onFocus?.(e)
        requestAnimationFrame(() => e.target.select())
      }}
      onChange={(e) => {
        const digits = e.target.value.replace(/\D/g, '')
        onChange(digits === '' ? '' : parseNum(digits))
      }}
      className={big ? '' : className}
      {...rest}
    />
  )
  if (!big) return input
  return <div className={'bigin ' + className}>{input}</div>
}

export function Empty({ mod, title, text }) {
  return (
    <div className="empty">
      <div className="track">
        <i />
        <Dot mod={mod} />
        <i />
      </div>
      <b>{title}</b>
      <span className="sm">{text}</span>
    </div>
  )
}

export const Back = ({ onClick, label, here }) => (
  <div className="crumb">
    <button onClick={onClick}>
      <Icon n="left" s={16} /> {label}
    </button>
    {here && (
      <>
        <span>/</span>
        <span>{here}</span>
      </>
    )}
  </div>
)

export const Keys = ({ list }) => (
  <div className="keys">
    {list.map(([k, t]) => (
      <span key={k}>
        <Key k={k} />
        {t}
      </span>
    ))}
  </div>
)
