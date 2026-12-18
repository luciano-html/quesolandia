"""Genera docs/quesolandia-que-hace-el-sistema.pdf (documento funcional para el cliente)."""
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    BaseDocTemplate, Frame, KeepTogether, NextPageTemplate, PageBreak, PageTemplate,
    Paragraph, Spacer, Table, TableStyle,
)

OUT = Path(__file__).with_name("quesolandia-que-hace-el-sistema.pdf")

FONTS = Path("C:/Windows/Fonts")
pdfmetrics.registerFont(TTFont("UI", str(FONTS / "segoeui.ttf")))
pdfmetrics.registerFont(TTFont("UI-Bold", str(FONTS / "segoeuib.ttf")))
pdfmetrics.registerFont(TTFont("UI-Light", str(FONTS / "segoeuisl.ttf")))
pdfmetrics.registerFontFamily("UI", normal="UI", bold="UI-Bold", italic="UI", boldItalic="UI-Bold")

INK = colors.HexColor("#1F2328")
MUTED = colors.HexColor("#5B616B")
LINE = colors.HexColor("#E3E5E8")
PAPER = colors.HexColor("#F6F4EF")
ALERTA = colors.HexColor("#C62828")

MOD = {
    "Inicio": colors.HexColor("#4A4F57"),
    "Caja": colors.HexColor("#2F7D4F"),
    "Productos y stock": colors.HexColor("#2D5F9E"),
    "Ingresos de mercadería": colors.HexColor("#B7791F"),
    "Fiado": colors.HexColor("#9C3D6E"),
    "Historial y reportes": colors.HexColor("#6B4FA0"),
    "Cierre de caja": colors.HexColor("#B5543A"),
}

W, H = A4
M = 20 * mm

s_body = ParagraphStyle("body", fontName="UI", fontSize=10.5, leading=15.5, textColor=INK, alignment=TA_LEFT)
s_muted = ParagraphStyle("muted", parent=s_body, textColor=MUTED, fontSize=9.5, leading=13.5)
s_h1 = ParagraphStyle("h1", fontName="UI-Bold", fontSize=20, leading=25, textColor=INK, spaceAfter=4)
s_h2 = ParagraphStyle("h2", fontName="UI-Bold", fontSize=13.5, leading=18, textColor=INK, spaceBefore=4, spaceAfter=4)
s_lead = ParagraphStyle("lead", parent=s_body, fontSize=11.5, leading=17, textColor=MUTED, spaceAfter=10)
s_bullet = ParagraphStyle("bullet", parent=s_body, leftIndent=12, bulletIndent=0, spaceAfter=3)
s_cell = ParagraphStyle("cell", parent=s_body, fontSize=9.8, leading=13.5)
s_cellb = ParagraphStyle("cellb", parent=s_cell, fontName="UI-Bold")
s_step_n = ParagraphStyle("stepn", fontName="UI-Bold", fontSize=15, leading=18, textColor=MOD["Caja"])


def bullets(items, color=INK):
    style = ParagraphStyle("b", parent=s_bullet, bulletColor=color, bulletFontName="UI-Bold")
    return [Paragraph(t, style, bulletText="•") for t in items]


def section(title, lead=None):
    out = [Paragraph(title, s_h1)]
    if lead:
        out.append(Paragraph(lead, s_lead))
    return out


def module_block(name, que_es, items, nota=None):
    c = MOD[name]
    head = Table(
        [[Paragraph(f'<font color="white"><b>{name}</b></font>',
                    ParagraphStyle("mh", fontName="UI-Bold", fontSize=12.5, leading=16))]],
        colWidths=[W - 2 * M], rowHeights=[9 * mm],
    )
    head.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), c),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 10),
    ]))
    body = [Paragraph(que_es, ParagraphStyle("q", parent=s_body, textColor=MUTED, spaceBefore=6, spaceAfter=4))]
    body += bullets(items, c)
    if nota:
        body.append(Paragraph(nota, ParagraphStyle("n", parent=s_muted, spaceBefore=3)))
    inner = Table([[body]], colWidths=[W - 2 * M])
    inner.setStyle(TableStyle([
        ("LINEBEFORE", (0, 0), (0, -1), 3, c),
        ("LEFTPADDING", (0, 0), (-1, -1), 12),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
        ("TOPPADDING", (0, 0), (-1, -1), 2),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
    ]))
    return KeepTogether([head, inner, Spacer(1, 9)])


