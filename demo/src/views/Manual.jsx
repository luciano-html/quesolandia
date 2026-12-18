import { Dot, Icon, Key, MOD } from '../lib.jsx'
import { useStore } from '../store.jsx'
import { ModHead } from '../ui.jsx'

// Manual de instrucciones. El texto vive acá como datos: cada sección es un título, la línea a la que
// pertenece (si tiene) y una lista de bloques.
const S = [
  {
    id: 'empezar',
    t: 'Antes de empezar',
    b: [
      ['p', 'El sistema está organizado como un plano de subte: cada parte es una línea con su color y su letra. Arriba siempre ves en qué línea estás (el círculo con anillo) y debajo de la barra hay una franja de ese color.'],
      ['lines'],
      ['p', 'El rojo se usa solamente para avisos: stock bajo, algo por vencer, un cliente pasado de su límite o una diferencia en la caja. Si ves rojo, hay algo para mirar. Ningún aviso frena una venta.'],
      ['p', 'Todo se puede hacer con el teclado. Las teclas aparecen dibujadas en cada botón, por ejemplo Cobrar F2. Para cambiar de línea, mantené Alt y apretá la letra: Alt + C va a Caja, Alt + K a Cierre.'],
    ],
  },
  {
    id: 'abrir',
    mod: 'cierre',
    t: 'Abrir la caja',
    b: [
      ['p', 'Es lo primero del día. Entrá a Cierre (Alt + K): si la caja está cerrada, aparece Abrir caja.'],
      ['ol', ['Contá el efectivo del cajón y escribí el total. Ya viene sugerido lo que quedó en el último cierre.', 'Si preferís, tocá Contar por billete (F4) y cargá cuántos billetes hay de cada uno: el sistema suma.', 'Elegí quién atiende.', 'Apretá Enter o Abrir caja. Te lleva directo a Caja.']],
      ['tip', '¿Llegó un cliente antes de abrir? Vendé igual. La caja se abre sola en $0 y al cerrar corregís el monto inicial.'],
    ],
  },
  {
    id: 'vender',
    mod: 'caja',
    t: 'Vender',
    b: [
      ['p', 'En Caja el campo de arriba está siempre listo para escanear. No hace falta hacer clic en él.'],
      ['h', 'Cargar productos'],
      ['ul', ['Con código de barras: pasalo por el lector. Si lo escaneás dos veces, suma una unidad.', 'Sin código (pan, facturas, fiambre al corte): escribí el código corto, por ejemplo 101, y Enter.', 'Por nombre: escribí parte del nombre ("tybo", "coca"), elegí con las flechas ↑ ↓ y Enter.', 'Varias unidades de una vez: escribí cantidad, asterisco y código. 3*102 carga 3 facturas.', 'Botones rápidos: a la derecha están los productos que más salen, siempre en el mismo orden.']],
      ['h', 'Productos por peso'],
      ['p', 'Al elegir un fiambre o un queso se abre la ventana de peso. Escribí los gramos (o tocá 100 g, 250 g, 500 g o 1 kg) y Enter. El precio se calcula por kilo y se redondea a $10. Para volver a pesar, tocá los gramos en la lista o seleccioná la fila y apretá F3.'],
      ['h', 'Corregir antes de cobrar'],
      ['ul', ['Con la lista seleccionada (flechas ↑ ↓) usá + y − para cambiar la cantidad y Supr para quitar el producto.', 'Descuento sobre el total: F6. Elegí porcentaje o monto en pesos.', 'Cancelar toda la venta: Esc. Pide confirmación.']],
      ['h', 'Cobrar'],
      ['ol', ['Apretá F2 o el botón Cobrar.', 'Efectivo viene completo con el total. Si te pagan con un billete más grande, escribí cuánto te dieron: el vuelto aparece bien grande a la derecha.', 'Para dividir el pago, bajá con ↓ a otro medio (Mercado Pago, transferencia o fiado). Al entrar a un medio vacío se completa con lo que falta.', 'Cuando Falta llega a $0, apretá Enter para confirmar.']],
      ['tip', 'Mercado Pago se cobra en el posnet como siempre; en el sistema solo se anota cuánto se cobró por ahí.'],
      ['h', 'Avisos de stock'],
      ['p', 'Si un producto queda bajo su mínimo o se vende sin stock registrado, aparece un aviso en rojo arriba de la lista. La venta sigue igual: el stock puede quedar en negativo y se corrige después en Productos.'],
      ['p', 'Si escaneás algo que no está cargado, el aviso te ofrece Crear producto con el código ya puesto.'],
    ],
  },
  {
    id: 'fiar',
    mod: 'fiado',
    t: 'Fiar en una venta',
    b: [
      ['ol', ['Antes de cobrar, apretá F4 (Agregar cliente) y elegí el cliente. También lo podés elegir en la fila Fiado de la ventana de cobro.', 'En la ventana de cobro, poné el monto en Fiado. Puede ser todo o una parte.', 'Confirmá. El monto se suma a la cuenta del cliente.']],
      ['tip', 'Si el cliente pasa su límite, el sistema avisa pero deja anotar igual. Lo decidís vos.'],
    ],
  },
  {
    id: 'retiros',
    mod: 'cierre',
    t: 'Retiros y gastos',
    b: [
      ['p', 'Cuando sacás plata del cajón durante el día, anotalo para que el cierre cuadre. Desde Caja apretá F7.'],
      ['ul', ['Retiro: plata que guardás o llevás al banco.', 'Gasto: algo que se pagó con plata de la caja (bolsas, limpieza, un flete).']],
      ['p', 'Escribí el monto, elegí el motivo y Enter. La ventana muestra cuánto debería quedar en el cajón. La venta que tenías abierta sigue ahí cuando cerrás la ventana.'],
    ],
  },
  {
    id: 'productos',
    mod: 'productos',
    t: 'Productos y stock',
    b: [
      ['ul', ['Buscá por nombre o escaneá el código en el buscador. Los filtros de arriba muestran solo lo que está bajo el mínimo, lo que vence pronto o una categoría.', 'En rojo: stock en o debajo del mínimo, y vencimientos de los próximos 5 días.', 'Tocá una fila para abrir la ficha. Cambiá lo que necesites y guardá con Ctrl + Enter. Esc vuelve sin guardar.', 'Si cambiás el margen, el precio se recalcula solo (redondeado a $10).', 'Producto nuevo: F8 desde la lista.']],
      ['h', 'Cuando sube el costo'],
      ['p', 'Si en un ingreso el proveedor te cobró más caro, la ficha muestra Subió el costo con un precio sugerido que mantiene tu margen. Elegí Usar el sugerido o Dejar el precio actual. El precio no cambia hasta que guardás.'],
      ['h', 'Ajustar stock a mano'],
      ['p', 'En la ficha, Ajustar stock a mano. Escribí lo que hay de verdad y elegí el motivo: conteo, rotura o consumo propio.'],
      ['h', 'Lista para reponer'],
      ['p', 'Arma el pedido con todo lo que está bajo el mínimo, agrupado por proveedor. La cantidad sugerida llega al doble del mínimo; cambiala si querés. Copiar lista para el pedido la deja lista para pegar en WhatsApp o en un mail.'],
    ],
  },
  {
    id: 'ingresos',
    mod: 'ingresos',
    t: 'Cargar mercadería',
    b: [
      ['ol', ['En Ingresos apretá F8 (Nuevo ingreso).', 'Elegí el proveedor y, si querés, el número de remito.', 'Escaneá cada producto que llegó. Completá cantidad, costo y, si tiene, vencimiento. Tab pasa al campo siguiente.', 'Revisá el total a la derecha y confirmá con F2.']],
      ['p', 'Al confirmar, el stock se suma, el costo se actualiza y el vencimiento queda cargado para los avisos. Si algo vence en 5 días o menos, la fila se marca en rojo.'],
      ['tip', '¿Llegó un producto que no está cargado? Escaneálo igual: el sistema te ofrece crearlo en el momento. Después revisá su precio en Productos.'],
    ],
  },
  {
    id: 'fiado',
    mod: 'fiado',
    t: 'Cuentas de fiado',
    b: [
      ['ul', ['La lista muestra cuánto debe cada cliente y qué parte de su límite usó. En rojo, los que se pasaron.', 'Tocá un cliente para ver todos sus movimientos con el saldo después de cada uno.', 'Registrar pago (F2): escribí cuánto paga (o tocá Paga todo) y cómo paga. Si es efectivo, entra a la caja del día y se cuenta en el cierre.', 'Nuevo cliente y Editar límite están arriba a la derecha.']],
    ],
  },
  {
    id: 'historial',
    mod: 'historial',
    t: 'Historial y reportes',
    b: [
      ['p', 'En Ventas está todo lo que se vendió hoy. Filtrá por medio de pago, buscá por número de venta o por producto y tocá una venta para ver el detalle: qué llevó, cómo pagó y el vuelto.'],
      ['h', 'Anular una venta'],
      ['ol', ['Abrí la venta y tocá Anular venta.', 'Elegí el motivo (teclas 1 a 4).', 'Leé lo que va a pasar: vuelve el stock, la caja espera menos efectivo y, si fue fiado, se descuenta de la cuenta.', 'Enter para confirmar. La venta queda tachada, con el motivo y la hora.']],
      ['tip', 'Si se cobró con Mercado Pago, la devolución se hace desde el posnet.'],
      ['h', 'Reportes'],
      ['p', 'Elegí Hoy, Semana o Mes. Vas a ver lo vendido, la ganancia estimada (lo vendido menos lo que costó la mercadería), la cantidad de ventas y el ticket promedio, más las ventas por día, por categoría y lo que más ganancia dejó.'],
    ],
  },
  {
    id: 'cerrar',
    mod: 'cierre',
    t: 'Cerrar la caja',
    b: [
      ['ol', ['Entrá a Cierre (Alt + K).', 'Contá los billetes del cajón y cargá cuántos hay de cada uno. Enter pasa al siguiente. Abajo, las monedas sueltas.', 'A la derecha ves cuánto debería haber: caja inicial, más ventas y pagos de fiado en efectivo, menos retiros y gastos.', 'Si coincide, apretá F2 para cerrar.', 'Si hay diferencia, aparece en rojo. Volvé a contar o anotá el motivo y cerrá igual.']],
      ['p', 'La pantalla final dice cuánto sacar del cajón y cuánto dejar para abrir mañana. Mercado Pago, transferencias y fiado se muestran aparte porque no pasan por el cajón. Tocá Listo cuando guardaste la plata.'],
    ],
  },
  {
    id: 'internet',
    t: 'Si se corta internet',
    b: [
      ['p', 'Se sigue vendiendo normal. Arriba a la derecha el indicador cambia a Sin conexión y cuenta los cambios que quedan por subir. Cuando vuelve internet, todo se sube solo.'],
      ['ul', ['Funciona sin internet: vender y cobrar, anular, abrir y cerrar la caja, retiros y gastos, fiado y pagos de fiado, productos nuevos.', 'Necesita internet: editar productos y precios, cargar mercadería, reportes completos y la consulta desde el celular.']],
      ['tip', 'En esta demo podés simular el corte tocando el indicador de conexión.'],
    ],
  },
]

