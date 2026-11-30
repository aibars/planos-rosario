# Planos Rosario — diseño

Fecha: 2026-11-30 · Estado: listo para aprobación

## Intención y por qué

En el infomapa de Rosario (https://infomapa.rosario.gov.ar/emapa/mapa.htm), ver si una
parcela tiene planos de mensura obliga a: clickear la parcela, anotar su nomenclatura,
abrir *Consulta de planos > Planos de mensura > Catastral*, tipear Sección / Manzana /
Gráfico / Subdivisión / Subparcela, buscar, y recién ahí abrir el PDF.

Queremos una web propia donde eso sea directo: **clickeo una parcela en un mapa y veo al
instante si tiene planos de mensura, con su info y el PDF para ver o descargar.**

Es un proyecto personal / hobby de un único usuario (el autor).

## Objetivos

- Mapa de Rosario con las parcelas dibujadas (visibles a partir de cierto zoom).
- Click en una parcela → panel lateral con su nomenclatura y la lista de planos de mensura
  que la incluyen (número, año, tipo, fecha de inscripción, profesional/es, catastrales).
- Cada plano: botón **Ver** (visor PDF en la misma página) y **Descargar**.
- Si no hay planos: mensaje claro "Esta parcela no tiene planos de mensura registrados".
- Indicador visual en el mapa: al consultar una manzana, colorear sus parcelas según tengan
  o no plano (una sola consulta por manzana trae todos los planos de esa manzana).
- Búsqueda por nomenclatura (Sección + Manzana [+ Gráfico…]) que centra el mapa / muestra
  resultados, como atajo para cuando ya se conoce la catastral.
- Usable en desktop y celular.
- Publicada en Vercel.

## No-objetivos (v1)

- Planos de obra, planos históricos, certificados de amojonamiento, búsqueda por
  profesional/fecha/carpeta. (Se pueden sumar después; usan endpoints hermanos.)
- Usuarios, login, favoritos, historial persistente.
- Guardar/espejar los PDFs del municipio.
- Precalcular "qué parcelas de toda la ciudad tienen plano" (barrido masivo).

## Anti-objetivos

- No sobrecargar los servicios del municipio: nada de barridos de la ciudad entera ni
  consultas en loop; sólo consultas disparadas por el usuario, con caché.
- No debe ser más lento ni más engorroso que el infomapa para el caso básico (click → plano).

## Restricciones y hallazgos (verificados el 2026-11-30)

Todos los servicios son públicos y no requieren sesión ni cookie.

1. **Parcelas (geometría + nomenclatura)** — WFS de MapServer:
   `GET https://infomapa.rosario.gov.ar/wms/planobase?SERVICE=WFS&VERSION=1.0.0&REQUEST=GetFeature&TYPENAME=Parcelas&BBOX=minx,miny,maxx,maxy`
   - SRS nativo **EPSG:22185** (POSGAR 94 / Argentina 5, Gauss-Krüger faja 5).
   - Sólo devuelve GML (2.1.2 / 3.1.1), no GeoJSON.
   - Atributos: `SECCION`, `MANZANA`, `GRAFICO`, `SD` (subdivisión), `SP` (subparcela),
     todos string. `"0"` equivale a vacío.
2. **Planos de mensura por catastral**:
   `POST https://infomapa.rosario.gov.ar/emapa/planos/mensura/buscarPorCatastral.htm`
   (form-urlencoded: `seccion`, `manzana` obligatorios; `grafico`, `division`, `subDiv`
   opcionales). Devuelve JSON: array de planos con
   `numero, anio, tipo, fechaIns, profesionales[], observaciones, expediente, carpeta,
   sector, catastrales[{seccion,manzana,grafico,division,subDiv}], imagenes[{nombre,ruta}]`.
   `[]` si no hay resultados. Un plano puede cubrir varias parcelas.
3. **PDF del plano**: `GET https://infomapa.rosario.gov.ar` + `imagenes[i].ruta`
   (p.ej. `/emapa/servlets/verArchivo?path=pl_mens/1953/2808.pdf`) → `application/pdf`,
   `Content-disposition: inline`. Tamaño típico ~0.5 MB.
4. **Sin CORS**: ninguno de esos endpoints manda `Access-Control-Allow-Origin`, así que el
   navegador no puede llamarlos directo → hace falta un proxy server-side.
5. Mapa base: el WMS `.../wms/planobase` del municipio sirve capas raster (EPSG:22185);
   alternativamente OpenStreetMap.
6. Hay un geocodificador municipal (`ws.rosario.gob.ar/ubicaciones/public/...`, con CORS
   abierto) que usa el infomapa para buscar direcciones; no se terminó de verificar su
   forma exacta de uso.

## Enfoques considerados

1. **Web propia con mapa en Vercel** *(elegido)* — página con mapa + panel; funciones
   serverless en Vercel hacen de proxy a los servicios municipales. Accesible desde
   cualquier lado, UI a medida, permite colorear parcelas con/sin plano.
2. **Userscript (Tampermonkey) sobre el infomapa** — lo más rápido y esquiva CORS al correr
   en el mismo origen, pero deja al usuario en la UI vieja, sólo en una compu, y el
   coloreo es difícil.
3. **App local** — igual que (1) pero corriendo en la máquina; casi el mismo esfuerzo y se
   pierde el acceso desde el celular.

Se eligió (1) porque el dolor es justamente navegar el infomapa, y (1) es la única que
permite ver "de un vistazo" qué parcelas tienen planos.

## Diseño

### Decidido por el usuario
- Enfoque 1: web propia, publicada en Vercel.
- **Por ahora sólo local** (2026-11-30): se corre en la máquina del usuario con el dev server de Vite; el deploy a Vercel (y la prueba de alcance desde gru1) queda para más adelante. Las funciones mantienen la firma de Vercel para que publicar no requiera cambios.
- Uso personal, sin login.
- **Acceso abierto**: cualquiera con el link puede usarla (los links compartidos funcionan).
  Para cuidar al municipio: caché CDN agresiva (ver abajo), validación estricta de
  parámetros en el proxy (sólo PDFs `pl_mens/…`, sólo números en sección/manzana, bbox
  acotado) y un límite de consultas por IP (p.ej. 60/min) en las funciones — vía regla de
  rate limit del Vercel Firewall o un limitador simple; a criterio del implementador.

### Decisiones propuestas (calls de diseño, corregibles)
- **Stack**: Vite + React + TypeScript para el front; **Leaflet** (react-leaflet) para el
  mapa; **Vercel Functions** (Node, carpeta `api/`) como proxy. Sin base de datos.
  *Por qué*: liviano, estático + funciones, nada que mantener.
- **Mapa base**: OpenStreetMap en Web Mercator; las parcelas se reproyectan de EPSG:22185 a
  WGS84 con **proj4**. Opción de capa base alternativa: WMS municipal (fotos aéreas 2022)
  si Leaflet + proj4leaflet lo permite sin complicar; si no, queda para después.
- **Primer paso = prueba de alcance** *(call de diseño)*: sólo se verificó el acceso a los
  servicios municipales desde una conexión argentina. Antes de construir la UI, se
  despliega una función mínima en Vercel (región fijada en **gru1 / São Paulo**) que llame a
  los tres endpoints, para confirmar que el municipio no bloquea IPs de datacenter
  extranjeras. Si las bloquea, se replantea dónde vive el proxy antes de seguir.
- **Proxy (Vercel Functions)**:
  - `GET /api/parcelas?bbox=minLon,minLat,maxLon,maxLat` → convierte bbox a EPSG:22185,
    llama al WFS, parsea GML y devuelve **GeoJSON en WGS84** con propiedades normalizadas
    `{seccion, manzana, grafico, subdivision, subparcela}` (`"0"` → `""`).
    Limita el área máxima del bbox (sólo se piden parcelas con zoom alto, p.ej. ≥ 17).
  - `GET /api/planos?seccion=&manzana=` → reenvía a `buscarPorCatastral.htm` y devuelve el
    JSON normalizado. Se consulta **por manzana completa** (no por parcela) y el front
    filtra; así una consulta sirve para colorear toda la manzana y los clicks siguientes en
    la misma manzana son instantáneos.
  - `GET /api/pdf?path=pl_mens/AAAA/NNNN.pdf` → stream del PDF. Valida que `path` matchee
    `^pl_mens/\d{4}/\d+\.pdf$` (evita usar el proxy como open relay). Soporta
    `?download=1` para forzar `Content-Disposition: attachment` con nombre
    `plano-mensura-<numero>-<anio>.pdf`.
  - Cabeceras de caché CDN (`s-maxage`) generosas: planos y PDFs cambian poco
    (p.ej. 1 día para listados, 30 días para PDFs; parcelas 7 días).
- **Correspondencia de campos (verificada)**: plano `division` ↔ parcela `SD`
  (subdivisión); plano `subDiv` ↔ parcela `SP` (subparcela). Evidencia: en Sec 1 · Mz 2 el
  plano Nº 4014 lista gráfico 26 división 1 y 2, y el WFS tiene parcelas GRAFICO 26 SD 1 y
  SD 2. En el plano, vacío = no especificado; en el WFS, `"0"` = vacío.
- **Matching parcela ↔ plano** (normalizando números sin ceros a la izquierda): un plano
  corresponde a la parcela si alguno de sus `catastrales` tiene misma sección, manzana y
  gráfico, y además: si el plano especifica `division`, debe coincidir con `SD`; si no la
  especifica, aplica a todas las subdivisiones de ese gráfico. La subparcela (`SP`/`subDiv`,
  unidades de PH) **no se usa para filtrar**: un plano de mensura del lote aplica a todas
  sus subparcelas. Parcelas con GRAFICO `0` (no son lotes) no son clickeables.
- **Planos no asignables** *(call de diseño)*: los planos de la manzana que no matchean
  ninguna parcela actual —porque no indican gráfico o porque citan gráficos viejos que
  desaparecieron por unificaciones/subdivisiones— se listan en el panel en una sección
  plegable "Otros planos de esta manzana (N)", siempre visible al consultar cualquier
  parcela de esa manzana. Así nunca se pierde un plano por un renumerado.
- **Coloreo** *(call de diseño)*: al cargar la lista de planos de una manzana, sus parcelas
  se pintan verde (= tiene plano asociado directamente) / gris (= ningún plano la cita
  directamente). La leyenda lo dice así, y en una parcela gris el panel aclara "No hay
  planos que citen esta parcela; revisá 'Otros planos de esta manzana'" cuando esa lista no
  está vacía. Manzanas aún no consultadas quedan sin color. El
  coloreo se dispara al clickear una parcela de esa manzana (no automáticamente por
  viewport, para no bombardear al municipio). *Posible extra*: botón "analizar manzanas
  visibles" con límite (p.ej. máx. 10 manzanas por vez).
- **UI**:
  - Desktop: mapa a la izquierda, panel a la derecha (~380px).
  - Mobile: mapa a pantalla completa, panel como bottom sheet.
  - Panel: encabezado con nomenclatura ("Sec 8 · Mz 186 · Gr 1"), cantidad de planos,
    tarjetas por plano (Nº, año, tipo, fecha, profesional/es, otras catastrales que cubre),
    botones Ver / Descargar. "Ver" abre el PDF en un visor dentro de la página (iframe al
    proxy o pdf.js) con opción de abrir en pestaña nueva.
  - Barra de búsqueda por nomenclatura (Sección/Manzana/Gráfico); centra el mapa en la
    parcela (usando el WFS con filtro por atributo o buscando dentro de la manzana).
  - Link directo compartible: el estado se refleja en la URL
    (`?s=8&m=186&g=1`) para volver a una parcela.
- **Errores**: si el municipio no responde o devuelve el HTML de error
  ("Se ha producido un error…"), mostrar mensaje y botón reintentar; nunca un panel vacío
  ambiguo.

## Dejado al criterio del implementador

- Parseo de GML (lib vs parser propio con DOMParser/fast-xml-parser).
- Cómo implementar la búsqueda por nomenclatura (verificado que el WFS acepta
  `FILTER=<Filter><And><PropertyIsEqualTo>…SECCION…MANZANA…</And></Filter>`).
- Búsqueda por dirección con el geocodificador municipal: incluir si su API resulta simple
  de usar; si no, dejar fuera de v1.
- Estética concreta (paleta, tipografías), siempre clara y sobria.
- Tests: unitarios para normalización/matching y parseo GML; prueba manual end-to-end
  contra los servicios reales.

## Éxito

Desde el celular o la compu: abro la web, voy a una parcela, la toco, y en ~2 segundos sé
si tiene planos de mensura y puedo abrir/descargar el PDF. Sin tipear la nomenclatura.