def simple_table(rows, widths, header=True, bold_first=True):
    data = [[Paragraph(str(c), s_cellb if (header and i == 0) or (bold_first and j == 0) else s_cell) for j, c in enumerate(r)]
            for i, r in enumerate(rows)]
    t = Table(data, colWidths=widths, repeatRows=1 if header else 0)
    st = [
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LINEBELOW", (0, 0), (-1, -1), 0.6, LINE),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
    ]
    if header:
        st += [("BACKGROUND", (0, 0), (-1, 0), PAPER), ("LINEBELOW", (0, 0), (-1, 0), 1, INK)]
    t.setStyle(TableStyle(st))
    return t


def cover(c, doc):
    c.saveState()
    c.setFillColor(PAPER)
    c.rect(0, 0, W, H, fill=1, stroke=0)
    # franja de colores de módulos
    keys = list(MOD)
    bw = W / len(keys)
    for i, k in enumerate(keys):
        c.setFillColor(MOD[k])
        c.rect(i * bw, H - 14 * mm, bw + 0.5, 14 * mm, fill=1, stroke=0)
    c.setFillColor(INK)
    c.setFont("UI-Bold", 40)
    c.drawString(M, H * 0.58, "Quesolandia")
    c.setFont("UI-Light", 20)
    c.setFillColor(MUTED)
    c.drawString(M, H * 0.58 - 30, "Sistema de gestión para la fiambrería")
    c.setFillColor(INK)
    c.setFont("UI", 14)
    c.drawString(M, H * 0.58 - 70, "Qué va a hacer el sistema")
    c.setStrokeColor(INK)
    c.setLineWidth(1.2)
    c.line(M, H * 0.58 - 82, M + 60 * mm, H * 0.58 - 82)
    c.setFont("UI", 10)
    c.setFillColor(MUTED)
    c.drawString(M, 30 * mm, "Propuesta para revisar · Diciembre 2026")
    c.drawString(M, 30 * mm - 14, "Versión 1 del alcance. Todo lo que figura acá se puede ajustar antes de empezar.")
    # leyenda de colores
    y = 70 * mm
    c.setFont("UI-Bold", 9)
    c.setFillColor(INK)
    c.drawString(M, y + 12, "CADA PARTE DEL SISTEMA TIENE SU COLOR")
    x = M
    c.setFont("UI", 9)
    for k in keys:
        tw = c.stringWidth(k, "UI", 9)
        if x + tw + 18 > W - M:
            x = M
            y -= 16
        c.setFillColor(MOD[k])
        c.circle(x + 4, y - 3 + 3.2, 4, fill=1, stroke=0)
        c.setFillColor(INK)
        c.drawString(x + 12, y - 3, k)
        x += tw + 30
    c.restoreState()


def later(c, doc):
    c.saveState()
    c.setFont("UI", 8.5)
    c.setFillColor(MUTED)
    c.drawString(M, 11 * mm, "Quesolandia · Qué va a hacer el sistema")
    c.drawRightString(W - M, 11 * mm, str(doc.page))
    c.setStrokeColor(LINE)
    c.line(M, 14 * mm, W - M, 14 * mm)
    c.restoreState()


