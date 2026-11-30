---
name: Planos de mensura · Rosario
description: Herramienta no oficial para llegar del mapa o la nomenclatura catastral al plano de mensura, en el lenguaje visual de rosario.gob.ar.
colors:
  azul: "#00264d"
  azul-hover: "#00387a"
  accion: "#0066cc"
  accion-hover: "#1b4b88"
  menta: "#7cd6b5"
  menta-oscuro: "#2a8c6c"
  celeste: "#dbeeff"
  negro: "#0b0c0c"
  texto: "#3e4044"
  texto-suave: "#58595b"
  gris: "#f3f2f1"
  linea: "#b1b4b6"
  blanco: "#ffffff"
  error: "#d4351c"
  error-sobre-azul: "#ffb8ab"
typography:
  display:
    fontFamily: "Raleway, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Raleway, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 800
    lineHeight: 1.15
  title:
    fontFamily: "Raleway, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Open Sans, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "lnum, tnum"
  data:
    fontFamily: "Open Sans, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  button:
    fontFamily: "Raleway, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 700
    letterSpacing: "0.03em"
  label:
    fontFamily: "Raleway, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 700
    letterSpacing: "0.06em"
rounded:
  radio: "5px"
  hoja: "10px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  xxl: "32px"
components:
  boton:
    backgroundColor: "{colors.blanco}"
    textColor: "{colors.azul}"
    typography: "{typography.button}"
    rounded: "{rounded.radio}"
    padding: "8px 18px"
    height: "40px"
  boton-hover:
    backgroundColor: "{colors.celeste}"
  boton-primario:
    backgroundColor: "{colors.azul}"
    textColor: "{colors.blanco}"
    typography: "{typography.button}"
    rounded: "{rounded.radio}"
    padding: "8px 18px"
    height: "40px"
  boton-primario-hover:
    backgroundColor: "{colors.azul-hover}"
  boton-accion:
    backgroundColor: "{colors.accion}"
    textColor: "{colors.blanco}"
    typography: "{typography.button}"
    rounded: "{rounded.radio}"
    padding: "8px 18px"
    height: "42px"
  boton-accion-hover:
    backgroundColor: "{colors.accion-hover}"
  boton-foco:
    backgroundColor: "{colors.menta}"
    textColor: "{colors.negro}"
  boton-icono:
    textColor: "{colors.azul}"
    rounded: "{rounded.radio}"
    size: "40px"
  campo-nomenclatura:
    backgroundColor: "{colors.blanco}"
    textColor: "{colors.negro}"
    rounded: "0px"
    padding: "4px 8px"
    width: "64px"
    height: "42px"
  etiqueta:
    backgroundColor: "{colors.azul}"
    textColor: "{colors.blanco}"
    typography: "{typography.label}"
    rounded: "0px"
    padding: "4px 8px"
  panel-cabecera:
    backgroundColor: "{colors.gris}"
    textColor: "{colors.azul}"
    padding: "18px 16px 16px 24px"
  panel-aviso:
    backgroundColor: "{colors.celeste}"
    textColor: "{colors.texto}"
    padding: "10px 14px"
  franja-busqueda:
    backgroundColor: "{colors.azul}"
    textColor: "{colors.blanco}"
    padding: "16px 24px 18px"
---

# Design System: Planos de mensura · Rosario

## Overview

**Creative North Star: "El trámite de la ciudad"**

La herramienta se ve como un trámite más de rosario.gob.ar, la base GOV.UK que usa la Municipalidad: cabecera blanca con filete azul, franja azul de búsqueda, títulos en Raleway pesada, datos en Open Sans, botones en mayúscula y foco menta. No es un visor GIS genérico: el mapa queda apagado en gris para que las parcelas consultadas y la ficha del plano sean lo único con color.

La densidad es de oficina: datos en 14px en grilla de dos columnas, fichas apiladas en un panel acoplado de 400px, todo plano y con filetes en vez de tarjetas. El color se usa como señal (azul para institución y acción, menta para "tiene plano" y para el foco), nunca como decoración.

