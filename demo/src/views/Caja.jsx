import { useEffect, useMemo, useRef, useState } from 'react'
import { Dot, Icon, Key, MEDIOS, fold, money, qtyTxt, r10, stockTxt } from '../lib.jsx'
import { cust, debt, prod, recordSale, saleNo, useKeys, useStore } from '../store.jsx'
import { Empty, Keys, Modal, MoneyInput } from '../ui.jsx'

export const line = (p, qty) => ({ pid: p.id, name: p.name, unit: p.unit, qty, price: p.price, cost: p.cost, subtotal: p.unit === 'kg' ? r10(p.price * qty) : p.price * qty })
export const discountOf = (disc, sub) => (!disc ? 0 : disc.type === '%' ? r10((sub * disc.value) / 100) : Math.min(disc.value, sub))
const emptyCart = (lastSale = null) => ({ items: [], customerId: null, discount: null, alert: null, lastSale })

// Aviso de stock al agregar: nunca frena la venta.
function stockAlert(d, pid) {
  const p = d.products.find((x) => x.id === pid)
  const inCart = d.cart.items.filter((x) => x.pid === pid).reduce((a, x) => a + x.qty, 0)
  const left = Math.round((p.stock - inCart) * 1000) / 1000
  if (left < 0) d.cart.alert = { text: `${p.name}: no hay más stock registrado. Se vende igual y el stock queda en negativo.` }
  else if (left <= p.min) d.cart.alert = { text: `${p.name}: quedan ${stockTxt(left, p.unit)} en stock (mínimo ${stockTxt(p.min, p.unit)}). Va a la lista para reponer.` }
  else d.cart.alert = null
}

function search(products, term) {
  const t = fold(term.trim())
  if (!t) return []
  const exact = products.filter((p) => p.barcode === t || (p.code && p.code === t))
  const rest = products.filter((p) => !exact.includes(p) && (fold(p.name).includes(t) || (p.code && p.code.startsWith(t)) || (p.barcode && p.barcode.startsWith(t))))
  return [...exact, ...rest].slice(0, 6)
}

