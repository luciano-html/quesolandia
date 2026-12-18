import { useState } from 'react'
import { CASHIERS } from '../data.js'
import { Dot, Icon, Key, dayShort, hm, longDate, money } from '../lib.jsx'
import { expectedCash, summary, useKeys, useStore, valid } from '../store.jsx'
import { ModHead, Modal, MoneyInput } from '../ui.jsx'

const BILLS = [20000, 10000, 2000, 1000, 500, 200, 100]

export default function Cierre() {
  const { S } = useStore()
  if (S.closed) return <Cerrada />
  if (!S.till.open) return <Abrir />
  return <Contar />
}

function Contar() {
  const { S, act, ui, openModal } = useStore()
  const [cnt, setCnt] = useState({})
  const [coins, setCoins] = useState('')
  const [motivo, setMotivo] = useState('')
  const e = expectedCash(S)
  const counted = BILLS.reduce((a, b) => a + b * (Number(cnt[b]) || 0), 0) + (Number(coins) || 0)
  const diff = counted - e.total
  const can = counted > 0 && (diff === 0 || motivo.trim())
  const t = S.till

  const close = () => {
    if (!can) return
    act((d) => {
      const ex = expectedCash(d)
      const v = valid(d.sales.filter((s) => s.ts >= d.till.openedAt))
      const sm = summary(d.sales.filter((s) => s.ts >= d.till.openedAt))
      const left = Math.min(20000, counted)
      d.closed = {
        openedAt: d.till.openedAt,
        closedAt: Date.now(),
        cashier: d.till.cashier,
        expected: ex.total,
        counted,
        diff,
        motivo: motivo.trim(),
        left,
        taken: counted - left,
        sold: sm.total,
        count: v.length,
        profit: sm.profit,
        voided: sm.voided,
        byMedio: sm.byMedio,
        movements: [{ ts: d.till.openedAt, t: `Apertura · ${d.till.cashier}`, v: d.till.openAmount }, ...d.till.movements.map((m) => ({ ts: m.ts, t: `${m.type === 'retiro' ? 'Retiro' : 'Gasto'}: ${m.reason.toLowerCase()}`, v: -m.amount })), { ts: Date.now(), t: 'Cierre · contado', v: counted }],
      }
      d.till = { ...d.till, open: false, openedAt: null, movements: [], autoOpened: false, lastClose: { ts: Date.now(), cashier: d.till.cashier, sold: sm.total, taken: counted - left, left, diff } }
    })
  }
  useKeys((ev) => {
    if (ev.key === 'F2') {
      ev.preventDefault()
      close()
    }
  }, !ui.modal)

  const example = () => {
    let rest = e.total - 450
    const c = {}
    for (const b of BILLS) {
      c[b] = Math.floor(rest / b)
      rest -= c[b] * b
    }
    setCnt(c)
    setCoins(rest)
  }

  return (
    <div className="cols w460">
      <section className="pane">
        <ModHead mod="cierre" title="Cierre de caja" sub={`${longDate(Date.now())} · contá los billetes del cajón`}>
          <button className="link" style={{ fontWeight: 500 }} onClick={example}>
            Cargar un conteo de ejemplo
          </button>
        </ModHead>
        <div className="card flexcol" style={{ flex: 1 }}>
          <div className="scroll">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Billete</th>
                  <th className="r">Cantidad</th>
                  <th className="r">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {BILLS.map((b, i) => (
                  <tr key={b}>
                    <td className="num" style={{ fontSize: 20, fontWeight: 600 }}>
                      {money(b)}
                    </td>
                    <td className="r">
                      <input
                        className="cell-in"
                        inputMode="numeric"
                        autoFocus={i === 0}
                        value={cnt[b] ?? ''}
                        placeholder="0"
                        aria-label={'Billetes de ' + money(b)}
                        onFocus={(ev) => ev.target.select()}
                        onChange={(ev) => setCnt((o) => ({ ...o, [b]: ev.target.value.replace(/\D/g, '') }))}
                        onKeyDown={(ev) => {
                          if (ev.key === 'Enter') document.querySelectorAll('.cell-in')[i + 1]?.focus()
                        }}
                      />
                    </td>
                    <td className="r num" style={{ fontSize: 18, fontWeight: 600, width: 160 }}>
                      {cnt[b] ? money(b * cnt[b]) : <span className="faint">—</span>}
                    </td>
                  </tr>
                ))}
                <tr>
                  <td className="muted">Monedas sueltas</td>
                  <td />
                  <td className="r">
                    <MoneyInput className="cell-in w130" value={coins} onChange={setCoins} aria-label="Monedas sueltas" />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>
      <aside className="side">
        <p className="cap">Esperado en efectivo</p>
        <div className="kv sm">
          <span>
            Caja inicial ({hm(e.from)}){' '}
            {t.autoOpened && (
              <button className="link xs" onClick={() => openModal('inicial')}>
                corregir
              </button>
            )}
          </span>
          <span>{money(e.open)}</span>
        </div>
        <div className="kv sm">
          <span>Ventas en efectivo</span>
          <span>+{money(e.sales)}</span>
        </div>
        <div className="kv sm">
          <span>Pagos de fiado en efectivo</span>
          <span>+{money(e.fiado)}</span>
        </div>
        {e.movements.map((m) => (
          <div key={m.id} className="kv sm">
            <span>
              {m.type === 'retiro' ? 'Retiro' : 'Gasto'}: {m.reason.toLowerCase()}
            </span>
            <span>{money(-m.amount)}</span>
          </div>
        ))}
        <div className="kv big">
          <span>Esperado</span>
          <span>{money(e.total)}</span>
        </div>
        <div className="kv big" style={{ border: 0, paddingTop: 0 }}>
          <span>Contado</span>
          <span>{money(counted)}</span>
        </div>
        {counted > 0 &&
          (diff === 0 ? (
            <div className="diff good">
              <span className="sb">Diferencia</span>
              <b>$0</b>
              <span className="sm">Coincide justo. Podés cerrar.</span>
            </div>
          ) : (
            <div className="diff bad" role="alert">
              <span className="sb">Diferencia</span>
              <b>{money(diff)}</b>
              <span className="sm">
                {diff < 0 ? 'Faltan' : 'Sobran'} {money(Math.abs(diff))}. Podés volver a contar o cerrar igual y anotar el motivo.
              </span>
              <input value={motivo} onChange={(ev) => setMotivo(ev.target.value)} placeholder="Motivo, por ejemplo: di mal un vuelto" aria-label="Motivo de la diferencia" />
            </div>
          ))}
        <span className="faint xs">
          Mercado Pago {money(summary(S.sales.filter((s) => s.ts >= e.from)).byMedio.mp)} y transferencias {money(summary(S.sales.filter((s) => s.ts >= e.from)).byMedio.transf)} no se cuentan acá: se controlan en la app y el banco.
        </span>
        <div className="spacer" />
        <button className="pill" disabled={!can} onClick={close}>
          Cerrar caja <Key k="F2" />
        </button>
        {counted > 0 && diff !== 0 && !motivo.trim() && <span className="faint xs" style={{ textAlign: 'center' }}>Anotá el motivo de la diferencia para cerrar</span>}
      </aside>
    </div>
  )
}