Es una herramienta **no oficial**: toma colores, tipografías y componentes del sitio municipal, pero nunca el escudo, la marca ni el wordmark rosario.gob.ar, y siempre muestra la aclaración "Herramienta no oficial" en la cabecera.

**Key Characteristics:**
- Cabecera blanca con borde inferior azul de 2px y aclaración de herramienta no oficial a la derecha.
- Franja azul Rosario de ancho completo con la búsqueda por Sec / Mz / Gr / Sd.
- Doble filete (barra negra gruesa y corta sobre línea fina) encabezando cada ficha de plano y la sección "Otros planos".
- Mapa base en escala de grises; color reservado a las parcelas y la selección.
- Foco menta con subrayado negro, heredado de rosario.gob.ar.

## Colors

Paleta institucional de dos azules sobre grises GOV.UK, con la menta como única nota cálida de estado y foco.

### Primary
- **Azul Rosario** (`--azul`): franja de búsqueda, filete de la cabecera, nombre de la herramienta, títulos de panel y ficha, botón primario ("Ver plano"), etiquetas de tipo, aviso flotante sobre el mapa. Es la voz institucional. Hover del botón primario en **Azul Rosario profundo** (`--azul-hover`).
- **Azul acción** (`--accion`): el botón que dispara la búsqueda ("Buscar"), la parcela seleccionada en el mapa (trazo de 3.5px), el chevron de "Otros planos" y los links de atribución. Hover en **Azul acción oscuro** (`--accion-hover`).

### Secondary
- **Menta foco** (`--menta`): anillo y fondo de foco de teclado, selección de texto y relleno (60%) de las parcelas con plano asociado.
- **Menta profunda** (`--menta-oscuro`): sólo como borde de las parcelas con plano y su muestra en la leyenda; nunca como texto.

### Tertiary
- **Celeste aviso** (`--celeste`): fondo de avisos informativos en el panel y hover de los botones claros e ícono.

### Neutral
- **Negro GOV.UK** (`--negro`): texto base, filetes de las fichas, subrayado del foco.
- **Grafito** (`--texto`): texto de datos, leyenda y avisos.
- **Gris pizarra** (`--texto-suave`): rótulos de la grilla de datos, año del plano, conteos, aclaraciones secundarias; borde de las parcelas sin plano directo.
- **Gris papel** (`--gris`): fondo del mapa, cabecera del panel y fondo del visor PDF.
- **Gris línea** (`--linea`): bordes del panel, divisores, scrollbar y relleno (45%) de parcelas sin plano directo.
- **Blanco** (`--blanco`): fondo general, cabecera, campos de búsqueda, leyenda y hojas del PDF.
- **Rojo error** (`--error`): mensajes de error sobre blanco. Sobre la franja azul se usa **Rojo claro sobre azul** (`--error-sobre-azul`) para mantener contraste.

### Named Rules
**La Regla del Mapa Apagado.** Las teselas del mapa base van en escala de grises (`grayscale(1) contrast(0.9) brightness(1.08)`, opacidad 0.7). Todo el color del mapa pertenece a los datos: menta = tiene plano, gris = ningún plano la cita, contorno azul tenue = sin consultar, azul acción = seleccionada.

**La Regla de los Dos Azules.** Azul Rosario es institución y contenido (títulos, primario, etiquetas); azul acción es el disparador y la selección. No intercambiarlos.

**La Regla del Error que Contrasta.** Sobre fondo azul, el error usa `--error-sobre-azul`; `--error` sólo sobre blanco o gris.

## Typography

**Display Font:** Raleway (con system-ui, sans-serif), pesos 500 a 800
**Body Font:** Open Sans (con system-ui, sans-serif), pesos 400, 600 y 700

**Character:** Raleway pesada y apretada da la voz municipal a títulos, botones y rótulos; Open Sans con cifras tabulares hace legibles los datos catastrales y las fechas.

