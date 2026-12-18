import { useState } from 'react'
import { SUPPLIERS } from '../data.js'
import { Dot, Icon, Key, dayDiff, dayShort, fold, fromIso, hm, isoDay, longDate, money, parseNum, r10, stockTxt } from '../lib.jsx'
import { confirmIngreso, prod, useKeys, useStore } from '../store.jsx'
import { Keys, ModHead, MoneyInput } from '../ui.jsx'

export default function Ingresos() {
  const { ui, go } = useStore()
  const p = ui.params.ingresos || {}
  if (p.view === 'nuevo') return <Nuevo back={(id) => go('ingresos', { sel: id })} />
  return <Lista sel={p.sel} />
}

function Lista({ sel }) {
  const { S, ui, go } = useStore()
  const [id, setId] = useState(sel || S.ingresos[0]?.id)
  const g = S.ingresos.find((x) => x.id === id)
  const month = S.ingresos.filter((x) => new Date(x.ts).getMonth() === new Date().getMonth())
  useKeys((e) => {
    if (e.key === 'F8') {
      e.preventDefault()
      go('ingresos', { view: 'nuevo' })
    }
  }, !ui.modal)
  return (
    <div className="page">
      <ModHead mod="ingresos" title="Ingresos de mercadería" sub={`Últimos días: ${month.length} ingresos · ${money(month.reduce((a, x) => a + x.total, 0))} en costo`}>
        <button className="pill-sm" onClick={() => go('ingresos', { view: 'nuevo' })}>
          Nuevo ingreso <Key k="F8" />
        </button>
      </ModHead>
      <div className="split" style={{ gridTemplateColumns: 'minmax(0,1.5fr) minmax(0,1fr)' }}>
        <div className="card flexcol">
          <div className="scroll">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Proveedor</th>
                  <th className="r">Productos</th>
                  <th className="r">Costo</th>
                </tr>
              </thead>
              <tbody>
                {S.ingresos.map((x) => (
                  <tr key={x.id} className={'click' + (x.id === id ? ' on' : '')} onClick={() => setId(x.id)}>
                    <td className="num">
                      {dayShort(x.ts)} <span className="faint">{hm(x.ts)}</span>
                    </td>
                    <td>
                      {x.supplier}
                      <span className="sub">Cargó {x.by}</span>
                    </td>
                    <td className="r faint">{x.items.length} productos</td>
                    <td className="r num sb">{money(x.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        {g && (
          <div className="card pad col scroll" style={{ gap: 12, borderTop: '4px solid var(--acc)' }}>
            <div>
              <b style={{ fontSize: 18 }}>{g.supplier}</b>
              <div className="faint xs">
                {dayShort(g.ts)} {hm(g.ts)} · Remito {g.remito || '—'} · cargó {g.by}
              </div>
            </div>
            {g.items.map((x, i) => (
              <div key={i} className="kv" style={{ borderBottom: '1px solid var(--line)', paddingBottom: 8 }}>
                <span>
                  <span style={{ color: 'var(--ink)' }}>{x.name}</span>
                  <span className="faint xs num" style={{ display: 'block' }}>
                    {stockTxt(x.qty, x.unit)} × {money(x.cost)}
                    {x.expiry ? ` · vence ${new Date(x.expiry).toLocaleDateString('es-AR')}` : ''}
                  </span>
                </span>
                <span>{money(x.qty * x.cost)}</span>
              </div>
            ))}
            <div className="kv big">
              <span>Total en costo</span>
              <span>{money(g.total)}</span>
            </div>
            {g.notes.map((n) => (
              <div key={n} className="box sm" style={{ padding: '10px 14px' }}>
                <Dot mod="productos" style={{ width: 24, height: 24, fontSize: 12 }} />
                <span className="grow">{n}</span>
                <button className="link" onClick={() => go('productos', { view: 'lista' })}>
                  Ver
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function Nuevo({ back }) {
  const { S, act, ui, go, toast, touch } = useStore()
  const [sup, setSup] = useState(SUPPLIERS[2])
  const [remito, setRemito] = useState('')
  const [rows, setRows] = useState([])
  const [q, setQ] = useState('')
  const [miss, setMiss] = useState(null)
  const by = S.till.cashier || 'Marta'

  const find = (t) => {
    const f = fold(t.trim())
    return S.products.find((p) => p.barcode === f || p.code === f) || S.products.find((p) => fold(p.name).includes(f))
  }
  const addRow = (p) => {
    setRows((r) => (r.some((x) => x.pid === p.id) ? r : [...r, { pid: p.id, qty: p.unit === 'kg' ? '1' : '1', cost: p.cost, expiry: '' }]))
    setQ('')
    setMiss(null)
    requestAnimationFrame(() => document.querySelector(`[data-row="${p.id}"]`)?.focus())
  }
  const upd = (i, k, v) => setRows((r) => r.map((x, j) => (j === i ? { ...x, [k]: v } : x)))
  const total = rows.reduce((a, x) => a + parseNum(x.qty) * (Number(x.cost) || 0), 0)
  const rises = rows.filter((x) => Number(x.cost) > prod(S, x.pid).cost)
  const units = rows.reduce(
    (a, x) => {
      const p = prod(S, x.pid)
      a[p.unit] += parseNum(x.qty)
      return a
    },
    { kg: 0, u: 0 },
  )

  const create = () => {
    const name = miss
    const id = act((d) => {
      const p = { id: 'p' + Date.now(), code: '', barcode: /^\d{6,}$/.test(name) ? name : '', name: /^\d{6,}$/.test(name) ? 'Producto nuevo' : name, cat: 'Almacén', unit: 'u', price: 0, cost: 0, stock: 0, min: 0, expiry: null, supplier: sup, w: 1, costRise: null }
      d.products.push(p)
      return p.id
    })
    setRows((r) => [...r, { pid: id, qty: '1', cost: '', expiry: '', fresh: true }])
    setQ('')
    setMiss(null)
  }

  const ok = () => {
    const items = rows.filter((x) => parseNum(x.qty) > 0)
    if (!items.length) {
      toast('Escaneá al menos un producto')
      return
    }
    const fresh = items.filter((x) => x.fresh)
    const id = act((d) => {
      for (const x of fresh) {
        const p = d.products.find((y) => y.id === x.pid)
        p.cost = Number(x.cost) || 0
        p.price = r10(p.cost * 1.5)
      }
      return confirmIngreso(d, { supplier: sup, remito, items: items.map((x) => ({ pid: x.pid, qty: parseNum(x.qty), cost: Number(x.cost) || 0, expiry: fromIso(x.expiry) })) }, by)
    })
    touch()
    toast(fresh.length ? 'Ingreso confirmado. Revisá el precio de los productos nuevos en Productos' : 'Ingreso confirmado: el stock ya está actualizado')
    back(id)
  }

  useKeys((e) => {
    if (e.key === 'F2') {
      e.preventDefault()
      ok()
    } else if (e.key === 'Escape' && !q) back()
  }, !ui.modal)

  return (
    <div className="cols w460">
      <section className="pane">
        <ModHead mod="ingresos" title="Nuevo ingreso" sub="Escaneá cada producto que llegó y completá cantidad, costo y vencimiento" />
        <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
          <div className="field" style={{ flex: 2, minWidth: 240 }}>
            <Icon n="truck" s={16} />
            <select value={sup} onChange={(e) => setSup(e.target.value)} aria-label="Proveedor">
              {SUPPLIERS.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="field" style={{ flex: 1, minWidth: 180 }}>
            <span className="faint sm">Remito</span>
            <input value={remito} onChange={(e) => setRemito(e.target.value)} placeholder="0003-00012877" />
          </div>
        </div>
        <div className="scan" style={{ position: 'relative' }}>
          <Icon n="scan" s={22} />
          <span className="sep" />
          <input
            autoFocus
            value={q}
            placeholder="Escaneá el siguiente producto"
            aria-label="Escanear producto del ingreso"
            onChange={(e) => (setQ(e.target.value), setMiss(null))}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || !q.trim()) return
              const p = find(q)
              if (p) addRow(p)
              else setMiss(q.trim())
            }}
          />
          <span className="faint xs" style={{ whiteSpace: 'nowrap' }}>
            ¿No existe? Se crea en el momento
          </span>
        </div>
        {miss && (
          <div className="strip alert">
            <Icon n="alert" s={16} />
            <span className="grow">No encontramos “{miss}”.</span>
            <button className="link" onClick={create}>
              Crear “{miss}” y agregarlo
            </button>
          </div>
        )}
        <div className="card flexcol" style={{ flex: 1 }}>
          {rows.length ? (
            <div className="scroll">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th className="r">Cantidad</th>
                    <th className="r">Costo</th>
                    <th className="r">Vence</th>
                    <th className="r">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((x, i) => {
                    const p = prod(S, x.pid)
                    const rise = !x.fresh && Number(x.cost) > p.cost
                    const ed = x.expiry ? dayDiff(fromIso(x.expiry)) : null
                    return [
                      <tr key={x.pid} style={ed != null && ed <= 5 ? { background: 'color-mix(in srgb,var(--acc) 8%,var(--surface))' } : undefined}>
                        <td>
                          {p.name}
                          <span className="sub">
                            {p.code ? p.code + ' · ' : ''}
                            {p.unit === 'kg' ? 'por kg' : 'por unidad'}
                            {x.fresh && ' · producto nuevo'}
                          </span>
                        </td>
                        <td className="r">
                          <span className="row" style={{ justifyContent: 'flex-end', gap: 6 }}>
                            <input data-row={p.id} className="cell-in w90" inputMode="decimal" value={x.qty} onFocus={(e) => e.target.select()} onChange={(e) => upd(i, 'qty', e.target.value.replace(/[^\d,]/g, ''))} aria-label={'Cantidad de ' + p.name} />
                            <span className="faint xs" style={{ width: 16 }}>
                              {p.unit === 'kg' ? 'kg' : 'u.'}
                            </span>
                          </span>
                        </td>
                        <td className="r">
                          <MoneyInput className="cell-in" value={x.cost} onChange={(v) => upd(i, 'cost', v)} aria-label={'Costo de ' + p.name} />
                        </td>
                        <td className="r">
                          <input type="date" className="cell-in w130" style={{ fontWeight: 500 }} value={x.expiry} onChange={(e) => upd(i, 'expiry', e.target.value)} aria-label={'Vencimiento de ' + p.name} />
                        </td>
                        <td className="r num sb">{money(parseNum(x.qty) * (Number(x.cost) || 0))}</td>
                      </tr>,
                      (rise || (ed != null && ed <= 5)) && (
                        <tr key={x.pid + 'n'}>
                          <td colSpan={5} style={{ paddingTop: 0, borderTop: 0 }}>
                            {rise && (
                              <span className="tag" style={{ borderColor: 'transparent', background: 'var(--tint)', color: 'var(--ink)' }}>
                                <Icon n="trend" s={14} style={{ marginRight: 6 }} />
                                Costo anterior {money(p.cost)} · subió {Math.round(((x.cost - p.cost) / p.cost) * 1000) / 10} %. Al confirmar te sugerimos precio nuevo.
                              </span>
                            )}
                            {ed != null && ed <= 5 && (
                              <span className="red sm row" style={{ gap: 6, marginTop: rise ? 6 : 0 }}>
                                <Icon n="alert" s={14} /> Vence en {ed} {ed === 1 ? 'día' : 'días'}. Va a aparecer en las alertas de Inicio.
                              </span>
                            )}
                          </td>
                        </tr>
                      ),
                    ]
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty">
              <b>Todavía no cargaste productos</b>
              <span className="sm">Probá escribir “tybo”, “leche” o un código como 302 y Enter</span>
            </div>
          )}
        </div>
        <Keys list={[['Tab', 'Siguiente campo'], ['F2', 'Confirmar'], ['Esc', 'Descartar ingreso']]} />
      </section>
      <aside className="side">
        <p className="cap">Total del ingreso</p>
        <div className="total">{money(total)}</div>
        <span className="muted sm">
          {rows.length} {rows.length === 1 ? 'producto' : 'productos'} · costo, no precio de venta
        </span>
        <div className="col" style={{ gap: 8, borderTop: '1px solid var(--line)', paddingTop: 14 }}>
          <div className="kv sm">
            <span>Suma al stock</span>
            <span>{[units.kg ? stockTxt(units.kg, 'kg') : '', units.u ? units.u + ' unidades' : ''].filter(Boolean).join(' y ') || '—'}</span>
          </div>
          <div className="kv sm">
            <span>Proveedor</span>
            <span>{sup}</span>
          </div>
          <div className="kv sm">
            <span>Fecha</span>
            <span>
              {longDate(Date.now()).split(' ').slice(0, 2).join(' ')}, {hm(Date.now())}
            </span>
          </div>
          <div className="kv sm">
            <span>Lo carga</span>
            <span>{by}</span>
          </div>
        </div>
        {rises.length > 0 && (
          <div className="box sm" style={{ background: 'var(--tint)', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
            <b>
              {rises.length} {rises.length === 1 ? 'producto subió' : 'productos subieron'} de costo
            </b>
            <span className="muted xs">Al confirmar vas a ver el precio sugerido en la ficha y decidís si lo cambiás.</span>
          </div>
        )}
        <div className="spacer" />
        <button className="pill" disabled={!rows.length} onClick={ok}>
          Confirmar ingreso <Key k="F2" />
        </button>
        <button className="link" style={{ alignSelf: 'center', fontWeight: 500 }} onClick={() => back()}>
          Descartar
        </button>
      </aside>
    </div>
  )
}