const KEYS = [
  ['Caja', [['F2', 'Cobrar'], ['F3', 'Volver a pesar la fila elegida'], ['F4', 'Elegir cliente'], ['F6', 'Descuento'], ['F7', 'Retiro o gasto'], ['↑ ↓', 'Moverse por la lista o las sugerencias'], ['+ −', 'Cambiar cantidad'], ['Supr', 'Quitar producto'], ['Esc', 'Borrar lo escrito o cancelar la venta']]],
  ['Ventanas', [['Enter', 'Confirmar'], ['Esc', 'Cerrar sin hacer nada']]],
  ['Otras líneas', [['F8', 'Nuevo producto o nuevo ingreso'], ['F2', 'Confirmar ingreso · registrar pago · cerrar caja'], ['Ctrl Enter', 'Guardar ficha de producto'], ['Alt + letra', 'Cambiar de línea']]],
]

const FAQ = [
  ['El sistema dice que no hay stock pero el producto está en la góndola.', 'Vendé igual. El stock queda en negativo y lo corregís en Productos con Ajustar stock a mano.'],
  ['Cobré mal una venta.', 'Anulala desde Historial con el motivo y volvé a cargarla bien.'],
  ['Me equivoqué en el peso.', 'Antes de cobrar, tocá los gramos en la lista y escribí el peso correcto.'],
  ['Al cerrar me falta plata.', 'Revisá que estén anotados los retiros y gastos del día (F7). Si igual falta, anotá el motivo y cerrá: queda registrado.'],
  ['Un cliente quiere pagar parte de lo que debe.', 'En Fiado, Registrar pago, y escribí solo lo que paga.'],
]

