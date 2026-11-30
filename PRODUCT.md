# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Profesionales que consultan planos seguido: agrimensores, arquitectos, escribanos y gestores. Trabajan sobre una parcela concreta (por ubicación en el mapa o por su nomenclatura catastral) y necesitan saber rápido si tiene planos de mensura registrados, sus datos y el PDF.

## Product Purpose

Mapa de Rosario donde tocás una parcela y ves al instante si tiene planos de mensura registrados en el municipio, con sus datos y el PDF para ver o descargar. Reemplaza el recorrido manual del infomapa (click en parcela → Consulta de planos → Planos de mensura → Catastral → tipear la nomenclatura). Éxito: llegar del mapa o la nomenclatura al PDF correcto en segundos.

## Positioning

Junta en una sola vista lo que el infomapa reparte en cinco pasos: el mapa ya pinta qué parcelas consultadas tienen plano, y la búsqueda por Sección / Manzana / Gráfico / Subdivisión lleva directo a la ficha. Links compartibles por parcela.

## Operating Context

Uso de escritorio en estudio u oficina, y en celular en campo. Los profesionales manejan la nomenclatura catastral de memoria (Sec, Mz, Gr, Sd). Los datos vienen de servicios no documentados del municipio (infomapa, wgis2), con latencia de ~7 s en la búsqueda de planos.

## Capabilities and Constraints

- Mapa con parcelas a zoom ≥ 17, coloreadas sólo en manzanas ya consultadas (con plano / sin plano directo / sin consultar).
- Búsqueda por nomenclatura; panel con fichas de plano (número, año, tipo, inscripción, profesional, expediente, observaciones, parcelas que cubre) y "Otros planos de esta manzana".
- Visor PDF propio (pdf.js) con zoom; descarga con nombre legible.
- Proxy en `api/` (Vercel Functions) porque los servicios del municipio no tienen CORS.
- Depende de servicios no documentados: pueden cambiar o caerse.

## Brand Commitments

- Usa el lenguaje visual del sitio oficial de la Municipalidad de Rosario (rosario.gob.ar): colores, tipografías (Raleway, Open Sans) y componentes.
- **No es una herramienta oficial ni avalada por el municipio.** No usa el escudo, la marca ni el wordmark rosario.gob.ar, y muestra una aclaración visible de herramienta no oficial.

## Evidence on Hand

Datos reales del municipio vía proxy; fixtures en `test/fixtures/`. No hay testimonios, métricas de uso ni aval institucional: no inventarlos.

## Product Principles

1. Del mapa o la nomenclatura al PDF en segundos.
2. Decir la verdad sobre los datos: qué se consultó, qué no, y cuándo el municipio no responde.
3. Hablar el idioma catastral del profesional (Sec, Mz, Gr, Sd).
4. Parecer de la ciudad sin hacerse pasar por el municipio.

## Accessibility & Inclusion

Contraste AA, foco visible, operable por teclado; uso en celular con hoja inferior.
