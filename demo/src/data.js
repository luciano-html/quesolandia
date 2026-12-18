// Datos de ejemplo. Se generan al cargar; nada se guarda.
import { at, r10, rng } from './lib.jsx'

export const SUPPLIERS = [
  'La Serenísima',
  'Coca-Cola (distribuidor zona sur)',
  'Quesería Don Tito',
  'Fiambres Paladini',
  'Panificadora El Molino',
  'Almacén mayorista Diarco',
]
export const CATS = ['Fiambres', 'Quesos', 'Panadería', 'Bebidas', 'Lácteos', 'Almacén']
export const CASHIERS = ['Marta', 'Jorge', 'Lucía']

// code, barcode, name, cat, unit, price, cost, stock, min, expiry (días), proveedor, peso en ventas
const RAW = [
  ['201', '', 'Mortadela bocha', 'Fiambres', 'kg', 7900, 5200, 3.4, 1.5, null, 3, 5],
  ['200', '', 'Jamón cocido', 'Fiambres', 'kg', 12340, 8100, 4.6, 2, 9, 3, 9],
  ['203', '', 'Jamón crudo', 'Fiambres', 'kg', 21500, 14800, 2.2, 1, null, 3, 4],
  ['202', '', 'Salame milán', 'Fiambres', 'kg', 15800, 10400, 2.8, 1, null, 3, 5],
  ['204', '', 'Bondiola', 'Fiambres', 'kg', 18900, 12600, 1.9, 1, null, 3, 2],
  ['301', '', 'Queso cremoso', 'Quesos', 'kg', 8900, 5900, 5.1, 2, 6, 2, 6],
  ['302', '', 'Queso tybo', 'Quesos', 'kg', 9580, 6900, 0.8, 2, 11, 2, 6],
  ['303', '', 'Queso pategrás', 'Quesos', 'kg', 14200, 9400, 3, 1.5, 15, 2, 3],
  ['304', '7790742115530', 'Queso rallado 150 g', 'Quesos', 'u', 1990, 1450, 14, 6, 40, 2, 2],
  ['305', '7790742222080', 'Ricota 500 g', 'Quesos', 'u', 2700, 1900, 7, 4, 8, 2, 2],
  ['101', '', 'Pan francés', 'Panadería', 'kg', 1800, 1150, 12, 5, null, 4, 12],
  ['102', '', 'Facturas', 'Panadería', 'u', 450, 260, 36, 24, null, 4, 7],
  ['103', '7790070318091', 'Pan de molde', 'Panadería', 'u', 2900, 1900, 8, 4, 4, 4, 3],
  ['', '7790895000997', 'Coca-Cola 2,25 L', 'Bebidas', 'u', 2600, 1850, 2, 6, 120, 1, 7],
  ['', '7790895001222', 'Sprite 2,25 L', 'Bebidas', 'u', 2500, 1780, 7, 6, 120, 1, 2],
  ['', '7798062540017', 'Agua mineral 1,5 L', 'Bebidas', 'u', 1100, 650, 18, 12, 300, 1, 3],
  ['', '7792798007387', 'Cerveza Quilmes 1 L', 'Bebidas', 'u', 2200, 1500, 24, 12, 200, 1, 3],
  ['', '7790742011207', 'Leche entera 1 L', 'Lácteos', 'u', 1350, 980, 4, 12, 5, 0, 8],
  ['', '7790742034411', 'Yogur firme frutilla', 'Lácteos', 'u', 980, 640, 6, 6, 2, 0, 3],
  ['', '7790742150005', 'Manteca 200 g', 'Lácteos', 'u', 2400, 1650, 10, 5, 20, 0, 2],
  ['', '7790742330018', 'Dulce de leche 400 g', 'Lácteos', 'u', 2800, 1900, 9, 4, 60, 0, 2],
  ['401', '', 'Huevos x 6', 'Almacén', 'u', 2100, 1450, 15, 10, 14, 5, 5],
  ['', '7790040133488', 'Galletitas de agua', 'Almacén', 'u', 1250, 820, 20, 10, 90, 5, 3],
  ['', '7790070412157', 'Fideos tirabuzón 500 g', 'Almacén', 'u', 1150, 720, 25, 10, 300, 5, 2],
  ['', '7790387010270', 'Yerba 1 kg', 'Almacén', 'u', 4200, 3000, 12, 6, 300, 5, 3],
  ['', '7790060023622', 'Aceite girasol 1,5 L', 'Almacén', 'u', 3600, 2600, 8, 4, 300, 5, 2],
  ['', '7790070227157', 'Arroz 1 kg', 'Almacén', 'u', 1500, 1000, 14, 8, 300, 5, 1],
]

function seedProducts() {
  return RAW.map(([code, barcode, name, cat, unit, price, cost, stock, min, exp, sup, w], i) => ({
    id: 'p' + (i + 1),
    code,
    barcode,
    name,
    cat,
    unit,
    price,
    cost,
    stock,
    min,
    expiry: exp == null ? null : at(0, 0, exp),
    supplier: SUPPLIERS[sup],
    w,
    costRise: null,
  }))
}

