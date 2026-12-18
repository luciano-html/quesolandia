---
version: 1
slug: "src-app-app-caja-page-tsx"
primary_target: "src/app/(app)/caja/page.tsx"
related_targets: []
---

# Caja (y shell de navegación)

Mode: Operate. Audience: owner and family at the counter, keyboard + USB scanner, queue of customers. Job: register a sale in seconds and charge with one or several payment media. Constraints: one accent color per module (pinned), red only for alerts, never block a sale, keyboard-first.

Chosen direction: **Líneas del subte** (pick card, chosen by the user over the roll and the challengers). Memorable moment: you always know which "line" you are on, like on a Buenos Aires platform.

Open decisions: exact typeface (sans of signage lineage, legible at counter distance); weight-entry modal and payment modal layouts; mobile owner view.

## Direction contract

THESIS: Each module is a subway line: its own color and its own round line badge. Navigating is changing lines. Refuses the generic grey SaaS sidebar with colored dots.
OWN-WORLD: White enamel ground (#FFFFFF / #F7F7F5), carbon ink #1F2328, line colors Inicio #4A4F57, Caja #2F7D4F, Productos #2D5F9E, Ingresos #B7791F, Fiado #9C3D6E, Historial #6B4FA0, Cierre #B5543A; red #C62828 only for alerts. Signage sans, tabular figures, solid line circles with a letter, thick color band under the header, pill-shaped primary action in the line color.
STORY: The cashier sees at once they are on the green line (Caja), scans, reads the running list and the giant total, presses F2 and charges. Alerts never stop the sale.
FIRST VIEWPORT: Top bar 72px with logo, seven line badges (active one ringed), connection status at right; 10px band in the active line color. Left 2/3: scan field (always focused), alert strip, sale table (product, quantity, price, subtotal). Right column 420px: total in 68px+, quick buttons 2-col grid (most sold first), primary pill "Cobrar F2" anchored at bottom.
FORM: Líneas del subte, position 1 on the grounded list (IMPECCABLE'S PICK). seed:b07435fb284891f2. Signature move: the line badge + color band system marking where you are, reused for module headers, empty states and cross-links (e.g. a Fiado chip in Caja wears the plum circle). Raises kept: quick buttons ranked by sales; each thing labeled once; short type scale; tabular right-aligned figures.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
