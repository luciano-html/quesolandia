import { useEffect, useMemo, useState } from 'react'
import { CATS } from '../data.js'
import { Icon, Key, MEDIOS, fold, hm, money, qtyTxt, today0 } from '../lib.jsx'
import { cust, prod, saleNo, summary, todaySales, useKeys, useStore, voidSale } from '../store.jsx'
import { ModHead, Modal } from '../ui.jsx'

export default function Historial() {
  const { S, ui } = useStore()
  const [tab, setTab] = useState('ventas')
  const sales = todaySales(S)
  const s = summary(sales)
  return (
    <div className="page">
      <ModHead mod="historial" title="Historial" sub={tab === 'ventas' ? `Hoy · ${sales.length} ventas · ${money(s.total)} · ${s.voided} ${s.voided === 1 ? 'anulada' : 'anuladas'}` : 'Ventas y ganancia · los días anteriores son datos de ejemplo'}>
        <div className="seg">
          {[
            ['ventas', 'Ventas'],
            ['reportes', 'Reportes'],
          ].map(([k, t]) => (
            <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>
              {t}
            </button>
          ))}
        </div>
      </ModHead>
      {tab === 'ventas' ? <Ventas initial={ui.params.historial?.n} /> : <Reportes />}
    </div>
  )
}

const medios = (s) =>
  Object.keys(s.pays)
    .map((k) => MEDIOS[k])
    .join(' + ')