function Block({ b }) {
  const [k, v] = b
  if (k === 'p') return <p>{v}</p>
  if (k === 'h') return <h3>{v}</h3>
  if (k === 'ul')
    return (
      <ul>
        {v.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
    )
  if (k === 'ol')
    return (
      <ol>
        {v.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ol>
    )
  if (k === 'tip')
    return (
      <p className="tip">
        <b>Tip:</b> {v}
      </p>
    )
  if (k === 'lines') return <LinesLegend />
  return null
}

const LEGEND = [
  ['inicio', 'Inicio', 'avisos y resumen del día'],
  ['caja', 'Caja', 'vender y cobrar'],
  ['productos', 'Productos', 'catálogo, precios y stock'],
  ['ingresos', 'Ingresos', 'mercadería que llega'],
  ['fiado', 'Fiado', 'cuentas de clientes'],
  ['historial', 'Historial', 'ventas y reportes'],
  ['cierre', 'Cierre', 'abrir y cerrar la caja'],
]
const LinesLegend = () => (
  <div className="legend">
    {LEGEND.map(([m, n, d]) => (
      <div key={m} className="row">
        <Dot mod={m} style={{ width: 28, height: 28, fontSize: 13 }} />
        <span>
          <b>{n}</b> <span className="muted">· {d}</span>
        </span>
      </div>
    ))}
  </div>
)

export default function Manual() {
  const { go } = useStore()
  const jump = (id) => document.getElementById('m-' + id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  return (
    <div className="manual">
      <nav className="toc" aria-label="Secciones del manual">
        <p className="cap">Secciones</p>
        {[...S.map((s) => [s.id, s.t, s.mod]), ['atajos', 'Atajos de teclado'], ['faq', 'Preguntas frecuentes']].map(([id, t, mod]) => (
          <button key={id} onClick={() => jump(id)}>
            {mod ? <Dot mod={mod} style={{ width: 20, height: 20, fontSize: 10 }} /> : <span className="nodot" />}
            {t}
          </button>
        ))}
      </nav>
      <article className="doc">
        <ModHead mod="inicio" l={<Icon n="list" s={22} />} title="Manual de instrucciones" sub="Cómo se usa Quesolandia en el mostrador, paso a paso" />
        {S.map((s) => (
          <section key={s.id} id={'m-' + s.id} className="acc" style={s.mod ? { '--acc': MOD[s.mod].c } : undefined}>
            <h2>
              {s.mod && <Dot mod={s.mod} style={{ width: 30, height: 30, fontSize: 14 }} />}
              {s.t}
              {s.mod && (
                <button className="link go" onClick={() => go(s.mod)}>
                  Ir a {MOD[s.mod].n}
                </button>
              )}
            </h2>
            {s.b.map((b, i) => (
              <Block key={i} b={b} />
            ))}
          </section>
        ))}
        <section id="m-atajos">
          <h2>Atajos de teclado</h2>
          <div className="keygrid">
            {KEYS.map(([g, l]) => (
              <div key={g}>
                <h3>{g}</h3>
                {l.map(([k, t]) => (
                  <div key={k + t} className="row" style={{ padding: '6px 0', borderBottom: '1px solid var(--line)' }}>
                    <span style={{ width: 96, flex: 'none' }}>
                      <Key k={k} />
                    </span>
                    <span>{t}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </section>
        <section id="m-faq">
          <h2>Preguntas frecuentes</h2>
          {FAQ.map(([q, a]) => (
            <div key={q} className="faq">
              <b>{q}</b>
              <p>{a}</p>
            </div>
          ))}
        </section>
      </article>
    </div>
  )
}
