import { Icon, MOD, MODS, hm } from './lib.jsx'
import { alerts, useKeys, useStore } from './store.jsx'
import Inicio from './views/Inicio.jsx'
import Caja, { CAJA_MODALS } from './views/Caja.jsx'
import Productos, { PROD_MODALS } from './views/Productos.jsx'
import Ingresos from './views/Ingresos.jsx'
import Fiado, { FIADO_MODALS } from './views/Fiado.jsx'
import Historial, { HIST_MODALS } from './views/Historial.jsx'
import Cierre, { CIERRE_MODALS } from './views/Cierre.jsx'
import Manual from './views/Manual.jsx'

const VIEWS = { inicio: Inicio, caja: Caja, productos: Productos, ingresos: Ingresos, fiado: Fiado, historial: Historial, cierre: Cierre, manual: Manual }
const MODALS = { ...CAJA_MODALS, ...PROD_MODALS, ...FIADO_MODALS, ...HIST_MODALS, ...CIERRE_MODALS }

function Bar() {
  const { S, ui, toggleOnline } = useStore()
  const n = alerts(S).length
  const t = S.till
  return (
    <header className="bar">
      <a className="logo" href="#inicio">
        Quesolandia
      </a>
      <nav className="lines" aria-label="Líneas">
        {MODS.map((m) => (
          <a key={m.id} className={'line' + (ui.route === m.id ? ' on' : '')} href={'#' + m.id} style={{ '--c': m.c }} title={`${m.n} (Alt+${m.l})`} aria-current={ui.route === m.id ? 'page' : undefined}>
            <span className="ring">
              <span className="dot">{m.l}</span>
            </span>
            <span className="ln">{m.n}</span>
            {m.id === 'inicio' && n > 0 && <span className="count">{n}</span>}
          </a>
        ))}
      </nav>
      <a className={'help' + (ui.route === 'manual' ? ' on' : '')} href="#manual" title="Manual de instrucciones">
        <Icon n="list" s={16} /> <span className="st">Manual</span>
      </a>
      <button className={'status' + (ui.online ? '' : ' off')} onClick={toggleOnline} title="Tocá para simular que se corta internet">
        <Icon n={ui.online ? 'wifi' : 'wifiOff'} s={16} />
        {ui.online ? (
          <span className="st">Conectado · {t.open ? `Caja abierta ${hm(t.openedAt)} · ${t.cashier}` : 'Caja cerrada'}</span>
        ) : (
          <span>
            Sin conexión<span className="st"> · {ui.pending} por subir</span>
          </span>
        )}
      </button>
    </header>
  )
}

export default function App() {
  const { ui, go } = useStore()
  const View = VIEWS[ui.route]
  const M = ui.modal && MODALS[ui.modal.type]
  useKeys((e) => {
    if (!e.altKey || e.ctrlKey) return
    const m = MODS.find((x) => x.l === e.key.toUpperCase())
    if (m) {
      e.preventDefault()
      go(m.id)
    }
  })
  return (
    <div className="app acc" style={{ '--acc': MOD[ui.route]?.c ?? '#4A4F57' }}>
      <Bar />
      <div className="band" />
      <main>
        <View key={ui.route} />
      </main>
      {M && <M {...ui.modal} />}
      {ui.toast && (
        <div className="toast" role="status">
          <Icon n="check" s={16} /> {ui.toast}
        </div>
      )}
      <div className="demo">Demo con datos de ejemplo · se reinicia al recargar</div>
    </div>
  )
}
