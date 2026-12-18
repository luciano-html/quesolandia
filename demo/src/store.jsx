// Estado en memoria y reglas de negocio. Sin persistencia: recargar vuelve a los datos de ejemplo.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { seed } from './data.js'
import { MOD, dayDiff, r10, today0 } from './lib.jsx'

const routeFromHash = () => {
  const h = location.hash.slice(1)
  return MOD[h] || h === 'manual' ? h : 'caja'
}

// Atajos de teclado de una vista; se apagan mientras hay una ventana abierta.
export function useKeys(handler, active = true) {
  const h = useRef(handler)
  h.current = handler
  useEffect(() => {
    if (!active) return
    const on = (e) => h.current(e)
    addEventListener('keydown', on)
    return () => removeEventListener('keydown', on)
  }, [active])
}

const Ctx = createContext(null)
export const useStore = () => useContext(Ctx)

export function StoreProvider({ children }) {
  const ref = useRef(null)
  if (ref.current === null) ref.current = seed()
  const [S, setS] = useState(ref.current)
  const [ui, setUi] = useState(() => ({ modal: null, toast: null, online: true, pending: 0, route: routeFromHash(), params: {} }))
  const toastTimer = useRef(0)

  // go('productos', { view: 'ficha', id }) cambia de línea y deja parámetros para la vista.
  const go = useCallback((route, params) => {
    setUi((u) => ({ ...u, route, modal: null, params: params ? { ...u.params, [route]: params } : u.params }))
    if (location.hash !== '#' + route) history.replaceState(null, '', '#' + route)
  }, [])
  useEffect(() => {
    const on = () => setUi((u) => ({ ...u, route: routeFromHash() }))
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])

  // act(fn): fn recibe una copia del estado y la modifica; devuelve lo que fn devuelva.
  const act = useCallback((fn) => {
    const d = structuredClone(ref.current)
    const out = fn(d)
    ref.current = d
    setS(d)
    return out
  }, [])

  const toast = useCallback((text) => {
    clearTimeout(toastTimer.current)
    setUi((u) => ({ ...u, toast: text }))
    toastTimer.current = setTimeout(() => setUi((u) => ({ ...u, toast: null })), 3800)
  }, [])

  const openModal = useCallback((type, props = {}) => setUi((u) => ({ ...u, modal: { type, ...props } })), [])
  const closeModal = useCallback(() => setUi((u) => ({ ...u, modal: null })), [])

  // Cada cambio hecho sin conexión queda "por subir".
  const touch = useCallback(() => setUi((u) => (u.online ? u : { ...u, pending: u.pending + 1 })), [])
  const toggleOnline = useCallback(() => {
    setUi((u) => {
      if (!u.online) {
        const n = u.pending
        setTimeout(() => toast(n ? `Volvió internet: se subieron ${n} ${n === 1 ? 'cambio' : 'cambios'}` : 'Volvió internet'), 0)
        return { ...u, online: true, pending: 0 }
      }
      setTimeout(() => toast('Modo sin conexión: se sigue vendiendo y se sube al volver'), 0)
      return { ...u, online: false }
    })
  }, [toast])

  const value = useMemo(
    () => ({ S, act, ui, setUi, go, toast, openModal, closeModal, touch, toggleOnline }),
    [S, act, ui, go, toast, openModal, closeModal, touch, toggleOnline],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

/* ---------- Lecturas ---------- */

export const prod = (S, id) => S.products.find((p) => p.id === id)
export const cust = (S, id) => S.customers.find((c) => c.id === id)
export const debt = (c) => c.moves.reduce((a, m) => a + m.amount, 0)
export const saleNo = (n) => String(n).padStart(4, '0')
export const lowStock = (p) => p.stock <= p.min
export const expDays = (p) => (p.expiry == null ? null : dayDiff(p.expiry))
export const expSoon = (p) => {
  const d = expDays(p)
  return d != null && d <= 5
}

export function alerts(S) {
  const out = []
  for (const p of S.products) {
    const d = expDays(p)
    if (d != null && d <= 5) {
      out.push({
        key: 'v' + p.id,
        rank: d <= 0 ? 0 : d <= 2 ? 1 : 4,
        title: p.name,
        sub: d < 0 ? 'Venció el ' + new Date(p.expiry).toLocaleDateString('es-AR') : d === 0 ? 'Vence hoy' : `Vence en ${d} ${d === 1 ? 'día' : 'días'}`,
        tag: d < 0 ? 'Vencido' : d === 0 ? 'Vence hoy' : `Vence en ${d} ${d === 1 ? 'día' : 'días'}`,
        mod: 'productos',
        id: p.id,
      })
    }
    if (lowStock(p)) {
      const u = p.unit === 'kg' ? ' kg' : ''
      out.push({
        key: 's' + p.id,
        rank: p.stock <= 0 ? 0 : 2,
        title: p.name,
        sub: `Quedan ${String(Math.round(p.stock * 100) / 100).replace('.', ',')}${u} (mínimo ${String(p.min).replace('.', ',')}${u})`,
        tag: p.stock <= 0 ? 'Sin stock' : 'Stock bajo',
        mod: 'productos',
        id: p.id,
      })
    }
  }
  for (const c of S.customers) {
    const dbt = debt(c)
    if (dbt > c.limit)
      out.push({ key: 'f' + c.id, rank: 3, title: c.name, sub: `Debe $${dbt.toLocaleString('es-AR')} · límite $${c.limit.toLocaleString('es-AR')}`, tag: 'Pasó el límite', mod: 'fiado', id: c.id })
  }
  return out.sort((a, b) => a.rank - b.rank)
}

const isToday = (ts) => ts >= today0().getTime()
export const todaySales = (S) => S.sales.filter((s) => isToday(s.ts))
export const valid = (sales) => sales.filter((s) => !s.voided)
export const profitOf = (s) => s.items.reduce((a, x) => a + x.subtotal - x.cost * x.qty, 0) - s.discount

export function summary(sales) {
  const v = valid(sales)
  const total = v.reduce((a, s) => a + s.total, 0)
  const profit = v.reduce((a, s) => a + profitOf(s), 0)
  const byMedio = { efectivo: 0, mp: 0, transf: 0, fiado: 0 }
  for (const s of v) for (const k in s.pays) byMedio[k] += s.pays[k]
  const top = {}
  for (const s of v)
    for (const x of s.items) {
      top[x.pid] ??= { pid: x.pid, name: x.name, unit: x.unit, qty: 0, total: 0, profit: 0 }
      top[x.pid].qty += x.qty
      top[x.pid].total += x.subtotal
      top[x.pid].profit += x.subtotal - x.cost * x.qty
    }
  return { count: v.length, total, profit, avg: v.length ? total / v.length : 0, byMedio, top: Object.values(top), voided: sales.length - v.length }
}

// Efectivo que debería haber en el cajón desde que se abrió la caja.
export function expectedCash(S) {
  const t = S.till
  const from = t.openedAt ?? Date.now()
  const v = valid(S.sales.filter((s) => s.ts >= from))
  const sales = v.reduce((a, s) => a + (s.pays.efectivo || 0), 0)
  let fiado = 0
  for (const c of S.customers) for (const m of c.moves) if (m.ts >= from && m.amount < 0 && m.medio === 'efectivo') fiado += -m.amount
  const out = t.movements.reduce((a, m) => a + m.amount, 0)
  return { open: t.openAmount, sales, fiado, movements: t.movements, total: t.openAmount + sales + fiado - out, from }
}

/* ---------- Cambios (reciben la copia del estado) ---------- */

export function recordSale(d, { items, discount, total, pays, received, change, customerId }) {
  if (!d.till.open) {
    d.till = { ...d.till, open: true, openedAt: Date.now(), openAmount: 0, cashier: d.till.cashier || 'Marta', autoOpened: true, movements: [] }
  }
  const n = d.nextSale++
  const clean = Object.fromEntries(Object.entries(pays).filter(([, v]) => v > 0))
  d.sales.push({ n, ts: Date.now(), items, discount, total, pays: clean, received, change, customerId, cashier: d.till.cashier, voided: false })
  for (const x of items) {
    const p = d.products.find((q) => q.id === x.pid)
    if (p) p.stock = Math.round((p.stock - x.qty) * 1000) / 1000
  }
  if (clean.fiado) {
    const c = d.customers.find((q) => q.id === customerId)
    c.moves.push({ id: 'm-s' + n, ts: Date.now(), text: 'Compra · venta ' + saleNo(n), amount: clean.fiado, medio: null, sale: n })
  }
  return n
}

export function voidSale(d, n, reason) {
  const s = d.sales.find((x) => x.n === n)
  if (!s || s.voided) return
  s.voided = true
  s.voidReason = reason
  s.voidTs = Date.now()
  for (const x of s.items) {
    const p = d.products.find((q) => q.id === x.pid)
    if (p) p.stock = Math.round((p.stock + x.qty) * 1000) / 1000
  }
  if (s.pays.fiado) {
    const c = d.customers.find((q) => q.id === s.customerId)
    c.moves.push({ id: 'm-v' + n, ts: Date.now(), text: 'Anulación · venta ' + saleNo(n), amount: -s.pays.fiado, medio: null })
  }
}

export function fiadoPayment(d, cid, amount, medio) {
  const c = d.customers.find((q) => q.id === cid)
  const label = { efectivo: 'Pago en efectivo', mp: 'Pago con Mercado Pago', transf: 'Pago por transferencia' }[medio]
  c.moves.push({ id: 'm' + Date.now(), ts: Date.now(), text: label, amount: -amount, medio })
}

export function confirmIngreso(d, draft, by) {
  const notes = []
  const items = []
  for (const it of draft.items) {
    const p = d.products.find((q) => q.id === it.pid)
    p.stock = Math.round((p.stock + it.qty) * 1000) / 1000
    if (it.cost > p.cost) {
      p.costRise = { old: p.cost, now: it.cost, suggested: r10((it.cost * p.price) / p.cost) }
      notes.push(`Subió el costo de ${p.name.toLowerCase()}: el precio sugerido está en Productos`)
    }
    p.cost = it.cost
    if (it.expiry) p.expiry = it.expiry
    items.push({ pid: p.id, name: p.name, unit: p.unit, qty: it.qty, cost: it.cost, expiry: it.expiry })
  }
  const g = { id: 'g' + Date.now(), ts: Date.now(), supplier: draft.supplier, remito: draft.remito, by, items, total: items.reduce((a, x) => a + x.qty * x.cost, 0), notes }
  d.ingresos.unshift(g)
  return g.id
}
