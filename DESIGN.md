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

<!-- impeccable:design-map -->
Name: Planos de mensura · Rosario
Colors: primary: azul #00264d; secondary: menta #7cd6b5; tertiary: celeste #dbeeff; neutral: negro #0b0c0c; error: error #d4351c; primary: azul-hover #00387a; primary: accion #0066cc (+8 more in the sidecar)
Fonts: Raleway (display, headline, title, button, label); Open Sans (body, data)
Spacing: xs 4px, sm 8px, md 12px, lg 16px, xl 24px, xxl 32px
Radius: radio 5px, hoja 10px
North Star: "El trámite de la ciudad"
Elevation:
- Sombra flotante: --sombra
- Sombra de hoja inferior: 0 -6px 24px rgb(0 38 77 / 0.2)
- Sombra de visor: 0 8px 32px rgb(11 12 12 / 0.3)
- Subrayado de foco: 0 3px
Don't:
- Don't usar el escudo, la marca ni el wordmark rosario.gob.ar, ni nada que haga pasar la herramienta por oficial.
- Don't convertir el panel de resultados en una tarjeta flotante sobre el mapa: en escritorio se acopla a la derecha con 400px y borde izquierdo.
- Don't redondear campos, etiquetas ni contenedores: el radio de 5px es sólo de botones.
- Don't usar `--error` sobre la franja azul ni la menta profunda como color de texto.
- Don't poner textos en mayúscula espaciada sobre los títulos como decoración.
Do:
- Do acreditar la autoría y la fuente en la atribución del mapa ("Parcelas y planos: Municipalidad de Rosario · Desarrollado por Agustín Ibars"); la cabecera lleva sólo el nombre.
- Do encabezar cada bloque de contenido del panel con el doble filete negro (barra de 4px al 42% sobre línea de 1px).
- Do usar el foco menta de rosario.gob.ar: outline de 3px en campos, fondo menta con subrayado negro de 3px en botones.
- Do reservar el azul acción para el disparador de búsqueda y la parcela seleccionada.
- Do mantener el mapa base en grises y dejar el color para los estados de parcela.
- Do escribir botones en Raleway 700 mayúscula con radio de 5px, y datos en Open Sans 14px.
Full: .impeccable/design-full.md (read a section when you need its detail)