export default function Caja() {
  const { S, act, ui, openModal, go, toast } = useStore()
  const cart = S.cart
  const [q, setQ] = useState('')
  const [sug, setSug] = useState(0)
  const [sel, setSel] = useState(-1)
  const scan = useRef(null)
  const modal = !!ui.modal

  useEffect(() => {
    if (!modal) scan.current?.focus()
  }, [modal])

  const items = cart.items
  const sub = items.reduce((a, x) => a + x.subtotal, 0)
  const disc = discountOf(cart.discount, sub)
  const total = sub - disc
  const m = q.match(/^(\d+)\s*\*\s*(.*)$/)
  const qty = m ? Number(m[1]) : null
  const term = m ? m[2] : q
  const matches = useMemo(() => search(S.products, term), [S.products, term])
  const c = cart.customerId && cust(S, cart.customerId)

  // Orden fijo (ventas del último mes): los botones no se mueven durante el día.
  const quick = useMemo(() => [...S.products].sort((a, b) => b.w - a.w).slice(0, 8), [S.products])

  function add(p, n) {
    if (p.unit === 'kg') {
      openModal('peso', { pid: p.id })
      return
    }
    const idx = act((d) => {
      const it = d.cart.items
      let i = it.findIndex((x) => x.pid === p.id)
      if (i >= 0) {
        it[i].qty += n ?? 1
        it[i].subtotal = it[i].qty * it[i].price
      } else {
        it.push(line(p, n ?? 1))
        i = it.length - 1
      }
      d.cart.lastSale = null
      stockAlert(d, p.id)
      return i
    })
    setSel(idx)
  }

  function enter() {
    if (!term.trim()) return
    const p = matches[sug]
    if (!p) {
      act((d) => {
        d.cart.alert = { missing: term.trim() }
      })
      return
    }
    add(p, qty)
    setQ('')
    setSug(0)
  }

  function setQty(i, delta) {
    act((d) => {
      const x = d.cart.items[i]
      x.qty = Math.max(1, x.qty + delta)
      x.subtotal = x.qty * x.price
      stockAlert(d, x.pid)
    })
  }
  function remove(i) {
    act((d) => {
      d.cart.items.splice(i, 1)
      d.cart.alert = null
    })
    setSel((s) => Math.min(s, items.length - 2))
  }

  useKeys(
    (e) => {
      const k = e.key
      if (k === 'F2') {
        e.preventDefault()
        if (items.length) openModal('cobro')
      } else if (k === 'F3') {
        e.preventDefault()
        const x = items[sel]
        if (x && x.unit === 'kg') openModal('peso', { pid: x.pid, edit: sel })
        else toast('Elegí una fila de un producto por peso para volver a pesarlo')
      } else if (k === 'F4') {
        e.preventDefault()
        openModal('cliente')
      } else if (k === 'F6') {
        e.preventDefault()
        if (items.length) openModal('descuento')
      } else if (k === 'F7') {
        e.preventDefault()
        openModal('retiro')
      } else if (k === 'Escape') {
        if (q) setQ('')
        else if (items.length) openModal('cancelar')
      } else if (k === 'ArrowDown' || k === 'ArrowUp') {
        e.preventDefault()
        const dir = k === 'ArrowDown' ? 1 : -1
        if (matches.length) setSug((s) => (s + dir + matches.length) % matches.length)
        else if (items.length) setSel((s) => Math.max(0, Math.min(items.length - 1, s + dir)))
      } else if (!q && sel >= 0 && items[sel]) {
        if (k === 'Delete') {
          e.preventDefault()
          remove(sel)
        } else if ((k === '+' || k === '-') && items[sel].unit === 'u') {
          e.preventDefault()
          setQty(sel, k === '+' ? 1 : -1)
        }
      }
    },
    !modal,
  )

  return (
    <div className="cols w420">
      <section className="pane" onMouseUp={(e) => !['INPUT', 'BUTTON', 'SELECT', 'A'].includes(e.target.tagName) && !getSelection().toString() && scan.current?.focus()}>
        <div className="scan">
          <Icon n="scan" s={22} />
          <span className="sep" />
          <input
            ref={scan}
            id="scan"
            value={q}
            autoComplete="off"
            placeholder="Escaneá o escribí código o nombre"
            aria-label="Escanear o buscar producto"
            onChange={(e) => {
              setQ(e.target.value)
              setSug(0)
            }}
            onKeyDown={(e) => e.key === 'Enter' && enter()}
          />
          <span className="faint xs" style={{ whiteSpace: 'nowrap' }}>
            3*código = 3 unidades
          </span>
          {term.trim() && matches.length > 0 && (
            <div className="sug" role="listbox">
              {matches.map((p, i) => (
                <button key={p.id} className={i === sug ? 'on' : ''} onMouseDown={(e) => e.preventDefault()} onClick={() => (add(p, qty), setQ(''))}>
                  <span className="code num">{p.code || p.barcode.slice(-4)}</span>
                  <span className="grow">{p.name}</span>
                  <span className="faint sm">{p.unit === 'kg' ? 'por kg' : 'por unidad'}</span>
                  <span className="num sb">{money(p.price)}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {!ui.online && (
          <div className="strip off">
            <Icon n="wifiOff" s={16} />
            <span>
              <b>Sin internet.</b> Seguí vendiendo normal: las ventas quedan guardadas en esta PC y se suben cuando vuelve la conexión.
            </span>
          </div>
        )}
        {cart.alert?.text && (
          <div className="strip alert" role="alert">
            <Icon n="alert" s={16} />
            <span>{cart.alert.text}</span>
            <button className="x" aria-label="Cerrar aviso" onClick={() => act((d) => void (d.cart.alert = null))}>
              <Icon n="x" s={16} />
            </button>
          </div>
        )}
        {cart.alert?.missing && (
          <div className="strip alert" role="alert">
            <Icon n="alert" s={16} />
            <span>
              No encontramos “{cart.alert.missing}”. Si es un producto nuevo, lo podés crear ahora.
            </span>
            <button className="link" onClick={() => go('productos', { view: 'ficha', id: 'new', seed: cart.alert.missing })}>
              Crear producto
            </button>
            <button className="x" aria-label="Cerrar aviso" onClick={() => act((d) => void (d.cart.alert = null))}>
              <Icon n="x" s={16} />
            </button>
          </div>
        )}
        {cart.lastSale && !items.length && (
          <div className="strip ok">
            <Icon n="check" s={18} />
            <span>
              <b>Venta {saleNo(cart.lastSale.n)} cobrada</b> · {money(cart.lastSale.total)} · {cart.lastSale.medios}
              {cart.lastSale.change > 0 && (
                <>
                  {' '}
                  · Vuelto <b className="num">{money(cart.lastSale.change)}</b>
                </>
              )}
            </span>
            <button className="link" style={{ marginLeft: 'auto' }} onClick={() => go('historial', { n: cart.lastSale.n })}>
              Ver venta
            </button>
          </div>
        )}

        <div className="row">
          <span className="b">Venta {saleNo(S.nextSale)}</span>
          <span className="faint sm">
            {items.length} {items.length === 1 ? 'artículo' : 'artículos'}
          </span>
          <span className="grow" />
          {c ? (
            <span className="cli acc" style={{ '--acc': '#9C3D6E' }}>
              <Dot mod="fiado" />
              {c.name} <span className="faint xs num">debe {money(debt(c))}</span>
              <button className="x" aria-label="Quitar cliente" onClick={() => act((d) => void (d.cart.customerId = null))}>
                <Icon n="x" s={14} />
              </button>
            </span>
          ) : (
            <button className="cli" onClick={() => openModal('cliente')}>
              <Dot mod="fiado" /> Agregar cliente <Key k="F4" />
            </button>
          )}
        </div>

        <div className="card flexcol" style={{ flex: 1 }}>
          {items.length ? (
            <div className="scroll">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th className="r">Cantidad</th>
                    <th className="r">Subtotal</th>
                    <th style={{ width: 40 }} />
                  </tr>
                </thead>
                <tbody>
                  {items.map((x, i) => (
                    <tr key={x.pid + i} className={'click' + (i === sel ? ' on' : '')} onClick={() => setSel(i)}>
                      <td>
                        {x.name}
                        <span className="sub num">{x.unit === 'kg' ? `${money(x.price)} / kg` : `${money(x.price)} c/u`}</span>
                      </td>
                      <td className="r num">
                        {x.unit === 'kg' ? (
                          <button className="link" style={{ fontWeight: 500 }} title="Volver a pesar (F3)" onClick={() => openModal('peso', { pid: x.pid, edit: i })}>
                            {qtyTxt(x.qty, 'kg')}
                          </button>
                        ) : (
                          <span className="qty">
                            <button aria-label="Uno menos" onClick={() => setQty(i, -1)}>
                              <Icon n="minus" s={14} />
                            </button>
                            <b style={{ minWidth: 22, textAlign: 'center' }}>{x.qty}</b>
                            <button aria-label="Uno más" onClick={() => setQty(i, 1)}>
                              <Icon n="plus" s={14} />
                            </button>
                          </span>
                        )}
                      </td>
                      <td className="r num sb">{money(x.subtotal)}</td>
                      <td>
                        <button className="rm" aria-label={'Quitar ' + x.name} onClick={(e) => (e.stopPropagation(), remove(i))}>
                          <Icon n="x" s={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty mod="caja" title="Lista vacía" text="Escaneá el primer producto o tocá un rápido" />
          )}
        </div>
        <Keys list={[['F3', 'Pesar'], ['F4', 'Cliente'], ['F6', 'Descuento'], ['Supr', 'Quitar ítem'], ['Esc', 'Cancelar venta'], ['F7', 'Retiro o gasto']]} />
      </section>

      <aside className="side">
        <p className="cap">Total de la venta</p>
        <div>
          <div className="total">{money(total)}</div>
          {disc > 0 ? (
            <div className="row sm">
              <span className="muted">
                Subtotal {money(sub)} · descuento {cart.discount.type === '%' ? cart.discount.value + ' %' : ''}
              </span>
              <b className="num">{money(-disc)}</b>
              <button className="link" onClick={() => act((d) => void (d.cart.discount = null))}>
                Quitar
              </button>
            </div>
          ) : (
            <span className="muted sm">Sin descuento</span>
          )}
        </div>
        <div className="row" style={{ borderTop: '1px solid var(--line)', paddingTop: 14 }}>
          <p className="cap grow">Rápidos</p>
          <span className="faint xs">los más vendidos primero</span>
        </div>
        <div className="quick">
          {quick.map((p) => (
            <button key={p.id} onClick={() => add(p)}>
              {p.name}
              <small>
                {p.code || p.barcode.slice(-4)} · {p.unit === 'kg' ? 'por peso' : 'por unidad'}
              </small>
            </button>
          ))}
        </div>
        <div className="spacer" />
        <button className="pill" disabled={!items.length} onClick={() => openModal('cobro')}>
          {items.length ? `Cobrar ${money(total)}` : 'Cobrar'} <Key k="F2" />
        </button>
      </aside>
    </div>
  )
}

/* ---------- Ventanas de Caja ---------- */

function PesoModal({ pid, edit }) {
  const { S, act, closeModal } = useStore()
  const p = prod(S, pid)
  const start = edit != null ? Math.round(S.cart.items[edit].qty * 1000) : ''
  const [g, setG] = useState(String(start))
  const grams = Number(g) || 0
  const raw = (p.price * grams) / 1000
  const ok = () => {
    if (!grams) return
    act((d) => {
      const x = line(p, grams / 1000)
      if (edit != null) d.cart.items[edit] = x
      else d.cart.items.push(x)
      d.cart.lastSale = null
      stockAlert(d, p.id)
    })
    closeModal()
  }
  return (
    <Modal mod="caja" title={p.name} sub={`${p.code ? 'Código ' + p.code + ' · ' : ''}${money(p.price)} / kg`} onEnter={ok}>
      <div className="bigin">
        <input data-auto inputMode="numeric" value={g} aria-label="Gramos" onChange={(e) => setG(e.target.value.replace(/\D/g, '').slice(0, 5))} onFocus={(e) => e.target.select()} />
        <span className="u">gramos</span>
      </div>
      <div className="opts">
        {[100, 250, 500, 1000].map((v) => (
          <button key={v} className="chip" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setG(String(v))}>
            {v < 1000 ? v + ' g' : '1 kg'}
          </button>
        ))}
      </div>
      <div className="box acc" style={{ background: 'var(--tint)' }}>
        <div className="grow">
          <div className="muted sm num">
            {grams} g × {money(p.price)} / kg = {money(Math.round(raw))}
          </div>
          <div className="faint xs">Redondeado a $10</div>
        </div>
        <b>{money(r10(raw))}</b>
      </div>
      <button className="pill h60" disabled={!grams} onClick={ok}>
        {edit != null ? 'Actualizar peso' : 'Agregar a la venta'} <Key k="Enter" />
      </button>
    </Modal>
  )
}

const PAYS = [
  ['efectivo', 'cash', 'Recibido en efectivo'],
  ['mp', 'card', 'Cobrado en el posnet'],
  ['transf', 'bank', 'Mirá que llegue antes de entregar'],
  ['fiado', 'user', 'Se anota en la cuenta del cliente'],
]

function CobroModal() {
  const { S, act, ui, closeModal, touch } = useStore()
  const cart = S.cart
  const sub = cart.items.reduce((a, x) => a + x.subtotal, 0)
  const total = sub - discountOf(cart.discount, sub)
  const [v, setV] = useState({ efectivo: total, mp: '', transf: '', fiado: '' })
  const [focus, setFocus] = useState('efectivo')
  const [cid, setCid] = useState(cart.customerId || '')
  const n = (k) => Number(v[k]) || 0
  const nonCash = n('mp') + n('transf') + n('fiado')
  const cashApplied = Math.max(0, Math.min(n('efectivo'), total - nonCash))
  const change = n('efectivo') - cashApplied
  const paid = nonCash + n('efectivo')
  const falta = Math.max(0, total - paid)
  const c = cid && cust(S, cid)
  const over = c && debt(c) + n('fiado') > c.limit
  const err = nonCash > total ? 'Los otros medios suman más que el total.' : n('fiado') > 0 && !c ? 'Elegí a quién se le anota el fiado.' : null
  const can = falta === 0 && !err

  const ok = () => {
    if (!can) return
    const pays = { efectivo: cashApplied, mp: n('mp'), transf: n('transf'), fiado: n('fiado') }
    const medios = Object.entries(pays)
      .filter(([, x]) => x > 0)
      .map(([k]) => MEDIOS[k])
      .join(' + ')
    act((d) => {
      const sale = recordSale(d, { items: d.cart.items, discount: total === sub ? 0 : sub - total, total, pays, received: n('efectivo'), change, customerId: cid || null })
      d.cart = emptyCart({ n: sale, total, change, medios })
    })
    touch()
    closeModal()
  }

  const ids = PAYS.map((p) => p[0])
  return (
    <Modal mod="caja" wide bare onEnter={ok}>
      <div className="pays">
        <div className="lst">
          <div className="mh" style={{ marginBottom: 8 }}>
            <div className="grow">
              <h2>Cobrar venta {saleNo(S.nextSale)}</h2>
              <p>{ui.online ? 'Podés dividir el pago entre varios medios' : 'Sin conexión: la venta se guarda y se sube después'}</p>
            </div>
            <button className="esc" onClick={closeModal}>
              <Key k="Esc" /> Volver a la venta
            </button>
          </div>
          {PAYS.map(([k, ic, hint], i) => (
            <div key={k} className={'pay' + (focus === k ? ' on' : '')}>
              <span className="ico">
                <Icon n={ic} />
              </span>
              <span className="nm">
                <b>{MEDIOS[k]}</b>
                <small>{k === 'fiado' && c ? `Cuenta de ${c.name} · debe ${money(debt(c))}` : hint}</small>
              </span>
              {k === 'fiado' && (
                <select className="cell-in w130" style={{ textAlign: 'left', fontWeight: 500 }} value={cid} onChange={(e) => setCid(e.target.value)} aria-label="Cliente del fiado">
                  <option value="">Cliente…</option>
                  {S.customers.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
                </select>
              )}
              <MoneyInput
                className="cell-in w130"
                value={v[k]}
                auto={k === 'efectivo'}
                aria-label={MEDIOS[k]}
                onFocus={() => {
                  setFocus(k)
                  if (v[k] === '' && falta > 0) setV((o) => ({ ...o, [k]: falta }))
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                    e.preventDefault()
                    const j = (i + (e.key === 'ArrowDown' ? 1 : -1) + 4) % 4
                    document.querySelector(`[aria-label="${MEDIOS[ids[j]]}"]`)?.focus()
                  }
                }}
                onChange={(x) => setV((o) => ({ ...o, [k]: x }))}
              />
            </div>
          ))}
          {over && (
            <div className="strip alert">
              <Icon n="alert" s={16} />
              {c.name} pasa su límite de {money(c.limit)}. Se puede anotar igual.
            </div>
          )}
          <p className="faint xs" style={{ margin: '4px 0 0' }}>
            ↑ ↓ cambiás de medio · al entrar a un medio vacío se completa con lo que falta
          </p>
        </div>
        <div className="sum">
          <div className="kv">
            <span>Total</span>
            <span>{money(total)}</span>
          </div>
          <div className="kv">
            <span>Pagado</span>
            <span>{money(Math.min(paid, total))}</span>
          </div>
          <div className="kv">
            <span>Falta</span>
            <span className={falta ? 'red' : ''}>{money(falta)}</span>
          </div>
          <div style={{ borderTop: '2px solid var(--ink)', paddingTop: 14, marginTop: 4 }}>
            <p className="cap">Vuelto</p>
            <div className="total" style={{ fontSize: 52 }}>
              {money(change)}
            </div>
            <span className="faint xs">{change ? 'Dar en efectivo' : 'Sin vuelto'}</span>
          </div>
          <div className="spacer" />
          {err && <span className="red sm">{err}</span>}
          <button className="pill h60" disabled={!can} onClick={ok}>
            Confirmar cobro <Key k="Enter" />
          </button>
        </div>
      </div>
    </Modal>
  )
}

function DescuentoModal() {
  const { S, act, closeModal } = useStore()
  const sub = S.cart.items.reduce((a, x) => a + x.subtotal, 0)
  const [type, setType] = useState(S.cart.discount?.type || '%')
  const [val, setVal] = useState(S.cart.discount?.value ?? '')
  const d = discountOf(val ? { type, value: Number(val) } : null, sub)
  const ok = () => {
    act((s) => void (s.cart.discount = val ? { type, value: Number(val) } : null))
    closeModal()
  }
  return (
    <Modal mod="caja" title="Descuento sobre el total" sub={`Subtotal ${money(sub)}`} onEnter={ok}>
      <div className="seg" style={{ alignSelf: 'flex-start' }}>
        {[
          ['%', 'Porcentaje'],
          ['$', 'Monto en $'],
        ].map(([k, t]) => (
          <button key={k} className={type === k ? 'on' : ''} onClick={() => setType(k)}>
            {t}
          </button>
        ))}
      </div>
      {type === '%' ? (
        <div className="bigin">
          <input data-auto inputMode="numeric" value={val} aria-label="Porcentaje" onChange={(e) => setVal(e.target.value.replace(/\D/g, '').slice(0, 2))} />
          <span className="u">%</span>
        </div>
      ) : (
        <MoneyInput big auto value={val} onChange={setVal} aria-label="Monto del descuento" />
      )}
      <div className="box">
        <span className="grow muted">Total con descuento</span>
        <b>{money(sub - d)}</b>
      </div>
      <button className="pill h60" onClick={ok}>
        {val ? `Aplicar descuento de ${money(d)}` : 'Sin descuento'} <Key k="Enter" />
      </button>
    </Modal>
  )
}

function ClienteModal() {
  const { S, act, closeModal } = useStore()
  const [q, setQ] = useState('')
  const [i, setI] = useState(0)
  const list = S.customers.filter((c) => fold(c.name).includes(fold(q)))
  const pick = (c) => {
    act((d) => void (d.cart.customerId = c?.id ?? null))
    closeModal()
  }
  return (
    <Modal mod="fiado" title="Cliente de esta venta" sub="Hace falta para anotar fiado" onEnter={() => list[i] && pick(list[i])}>
      <div className="field">
        <Icon n="search" />
        <input
          data-auto
          value={q}
          placeholder="Buscá por nombre"
          aria-label="Buscar cliente"
          onChange={(e) => (setQ(e.target.value), setI(0))}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault()
              setI((x) => Math.max(0, Math.min(list.length - 1, x + (e.key === 'ArrowDown' ? 1 : -1))))
            }
          }}
        />
      </div>
      <div className="card scroll" style={{ maxHeight: 340 }}>
        <table className="tbl dense">
          <tbody>
            {list.map((c, j) => {
              const dbt = debt(c)
              return (
                <tr key={c.id} className={'click' + (j === i ? ' on' : '')} onClick={() => pick(c)}>
                  <td>{c.name}</td>
                  <td className={'r num ' + (dbt > c.limit ? 'red' : '')}>{dbt ? 'debe ' + money(dbt) : 'al día'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {S.cart.customerId && (
        <button className="ghost wide" onClick={() => pick(null)}>
          Vender sin cliente
        </button>
      )}
    </Modal>
  )
}

function CancelarModal() {
  const { S, act, closeModal } = useStore()
  const ok = () => {
    act((d) => void (d.cart = emptyCart()))
    closeModal()
  }
  return (
    <Modal mod="caja" title={`¿Cancelar la venta ${saleNo(S.nextSale)}?`} sub={`Se vacía la lista de ${S.cart.items.length} artículos. No se descuenta nada del stock.`} onEnter={ok} escLabel="Seguir vendiendo">
      <button className="pill h60 dark" onClick={ok}>
        Sí, cancelar venta <Key k="Enter" />
      </button>
    </Modal>
  )
}

export const CAJA_MODALS = { peso: PesoModal, cobro: CobroModal, descuento: DescuentoModal, cliente: ClienteModal, cancelar: CancelarModal }