function Ventas({ initial }) {
  const { S, openModal } = useStore()
  const all = todaySales(S).slice().reverse()
  const [medio, setMedio] = useState('todos')
  const [anul, setAnul] = useState(true)
  const [q, setQ] = useState('')
  const [n, setN] = useState(initial ?? all[0]?.n)
  useEffect(() => {
    if (initial) setN(initial)
  }, [initial])
  const list = all.filter((s) => {
    if (!anul && s.voided) return false
    if (medio !== 'todos' && !s.pays[medio]) return false
    const t = fold(q.trim())
    return !t || saleNo(s.n).includes(t) || s.items.some((x) => fold(x.name).includes(t))
  })
  const sale = S.sales.find((s) => s.n === n)
  const c = sale?.customerId && cust(S, sale.customerId)
  return (
    <>
      <div className="row" style={{ flexWrap: 'wrap', gap: 10 }}>
        <div className="field" style={{ width: 200 }}>
          <Icon n="calendar" s={16} />
          <select aria-label="Día">
            <option>Hoy</option>
          </select>
        </div>
        <div className="field" style={{ width: 200 }}>
          <select value={medio} onChange={(e) => setMedio(e.target.value)} aria-label="Medio de pago">
            <option value="todos">Todos los medios</option>
            {Object.entries(MEDIOS).map(([k, t]) => (
              <option key={k} value={k}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <button className={'chip' + (anul ? ' sel' : '')} onClick={() => setAnul((x) => !x)}>
          {anul ? <Icon n="check" s={14} /> : null} Incluye anuladas
        </button>
        <span className="grow" />
        <div className="field" style={{ width: 280 }}>
          <Icon n="search" s={16} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="N.º de venta o producto" aria-label="Buscar venta" />
        </div>
      </div>
      <div className="split" style={{ gridTemplateColumns: 'minmax(0,1.5fr) minmax(0,1fr)' }}>
        <div className="card flexcol">
          <div className="scroll">
            <table className="tbl dense">
              <thead>
                <tr>
                  <th>N.º</th>
                  <th>Hora</th>
                  <th>Medio de pago</th>
                  <th className="r">Total</th>
                </tr>
              </thead>
              <tbody>
                {list.map((s) => (
                  <tr key={s.n} className={'click' + (s.n === n ? ' on' : '') + (s.voided ? ' void' : '')} onClick={() => setN(s.n)}>
                    <td className="num">{saleNo(s.n)}</td>
                    <td className="num faint">{hm(s.ts)}</td>
                    <td>
                      {medios(s)} {s.voided && <span className="tag">Anulada</span>}
                      <span className="sub">
                        {s.items.length} {s.items.length === 1 ? 'artículo' : 'artículos'}
                        {s.customerId ? ' · ' + cust(S, s.customerId).name : ''}
                      </span>
                    </td>
                    <td className="r num sb">{money(s.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!list.length && <div className="empty">No hay ventas con ese filtro.</div>}
          </div>
        </div>
        {sale && (
          <div className="card pad col scroll" style={{ gap: 10, borderTop: '4px solid var(--acc)' }}>
            <div>
              <b style={{ fontSize: 20 }}>Venta {saleNo(sale.n)}</b>
              <div className="faint xs">
                Hoy {hm(sale.ts)} · cobró {sale.cashier} · {c ? c.name : 'sin cliente'}
              </div>
            </div>
            {sale.items.map((x, i) => (
              <div key={i} className="kv sm">
                <span style={{ color: 'var(--ink)' }}>{x.name}</span>
                <span className="faint" style={{ fontWeight: 400 }}>
                  {x.unit === 'kg' ? qtyTxt(x.qty, 'kg') : x.qty}
                </span>
                <span style={{ width: 90, textAlign: 'right' }}>{money(x.subtotal)}</span>
              </div>
            ))}
            {sale.discount > 0 && (
              <div className="kv sm">
                <span>Descuento</span>
                <span>{money(-sale.discount)}</span>
              </div>
            )}
            <div className="kv big">
              <span>Total</span>
              <span>{money(sale.total)}</span>
            </div>
            <div className="box col sm" style={{ alignItems: 'stretch', gap: 4 }}>
              {Object.entries(sale.pays).map(([k, v]) => (
                <div key={k} className="kv">
                  <span>{MEDIOS[k]}</span>
                  <span>{money(v)}</span>
                </div>
              ))}
              {sale.received > 0 && (
                <>
                  <div className="kv">
                    <span>Recibido en efectivo</span>
                    <span>{money(sale.received)}</span>
                  </div>
                  <div className="kv">
                    <span>Vuelto</span>
                    <span>{money(sale.change)}</span>
                  </div>
                </>
              )}
            </div>
            <div className="spacer" />
            {sale.voided ? (
              <div className="box sm col" style={{ alignItems: 'flex-start', gap: 2 }}>
                <b>Anulada a las {hm(sale.voidTs)}</b>
                <span className="muted">Motivo: {sale.voidReason}. El stock volvió y la caja ya no la cuenta.</span>
              </div>
            ) : (
              <>
                <button className="ghost wide" onClick={() => openModal('anular', { n: sale.n })}>
                  <Icon n="undo" s={16} /> Anular venta
                </button>
                <span className="faint xs" style={{ textAlign: 'center' }}>
                  Pide un motivo y devuelve el stock
                </span>
              </>
            )}
          </div>
        )}
      </div>
    </>
  )
}

const REASONS = ['Se cobró dos veces', 'El cliente devolvió la mercadería', 'Me equivoqué al cargar', 'Otro motivo']

function AnularModal({ n }) {
  const { S, act, closeModal, toast, touch } = useStore()
  const sale = S.sales.find((s) => s.n === n)
  const [r, setR] = useState(1)
  const ok = () => {
    act((d) => voidSale(d, n, REASONS[r]))
    touch()
    toast(`Venta ${saleNo(n)} anulada: el stock ya volvió`)
    closeModal()
  }
  useKeys((e) => {
    if (['1', '2', '3', '4'].includes(e.key)) setR(Number(e.key) - 1)
  })
  const names = sale.items.map((x) => x.name.toLowerCase()).join(', ')
  return (
    <Modal mod="historial" l={<Icon n="undo" s={18} />} title={`Anular venta ${saleNo(n)}`} sub={`${money(sale.total)} · hoy ${hm(sale.ts)} · cobró ${sale.cashier}`} onEnter={ok} escLabel="No anular">
      <div className="col" style={{ gap: 8 }}>
        <span className="lbl">Motivo</span>
        {REASONS.map((t, i) => (
          <button key={t} className={'radio' + (r === i ? ' on' : '')} onClick={() => setR(i)}>
            <span className="o" /> {t} <Key k={i + 1} />
          </button>
        ))}
      </div>
      <div className="box sm col" style={{ alignItems: 'flex-start', gap: 4 }}>
        <b>Al anular:</b>
        <span className="muted">
          Vuelven al stock {sale.items.length === 1 ? 'el artículo' : `los ${sale.items.length} artículos`} ({names}).
          {sale.pays.efectivo ? ` La caja espera ${money(sale.pays.efectivo)} menos en efectivo.` : ''}
          {sale.pays.mp ? ` Los ${money(sale.pays.mp)} de Mercado Pago se devuelven desde el posnet.` : ''}
          {sale.pays.fiado ? ` Se descuentan ${money(sale.pays.fiado)} de la cuenta de fiado.` : ''}
        </span>
      </div>
      <button className="pill h60 dark" onClick={ok}>
        Anular venta <Key k="Enter" />
      </button>
    </Modal>
  )
}

function Reportes() {
  const { S } = useStore()
  const [range, setRange] = useState('mes')
  const tday = summary(todaySales(S))
  const data = useMemo(() => {
    const t0 = today0()
    if (range === 'hoy') {
      const hours = []
      for (let h = 8; h <= 20; h++) {
        const v = todaySales(S).filter((s) => !s.voided && new Date(s.ts).getHours() === h)
        hours.push({ label: String(h), total: v.reduce((a, s) => a + s.total, 0), now: h === new Date().getHours() })
      }
      return { bars: hours, total: tday.total, count: tday.count, profit: tday.profit, unit: 'Por hora' }
    }
    const days = range === 'semana' ? 6 : t0.getDate() - 1
    const past = S.past.slice(0, days).reverse()
    const bars = [...past.map((d) => ({ label: String(new Date(d.ts).getDate()), total: d.total })), { label: 'Hoy', total: tday.total, now: true }]
    const total = past.reduce((a, d) => a + d.total, 0) + tday.total
    return { bars, total, count: past.reduce((a, d) => a + d.count, 0) + tday.count, profit: past.reduce((a, d) => a + d.profit, 0) + tday.profit, unit: 'Por día' }
  }, [S, range, tday.total, tday.count, tday.profit])
  const k = tday.total ? data.total / tday.total : 1
  const cats = CATS.map((c) => [c, tday.top.filter((x) => prod(S, x.pid)?.cat === c).reduce((a, x) => a + x.total, 0) * k]).sort((a, b) => b[1] - a[1])
  const maxC = Math.max(1, ...cats.map((c) => c[1]))
  const top = [...tday.top].sort((a, b) => b.profit - a.profit).slice(0, 5)
  const maxB = Math.max(1, ...data.bars.map((b) => b.total))
  const best = data.bars.reduce((a, b) => (b.total > a.total ? b : a), data.bars[0])
  return (
    <>
      <div className="row">
        <div className="seg">
          {[
            ['hoy', 'Hoy'],
            ['semana', 'Semana'],
            ['mes', 'Mes'],
          ].map(([kk, t]) => (
            <button key={kk} className={range === kk ? 'on' : ''} onClick={() => setRange(kk)}>
              {t}
            </button>
          ))}
        </div>
      </div>
      <div className="card kpis">
        <div>
          <span className="muted sm">Vendido</span>
          <b>{money(data.total)}</b>
        </div>
        <div>
          <span className="muted sm">Ganancia estimada</span>
          <b>{money(data.profit)}</b>
        </div>
        <div>
          <span className="muted sm">Ventas</span>
          <b>{data.count.toLocaleString('es-AR')}</b>
        </div>
        <div>
          <span className="muted sm">Ticket promedio</span>
          <b>{money(data.count ? data.total / data.count : 0)}</b>
        </div>
      </div>
      <div className="split" style={{ gridTemplateColumns: 'minmax(0,1.7fr) minmax(0,1fr)' }}>
        <div className="card pad col">
          <div className="row">
            <b className="grow">Ventas {data.unit.toLowerCase()}</b>
            <span className="faint xs">En pesos · el más alto marcado</span>
          </div>
          <div className="chart">
            {data.bars.map((b, i) => (
              <div key={i} className={'c' + (b.now ? ' now' : '')}>
                <i style={{ height: (b.total / maxB) * 100 + '%' }}>{b === best && b.total > 0 && <em>{money(b.total)}</em>}</i>
                <span>{b.label}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="col" style={{ gap: 18, overflow: 'auto' }}>
          <div className="card pad col" style={{ gap: 10 }}>
            <p className="cap">Por categoría</p>
            {cats.map(([c, v]) => (
              <div key={c} className="row sm" style={{ gap: 12 }}>
                <span style={{ width: 80 }} className="muted">
                  {c}
                </span>
                <div className="grow" style={{ height: 6, background: 'var(--line)', borderRadius: 3 }}>
                  <div style={{ height: '100%', width: (v / maxC) * 100 + '%', background: 'var(--acc)', borderRadius: 3 }} />
                </div>
                <span className="num sb" style={{ width: 90, textAlign: 'right' }}>
                  {money(v)}
                </span>
              </div>
            ))}
          </div>
          <div className="card pad col" style={{ gap: 8 }}>
            <div className="row">
              <p className="cap grow">Lo que más ganancia dejó</p>
              <span className="faint xs">Hoy</span>
            </div>
            {top.map((x, i) => (
              <div key={x.pid} className="kv sm">
                <span>
                  <span className="faint" style={{ display: 'inline-block', width: 20 }}>
                    {i + 1}
                  </span>
                  <span style={{ color: 'var(--ink)' }}>{x.name}</span>
                </span>
                <span>{money(x.profit)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}

export const HIST_MODALS = { anular: AnularModal }