function seedSales(products) {
  const rnd = rng(11)
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)]
  const totalW = products.reduce((a, p) => a + p.w, 0)
  const pickP = () => {
    let x = rnd() * totalW
    for (const p of products) if ((x -= p.w) < 0) return p
    return products[0]
  }
  const qtyFor = (p) => {
    if (p.unit === 'kg') return p.name === 'Pan francés' ? pick([0.5, 1, 1, 1.5]) : pick([0.15, 0.2, 0.25, 0.25, 0.3, 0.35, 0.5])
    if (p.name === 'Facturas') return pick([3, 6, 6, 12])
    return pick([1, 1, 1, 2, 2, 3])
  }
  const line = (p, qty) => ({ pid: p.id, name: p.name, unit: p.unit, qty, price: p.price, cost: p.cost, subtotal: p.unit === 'kg' ? r10(p.price * qty) : p.price * qty })
  const sales = []
  let t = at(8, 9)
  let n = 101
  const end = at(18, 20)
  while (t < end) {
    const k = 1 + Math.floor(rnd() * 4)
    const items = []
    for (let j = 0; j < k; j++) {
      const p = pickP()
      if (items.some((x) => x.pid === p.id)) continue
      items.push(line(p, qtyFor(p)))
    }
    const total = items.reduce((a, x) => a + x.subtotal, 0)
    const r = rnd()
    const medio = r < 0.55 ? 'efectivo' : r < 0.85 ? 'mp' : r < 0.95 ? 'transf' : 'fiado'
    const sale = { n, ts: t, items, discount: 0, total, pays: { [medio]: total }, received: 0, change: 0, customerId: null, cashier: 'Marta', voided: false }
    if (medio === 'efectivo') {
      const up = [1000, 2000, 5000, 10000, 20000].map((s) => Math.ceil(total / s) * s)
      sale.received = pick(up.filter((x) => x - total < 10000).concat([total]))
      sale.change = sale.received - total
    }
    if (medio === 'fiado') sale.customerId = pick(['c2', 'c3', 'c4'])
    sales.push(sale)
    n++
    t += (9 + rnd() * 13) * 60000
  }
  // La última, como en el diseño: pago dividido.
  const byName = (nm) => products.find((p) => p.name === nm)
  const items = [line(byName('Jamón cocido'), 0.25), line(byName('Queso tybo'), 0.3), line(byName('Pan francés'), 1), line(byName('Leche entera 1 L'), 2), line(byName('Coca-Cola 2,25 L'), 2)]
  const total = items.reduce((a, x) => a + x.subtotal, 0)
  sales.push({ n, ts: at(18, 38), items, discount: 0, total, pays: { efectivo: 10000, mp: total - 10000 }, received: 20000, change: 10000, customerId: null, cashier: 'Marta', voided: false })
  // Una anulada.
  const v = sales[Math.floor(sales.length * 0.8)]
  v.voided = true
  v.voidReason = 'Se cobró dos veces'
  v.voidTs = v.ts + 4 * 60000
  return sales
}

function seedCustomers(sales) {
  const C = [
    ['Ramón Pereyra', '11 5555-0142', 40000, [[-40, 'Saldo anterior', 30000], [-10, 'Compra · venta 0277', 5250], [-6, 'Compra · venta 0402', 6800], [-4, 'Pago en efectivo', -10000], [-2, 'Compra · venta 0588', 7350], [0, 'Compra · venta 0131', 4300]]],
    ['Graciela Sosa', '11 4433-2210', 30000, [[-20, 'Saldo anterior', 12000], [-1, 'Compra · venta 0612', 6600]]],
    ['Familia Benítez', '11 6021-7788', 25000, [[-4, 'Compra · venta 0571', 9400]]],
    ['Norma (portera, Av. Mitre 1240)', '', 15000, [[-6, 'Compra · venta 0544', 6300]]],
    ['Carlos Ibáñez', '11 3109-4456', 20000, [[-9, 'Compra · venta 0488', 8900], [0, 'Pago en efectivo', -5000, 'efectivo']]],
    ['Lucía Romero', '11 2287-9901', 20000, [[-17, 'Compra · venta 0301', 3000], [-17, 'Pago por transferencia', -3000, 'transf']]],
    ['Héctor Galván', '', 10000, []],
  ]
  const customers = C.map(([name, phone, limit, moves], i) => ({
    id: 'c' + (i + 1),
    name,
    phone,
    limit,
    since: ['marzo', 'junio', 'agosto', 'enero', 'mayo', 'octubre', 'noviembre'][i],
    moves: moves.map(([d, text, amount, medio], j) => ({ id: `m${i}-${j}`, ts: at(d === 0 ? 11 : 17, 10 + j * 7, d), text, amount, medio: medio ?? null })),
  }))
  for (const s of sales) {
    if (!s.pays.fiado) continue
    const c = customers.find((x) => x.id === s.customerId)
    c.moves.push({ id: 'm-s' + s.n, ts: s.ts, text: 'Compra · venta ' + String(s.n).padStart(4, '0'), amount: s.pays.fiado, medio: null, sale: s.n })
  }
  return customers
}

