import { useMemo, useState } from 'react'
import { CATS, SUPPLIERS } from '../data.js'
import { Icon, Key, dayShort, ddmm, fold, fromIso, hm, isoDay, markup, money, parseNum, pct, r10, stockTxt } from '../lib.jsx'
import { expDays, expSoon, lowStock, prod, saleNo, useKeys, useStore } from '../store.jsx'
import { Back, ModHead, Modal, MoneyInput } from '../ui.jsx'

export default function Productos() {
  const { ui, go } = useStore()
  const p = ui.params.productos || { view: 'lista' }
  if (p.view === 'ficha') return <Ficha key={p.id + (p.seed || '')} id={p.id} seed={p.seed} back={() => go('productos', { view: 'lista' })} />
  if (p.view === 'reponer') return <Reponer back={() => go('productos', { view: 'lista' })} />
  return <Lista />
}

function Lista() {
  const { S, ui, go } = useStore()
  const [q, setQ] = useState('')
  const [f, setF] = useState('todos')
  const low = S.products.filter(lowStock)
  const soon = S.products.filter(expSoon)
  const filters = [['todos', 'Todos', S.products.length], ['bajo', 'Bajo mínimo', low.length], ['vence', 'Por vencer', soon.length], ...CATS.map((c) => [c, c, S.products.filter((p) => p.cat === c).length])]
  const list = S.products.filter((p) => {
    if (f === 'bajo' && !lowStock(p)) return false
    if (f === 'vence' && !expSoon(p)) return false
    if (CATS.includes(f) && p.cat !== f) return false
    const t = fold(q.trim())
    return !t || fold(p.name).includes(t) || p.code === t || p.barcode.startsWith(t)
  })
  useKeys((e) => {
    if (e.key === 'F8') {
      e.preventDefault()
      go('productos', { view: 'ficha', id: 'new' })
    }
  }, !ui.modal)
  return (
    <div className="page">
      <ModHead mod="productos" title="Productos y stock" sub={`${S.products.length} productos · ${low.length} bajo el mínimo · ${soon.length} vencen en 5 días`}>
        <button className="ghost" onClick={() => go('productos', { view: 'reponer' })}>
          <Icon n="clipboard" s={16} /> Lista para reponer
        </button>
        <button className="pill-sm" onClick={() => go('productos', { view: 'ficha', id: 'new' })}>
          Nuevo producto <Key k="F8" />
        </button>
      </ModHead>
      <div className="row" style={{ flexWrap: 'wrap', gap: 12 }}>
        <div className="field" style={{ width: 300 }}>
          <Icon n="search" s={16} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscá por nombre o escaneá el código" aria-label="Buscar producto" autoFocus />
        </div>
        <div className="chips">
          {filters.map(([k, t, n]) => (
            <button key={k} className={'chip' + (f === k ? ' on' : '')} onClick={() => setF(k)}>
              {t} <span className="n">{n}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="card flexcol" style={{ flex: 1 }}>
        <div className="scroll">
          <table className="tbl dense">
            <thead>
              <tr>
                <th>Código</th>
                <th>Producto</th>
                <th>Se vende</th>
                <th className="r">Precio</th>
                <th className="r">Costo</th>
                <th className="r">Margen</th>
                <th className="r">Stock</th>
                <th className="r">Mínimo</th>
                <th className="r">Vence</th>
              </tr>
            </thead>
            <tbody>
              {list.map((p) => {
                const d = expDays(p)
                return (
                  <tr key={p.id} className="click" onClick={() => go('productos', { view: 'ficha', id: p.id })}>
                    <td className="faint num">{p.code || '…' + p.barcode.slice(-4)}</td>
                    <td>
                      {p.name}
                      {p.costRise && (
                        <span className="sub" style={{ color: 'var(--acc)' }}>
                          Subió el costo · revisá el precio
                        </span>
                      )}
                    </td>
                    <td className="faint">{p.unit === 'kg' ? 'por kg' : 'por unidad'}</td>
                    <td className="r num">{money(p.price)}</td>
                    <td className="r num faint">{money(p.cost)}</td>
                    <td className="r num faint">{pct(markup(p.price, p.cost))}</td>
                    <td className={'r num' + (lowStock(p) ? ' red sb' : '')}>
                      {lowStock(p) && <span className="rdot" />}
                      {stockTxt(p.stock, p.unit)}
                    </td>
                    <td className="r num faint">{stockTxt(p.min, p.unit)}</td>
                    <td className="r num">{d == null ? <span className="faint">—</span> : d <= 5 ? <span className="tag red">{ddmm(p.expiry)}</span> : <span className="faint">{ddmm(p.expiry)}</span>}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {!list.length && <div className="empty">No hay productos con ese filtro.</div>}
        </div>
        <div className="row xs faint" style={{ padding: '10px 22px', borderTop: '1px solid var(--line)' }}>
          <span className="grow">
            Mostrando {list.length} de {S.products.length} · tocá una fila para abrir la ficha · los precios incluyen IVA
          </span>
          <span>Datos de ejemplo</span>
        </div>
      </div>
    </div>
  )
}

const blank = (seedText) => {
  const isCode = /^\d{6,}$/.test(seedText || '')
  return { id: null, code: '', barcode: isCode ? seedText : '', name: isCode ? '' : seedText || '', cat: 'Almacén', unit: 'u', price: '', cost: '', stock: 0, min: 0, expiry: null, supplier: SUPPLIERS[5], costRise: null, w: 1 }
}

function Ficha({ id, seed, back }) {
  const { S, act, ui, toast, openModal } = useStore()
  const orig = id === 'new' ? null : prod(S, id)
  const [d, setD] = useState(() => (orig ? { ...orig } : blank(seed)))
  const set = (k) => (v) => setD((o) => ({ ...o, [k]: v }))
  const dirty = !orig || JSON.stringify({ ...orig, stock: 0, costRise: 0 }) !== JSON.stringify({ ...d, stock: 0, costRise: 0 })
  const live = orig ? prod(S, id) : null
  const m = markup(Number(d.price) || 0, Number(d.cost) || 0)
  const moves = useMemo(() => {
    if (!orig) return []
    const out = []
    for (const s of S.sales) for (const x of s.items) if (x.pid === id) out.push({ ts: s.ts, t: `Venta ${saleNo(s.n)}${s.voided ? ' (anulada)' : ''}`, q: -x.qty })
    for (const g of S.ingresos) for (const x of g.items) if (x.pid === id) out.push({ ts: g.ts, t: 'Ingreso ' + g.supplier, q: x.qty })
    return out.sort((a, b) => b.ts - a.ts).slice(0, 7)
  }, [S, id, orig])

  const save = () => {
    if (!d.name.trim() || !Number(d.price)) {
      toast('Faltan el nombre y el precio de venta')
      return
    }
    act((s) => {
      const clean = { ...d, price: Number(d.price), cost: Number(d.cost) || 0, min: parseNum(d.min) }
      if (orig) Object.assign(s.products.find((p) => p.id === id), { ...clean, stock: s.products.find((p) => p.id === id).stock, costRise: d.costRise })
      else s.products.push({ ...clean, id: 'p' + Date.now() })
    })
    toast(orig ? 'Cambios guardados' : `${d.name} quedó creado`)
    back()
  }
  useKeys((e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      save()
    } else if (e.key === 'Escape') back()
  }, !ui.modal)

  const cr = d.costRise
  return (
    <div className="page">
      <Back onClick={back} label="Productos" here={orig ? orig.name : 'Nuevo producto'} />
      <ModHead mod="productos" title={d.name || 'Nuevo producto'} sub={orig ? `${d.code ? 'Código ' + d.code + ' · ' : ''}${d.cat} · se vende ${d.unit === 'kg' ? 'por kg' : 'por unidad'}` : 'Completá lo básico: nombre, cómo se vende y precio'}>
        <button className="link" style={{ fontWeight: 500, textDecoration: 'none' }} onClick={back}>
          {dirty ? 'Descartar cambios' : 'Volver'}
        </button>
        <button className="pill-sm" onClick={save}>
          Guardar <Key k="Ctrl Enter" />
        </button>
      </ModHead>
      <div className="split" style={{ gridTemplateColumns: 'minmax(0,1.6fr) minmax(0,1fr)' }}>
        <div className="card pad col scroll" style={{ gap: 22 }}>
          <p className="cap">Datos</p>
          <div className="formgrid">
            <label className="s2">
              <span className="lbl">Nombre</span>
              <div className="field">
                <input value={d.name} onChange={(e) => set('name')(e.target.value)} autoFocus={!orig} />
              </div>
            </label>
            <div className="formgrid" style={{ gridTemplateColumns: '1fr 1.6fr', gap: 12 }}>
              <label>
                <span className="lbl">Código corto</span>
                <div className="field">
                  <input value={d.code} onChange={(e) => set('code')(e.target.value.replace(/\D/g, '').slice(0, 4))} />
                </div>
                <div className="hint">Para tipear en Caja</div>
              </label>
              <label>
                <span className="lbl">Código de barras</span>
                <div className="field">
                  <input value={d.barcode} placeholder="—" onChange={(e) => set('barcode')(e.target.value.replace(/\D/g, ''))} />
                </div>
                <div className="hint">Escaneá para cargarlo</div>
              </label>
            </div>
            <label>
              <span className="lbl">Categoría</span>
              <div className="field">
                <select value={d.cat} onChange={(e) => set('cat')(e.target.value)}>
                  {CATS.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
            </label>
            <label>
              <span className="lbl">Proveedor</span>
              <div className="field">
                <select value={d.supplier} onChange={(e) => set('supplier')(e.target.value)}>
                  {SUPPLIERS.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
            </label>
            <div>
              <span className="lbl">Se vende</span>
              <div className="seg" style={{ width: '100%' }}>
                {[
                  ['kg', 'Por kg'],
                  ['u', 'Por unidad'],
                ].map(([k, t]) => (
                  <button key={k} style={{ flex: 1 }} className={d.unit === k ? 'on' : ''} onClick={() => set('unit')(k)}>
                    {t}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <p className="cap" style={{ borderTop: '1px solid var(--line)', paddingTop: 18 }}>
            Precio
          </p>
          <div className="formgrid">
            <label>
              <span className="lbl">Costo {d.unit === 'kg' ? 'por kg' : 'por unidad'}</span>
              <div className="field r">
                <MoneyInput value={d.cost} onChange={set('cost')} />
              </div>
              {cr && <div className="hint num">Antes {money(cr.old)} · subió en un ingreso</div>}
            </label>
            <label>
              <span className="lbl">Precio de venta {d.unit === 'kg' ? 'por kg' : ''}</span>
              <div className="field r">
                <MoneyInput value={d.price} onChange={set('price')} />
              </div>
              {d.unit === 'kg' && <div className="hint">En Caja se redondea a $10</div>}
            </label>
            <label>
              <span className="lbl">Margen sobre el costo</span>
              <div className="field r">
                <input
                  inputMode="numeric"
                  value={Number(d.cost) ? Math.round(m) : ''}
                  onChange={(e) => {
                    const v = parseNum(e.target.value)
                    if (Number(d.cost)) set('price')(r10(d.cost * (1 + v / 100)))
                  }}
                />
                <span className="u">%</span>
              </div>
              <div className="hint">Cambiarlo recalcula el precio</div>
            </label>
          </div>
          <p className="cap" style={{ borderTop: '1px solid var(--line)', paddingTop: 18 }}>
            Stock
          </p>
          <div className="formgrid">
            <div>
              <span className="lbl">Stock actual</span>
              <div className="field ro r">
                <input readOnly value={live ? stockTxt(live.stock, d.unit) : '0'} className="num" />
              </div>
              <div className="hint">Se mueve solo con ventas e ingresos</div>
            </div>
            <label>
              <span className="lbl">Stock mínimo</span>
              <div className="field r">
                <input inputMode="decimal" value={String(d.min).replace('.', ',')} onChange={(e) => set('min')(e.target.value.replace(/[^\d,]/g, ''))} />
                <span className="u">{d.unit === 'kg' ? 'kg' : 'u.'}</span>
              </div>
              <div className="hint">Debajo de esto avisa en Inicio</div>
            </label>
            <label>
              <span className="lbl">Próximo vencimiento</span>
              <div className="field">
                <input type="date" value={d.expiry ? isoDay(d.expiry) : ''} onChange={(e) => set('expiry')(fromIso(e.target.value))} />
              </div>
              <div className="hint">Avisa 5 días antes</div>
            </label>
          </div>
        </div>

        <div className="col" style={{ gap: 18, overflow: 'auto' }}>
          {cr && (
            <div className="card pad col" style={{ gap: 10, background: 'var(--tint)', borderColor: 'transparent' }}>
              <b className="row" style={{ gap: 8, color: 'var(--acc)' }}>
                <Icon n="trend" /> Subió el costo
              </b>
              <span className="muted sm">Para mantener el margen del {pct(markup(orig.price, cr.old))}, el precio sugerido es:</span>
              <div className="total" style={{ fontSize: 44 }}>
                {money(cr.suggested)}
                <span className="faint" style={{ fontSize: 18, fontWeight: 400 }}>
                  {d.unit === 'kg' ? ' / kg' : ''}
                </span>
              </div>
              <div className="row">
                <button className="pill-sm grow" style={{ justifyContent: 'center' }} onClick={() => setD((o) => ({ ...o, price: cr.suggested, costRise: null }))}>
                  Usar {money(cr.suggested)}
                </button>
                <button className="ghost grow" style={{ justifyContent: 'center' }} onClick={() => setD((o) => ({ ...o, costRise: null }))}>
                  Dejar {money(orig.price)}
                </button>
              </div>
              <span className="faint xs">Decidís vos: el precio no cambia hasta que guardes.</span>
            </div>
          )}
          {orig && (
            <div className="card pad col" style={{ gap: 4 }}>
              <p className="cap" style={{ marginBottom: 6 }}>
                Últimos movimientos
              </p>
              {moves.map((x, i) => (
                <div key={i} className="kv" style={{ padding: '7px 0', borderBottom: '1px solid var(--line)' }}>
                  <span>
                    <span style={{ color: 'var(--ink)' }}>{x.t}</span>
                    <span className="faint xs" style={{ display: 'block' }}>
                      {dayShort(x.ts)} {hm(x.ts)}
                    </span>
                  </span>
                  <span>
                    {x.q > 0 ? '+' : '−'}
                    {stockTxt(Math.abs(Math.round(x.q * 1000) / 1000), d.unit)}
                  </span>
                </div>
              ))}
              {!moves.length && <span className="faint sm">Todavía no tiene movimientos.</span>}
              <button className="link" style={{ marginTop: 12, alignSelf: 'flex-start' }} onClick={() => openModal('ajuste', { pid: id })}>
                Ajustar stock a mano
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function Reponer({ back }) {
  const { S, toast } = useStore()
  const low = S.products.filter(lowStock)
  const sugg = (p) => (p.unit === 'kg' ? Math.ceil(p.min * 2 - p.stock) : Math.max(1, Math.ceil(p.min * 2 - p.stock)))
  const [pick, setPick] = useState(() => Object.fromEntries(low.map((p) => [p.id, { on: true, q: sugg(p) }])))
  const groups = SUPPLIERS.map((s) => [s, low.filter((p) => p.supplier === s)]).filter(([, l]) => l.length)
  const copy = async () => {
    const txt = groups
      .map(([s, l]) => `${s}\n${l.filter((p) => pick[p.id]?.on).map((p) => `- ${p.name}: ${pick[p.id].q} ${p.unit === 'kg' ? 'kg' : 'u.'}`).join('\n')}`)
      .join('\n\n')
    try {
      await navigator.clipboard.writeText(txt)
      toast('Lista copiada: pegala en WhatsApp o en un mail al proveedor')
    } catch {
      toast('No se pudo copiar desde acá; seleccioná la lista a mano')
    }
  }
  return (
    <div className="page">
      <Back onClick={back} label="Productos" here="Lista para reponer" />
      <ModHead mod="productos" title="Lista para reponer" sub={`${low.length} productos bajo el mínimo o justo en el mínimo, agrupados por proveedor`}>
        <button className="pill-sm" onClick={copy}>
          <Icon n="copy" s={16} /> Copiar lista para el pedido
        </button>
      </ModHead>
      <div className="col scroll" style={{ gap: 14 }}>
        {groups.map(([s, l]) => {
          const last = S.ingresos.find((g) => g.supplier === s)
          return (
            <div key={s} className="card">
              <div className="row" style={{ padding: '14px 22px', borderBottom: '1px solid var(--line)' }}>
                <Icon n="truck" />
                <b className="grow">{s}</b>
                <span className="faint xs">{last ? `Último ingreso: ${dayShort(last.ts).toLowerCase()}` : 'Sin ingresos recientes'}</span>
              </div>
              <table className="tbl dense">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th className="r">Hay</th>
                    <th className="r">Mínimo</th>
                    <th className="r">Pedir</th>
                  </tr>
                </thead>
                <tbody>
                  {l.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <label className="row" style={{ gap: 10 }}>
                          <input type="checkbox" checked={pick[p.id]?.on ?? false} onChange={(e) => setPick((o) => ({ ...o, [p.id]: { ...o[p.id], on: e.target.checked } }))} style={{ width: 18, height: 18, accentColor: 'var(--acc)' }} />
                          {p.name}
                        </label>
                      </td>
                      <td className="r num red sb">{stockTxt(p.stock, p.unit)}</td>
                      <td className="r num faint">{stockTxt(p.min, p.unit)}</td>
                      <td className="r">
                        <span className="row" style={{ justifyContent: 'flex-end', gap: 6 }}>
                          <input className="cell-in w90" inputMode="numeric" value={pick[p.id]?.q ?? ''} onChange={(e) => setPick((o) => ({ ...o, [p.id]: { ...o[p.id], q: e.target.value.replace(/\D/g, '') } }))} aria-label={'Pedir ' + p.name} />
                          <span className="faint sm" style={{ width: 20 }}>
                            {p.unit === 'kg' ? 'kg' : 'u.'}
                          </span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        })}
        {!groups.length && <div className="empty">No hay nada para reponer.</div>}
        <span className="faint xs">La cantidad a pedir sugiere llegar al doble del mínimo. Podés cambiarla antes de copiar. Cuando llegue la mercadería, cargala en Ingresos.</span>
      </div>
    </div>
  )
}

function AjusteModal({ pid }) {
  const { S, act, closeModal, toast, touch } = useStore()
  const p = prod(S, pid)
  const [v, setV] = useState(String(p.stock).replace('.', ','))
  const [why, setWhy] = useState('Conté y no coincidía')
  const n = parseNum(v)
  const ok = () => {
    act((d) => void (d.products.find((x) => x.id === pid).stock = n))
    touch()
    toast(`Stock de ${p.name} ajustado a ${stockTxt(n, p.unit)}`)
    closeModal()
  }
  return (
    <Modal mod="productos" title="Ajustar stock a mano" sub={`${p.name} · hoy figura ${stockTxt(p.stock, p.unit)}`} onEnter={ok}>
      <div className="bigin">
        <input data-auto inputMode="decimal" value={v} aria-label="Stock real" onChange={(e) => setV(e.target.value.replace(/[^\d,]/g, ''))} />
        <span className="u">{p.unit === 'kg' ? 'kg' : 'unidades'}</span>
      </div>
      <div className="chips">
        {['Conté y no coincidía', 'Se rompió o se tiró', 'Consumo propio'].map((t) => (
          <button key={t} className={'chip' + (why === t ? ' sel' : '')} onClick={() => setWhy(t)}>
            {t}
          </button>
        ))}
      </div>
      <button className="pill h60" onClick={ok}>
        Guardar stock real <Key k="Enter" />
      </button>
    </Modal>
  )
}

export const PROD_MODALS = { ajuste: AjusteModal }
