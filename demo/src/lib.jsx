// Utilidades compartidas: formato, fechas, íconos y las líneas (módulos).

export const MODS = [
  { id: 'inicio', l: 'I', n: 'Inicio', c: '#4A4F57' },
  { id: 'caja', l: 'C', n: 'Caja', c: '#2F7D4F' },
  { id: 'productos', l: 'P', n: 'Productos', c: '#2D5F9E' },
  { id: 'ingresos', l: 'E', n: 'Ingresos', c: '#B7791F' },
  { id: 'fiado', l: 'F', n: 'Fiado', c: '#9C3D6E' },
  { id: 'historial', l: 'H', n: 'Historial', c: '#6B4FA0' },
  { id: 'cierre', l: 'K', n: 'Cierre', c: '#B5543A' },
]
export const MOD = Object.fromEntries(MODS.map((m) => [m.id, m]))

export const MEDIOS = {
  efectivo: 'Efectivo',
  mp: 'Mercado Pago',
  transf: 'Transferencia',
  fiado: 'Fiado',
}

export const money = (n) => (n < 0 ? '−' : '') + '$' + Math.round(Math.abs(n)).toLocaleString('es-AR')
export const signed = (n) => (n > 0 ? '+' : '') + money(n)
export const r10 = (n) => Math.round(n / 10) * 10
export const pct = (n) => Math.round(n).toLocaleString('es-AR') + ' %'
export const kg = (q) => q.toLocaleString('es-AR', { maximumFractionDigits: 2 }) + ' kg'
export const qtyTxt = (q, unit) => (unit === 'kg' ? (q < 1 ? Math.round(q * 1000) + ' g' : kg(q)) : String(q))
export const stockTxt = (q, unit) => (unit === 'kg' ? kg(Math.round(q * 100) / 100) : String(q))
export const parseNum = (v) => {
  const n = Number(String(v).replace(/\./g, '').replace(',', '.').replace(/[^\d.-]/g, ''))
  return Number.isFinite(n) ? n : 0
}
export const markup = (price, cost) => (cost > 0 ? ((price - cost) / cost) * 100 : 0)
export const fold = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export const today0 = () => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}
export const at = (h, m, dayOff = 0) => {
  const d = today0()
  d.setDate(d.getDate() + dayOff)
  d.setHours(h, m, 0, 0)
  return d.getTime()
}
export const hm = (ts) => {
  const d = new Date(ts)
  return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`
}
export const dayDiff = (ts) => Math.round((new Date(ts).setHours(0, 0, 0, 0) - today0().getTime()) / 864e5)
export const ddmm = (ts) => {
  const d = new Date(ts)
  return `${d.getDate()}/${d.getMonth() + 1}`
}
const WD = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
export const dayShort = (ts) => {
  const dd = dayDiff(ts)
  if (dd === 0) return 'Hoy'
  if (dd === -1) return 'Ayer'
  return `${WD[new Date(ts).getDay()]} ${ddmm(ts)}`
}
export const longDate = (ts) => {
  const s = new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }).format(ts).replace(',', '')
  return s[0].toUpperCase() + s.slice(1)
}
export const isoDay = (ts) => {
  const d = new Date(ts)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export const fromIso = (s) => {
  if (!s) return null
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d).getTime()
}

export function rng(seed) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const P = {
  wifi: <><path d="M12 20h.01" /><path d="M2 8.82a15 15 0 0 1 20 0" /><path d="M5 12.86a10 10 0 0 1 14 0" /><path d="M8.5 16.43a5 5 0 0 1 7 0" /></>,
  wifiOff: <><path d="M12 20h.01" /><path d="M8.5 16.43a5 5 0 0 1 7 0" /><path d="M2 2l20 20" /><path d="M5 12.86a10 10 0 0 1 5.17-2.69" /><path d="M19 12.86a10 10 0 0 0-2.01-1.48" /><path d="M2 8.82a15 15 0 0 1 4.18-2.65" /><path d="M10.66 5c4.01-.36 8.14.9 11.34 3.76" /></>,
  alert: <><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" /><path d="M12 9v4" /><path d="M12 17h.01" /></>,
  search: <><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></>,
  scan: <><path d="M3 7V5a2 2 0 0 1 2-2h2" /><path d="M17 3h2a2 2 0 0 1 2 2v2" /><path d="M21 17v2a2 2 0 0 1-2 2h-2" /><path d="M7 21H5a2 2 0 0 1-2-2v-2" /><path d="M8 7v10" /><path d="M12 7v10" /><path d="M17 7v10" /></>,
  user: <><circle cx="12" cy="8" r="5" /><path d="M20 21a8 8 0 0 0-16 0" /></>,
  userPlus: <><circle cx="10" cy="8" r="5" /><path d="M18 21a8 8 0 0 0-16 0" /><path d="M19 8v6M22 11h-6" /></>,
  cash: <><rect width="20" height="12" x="2" y="6" rx="2" /><circle cx="12" cy="12" r="2" /><path d="M6 12h.01M18 12h.01" /></>,
  card: <><rect width="20" height="14" x="2" y="5" rx="2" /><path d="M2 10h20" /></>,
  bank: <><path d="M3 22h18" /><path d="M6 18v-7M10 18v-7M14 18v-7M18 18v-7" /><path d="M12 2 20 7H4z" /></>,
  check: <path d="M20 6 9 17l-5-5" />,
  x: <><path d="M18 6 6 18" /><path d="m6 6 12 12" /></>,
  left: <><path d="m12 19-7-7 7-7" /><path d="M19 12H5" /></>,
  receipt: <><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" /><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8" /><path d="M12 17.5v-11" /></>,
  upload: <><path d="M12 3v12" /><path d="m8 7 4-4 4 4" /><path d="M4 21h16" /></>,
  plus: <><path d="M5 12h14" /><path d="M12 5v14" /></>,
  minus: <path d="M5 12h14" />,
  truck: <><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" /><path d="M15 18H9" /><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62L18.3 9.38a1 1 0 0 0-.78-.38H14" /><circle cx="17" cy="18" r="2" /><circle cx="7" cy="18" r="2" /></>,
  copy: <><rect width="14" height="14" x="8" y="8" rx="2" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" /></>,
  undo: <><path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></>,
  chev: <path d="m9 18 6-6-6-6" />,
  trend: <><path d="M22 7 13.5 15.5 8.5 10.5 2 17" /><path d="M16 7h6v6" /></>,
  list: <><path d="M10 12h11M10 18h11M10 6h11" /><path d="M4 10h2M4 6h1v4M6 18H4c0-1 2-2 2-3s-1-1.5-2-1" /></>,
  clipboard: <><rect width="8" height="4" x="8" y="2" rx="1" /><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" /><path d="M9 12h6M9 16h6" /></>,
  scale: <><path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" /><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" /><path d="M7 21h10M12 3v18M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2" /></>,
  calendar: <><rect width="18" height="18" x="3" y="4" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></>,
}
export const Icon = ({ n, s = 18, style }) => (
  <svg className="i" viewBox="0 0 24 24" style={{ width: s, height: s, ...style }} aria-hidden="true">
    {P[n]}
  </svg>
)
export const Key = ({ k }) => <kbd className="key">{k}</kbd>
export const Dot = ({ mod, l, style }) => (
  <span className="dot" style={{ background: MOD[mod]?.c, ...style }}>
    {l ?? MOD[mod]?.l}
  </span>
)
