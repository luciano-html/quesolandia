import { Dot, Icon, MEDIOS, hm, longDate, money, qtyTxt } from '../lib.jsx'
import { alerts, lowStock, summary, todaySales, useStore } from '../store.jsx'
import { ModHead } from '../ui.jsx'

export default function Inicio() {
  const { S, go } = useStore()
  const list = alerts(S)
  const s = summary(todaySales(S))
  const low = S.products.filter(lowStock).length
  const maxM = Math.max(1, ...Object.values(s.byMedio))
  const top = [...s.top].sort((a, b) => b.total - a.total).slice(0, 5)
  return (
    <div className="page">
      <ModHead mod="inicio" title={longDate(Date.now())} sub={`Resumen de hoy hasta las ${hm(Date.now())}${S.till.open ? ` · ${S.till.cashier} en la caja` : ' · caja cerrada'}`}>
        <a className="pill-sm" href="#caja" style={{ background: '#2F7D4F', '--acc': '#2F7D4F' }}>
          <span className="dot">C</span> Ir a Caja
        </a>
      </ModHead>
      <div className="split" style={{ gridTemplateColumns: 'minmax(0,1.6fr) minmax(0,1fr)' }}>
        <div className="card flexcol">
          <div className="cardh">
            <span className="red">
              <Icon n="alert" />
            </span>
            <b className="grow">
              {list.length} {list.length === 1 ? 'cosa' : 'cosas'} para mirar
            </b>
            <span className="faint sm">Ordenadas por urgencia</span>
          </div>
          <div className="scroll" style={{ flex: 1 }}>
            {list.length === 0 && <div className="empty">Todo en orden por ahora.</div>}
            {list.map((a) => (
              <button
                key={a.key}
                className="row"
                style={{ width: '100%', textAlign: 'left', padding: '14px 22px', borderBottom: '1px solid var(--line)', gap: 14 }}
                onClick={() => go(a.mod, a.mod === 'productos' ? { view: 'ficha', id: a.id } : { id: a.id })}
              >
                <span className="rdot" />
                <span className="grow">
                  <span style={{ fontSize: 16 }}>{a.title}</span>
                  <span className="faint sm" style={{ display: 'block' }}>
                    {a.sub}
                  </span>
                </span>
                <span className="tag red">{a.tag}</span>
                <span className="row sm" style={{ gap: 8, width: 150, justifyContent: 'flex-end' }}>
                  <Dot mod={a.mod} style={{ width: 24, height: 24, fontSize: 12 }} />
                  {a.mod === 'fiado' ? 'Ver cuenta' : 'Ver producto'}
                  <Icon n="chev" s={16} />
                </span>
              </button>
            ))}
          </div>
          {low > 0 && (
            <div className="row sm" style={{ padding: '14px 22px', borderTop: '1px solid var(--line)' }}>
              <Dot mod="productos" style={{ width: 24, height: 24, fontSize: 12 }} />
              <span className="muted grow">
                Para el próximo pedido hay {low} productos bajo el mínimo.
              </span>
              <button className="link" onClick={() => go('productos', { view: 'reponer' })}>
                Ver lista para reponer
              </button>
            </div>
          )}
        </div>

        <div className="col" style={{ gap: 18, overflow: 'auto' }}>
          <div className="card pad col" style={{ gap: 12 }}>
            <p className="cap">Hoy</p>
            <div className="kv">
              <span>Ventas</span>
              <span style={{ fontSize: 18 }}>{s.count}</span>
            </div>
            <div className="kv" style={{ borderTop: '1px solid var(--line)', paddingTop: 10 }}>
              <span>Vendido</span>
              <span style={{ fontSize: 28 }}>{money(s.total)}</span>
            </div>
            <div className="kv" style={{ borderTop: '1px solid var(--line)', paddingTop: 10 }}>
              <span>Ganancia estimada</span>
              <span style={{ fontSize: 18 }}>{money(s.profit)}</span>
            </div>
            <div className="kv" style={{ borderTop: '1px solid var(--line)', paddingTop: 10 }}>
              <span>Ticket promedio</span>
              <span style={{ fontSize: 18 }}>{money(s.avg)}</span>
            </div>
          </div>
          <div className="card pad col" style={{ gap: 12 }}>
            <p className="cap">Por medio de pago</p>
            <div className="bars">
              {Object.entries(s.byMedio).map(([k, v]) => (
                <div key={k} className="barrow">
                  <div className="kv">
                    <span>{MEDIOS[k]}</span>
                    <span>{money(v)}</span>
                  </div>
                  <div className="track">
                    <div className="fill" style={{ width: (v / maxM) * 100 + '%' }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="card pad col" style={{ gap: 10 }}>
            <p className="cap">Lo más vendido hoy</p>
            {top.map((x, i) => (
              <div key={x.pid} className="kv">
                <span>
                  <span className="faint" style={{ display: 'inline-block', width: 22 }}>
                    {i + 1}
                  </span>
                  <span style={{ color: 'var(--ink)' }}>{x.name}</span>
                </span>
                <span>{x.unit === 'kg' ? qtyTxt(Math.round(x.qty * 10) / 10, 'kg') : x.qty + ' u.'}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