def build():
    doc = BaseDocTemplate(str(OUT), pagesize=A4, leftMargin=M, rightMargin=M, topMargin=M, bottomMargin=20 * mm,
                          title="Quesolandia — Qué va a hacer el sistema", author="Quesolandia")
    frame = Frame(M, 20 * mm, W - 2 * M, H - M - 20 * mm, id="f", leftPadding=0, rightPadding=0)
    doc.addPageTemplates([
        PageTemplate(id="cover", frames=[frame], onPage=cover),
        PageTemplate(id="body", frames=[frame], onPage=later),
    ])

    st = [NextPageTemplate("body"), PageBreak()]

    # 1. En pocas palabras
    st += section("En pocas palabras",
                  "Un sistema para vender rápido con el lector de código de barras, saber en todo momento "
                  "cuánta mercadería hay y cerrar la caja sin hacer cuentas a mano.")
    st += bullets([
        "<b>Vender</b> escaneando los productos. El stock se descuenta solo con cada venta.",
        "<b>Fiambres y quesos por peso:</b> se elige el producto y se escriben los gramos; el sistema calcula el precio.",
        "<b>Avisos</b> cuando un producto se está por terminar o está por vencer.",
        "<b>Cargar la mercadería</b> que traen los proveedores, con su costo y fecha de vencimiento.",
        "<b>Fiado:</b> libreta de clientes con un límite para cada uno.",
        "<b>Historial</b> de todas las ventas y cuánto se ganó por día, semana o mes.",
        "<b>Cierre de caja</b> diario: el sistema dice cuánta plata tiene que haber.",
        "<b>Sigue vendiendo aunque se corte internet</b> y se pone al día solo cuando vuelve.",
    ])
    st.append(Spacer(1, 14))

    st.append(Paragraph("Dónde se usa", s_h2))
    st.append(Paragraph(
        "En la computadora del mostrador, con monitor, teclado y un lector de código de barras USB común "
        "(el lector funciona como si alguien escribiera el código y apretara Enter). Además, el dueño puede "
        "consultar stock, ventas y avisos desde el celular, desde cualquier lugar.", s_body))
    st.append(Spacer(1, 14))

    # 2. Quiénes lo usan
    st.append(Paragraph("Quiénes lo usan", s_h2))
    st.append(Paragraph("Cada persona entra con su usuario y contraseña. Así queda registrado quién hizo cada venta y cada cierre.", s_body))
    st.append(Spacer(1, 6))
    st.append(simple_table([
        ["", "Dueño", "Cajero"],
        ["Vender y cobrar", "Sí", "Sí"],
        ["Abrir y cerrar la caja", "Sí", "Sí"],
        ["Anular una venta (con motivo)", "Sí", "Sí"],
        ["Fiar a un cliente (hasta su límite)", "Sí", "Sí"],
        ["Dar de alta un producto nuevo", "Sí", "Sí"],
        ["Cambiar precios, editar productos y stock", "Sí", "No"],
        ["Cargar mercadería de proveedores", "Sí", "No"],
        ["Crear clientes de fiado y fijar su límite", "Sí", "No"],
        ["Ver reportes y ganancias", "Sí", "No"],
    ], [95 * mm, 37 * mm, 37 * mm]))
    st.append(PageBreak())

    # 3. Una venta paso a paso
    st += section("Cómo es una venta, paso a paso",
                  "La pantalla de Caja está pensada para usarse casi sin mouse y sin pensar: "
                  "lo importante siempre está en el mismo lugar.")
    pasos = [
        ("Escanear", "Se pasa el producto por el lector y aparece en la lista con su precio. Si se escanea dos veces, suma una unidad más."),
        ("Productos sin código", "Pan suelto, facturas, fiambre al corte: se escribe un <b>código corto</b> (por ejemplo 101) en el mismo lugar, "
                                 "o se toca uno de los <b>botones rápidos</b> de los productos que más salen."),
        ("Productos por peso", "Al elegir un fiambre o queso, el sistema pide los <b>gramos</b>. Se escribe 250 y calcula el precio por kilo, "
                               "redondeado a $10 para facilitar el vuelto."),
        ("Corregir", "Antes de cobrar se puede quitar un producto o cambiar la cantidad. También se puede aplicar un <b>descuento</b> al total, en pesos o en porcentaje."),
        ("Cobrar", "Se elige cómo paga: <b>efectivo</b> (el sistema calcula el vuelto), <b>posnet de Mercado Pago</b>, <b>transferencia</b> o <b>fiado</b>. "
                   "Se puede combinar: por ejemplo, una parte en efectivo y el resto con el posnet."),
        ("Listo", "La venta queda guardada, el stock se descuenta y la pantalla queda limpia para el siguiente cliente."),
    ]
    rows = [[Paragraph(str(i + 1), s_step_n),
             [Paragraph(f"<b>{t}</b>", s_body), Paragraph(d, s_body)]] for i, (t, d) in enumerate(pasos)]
    tp = Table(rows, colWidths=[12 * mm, W - 2 * M - 12 * mm])
    tp.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LINEBELOW", (0, 0), (-1, -2), 0.6, LINE),
        ("TOPPADDING", (0, 0), (-1, -1), 8),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
    ]))
    st.append(tp)
    st.append(Spacer(1, 12))
    st.append(Paragraph("Casos especiales", s_h2))
    st += bullets([
        "<b>Producto que no está cargado:</b> si se escanea un código que el sistema no conoce, se abre el formulario para "
        "darlo de alta en el momento, con el código ya puesto.",
        "<b>El sistema dice que no hay stock pero el producto está en la góndola:</b> se vende igual. El sistema avisa y lo marca "
        "para que después se corrija el inventario. Nunca se frena una venta.",
        "<b>Se cobró algo mal:</b> la venta se puede anular indicando el motivo. La mercadería vuelve al stock y la anulación queda registrada.",
        "<b>Atajos de teclado:</b> una tecla para cobrar, otra para descuento y Esc para cancelar.",
    ])
    st.append(PageBreak())

    # 4. Módulos
    st += section("Las partes del sistema",
                  "Cada parte tiene su color, que se repite en el menú, en los títulos y en los botones. "
                  "Así, de un vistazo, se sabe en qué pantalla se está. El <font color='#C62828'><b>rojo</b></font> "
                  "se usa solamente para avisos importantes.")
    st.append(module_block("Inicio",
        "Lo primero que se ve al entrar. Resume lo que hay que atender hoy.",
        ["<b>Para reponer:</b> productos que llegaron a su stock mínimo, agrupados por proveedor (sirve como lista para hacer el pedido).",
         "<b>Por vencer:</b> mercadería que vence en los próximos 5 días.",
         "<b>Resumen del día:</b> cuánto se vendió y cuántas ventas hubo.",
         "En el menú aparece un número con la cantidad de avisos pendientes."]))
    st.append(module_block("Caja",
        "La pantalla de venta (ver la página anterior).",
        ["Campo del lector siempre listo para escanear, lista de productos, total bien grande.",
         "Botones rápidos para lo que más se vende sin código.",
         "Cobro con uno o varios medios de pago y cálculo del vuelto.",
         "Indicador de conexión: muestra si hay internet y si quedan ventas por subir."]))
    st.append(module_block("Productos y stock",
        "El catálogo de todo lo que se vende.",
        ["Cada producto tiene: nombre, código de barras y/o código corto, categoría, proveedor habitual, precio, "
         "si se vende <b>por unidad o por kilo</b>, stock actual y <b>stock mínimo</b> para el aviso.",
         "Buscar y filtrar por nombre, categoría o proveedor; ver cuáles están bajos.",
         "Corregir el stock a mano o registrar <b>mermas</b> (roturas, vencidos, descarte).",
         "<b>Carga inicial desde una planilla de Excel</b>, para no cargar producto por producto."]))
    st.append(module_block("Ingresos de mercadería",
        "Para registrar lo que entrega cada proveedor.",
        ["Se elige el proveedor y se escanean los productos que llegaron, con la cantidad y el costo.",
         "Opcionalmente, la <b>fecha de vencimiento</b> (lácteos, fiambres): el sistema avisa antes de que venzan.",
         "El stock se suma automáticamente.",
         "Si el costo subió, el sistema <b>sugiere un precio de venta nuevo</b> que mantiene la misma ganancia. "
         "El dueño decide si lo acepta o pone otro precio a mano."]))
    st.append(module_block("Fiado",
        "La libreta de clientes que compran a cuenta.",
        ["Cada cliente tiene nombre, teléfono y un <b>límite</b> de deuda.",
         "Al cobrar en la Caja se elige “Fiado” y el cliente. Si se pasa del límite, el sistema avisa.",
         "Se ve cuánto debe cada uno y el detalle de qué llevó y cuándo.",
         "Cuando el cliente paga (todo o una parte), se registra y esa plata entra en la caja del día."]))
    st.append(module_block("Historial y reportes",
        "Todo lo que se vendió, para consultar y para entender el negocio.",
        ["Lista de ventas con filtros por fecha, cajero y medio de pago; se puede abrir cada venta y ver su detalle.",
         "Totales vendidos por día, semana y mes.",
         "<b>Ganancia estimada:</b> lo vendido menos lo que costó la mercadería, por período y por categoría.",
         "Las ventas anuladas quedan visibles, con quién las anuló y el motivo."]))
    st.append(module_block("Cierre de caja",
        "El control de la plata de cada día.",
        ["<b>Apertura:</b> al empezar el día se indica con cuánto efectivo arranca la caja.",
         "Durante el día se registran <b>retiros y gastos</b> (por ejemplo, pagar a un proveedor con plata de la caja).",
         "<b>Cierre:</b> se cuenta el efectivo y el sistema muestra cuánto tendría que haber y la diferencia, si la hay.",
         "Resumen de lo cobrado con posnet de Mercado Pago, transferencia y fiado."]))
    st.append(PageBreak())

    # 5. Sin internet
    st += section("Si se corta internet",
                  "El negocio no se frena. La computadora del mostrador guarda una copia de los productos y sigue funcionando.")
    st.append(simple_table([
        ["Funciona sin internet", "Necesita internet"],
        ["Vender y cobrar (todos los medios de pago)", "Editar productos y precios"],
        ["Anular ventas", "Cargar mercadería de proveedores"],
        ["Abrir y cerrar la caja, registrar retiros y gastos", "Ver reportes completos"],
        ["Fiar y registrar pagos de clientes", "Consultar desde el celular"],
        ["Dar de alta productos nuevos", ""],
    ], [(W - 2 * M) / 2, (W - 2 * M) / 2], bold_first=False))
    st.append(Spacer(1, 8))
    st += bullets([
        "Arriba de la pantalla siempre se ve si hay conexión y cuántas ventas quedan por subir.",
        "Cuando vuelve internet, todo se sube solo. No se duplica nada aunque la conexión vaya y venga.",
        "Lo único necesario es haber entrado al sistema con internet al menos una vez en esa computadora.",
        "Mientras no hay conexión, la información que se ve desde el celular puede estar desactualizada.",
    ])
    st.append(Spacer(1, 16))

    # 6. Reglas
    st.append(Paragraph("Reglas del negocio acordadas", s_h2))
    st.append(simple_table([
        ["Tema", "Cómo funciona"],
        ["Precio por peso", "Gramos × precio por kilo, redondeado a $10."],
        ["Stock en cero", "Se vende igual; el sistema avisa y el stock queda en negativo hasta corregirlo."],
        ["Stock mínimo", "Cada producto tiene el suyo. Al llegar a ese número aparece en “Para reponer”."],
        ["Vencimientos", "Aviso 5 días antes (se puede cambiar). Se marca como vendido o como merma."],
        ["Precio de venta", "Lo pone el dueño. Si sube el costo, el sistema sugiere uno nuevo con la misma ganancia."],
        ["Descuentos", "Opcionales, sobre el total de la venta, en pesos o en porcentaje."],
        ["Anulaciones", "Dueño y cajero, siempre con motivo. La mercadería vuelve al stock."],
        ["Fiado", "Con límite por cliente. Pasarse del límite muestra un aviso."],
        ["Medios de pago", "Efectivo, posnet de Mercado Pago, transferencia y fiado, combinables en una misma venta."],
    ], [38 * mm, W - 2 * M - 38 * mm]))
    st.append(PageBreak())

    # 7. Fuera de v1
    st += section("Lo que queda para más adelante",
                  "Para tener el sistema funcionando cuanto antes, esta primera versión no incluye lo siguiente. "
                  "Se puede sumar en una segunda etapa.")
    st += bullets([
        "<b>Impresión de ticket</b> para el cliente (impresora térmica).",
        "<b>Conexión directa con el posnet de Mercado Pago</b> para que el monto llegue solo al aparato. "
        "Por ahora se cobra en el posnet como siempre y en el sistema se marca “Posnet MP”.",
        "<b>Factura electrónica</b> (AFIP / ARCA).",
        "<b>Cuenta corriente con proveedores</b> (cuánto se les debe y qué se les pagó).",
        "<b>Control de vencimientos por lote</b>, descontando siempre primero lo más viejo.",
        "<b>Avisos por WhatsApp o mail</b> (por ejemplo, un resumen diario al celular del dueño).",
        "<b>Más de una caja</b> vendiendo al mismo tiempo.",
        "<b>Balanza conectada</b> o etiquetas de balanza con código de barras.",
    ])
    st.append(Spacer(1, 16))

    st.append(Paragraph("Qué necesitamos para empezar", s_h2))
    st += bullets([
        "Una computadora para el mostrador con conexión a internet y un <b>lector de código de barras USB</b>.",
        "La lista de productos, idealmente en Excel: nombre, código de barras (si tiene), categoría, precio, stock actual y "
        "stock mínimo. Lo que no esté se puede ir cargando al escanear.",
        "Los productos sin código (pan, fiambre al corte, etc.) y cuáles van en los botones rápidos.",
        "La lista de proveedores.",
        "Los clientes que compran fiado, con el límite de cada uno.",
        "Quiénes van a usar el sistema y con qué rol (dueño o cajero).",
    ])
    st.append(Spacer(1, 18))
    nota = Table([[Paragraph(
        "<b>Próximo paso:</b> revisar este documento y marcar lo que quieras cambiar, agregar o sacar. "
        "Con el alcance confirmado, pasamos al diseño de las pantallas para que las veas antes de construirlas.",
        s_body)]], colWidths=[W - 2 * M])
    nota.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), PAPER),
        ("LINEBEFORE", (0, 0), (0, -1), 3, MOD["Caja"]),
        ("LEFTPADDING", (0, 0), (-1, -1), 12),
        ("TOPPADDING", (0, 0), (-1, -1), 10),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
    ]))
    st.append(nota)

    doc.build(st)
    print(OUT)


if __name__ == "__main__":
    build()