### Hierarchy
- **Display** (Raleway 800, 28px, 1): número del plano ("Nº 762"), siempre en azul Rosario, con el año al lado en Raleway 600 18px gris pizarra.
- **Headline** (Raleway 800, 24px, 1.15): nomenclatura de la parcela en la cabecera del panel (20px en celular). La pregunta de la franja azul ("¿Qué parcela buscás?") usa el mismo tamaño en peso 700.
- **Title** (Raleway 800, 22px, 1.1): nombre de la herramienta en la cabecera (18px en celular) y título del visor PDF. La sección "Otros planos" usa Raleway 800 15px en mayúscula con 0.03em.
- **Body** (Open Sans 400, 15px, 1.5, cifras lining y tabulares): texto base de la app.
- **Data** (Open Sans 400, 14px): grilla de datos de la ficha, ayudas, avisos y conteos. Aclaraciones en 13px.
- **Button** (Raleway 700, 14px, 0.03em, mayúscula): todos los botones de texto.
- **Label** (Raleway 700, 12px, 0.06em, mayúscula): rótulos de los campos SEC / MZ / GR / SD. Las etiquetas de tipo de plano usan Raleway 600 12px con 0.05em.

### Named Rules
**La Regla de la Cifra Tabular.** Todo el sistema hereda `lining-nums tabular-nums`: números de plano, fechas y nomenclaturas se alinean en columna.

**La Regla de la Mayúscula Funcional.** La mayúscula espaciada es para botones, rótulos de campo y etiquetas de dato (tipo de plano, "No oficial"). Nunca para un texto decorativo sobre un título.

## Layout

Grilla de tres filas a pantalla completa: cabecera (mín. 56px, padding 8px 24px), franja de búsqueda (padding 16px 24px 18px, título y campos alineados abajo con gap de 40px) y área de trabajo que ocupa el resto. En el área de trabajo, el mapa es flexible y el panel se acopla a la derecha con ancho fijo `--panel-w` (400px) y borde izquierdo gris línea; nunca flota sobre el mapa.

Ritmo de espaciado en pasos de 4: 4, 8, 12, 16, 24, 32px. Padding horizontal de página y panel: 24px (16px en celular). Las fichas se separan con 32px; la grilla de datos tiene columna de rótulos de 7.5rem y gap 4px 12px.

**Celular (≤ 768px):** cabecera de 48px con la aclaración reducida a la etiqueta "No oficial"; la franja oculta título y ayuda larga y muestra una línea corta; los cuatro campos se reparten el ancho. La leyenda se vuelve una fila sobre el mapa y se oculta con el panel abierto. El panel pasa a hoja inferior de hasta 60vh con esquinas superiores de 10px, y el visor PDF ocupa toda la pantalla.

## Elevation & Depth

Sistema plano con filetes; la sombra sólo marca lo que flota sobre el mapa o sobre el resto de la app.

### Shadow Vocabulary
- **Sombra flotante** (`--sombra`: `0 2px 6px rgb(11 12 12 / 0.16)`): leyenda, aviso flotante sobre el mapa y cada hoja del PDF en el visor.
- **Sombra de hoja inferior** (`0 -6px 24px rgb(0 38 77 / 0.2)`): sólo el panel como hoja inferior en celular.
- **Sombra de visor** (`0 8px 32px rgb(11 12 12 / 0.3)`): el diálogo del visor PDF, sobre velo azul Rosario al 60%.
- **Subrayado de foco** (`0 3px` negro): parte del foco de rosario.gob.ar en botones, no es elevación.

### Named Rules
**La Regla del Filete antes que la Sombra.** Cabecera, panel, fichas y barra del visor se separan con bordes (2px azul, 1px gris línea, doble filete negro), no con sombras ni tarjetas.

## Shapes

Formas rectas de oficina pública. El único radio es `--radio` (5px), reservado a botones, botones de ícono y el aviso flotante; la hoja inferior de celular usa 10px arriba. Campos, etiquetas, leyenda, panel, fichas y visor son de esquina recta. Los íconos son de trazo (2.25px, extremos redondeados, 20px), del mismo grosor que los chevrones de rosario.gob.ar.