function seedIngresos(products) {
  const P = (nm) => products.find((p) => p.name === nm)
  const L = [
    [0, 10, 15, 'Panificadora El Molino', 'Marta', [['Pan francés', 10, 1150], ['Facturas', 36, 260]]],
    [-1, 17, 40, 'Fiambres Paladini', 'Jorge', [['Jamón cocido', 5, 8100], ['Mortadela bocha', 4, 5200], ['Salame milán', 3, 10400]]],
    [-2, 9, 20, 'La Serenísima', 'Jorge', [['Leche entera 1 L', 24, 980], ['Yogur firme frutilla', 12, 640], ['Manteca 200 g', 10, 1650]]],
    [-3, 11, 5, 'Coca-Cola (distribuidor zona sur)', 'Marta', [['Coca-Cola 2,25 L', 12, 1850], ['Sprite 2,25 L', 6, 1780], ['Agua mineral 1,5 L', 12, 650]]],
    [-3, 8, 30, 'Panificadora El Molino', 'Marta', [['Pan francés', 12, 1150], ['Pan de molde', 6, 1900]]],
    [-5, 16, 0, 'Almacén mayorista Diarco', 'Jorge', [['Yerba 1 kg', 12, 3000], ['Fideos tirabuzón 500 g', 20, 720], ['Aceite girasol 1,5 L', 6, 2600], ['Arroz 1 kg', 10, 1000], ['Galletitas de agua', 20, 820]]],
  ]
  return L.map(([d, h, m, supplier, by, items], i) => {
    const its = items.map(([nm, qty, cost]) => ({ pid: P(nm).id, name: nm, unit: P(nm).unit, qty, cost, expiry: null }))
    return { id: 'g' + (i + 1), ts: at(h, m, d), supplier, remito: `0003-000${12870 - i * 13}`, by, items: its, total: its.reduce((a, x) => a + x.qty * x.cost, 0), notes: [] }
  })
}

// Totales de días anteriores para los reportes (de ejemplo).
function seedPast() {
  const rnd = rng(5)
  const days = []
  for (let d = 1; d <= 40; d++) {
    const ts = at(12, 0, -d)
    const dow = new Date(ts).getDay()
    const base = dow === 0 ? 210000 : dow === 6 ? 520000 : 410000
    const total = r10(base * (0.85 + rnd() * 0.3))
    const count = Math.round(total / (6000 + rnd() * 1200))
    days.push({ ts, total, count, profit: r10(total * (0.27 + rnd() * 0.04)) })
  }
  return days
}

export function seed() {
  const products = seedProducts()
  const tybo = products.find((p) => p.name === 'Queso tybo')
  tybo.costRise = { old: 6300, now: 6900, suggested: r10((6900 * 9580) / 6300) }
  const sales = seedSales(products)
  const customers = seedCustomers(sales)
  const ingresos = seedIngresos(products)
  const don = {
    id: 'g0',
    ts: at(18, 42),
    supplier: 'Quesería Don Tito',
    remito: '0003-00012877',
    by: 'Marta',
    items: [
      { pid: tybo.id, name: 'Queso tybo', unit: 'kg', qty: 4, cost: 6900, expiry: at(0, 0, 11) },
      { pid: products.find((p) => p.name === 'Queso cremoso').id, name: 'Queso cremoso', unit: 'kg', qty: 5, cost: 5900, expiry: at(0, 0, 6) },
      { pid: products.find((p) => p.name === 'Queso rallado 150 g').id, name: 'Queso rallado 150 g', unit: 'u', qty: 10, cost: 1450, expiry: null },
      { pid: products.find((p) => p.name === 'Ricota 500 g').id, name: 'Ricota 500 g', unit: 'u', qty: 6, cost: 1900, expiry: at(0, 0, 3) },
    ],
    notes: ['Subió el costo del queso tybo: el precio sugerido está en Productos'],
  }
  don.total = don.items.reduce((a, x) => a + x.qty * x.cost, 0)
  return {
    products,
    sales,
    customers,
    ingresos: [don, ...ingresos],
    past: seedPast(),
    nextSale: sales[sales.length - 1].n + 1,
    cart: { items: [], customerId: null, discount: null, alert: null, lastSale: null },
    closed: null,
    till: {
      open: true,
      openedAt: at(8, 2),
      openAmount: 20000,
      cashier: 'Marta',
      autoOpened: false,
      movements: [
        { id: 'mv1', ts: at(13, 40), type: 'gasto', amount: 4500, reason: 'Bolsas y rollo', note: '' },
        { id: 'mv2', ts: at(16, 30), type: 'retiro', amount: 30000, reason: 'Depósito en el banco', note: '' },
      ],
      lastClose: { ts: at(21, 5, -1), cashier: 'Marta', sold: 398200, taken: 181900, left: 20000, diff: 0 },
    },
  }
}
