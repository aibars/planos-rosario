---
version: 1
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets: ["index.html","src/styles.css"]
---

# Mapa de planos (pantalla única)

Scope: la app completa (index.html → src/App.tsx): mapa, buscador, panel de planos, visor PDF. Mode: Operate.
Audiencia: profesionales (agrimensores, arquitectos, escribanos, gestores). Tarea: llegar a una parcela y a su plano en segundos.
Constraint: estilo de rosario.gob.ar, sin escudo ni marca municipal; autoría y fuente en la atribución del mapa.

## Direction contract

THESIS: La herramienta se ve como un trámite más de rosario.gob.ar —cabecera blanca, franja azul de búsqueda, títulos con doble filete— y no como un visor GIS genérico. Rechaza la tarjeta flotante sobre el mapa y la paleta gris con un acento.

OWN-WORLD: Azul Rosario #00264D en la franja de búsqueda y botones primarios; azul acción #0066cc para Buscar y la parcela seleccionada; menta #7cd6b5 para foco y parcelas con plano; gris #f3f2f1 de fondo secundario; celeste #DBEEFF para avisos. Raleway 700/800 en títulos, botones en mayúscula y etiquetas; Open Sans para datos. Botones de 5px, inputs rectos con borde azul, etiquetas tipo tag cuadradas azules.

STORY: El profesional ve dónde buscar (franja azul), tipea Sec/Mz/Gr/Sd o toca el mapa, y el panel le muestra cada plano como un bloque de rosario.gob.ar con su PDF a un toque.

FIRST VIEWPORT: Arriba, cabecera blanca de 56px con el nombre. Debajo, franja azul con "Buscar por parcela" y los cuatro campos + BUSCAR. El resto: mapa a la izquierda con el buscador de dirección (typeahead) y debajo la leyenda blanca, arriba a la izquierda; panel de 400px a la derecha al seleccionar. En celular el panel es hoja inferior.

FORM: Brief-pinned (design system de Rosario); signature move: el doble filete de rosario.gob.ar (barra gruesa corta sobre línea fina) encabezando cada ficha de plano y la sección "Otros planos". seed:c59f6a13e91e84fe (direction brief-pinned; the roll does not override it)

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
