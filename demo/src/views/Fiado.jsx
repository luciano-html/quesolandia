import { useEffect, useState } from 'react'
import { Icon, Key, MEDIOS, dayShort, fold, hm, money, signed } from '../lib.jsx'
import { cust, debt, fiadoPayment, useKeys, useStore } from '../store.jsx'
import { ModHead, Modal, MoneyInput } from '../ui.jsx'

export default function Fiado() {
  const { S, ui, openModal } = useStore()
  const [q, setQ] = useState('')
  const [id, setId] = useState(ui.params.fiado?.id || S.customers[0].id)
  useEffect(() => {
    if (ui.params.fiado?.id) setId(ui.params.fiado.id)
  }, [ui.params.fiado])
  const list = S.customers.filter((c) => fold(c.name).includes(fold(q))).sort((a, b) => debt(b) - debt(a))
  const c = cust(S, id)
  const total = S.customers.reduce((a, x) => a + Math.max(0, debt(x)), 0)
  const owing = S.customers.filter((x) => debt(x) > 0).length
  const over = S.customers.filter((x) => debt(x) > x.limit).length
  useKeys((e) => {
    if (e.key === 'F2' && c) {
      e.preventDefault()
      openModal('pago', { cid: c.id })
    }
  }, !ui.modal)

  const d = c ? debt(c) : 0
  let run = d
  const moves = c ? [...c.moves].sort((a, b) => b.ts - a.ts).map((m) => {
    const row = { ...m, saldo: run }
    run -= m.amount
    return row
  }) : []

  return (
    <div className="page">
      <ModHead mod="fiado" title="Fiado" sub={`Te deben ${money(total)} entre ${owing} clientes · ${over} ${over === 1 ? 'pasó' : 'pasaron'} su límite`}>
        <button className="ghost" onClick={() => openModal('nuevoCliente')}>
          <Icon n="userPlus" s={16} /> Nuevo cliente
        </button>
      </ModHead>
      <div className="split">
        <div className="card flexcol">
          <div style={{ padding: 14, borderBottom: '1px solid var(--line)' }}>
            <div className="field">
              <Icon n="search" s={16} />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscá un cliente" aria-label="Buscar cliente" />
            </div>
          </div>
          <div className="scroll">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th className="r">Debe</th>
                  <th className="r">Del límite</th>
                </tr>
              </thead>
              <tbody>
                {list.map((x) => {
                  const dx = debt(x)
                  const last = x.moves.length ? Math.max(...x.moves.map((m) => m.ts)) : null
                  return (
                    <tr key={x.id} className={'click' + (x.id === id ? ' on' : '')} onClick={() => setId(x.id)}>
                      <td>
                        {x.name}
                        <span className="sub">Último movimiento: {last ? dayShort(last) : 'nunca'}</span>
                      </td>
                      <td className={'r num sb' + (dx > x.limit ? ' red' : '')}>{money(dx)}</td>
                      <td className="r">
                        <div className={'lim' + (dx > x.limit ? ' over' : '')}>
                          <i style={{ width: Math.min(100, (dx / x.limit) * 100) + '%' }} />
                        </div>
                        <span className="faint xs num">de {money(x.limit)}</span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        {c && (
          <div className="card pad col scroll" style={{ gap: 14, borderTop: '4px solid var(--acc)' }}>
            <div className="row" style={{ alignItems: 'flex-start' }}>
              <div className="grow">
                <b style={{ fontSize: 20 }}>{c.name}</b>
                <div className="faint xs">
                  Cliente desde {c.since}
                  {c.phone && ` · Tel. ${c.phone}`}
                </div>
              </div>
              <button className="link" onClick={() => openModal('limite', { cid: c.id })}>
                Editar límite
              </button>
            </div>
            <div className="row" style={{ alignItems: 'flex-end' }}>
              <div className="grow">
                <p className="cap">Debe</p>
                <div className="total" style={{ fontSize: 52 }}>
                  {money(d)}
                </div>
              </div>
              <button className="pill-sm" onClick={() => openModal('pago', { cid: c.id })} disabled={d <= 0}>
                Registrar pago <Key k="F2" />
              </button>
            </div>
            {d > c.limit && (
              <div className="strip alert">
                <Icon n="alert" s={16} />
                <span>
                  <b>Pasó el límite por {money(d - c.limit)}.</b> Puede seguir comprando. Caja avisa en cada venta.
                </span>
              </div>
            )}
            <table className="tbl dense" style={{ marginTop: 4 }}>
              <thead>
                <tr>
                  <th style={{ paddingLeft: 0 }}>Movimiento</th>
                  <th className="r">Importe</th>
                  <th className="r" style={{ paddingRight: 0 }}>
                    Saldo
                  </th>
                </tr>
              </thead>
              <tbody>
                {moves.map((m) => (
                  <tr key={m.id}>
                    <td style={{ paddingLeft: 0 }}>
                      <span className={m.amount < 0 ? 'sb' : ''}>{m.text}</span>
                      <span className="sub">
                        {dayShort(m.ts)} {hm(m.ts)}
                      </span>
                    </td>
                    <td className="r num" style={m.amount < 0 ? { color: '#2F7D4F', fontWeight: 600 } : undefined}>
                      {signed(m.amount)}
                    </td>
                    <td className="r num faint" style={{ paddingRight: 0 }}>
                      {money(m.saldo)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!moves.length && <span className="faint sm">Sin movimientos todavía.</span>}
          </div>
        )}
      </div>
    </div>
  )
}

const PMED = [
  ['efectivo', 'cash'],
  ['mp', 'card'],
  ['transf', 'bank'],
]

function PagoModal({ cid }) {
  const { S, act, closeModal, toast, touch } = useStore()
  const c = cust(S, cid)
  const d = debt(c)
  const [amt, setAmt] = useState('')
  const [med, setMed] = useState('efectivo')
  const n = Number(amt) || 0
  const after = d - n
  const ok = () => {
    if (!n) return
    act((s) => fiadoPayment(s, cid, n, med))
    touch()
    toast(`Pago de ${money(n)} registrado en la cuenta de ${c.name}`)
    closeModal()
  }
  return (
    <Modal mod="fiado" title={`Pago de ${c.name}`} sub={`Debe ${money(d)}`} onEnter={ok}>
      <div>
        <span className="lbl">Cuánto paga</span>
        <div className="bigin">
          <MoneyInput auto value={amt} onChange={setAmt} aria-label="Monto del pago" />
          <button className="chip" style={{ flex: 'none' }} onClick={() => setAmt(d)}>
            Paga todo: {money(d)}
          </button>
        </div>
      </div>
      <div>
        <span className="lbl">Cómo paga</span>
        <div className="opts">
          {PMED.map(([k, ic]) => (
            <button key={k} className={'opt' + (med === k ? ' on' : '')} onClick={() => setMed(k)}>
              <Icon n={ic} /> {MEDIOS[k]}
            </button>
          ))}
        </div>
      </div>
      <div className="box">
        <div className="grow">
          <div className="muted">Después del pago debe</div>
          <div className="faint xs">{after <= c.limit ? `Queda dentro del límite de ${money(c.limit)}` : `Sigue arriba del límite de ${money(c.limit)}`}</div>
        </div>
        <b>{money(after)}</b>
      </div>
      <button className="pill h60" disabled={!n} onClick={ok}>
        {n ? `Registrar pago de ${money(n)}` : 'Registrar pago'} <Key k="Enter" />
      </button>
      <span className="faint xs" style={{ textAlign: 'center' }}>
        {med === 'efectivo' ? 'El efectivo entra a la caja de hoy y se cuenta en el cierre.' : 'Este pago no pasa por el cajón.'}
      </span>
    </Modal>
  )
}

function NuevoClienteModal() {
  const { act, closeModal, toast, go } = useStore()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [limit, setLimit] = useState(20000)
  const ok = () => {
    if (!name.trim()) return
    const id = act((d) => {
      const c = { id: 'c' + Date.now(), name: name.trim(), phone, limit: Number(limit) || 0, since: new Intl.DateTimeFormat('es-AR', { month: 'long' }).format(new Date()), moves: [] }
      d.customers.push(c)
      return c.id
    })
    toast(`${name.trim()} ya puede comprar fiado`)
    go('fiado', { id })
  }
  return (
    <Modal mod="fiado" title="Nuevo cliente" sub="Para anotarle fiado desde Caja" onEnter={ok}>
      <label>
        <span className="lbl">Nombre</span>
        <div className="field">
          <input data-auto value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej.: Marta del 3.º B" />
        </div>
      </label>
      <div className="formgrid" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <label>
          <span className="lbl">Teléfono (opcional)</span>
          <div className="field">
            <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" />
          </div>
        </label>
        <label>
          <span className="lbl">Límite de fiado</span>
          <div className="field r">
            <MoneyInput value={limit} onChange={setLimit} />
          </div>
          <div className="hint">Pasarlo avisa, no bloquea</div>
        </label>
      </div>
      <button className="pill h60" disabled={!name.trim()} onClick={ok}>
        Crear cliente <Key k="Enter" />
      </button>
    </Modal>
  )
}

function LimiteModal({ cid }) {
  const { S, act, closeModal, toast } = useStore()
  const c = cust(S, cid)
  const [v, setV] = useState(c.limit)
  const ok = () => {
    act((d) => void (d.customers.find((x) => x.id === cid).limit = Number(v) || 0))
    toast('Límite actualizado')
    closeModal()
  }
  return (
    <Modal mod="fiado" title={`Límite de ${c.name}`} sub={`Hoy debe ${money(debt(c))}`} onEnter={ok}>
      <MoneyInput big auto value={v} onChange={setV} aria-label="Límite" />
      <button className="pill h60" onClick={ok}>
        Guardar límite <Key k="Enter" />
      </button>
    </Modal>
  )
}

export const FIADO_MODALS = { pago: PagoModal, nuevoCliente: NuevoClienteModal, limite: LimiteModal }