## Components

### Buttons
Firmes e institucionales: Raleway mayúscula, alto mínimo de 40px.
- **Shape:** esquinas suavemente redondeadas (5px).
- **Claro (por defecto):** fondo blanco, texto y borde 1px azul Rosario, padding 8px 18px. Hover celeste. Se usa para "Descargar" y "Reintentar".
- **Primario:** fondo azul Rosario, texto blanco ("Ver plano"). Hover azul profundo.
- **Acción:** fondo y borde azul acción, texto blanco, 42px en la franja ("Buscar"). Hover azul acción oscuro.
- **Ícono:** 40×40px, transparente, ícono azul; hover celeste (cerrar, zoom). Deshabilitado en gris línea.
- **Focus:** fondo y borde menta, texto negro y subrayado negro de 3px (`box-shadow: 0 3px`), sin outline.
- **Transición:** color y fondo en 150ms ease-out; desactivada con reduced-motion.

### Chips
- **Etiqueta de tipo:** bloque recto azul Rosario con texto blanco en Raleway 600 12px mayúscula, padding 4px 8px ("MENSURA"). La misma forma lleva la aclaración "No oficial" en celular.

### Cards / Containers
- **Ficha de plano:** no es tarjeta. Sin fondo, sin borde lateral, sin sombra: la encabeza el doble filete y se separa de la siguiente por 32px.
- **Panel:** blanco, cabecera en gris papel con borde inferior gris línea, cuerpo con scroll fino.
- **Aviso informativo:** fondo celeste, texto grafito 14px, padding 10px 14px, recto.
- **Leyenda:** blanca, recta, sombra flotante, muestras de 18×12px con borde 1.5px en los colores de parcela.

### Inputs / Fields
- **Style:** campos rectos (radio 0), blancos, 64×42px, texto negro 17px centrado; borde 1px blanco que se funde sobre la franja azul. Rótulo arriba en Label.
- **Focus:** outline menta de 3px más borde interior negro de 2px (`inset 0 0 0 2px`).
- **Error:** mensaje en Open Sans 600 14px en `--error-sobre-azul`, debajo de los campos.

### Navigation
- **Cabecera:** nombre de la herramienta en Raleway 800 azul a la izquierda; a la derecha "Herramienta no oficial" en negro 700 seguido de la fuente en gris pizarra 13px. Sin escudo, sin logo, sin menú.

### Doble filete (componente firma)
Línea de 1px negra a todo el ancho con una barra de 4px negra que cubre el 42% izquierdo, montada 3px por encima. Encabeza cada ficha de plano y el desplegable "Otros planos de esta manzana", cuyo chevron azul acción rota 180° al abrir (200ms) y cuyo texto se subraya en hover.

## Do's and Don'ts

### Do:
- **Do** mostrar siempre "Herramienta no oficial" en la cabecera (o la etiqueta "No oficial" en celular).
- **Do** encabezar cada bloque de contenido del panel con el doble filete negro (barra de 4px al 42% sobre línea de 1px).
- **Do** usar el foco menta de rosario.gob.ar: outline de 3px en campos, fondo menta con subrayado negro de 3px en botones.
- **Do** reservar el azul acción para el disparador de búsqueda y la parcela seleccionada.
- **Do** mantener el mapa base en grises y dejar el color para los estados de parcela.
- **Do** escribir botones en Raleway 700 mayúscula con radio de 5px, y datos en Open Sans 14px.

### Don't:
- **Don't** usar el escudo, la marca ni el wordmark rosario.gob.ar, ni nada que haga pasar la herramienta por oficial.
- **Don't** convertir el panel de resultados en una tarjeta flotante sobre el mapa: en escritorio se acopla a la derecha con 400px y borde izquierdo.
- **Don't** redondear campos, etiquetas ni contenedores: el radio de 5px es sólo de botones y aviso flotante.
- **Don't** usar `--error` sobre la franja azul ni la menta profunda como color de texto.
- **Don't** poner textos en mayúscula espaciada sobre los títulos como decoración.