function Abrir() {
  const { S, act, ui, go, toast } = useStore()
  const lc = S.till.lastClose
  const [amt, setAmt] = useState(lc?.left ?? 20000)
  const [bills, setBills] = useState(null)
  const [who, setWho] = useState(S.till.cashier || CASHIERS[0])
  const billTotal = bills && BILLS.reduce((a, b) => a + b * (Number(bills[b]) || 0), 0)
  const value = bills ? billTotal : Number(amt) || 0
  const open = () => {
    act((d) => {
      d.till = { ...d.till, open: true, openedAt: Date.now(), openAmount: value, cashier: who, autoOpened: false, movements: [] }
    })
    toast(`Caja abierta con ${money(value)} · atiende ${who}`)
    go('caja')
  }
  useKeys((e) => {
    if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') {
      e.preventDefault()
      open()
    } else if (e.key === 'F4') {
      e.preventDefault()
      setBills((b) => (b ? null : {}))
    }
  }, !ui.modal)
  return (
    <div className="cols w460">
      <section className="pane">
        <ModHead mod="cierre" title="Abrir caja" sub={`${longDate(Date.now())} · contá el efectivo con el que arrancás el día`} />
        <div className="card pad col" style={{ gap: 18, padding: 32 }}>
          <span className="lbl" style={{ margin: 0 }}>
            Efectivo en el cajón
          </span>
          {bills ? (
            <div className="col" style={{ gap: 8 }}>
              {BILLS.map((b) => (
                <div key={b} className="row">
                  <span className="num sb" style={{ width: 100 }}>
                    {money(b)}
                  </span>
                  <input className="cell-in w90" inputMode="numeric" placeholder="0" value={bills[b] ?? ''} onChange={(e) => setBills((o) => ({ ...o, [b]: e.target.value.replace(/\D/g, '') }))} aria-label={'Billetes de ' + money(b)} />
                  <span className="faint num">{bills[b] ? money(b * bills[b]) : ''}</span>
                </div>
              ))}
              <div className="kv big" style={{ marginTop: 8 }}>
                <span>Suma</span>
                <span>{money(billTotal)}</span>
              </div>
            </div>
          ) : (
            <div className="bigin h96">
              <MoneyInput auto value={amt} onChange={setAmt} aria-label="Efectivo inicial" />
              {lc && (
                <button className="chip" style={{ flex: 'none' }} onClick={() => setAmt(lc.left)}>
                  Lo que quedó en el último cierre: {money(lc.left)}
                </button>
              )}
            </div>
          )}
          <div className="row sm">
            <Icon n="list" s={16} />
            <button className="link" onClick={() => setBills((b) => (b ? null : {}))}>
              {bills ? 'Escribir el total directo' : 'Contar por billete'}
            </button>
            {!bills && <span className="faint">si preferís que el sistema sume por vos</span>}
          </div>
        </div>
        <div className="card pad col" style={{ gap: 12, padding: 32 }}>
          <span className="lbl" style={{ margin: 0 }}>
            Quién atiende
          </span>
          <div className="opts">
            {CASHIERS.map((c) => (
              <button key={c} className={'opt' + (who === c ? ' on' : '')} onClick={() => setWho(c)}>
                <Icon n="user" /> <span style={{ fontSize: 16 }}>{c}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="spacer" />
        <div className="keys">
          <span>
            <Key k="Enter" /> Abrir caja
          </span>
          <span>
            <Key k="F4" /> Contar por billete
          </span>
        </div>
      </section>
      <aside className="side">
        {lc && (
          <>
            <p className="cap">Último cierre, {dayShort(lc.ts).toLowerCase()}</p>
            <div className="kv sm">
              <span>Cerró</span>
              <span>
                {lc.cashier} · {hm(lc.ts)}
              </span>
            </div>
            <div className="kv sm">
              <span>Vendido en el día</span>
              <span>{money(lc.sold)}</span>
            </div>
            <div className="kv sm">
              <span>Retiró al cerrar</span>
              <span>{money(lc.taken)}</span>
            </div>
            <div className="kv big">
              <span>Quedó en el cajón</span>
              <span>{money(lc.left)}</span>
            </div>
            <span className="faint xs">Si contás distinto, abrí con lo que hay de verdad: la diferencia queda anotada en la apertura.</span>
          </>
        )}
        <div className="box sm" style={{ alignItems: 'flex-start' }}>
          <Dot mod="caja" style={{ width: 28, height: 28, fontSize: 13 }} />
          <span>¿Llegó un cliente antes de abrir? Vendé igual desde Caja. La caja se abre sola en $0 y corregís el monto cuando cuentes.</span>
        </div>
        <div className="spacer" />
        <button className="pill" onClick={open}>
          Abrir caja con {money(value)} <Key k="Enter" />
        </button>
      </aside>
    </div>
  )
}

function Cerrada() {
  const { S, act, go } = useStore()
  const c = S.closed
  const done = () => {
    act((d) => void (d.closed = null))
    go('inicio')
  }
  useKeys((e) => {
    if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') {
      e.preventDefault()
      done()
    }
  })
  return (
    <div className="cols w460">
      <section className="pane">
        <ModHead mod="cierre" l={<Icon n="check" s={24} />} title="Caja cerrada" sub={`${longDate(c.closedAt)} · abierta de ${hm(c.openedAt)} a ${hm(c.closedAt)} · atendió ${c.cashier}`} />
        <div className="card take">
          <div>
            <span className="muted sm sb">Sacá del cajón</span>
            <b>{money(c.taken)}</b>
            <span className="faint sm">Es todo lo contado menos lo que queda para mañana</span>
          </div>
          <div>
            <span className="sm sb" style={{ color: 'var(--acc)' }}>
              Dejá para abrir mañana
            </span>
            <b>{money(c.left)}</b>
            <span className="faint sm">Mañana aparece sugerido al abrir</span>
          </div>
        </div>
        <div className="card" style={{ padding: '4px 28px' }}>
          <div className="row" style={{ padding: '12px 0', borderBottom: '1px solid var(--line)' }}>
            <span className="grow">
              Esperado en efectivo
              <span className="faint xs" style={{ display: 'block' }}>
                Caja inicial + ventas y pagos de fiado en efectivo − retiros y gastos
              </span>
            </span>
            <b className="num">{money(c.expected)}</b>
          </div>
          <div className="row" style={{ padding: '12px 0', borderBottom: c.diff ? '1px solid var(--line)' : 0 }}>
            <span className="grow">Contado</span>
            <b className="num">{money(c.counted)}</b>
          </div>
          {c.diff !== 0 && (
            <div className="row" style={{ padding: '14px 0', gap: 14 }}>
              <span className="tag red">
                <Icon n="alert" s={14} style={{ marginRight: 6 }} />
                {c.diff < 0 ? 'Faltaron' : 'Sobraron'}
              </span>
              <span className="grow">
                Motivo anotado: “{c.motivo}”
                <span className="faint xs" style={{ display: 'block' }}>
                  Queda registrado con el cierre del día
                </span>
              </span>
              <b className="num" style={{ color: 'var(--red-ink)', fontSize: 22 }}>
                {money(c.diff)}
              </b>
            </div>
          )}
        </div>
        <div className="kpis card">
          {[
            ['Vendido', money(c.sold)],
            ['Ventas', c.count],
            ['Ganancia estimada', money(c.profit)],
            ['Anuladas', c.voided],
          ].map(([l, v]) => (
            <div key={l}>
              <span className="muted sm">{l}</span>
              <b style={{ fontSize: 26 }}>{v}</b>
            </div>
          ))}
        </div>
        <div className="spacer" />
        <div className="row sm">
          <Dot mod="historial" style={{ width: 24, height: 24, fontSize: 12 }} />
          <button className="link" onClick={() => go('historial')}>
            Ver el día completo en Historial
          </button>
        </div>
      </section>
      <aside className="side">
        <p className="cap">Movimientos de caja</p>
        {c.movements.map((m, i) => (
          <div key={i} className="row sm" style={{ padding: '10px 0', borderBottom: '1px solid var(--line)' }}>
            <span className="faint num" style={{ width: 44 }}>
              {hm(m.ts)}
            </span>
            <span className="grow">{m.t}</span>
            <b className="num" style={{ fontWeight: 600 }}>
              {money(m.v)}
            </b>
          </div>
        ))}
        <p className="cap" style={{ marginTop: 14 }}>
          No pasan por el cajón
        </p>
        {[
          ['Mercado Pago', c.byMedio.mp],
          ['Transferencias', c.byMedio.transf],
          ['Fiado del día', c.byMedio.fiado],
        ].map(([l, v]) => (
          <div key={l} className="kv sm">
            <span>{l}</span>
            <span>{money(v)}</span>
          </div>
        ))}
        <div className="spacer" />
        <button className="pill" onClick={done}>
          Listo, ya guardé la plata <Key k="Enter" />
        </button>
        <span className="faint xs" style={{ textAlign: 'center' }}>
          Vuelve a Inicio. La próxima vez, Cierre arranca en Abrir caja.
        </span>
      </aside>
    </div>
  )
}

/* ---------- Ventanas ---------- */

const REASONS = {
  retiro: ['Depósito en el banco', 'Pago a proveedor', 'Se lo lleva el dueño', 'Otro'],
  gasto: ['Bolsas y rollo', 'Limpieza', 'Flete', 'Otro'],
}

function RetiroModal() {
  const { S, act, closeModal, toast, touch } = useStore()
  const [type, setType] = useState('retiro')
  const [amt, setAmt] = useState('')
  const [reason, setReason] = useState(REASONS.retiro[0])
  const [note, setNote] = useState('')
  const open = S.till.open
  const e = expectedCash(S)
  const n = Number(amt) || 0
  const ok = () => {
    if (!n || !open) return
    act((d) => {
      d.till.movements.push({ id: 'mv' + Date.now(), ts: Date.now(), type, amount: n, reason: reason === 'Otro' && note.trim() ? note.trim() : reason, note })
    })
    touch()
    toast(`${type === 'retiro' ? 'Retiro' : 'Gasto'} de ${money(n)} anotado`)
    closeModal()
  }
  return (
    <Modal mod="cierre" title="Sacar plata de la caja" sub={open ? `En el cajón debería haber ${money(e.total)}` : 'La caja está cerrada: abrila desde Cierre'} onEnter={ok}>
      <div>
        <span className="lbl">Qué es</span>
        <div className="opts">
          {[
            ['retiro', 'upload', 'Retiro', 'Lo guardás o lo llevás al banco'],
            ['gasto', 'receipt', 'Gasto', 'Se pagó algo con plata de la caja'],
          ].map(([k, ic, t, d]) => (
            <button
              key={k}
              className={'opt' + (type === k ? ' on' : '')}
              onClick={() => {
                setType(k)
                setReason(REASONS[k][0])
              }}
            >
              <Icon n={ic} />
              <span>
                {t}
                <small>{d}</small>
              </span>
            </button>
          ))}
        </div>
      </div>
      <div>
        <span className="lbl">Cuánto</span>
        <MoneyInput big auto value={amt} onChange={setAmt} aria-label="Monto" />
      </div>
      <div className="col" style={{ gap: 8 }}>
        <span className="lbl" style={{ margin: 0 }}>
          Motivo
        </span>
        <div className="chips">
          {REASONS[type].map((r) => (
            <button key={r} className={'chip' + (reason === r ? ' sel' : '')} onClick={() => setReason(r)}>
              {r}
            </button>
          ))}
        </div>
        <div className="field">
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={reason === 'Otro' ? 'Contá qué fue' : 'Nota (opcional): por ejemplo, el número de depósito'} aria-label="Nota" />
        </div>
      </div>
      <div className="box">
        <div className="grow">
          <div className="muted">Después queda en el cajón</div>
          <div className="faint xs">Se descuenta de lo esperado en el cierre</div>
        </div>
        <b>{money(e.total - n)}</b>
      </div>
      <button className="pill h60" disabled={!n || !open} onClick={ok}>
        {n ? `Anotar ${type} de ${money(n)}` : `Anotar ${type}`} <Key k="Enter" />
      </button>
      {S.cart.items.length > 0 && (
        <span className="faint xs" style={{ textAlign: 'center' }}>
          La venta en curso sigue abierta detrás: al cerrar esta ventana seguís donde estabas.
        </span>
      )}
    </Modal>
  )
}

function InicialModal() {
  const { S, act, closeModal, toast } = useStore()
  const [v, setV] = useState(S.till.openAmount || '')
  const ok = () => {
    act((d) => {
      d.till.openAmount = Number(v) || 0
      d.till.autoOpened = false
    })
    toast('Monto inicial corregido')
    closeModal()
  }
  return (
    <Modal mod="cierre" title="Corregir caja inicial" sub={`La caja se abrió sola a las ${hm(S.till.openedAt)} al vender con la caja cerrada`} onEnter={ok}>
      <MoneyInput big auto value={v} onChange={setV} aria-label="Caja inicial" />
      <button className="pill h60" onClick={ok}>
        Guardar <Key k="Enter" />
      </button>
    </Modal>
  )
}

export const CIERRE_MODALS = { retiro: RetiroModal, inicial: InicialModal }
