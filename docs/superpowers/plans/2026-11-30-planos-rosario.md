# Planos Rosario Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Web con mapa de Rosario donde al tocar una parcela se ven sus planos de mensura (info + PDF para ver/descargar) y las parcelas de la manzana se colorean según tengan plano o no.

**Architecture:** SPA Vite + React que dibuja parcelas con Leaflet sobre OpenStreetMap. Tres funciones en `api/` (firma de Vercel Functions: `GET(req: Request): Response`) hacen de proxy a los servicios del municipio (WFS de parcelas, búsqueda de planos por catastral, PDFs), porque esos servicios no envían CORS. **Por ahora se corre sólo local**: un plugin de Vite monta esas funciones como middleware en el dev server (`npm run dev`), de modo que el día que se publique en Vercel funcionan sin cambios. La lógica pura (normalización, matching, GML, proyección) vive en `lib/` y la comparten front y funciones.

**Tech Stack:** Node 24, TypeScript, Vite, React 19, react-leaflet 5 + leaflet 1.9, proj4, fast-xml-parser, Vitest (+ @testing-library/react, jsdom), funciones con firma Web `Request`/`Response` (compatibles con Vercel Functions), servidas localmente por un plugin de Vite.

**Spec:** `docs/superpowers/specs/2026-11-30-planos-rosario-design.md`

## Global Constraints

- Uso personal, sin login; acceso **abierto** (los links compartidos funcionan).
- **Sólo local por ahora** (decisión del usuario 2026-11-30): no se despliega a Vercel. Se deja `vercel.json` con `regions: ["gru1"]` para el futuro, pero nada del plan depende de Vercel CLI ni de una cuenta.
- Nunca barrer la ciudad: consultas sólo disparadas por el usuario; parcelas sólo a zoom ≥ 17.
- Caché CDN (efectiva recién en Vercel; localmente los headers se envían igual): listados de planos 1 día (`86400`), parcelas 7 días (`604800`), PDFs 30 días (`2592000`). Respuestas de error: `Cache-Control: no-store`.
- Rate limit: 60 requests / minuto / IP por función → `429` con `Retry-After`.
- El proxy de PDF sólo sirve paths que matcheen `PDF_PATH_RE` (Task 3). Nada de open relay.
- Correspondencia de campos: plano `division` ↔ parcela `SD`; plano `subDiv` ↔ parcela `SP`. En WFS `"0"` = vacío.
- Matching: misma sección + manzana + gráfico (gráfico no vacío); si el plano trae división debe coincidir con `SD`, si no, aplica a todas; subparcela no filtra. GRAFICO `0` no es lote (no se dibuja ni es clickeable).
- Leyenda: verde = "Tiene plano asociado"; gris = "Ningún plano la cita directamente".
- Textos de UI en español rioplatense.
- No guardar ni espejar PDFs; sin base de datos.
- User-Agent hacia el municipio: `planos-rosario/1.0 (proyecto personal)` — sin datos personales.

## Review Focus

1. **Archivo de plano con ruta rara** (no matchea `PDF_PATH_RE`, p.ej. formatos aún no vistos) → la tarjeta muestra "Archivo no disponible" en vez de un link roto; el resto del plano se ve igual. *(Task 3: `normalizarPlanos` cuenta `archivosNoDisponibles`; Task 7: test de PlanoCard)*
2. **Municipio caído / responde HTML de error / tarda >15 s** → la función responde `502`/`504` JSON con `no-store` (no se cachea el error) y el panel muestra mensaje + "Reintentar". *(Task 5 tests; Task 7 test de estado error)*
3. **PDF en celular**: Chrome Android no renderiza PDF en `<iframe>` → en pantallas ≤ 768 px "Ver" abre el PDF en pestaña nueva. *(Task 7 test de PdfViewer/PlanoCard)*
4. **Nomenclatura con ceros a la izquierda, espacios o "0"** en buscador o URL (`?s=08&m=0186`) → se normaliza y encuentra la parcela. *(Task 2 `normNum`; Task 8 test de `readSeleccion`)*
5. **Manzana con muchos planos y planos con varios archivos** (60+ planos, hasta 8 archivos con sufijos `_a`, `_b`…) → se listan todos; cada archivo tiene Ver/Descargar y los nombres de descarga no colisionan. *(Task 3 test de `nombreDescarga`; Task 7)*

---

## File Structure

```
planos-rosario/
  package.json, tsconfig.json, vite.config.ts, vercel.json, index.html
  lib/                      # lógica pura compartida (front + funciones)
    types.ts                # Nomenclatura, Plano, ArchivoPlano, ParcelaFeature
    catastro.ts             # normalización + matching parcela↔plano
    planos.ts               # normalizar JSON municipal, paths/nombres de PDF
    geo.ts                  # proj4 EPSG:22185 ↔ WGS84, grilla de tiles
    gml.ts                  # GML de WFS → ParcelaFeature[]
    municipio.ts            # (server) llamadas al municipio con timeout/errores
    http.ts                 # (server) rate limit, respuestas JSON/errores, caché
  dev/
    apiPlugin.ts            # plugin de Vite: monta api/*.ts como middleware local
  api/
    health.ts               # chequeo de alcance al municipio
    parcelas.ts             # GET ?tx=&ty=  |  ?s=&m=
    planos.ts               # GET ?s=&m=
    pdf.ts                  # GET ?path=&download=1&nombre=
  src/
    main.tsx, App.tsx, styles.css
    api.ts                  # cliente de /api/*
    url.ts                  # selección ↔ querystring
    useManzana.ts           # carga parcelas+planos de una manzana (caché en memoria)
    components/
      MapView.tsx  ParcelPanel.tsx  PlanoCard.tsx  PdfViewer.tsx  SearchBar.tsx  Legend.tsx
  test/fixtures/            # respuestas reales capturadas del municipio
```

---

### Task 1: Scaffold + servidor local con `/api/*` + chequeo de alcance

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `dev/apiPlugin.ts`, `vercel.json`, `index.html`, `src/main.tsx`, `src/App.tsx`, `api/health.ts`, `lib/municipio.ts` (sólo `BASE` y `UA` por ahora), `.gitignore`
- Test: `dev/apiPlugin.test.ts`

**Interfaces:**
- Produces: `lib/municipio.ts` exporta `BASE = "https://infomapa.rosario.gov.ar"` y `UA = "planos-rosario/1.0 (proyecto personal)"`. Scripts npm: `dev` (`vite`), `build` (`vite build`), `test` (`vitest run`), `typecheck` (`tsc --noEmit`).
- Produces (`dev/apiPlugin.ts`):
  - `apiPlugin(): Plugin` — en `configureServer`, para requests cuyo pathname sea `/api/<nombre>` con `<nombre>` ∈ `^[a-z]+$`: carga `api/<nombre>.ts` con `server.ssrLoadModule`, convierte el request Node en `Request`, llama al export con el nombre del método (`GET`) y escribe la `Response`. Sin módulo → 404; sin export para el método → 405; excepción → 500 JSON `{ error }`.
  - `toWebRequest(req: IncomingMessage): Request` — URL `http://localhost` + `req.url`, método, headers, y `x-forwarded-for` = `req.socket.remoteAddress` si no viene.
  - `sendWebResponse(res: ServerResponse, r: Response): Promise<void>` — status, headers y body (stream).

- [ ] **Step 1:** Scaffold Vite React-TS en el repo existente (`/Users/agustin/Documents/Repos/planos-rosario`), `"type": "module"`, instalar deps del Tech Stack. `vitest` con `environment: 'jsdom'` para `src/**` y `node` para `lib/**`, `api/**`, `dev/**`. `App.tsx` muestra "Planos Rosario" (placeholder). `vercel.json`: `{ "regions": ["gru1"] }`.
- [ ] **Step 2: Tests que fallan** (`dev/apiPlugin.test.ts`): `toWebRequest` de un `IncomingMessage` fake con `url "/api/planos?s=8&m=186"` → `new URL(r.url).searchParams.get("s") === "8"`, método `GET`; `sendWebResponse` con `new Response("hola", {status: 201, headers: {"x-a": "1"}})` → el `ServerResponse` fake recibe 201, header `x-a`, body `"hola"`.
- [ ] **Step 3:** `npx vitest run dev` → FAIL.
- [ ] **Step 4:** Implementar `dev/apiPlugin.ts` y registrarlo en `vite.config.ts`.
- [ ] **Step 5:** `npx vitest run dev` → PASS.
- [ ] **Step 6:** `api/health.ts` — `export async function GET(): Promise<Response>`; importa `BASE`/`UA` desde `../lib/municipio` y hace en paralelo, timeout 15 s cada uno:
  - WFS: `GET ${BASE}/wms/planobase?SERVICE=WFS&VERSION=1.0.0&REQUEST=GetFeature&TYPENAME=Parcelas&MAXFEATURES=1&BBOX=5438500,6355500,5438700,6355700`
  - Planos: `POST ${BASE}/emapa/planos/mensura/buscarPorCatastral.htm` body `seccion=8&manzana=186&grafico=&division=&subDiv=`
  - PDF: `GET ${BASE}/emapa/servlets/verArchivo?path=pl_mens/1953/2808.pdf` (sólo status + content-type, cancelar body)
  Devuelve JSON `{ wfs: {ok, status, ms}, planos: {...}, pdf: {...} }`, `Cache-Control: no-store`.
- [ ] **Step 7:** `npm run build && npm run typecheck` → sin errores.
- [ ] **Step 8:** `npm run dev` (en background) y `curl -s localhost:5173/api/health` → los tres `ok: true`; `curl -s -o /dev/null -w "%{http_code}" localhost:5173/api/noexiste` → `404`; `localhost:5173/` sirve la app.
- [ ] **Step 9:** Commit `chore: scaffold, servidor local de /api y health check`.

---

### Task 2: Tipos, normalización y matching parcela ↔ plano

**Files:**
- Create: `lib/types.ts`, `lib/catastro.ts`
- Test: `lib/catastro.test.ts`

**Interfaces:**
- Produces (`lib/types.ts`):
  ```ts
  interface Nomenclatura { seccion: string; manzana: string; grafico: string; subdivision: string; subparcela: string } // ya normalizadas
  interface ArchivoPlano { nombre: string; path: string }
  interface Plano { numero: number; anio: string; tipo: string; fechaInscripcion: string; profesionales: string[];
    observaciones: string; expediente: string; carpeta: string; catastrales: Nomenclatura[];
    archivos: ArchivoPlano[]; archivosNoDisponibles: number }
  interface ParcelaFeature { type: "Feature"; properties: Nomenclatura & { key: string };
    geometry: { type: "Polygon"; coordinates: number[][][] } | { type: "MultiPolygon"; coordinates: number[][][][] } } // WGS84 [lon,lat]
  ```
- Produces (`lib/catastro.ts`):
  - `normNum(v: string | number | null | undefined): string` — trim; `null`/`""`/sólo ceros → `""`; numérico → sin ceros a la izquierda; otro → `toUpperCase()`.
  - `parcelaKey(n: Nomenclatura): string` → `"s|m|g|sd|sp"`.
  - `manzanaKey(seccion: string, manzana: string): string` → `"s|m"`.
  - `citaParcela(c: Nomenclatura, p: Nomenclatura): boolean` — regla de Global Constraints.
  - `planosDeParcela(p: Nomenclatura, planos: Plano[]): Plano[]`
  - `parcelasConPlano(parcelas: Nomenclatura[], planos: Plano[]): Set<string>` (keys)
  - `otrosPlanosDeManzana(parcelas: Nomenclatura[], planos: Plano[]): Plano[]` — planos que no citan ninguna de `parcelas`.
  - `formatNomenclatura(n: Partial<Nomenclatura>): string` → `"Sec 8 · Mz 186 · Gr 1"`, agrega `· Sd 2` / `· Sp 3` sólo si no vacíos.

- [ ] **Step 1: Tests que fallan** (helper `nom(s,m,g,sd="",sp="")`):
  - `normNum`: `"08"→"8"`, `" 186 "→"186"`, `"0"→""`, `"000"→""`, `null→""`, `""→""`, `5→"5"`.
  - `citaParcela`: plano `(1,2,26,"1")` cita parcela `(1,2,26,1)` ✓, no cita `(1,2,26,2)`; plano `(1,2,29,"")` cita `(1,2,29,1)` ✓; plano con gráfico `""` no cita nada; distinta manzana → ✗; plano `(1,2,26,"1","")` cita parcela `(1,2,26,1,5)` ✓ (subparcela no filtra).
  - `parcelasConPlano` sobre parcelas `[(1,2,25),(1,2,26,1),(1,2,26,2),(1,2,30)]` y planos `[{cat:(1,2,25),(1,2,26,1),(1,2,26,2)}]` → `{1|2|25||, 1|2|26|1|, 1|2|26|2|}`.
  - `otrosPlanosDeManzana`: plano que cita sólo `(1,2,99)` (gráfico inexistente) y plano con gráfico `""` → ambos aparecen; plano que cita `(1,2,25)` → no.
  - `formatNomenclatura(nom("8","186","1"))` → `"Sec 8 · Mz 186 · Gr 1"`; con sd `"2"` → `"Sec 8 · Mz 186 · Gr 1 · Sd 2"`.
- [ ] **Step 2:** `npx vitest run lib/catastro.test.ts` → FAIL (módulo no existe).
- [ ] **Step 3:** Implementar `lib/types.ts` y `lib/catastro.ts` con las firmas de arriba.
- [ ] **Step 4:** `npx vitest run lib/catastro.test.ts` → PASS.
- [ ] **Step 5:** Commit `feat: normalización y matching parcela-plano`.

---

### Task 3: Normalización de planos y paths de PDF

**Files:**
- Create: `lib/planos.ts`, `test/fixtures/planos-1-10.json`
- Test: `lib/planos.test.ts`

**Interfaces:**
- Consumes: `normNum` (Task 2), tipos de `lib/types.ts`.
- Produces:
  - `PDF_PATH_RE = /^pl_mens\/\d{1,4}\/[A-Za-z0-9_]{1,40}\.pdf$/` (cubre `12345.pdf`, `12345_a.pdf`, `c_123.pdf`, `C_123.pdf`, `c_1_2.pdf`, `123_rep1.pdf`).
  - `pathDesdeRuta(ruta: string): string | null` — extrae `path` de `/emapa/servlets/verArchivo?path=...` y lo valida con `PDF_PATH_RE`.
  - `class FormatoMunicipioError extends Error {}`
  - `normalizarPlanos(raw: unknown): Plano[]` — lanza `FormatoMunicipioError` si `raw` no es array. Mapea `fechaIns→fechaInscripcion`, `division→subdivision`, `subDiv→subparcela`, nulls → `""`, `profesionales` filtrando `"*NO INFORMADO"`; archivos con ruta inválida no se incluyen y se cuentan en `archivosNoDisponibles`. Orden: por `anio` desc, luego `numero` desc.
  - `nombreDescarga(p: Plano, a: ArchivoPlano): string` → `plano-mensura-<numero>-<anio>.pdf`, o `plano-mensura-<numero>-<anio>-<nombre>.pdf` si `p.archivos.length > 1`; sólo `[A-Za-z0-9_.-]`.

- [ ] **Step 1:** Capturar fixture real:
  `curl -s -X POST --data "seccion=1&manzana=10&grafico=&division=&subDiv=" https://infomapa.rosario.gov.ar/emapa/planos/mensura/buscarPorCatastral.htm -o test/fixtures/planos-1-10.json` → JSON array de ~60 planos (verificar con `node -e "console.log(require('./test/fixtures/planos-1-10.json').length)"` usando `createRequire` o `JSON.parse(fs.readFileSync)`).
- [ ] **Step 2: Tests que fallan:**
  - `pathDesdeRuta("/emapa/servlets/verArchivo?path=pl_mens/1953/2808.pdf") === "pl_mens/1953/2808.pdf"`; idem para `…/12345_b.pdf`, `…/c_1_2.pdf`, `…/123_rep1.pdf`; `null` para `pl_mens/1953/../../etc/passwd`, `otra/1953/1.pdf`, `pl_mens/1953/1.exe`, `""`.
  - `normalizarPlanos(fixture)`: largo = largo del fixture; todos con `catastrales[i].seccion === "1"` y `manzana === "10"` en algún catastral; algún plano con `archivos.length > 1`; ningún campo `null`.
  - `normalizarPlanos([{...plano, imagenes:[{nombre:"1", ruta:"/raro?x=1"}]}])[0]` → `archivos: []`, `archivosNoDisponibles: 1`.
  - `normalizarPlanos("<html>…")` lanza `FormatoMunicipioError`; `normalizarPlanos([])` → `[]`.
  - `profesionales: ["*NO INFORMADO"]` → `[]`.
  - `nombreDescarga`: plano 2808/1953 con 1 archivo → `"plano-mensura-2808-1953.pdf"`; plano con archivos `"1"` y `"2"` → nombres distintos (`…-1.pdf`, `…-2.pdf`).
- [ ] **Step 3:** `npx vitest run lib/planos.test.ts` → FAIL.
- [ ] **Step 4:** Implementar `lib/planos.ts`.
- [ ] **Step 5:** `npx vitest run lib/planos.test.ts` → PASS.
- [ ] **Step 6:** Commit `feat: normalización de planos y validación de paths PDF`.

---

### Task 4: Proyección, grilla de tiles y parseo GML

**Files:**
- Create: `lib/geo.ts`, `lib/gml.ts`, `test/fixtures/parcelas-1-2.gml`
- Test: `lib/geo.test.ts`, `lib/gml.test.ts`

**Interfaces:**
- Consumes: `normNum`, `parcelaKey` (Task 2), `ParcelaFeature` (Task 2).
- Produces (`lib/geo.ts`):
  - `EPSG_22185 = "+proj=tmerc +lat_0=-90 +lon_0=-60 +k=1 +x_0=5500000 +y_0=0 +ellps=WGS84 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs"`
  - `gkToLonLat(p: [number, number]): [number, number]`, `lonLatToGk(p: [number, number]): [number, number]`
  - `TILE_M = 500`, `MAX_TILES = 12`
  - `TILE_RANGE = { tx: [10820, 10920], ty: [12660, 12760] }` (cubre Rosario con margen: x 5.41–5.46 M, y 6.33–6.38 M)
  - `tilesForBounds(b: { west: number; south: number; east: number; north: number }): { tx: number; ty: number }[]` — reproyecta las 4 esquinas, `floor(coord / TILE_M)`, devuelve `[]` si excede `MAX_TILES`.
  - `tileBboxGk(tx: number, ty: number): [number, number, number, number]`
  - `isTileInRange(tx: number, ty: number): boolean`
- Produces (`lib/gml.ts`):
  - `parseParcelasGml(xml: string): ParcelaFeature[]` — con `fast-xml-parser` (`removeNSPrefix: true`). Lee `featureMember/Parcelas`: `SECCION, MANZANA, GRAFICO, SD, SP` (vía `normNum`) y geometría `Polygon` (outer + inner rings) o `MultiPolygon`, coordenadas `gml:coordinates` `"x,y x,y …"` reproyectadas a WGS84. Excluye features con `grafico === ""`. Un solo `featureMember` (objeto, no array) debe funcionar. Ignorar `boundedBy` (MapServer lo emite mal).

- [ ] **Step 1:** Capturar fixture (manzana 1/2, ~45 parcelas):
  `curl -s -G https://infomapa.rosario.gov.ar/wms/planobase --data-urlencode SERVICE=WFS --data-urlencode VERSION=1.0.0 --data-urlencode REQUEST=GetFeature --data-urlencode TYPENAME=Parcelas --data-urlencode 'FILTER=<Filter><And><PropertyIsEqualTo><PropertyName>SECCION</PropertyName><Literal>1</Literal></PropertyIsEqualTo><PropertyIsEqualTo><PropertyName>MANZANA</PropertyName><Literal>2</Literal></PropertyIsEqualTo></And></Filter>' -o test/fixtures/parcelas-1-2.gml`
- [ ] **Step 2: Tests que fallan:**
  - `gkToLonLat([5438500, 6355600])`: lon ∈ (-60.70, -60.60), lat ∈ (-33.00, -32.90). Ida y vuelta `lonLatToGk(gkToLonLat(p))` ≈ `p` (±0.01 m).
  - `tilesForBounds` de un bbox ~600 m alrededor de `(-60.64, -32.95)` → 1–4 tiles, todos `isTileInRange`; bbox de toda la ciudad → `[]`.
  - `tileBboxGk(10877, 12711)` → `[5438500, 6355500, 5439000, 6356000]`.
  - `parseParcelasGml(fixture)`: todas con `seccion "1"`, `manzana "2"`; ninguna con `grafico ""`; existe `key "1|2|26|1|"` y `"1|2|26|2|"`; cada anillo cerrado (primer punto = último) y todos los puntos en lon ∈ (-61,-60), lat ∈ (-34,-32).
  - GML mínimo con un solo `featureMember` → 1 feature. GML sin features (`<wfs:FeatureCollection …></wfs:FeatureCollection>`) → `[]`.
- [ ] **Step 3:** `npx vitest run lib/geo.test.ts lib/gml.test.ts` → FAIL.
- [ ] **Step 4:** Implementar `lib/geo.ts` y `lib/gml.ts`.
- [ ] **Step 5:** Mismo comando → PASS.
- [ ] **Step 6:** Commit `feat: proyección EPSG:22185, tiles y parseo GML`.

---

### Task 5: Funciones proxy (`/api/parcelas`, `/api/planos`, `/api/pdf`)

**Files:**
- Modify: `lib/municipio.ts`
- Create: `lib/http.ts`, `api/parcelas.ts`, `api/planos.ts`, `api/pdf.ts`
- Test: `api/parcelas.test.ts`, `api/planos.test.ts`, `api/pdf.test.ts`, `lib/http.test.ts`

**Interfaces:**
- Consumes: `normalizarPlanos`, `PDF_PATH_RE`, `FormatoMunicipioError` (Task 3); `parseParcelasGml` (Task 4); `tileBboxGk`, `isTileInRange` (Task 4); `normNum` (Task 2).
- Produces (`lib/municipio.ts`, todas con `AbortSignal.timeout(15000)` y header `User-Agent: UA`):
  - `class MunicipioError extends Error { status: 502 | 504 }` (timeout → 504; red / status ≥ 400 / formato inesperado → 502)
  - `wfsPorBbox(bbox: [number, number, number, number]): Promise<string>`
  - `wfsPorManzana(seccion: string, manzana: string): Promise<string>` (FILTER `PropertyIsEqualTo` SECCION+MANZANA, como en el fixture de Task 4)
  - `buscarPlanos(seccion: string, manzana: string): Promise<unknown>` — POST form `seccion, manzana, grafico="", division="", subDiv=""`; si `content-type` no incluye `json` o `JSON.parse` falla → `MunicipioError(502)`.
  - `descargarPdf(path: string): Promise<Response>` — si `content-type` no es `application/pdf` → `MunicipioError(502)`.
- Produces (`lib/http.ts`):
  - `CACHE = { planos: 86400, parcelas: 604800, pdf: 2592000 }`
  - `cacheHeader(seconds: number): string` → `public, max-age=0, s-maxage=${s}, stale-while-revalidate=${s}`
  - `json(data: unknown, sMaxAge: number): Response`
  - `class BadRequest extends Error {}`
  - `errorResponse(e: unknown): Response` — `BadRequest`→400, `MunicipioError`→`e.status`, `FormatoMunicipioError`→502, otro→500; body `{ error: string }` en español; `Cache-Control: no-store`.
  - `rateLimit(req: Request, limit = 60, windowMs = 60_000): Response | null` — en memoria por instancia, clave = `x-forwarded-for` (primer IP) o `"anon"`; excedido → 429 `{ error: "Demasiadas consultas, esperá un minuto." }` + `Retry-After`. Exportar `_resetRateLimit()` para tests.
- Produces (endpoints, todos `export async function GET(req: Request): Promise<Response>`, primero `rateLimit`):
  - `GET /api/parcelas?tx=&ty=` → valida enteros + `isTileInRange` → `FeatureCollection` (de `parseParcelasGml(await wfsPorBbox(tileBboxGk(tx,ty)))`), caché `parcelas`.
    `GET /api/parcelas?s=&m=` → valida `^\d{1,3}$` tras `normNum` (no vacío) → `FeatureCollection` de la manzana, caché `parcelas`. Sin params válidos → 400.
  - `GET /api/planos?s=&m=` → mismas validaciones → `Plano[]` normalizado, caché `planos`.
  - `GET /api/pdf?path=&download=1&nombre=` → `path` debe matchear `PDF_PATH_RE` (si no, 400 sin llamar al municipio); stream del body; `Content-Type: application/pdf`; `Content-Disposition: inline` o, con `download=1`, `attachment; filename="<nombre>"` (`nombre` debe matchear `^[A-Za-z0-9_.-]{1,80}\.pdf$`, si no `plano.pdf`); caché `pdf`.

- [ ] **Step 1: Tests que fallan** (mock `globalThis.fetch` con `vi.fn`; `_resetRateLimit()` en `beforeEach`; fixtures de Tasks 3–4):
  - planos: `?s=1&m=10` con fetch → fixture JSON (`content-type: application/json;charset=UTF-8`) → 200, `Cache-Control` contiene `s-maxage=86400`, body array normalizado; el `fetch` recibió body con `seccion=1&manzana=10`.
  - planos: `?s=08&m=010` → fetch recibe `seccion=8&manzana=10`.
  - planos: `?s=abc&m=1` y `?s=1` → 400, fetch no llamado.
  - planos: fetch → HTML `"Se ha producido un error en la operación"` con `content-type: text/html` → 502, `Cache-Control: no-store`.
  - planos: fetch rechaza con `DOMException('…','TimeoutError')` → 504.
  - parcelas: `?tx=10877&ty=12711` → fetch URL contiene `BBOX=5438500,6355500,5439000,6356000` → 200 FeatureCollection, `s-maxage=604800`.
  - parcelas: `?tx=1&ty=1` → 400 sin fetch. `?s=1&m=2` → URL contiene `FILTER=` (url-encoded) → FeatureCollection del fixture.
  - pdf: `?path=pl_mens/1953/2808.pdf` → fetch a `${BASE}/emapa/servlets/verArchivo?path=pl_mens%2F1953%2F2808.pdf` (o equivalente), 200, `content-type: application/pdf`, `content-disposition: inline`, `s-maxage=2592000`.
  - pdf: `&download=1&nombre=plano-mensura-2808-1953.pdf` → `attachment; filename="plano-mensura-2808-1953.pdf"`; `nombre=../x` → `filename="plano.pdf"`.
  - pdf: `?path=pl_mens/1953/../../x.pdf`, `?path=https://evil/x.pdf`, sin path → 400, fetch no llamado.
  - http: 61ª llamada de la misma IP dentro de la ventana → 429 con `Retry-After`; otra IP → `null`.
- [ ] **Step 2:** `npx vitest run api lib/http.test.ts` → FAIL.
- [ ] **Step 3:** Implementar `lib/municipio.ts`, `lib/http.ts` y los tres endpoints.
- [ ] **Step 4:** Mismo comando → PASS. `npm run typecheck` → OK.
- [ ] **Step 5:** Prueba real local: `npm run dev` y
  `curl -s "localhost:5173/api/planos?s=8&m=186" | head -c 300` → JSON con plano 762;
  `curl -sI "localhost:5173/api/pdf?path=pl_mens/1953/2808.pdf"` → 200 `application/pdf`;
  `curl -s "localhost:5173/api/parcelas?s=1&m=2" | head -c 300` → FeatureCollection.
- [ ] **Step 6:** Commit `feat: funciones proxy de parcelas, planos y PDF`.

---

### Task 6: Mapa con parcelas por tiles y selección

**Files:**
- Create: `src/api.ts`, `src/components/MapView.tsx`, `src/styles.css`
- Modify: `src/App.tsx`, `src/main.tsx`
- Test: `src/api.test.ts`

**Interfaces:**
- Consumes: `tilesForBounds` (Task 4), `ParcelaFeature`, `Plano` (Task 2), endpoints (Task 5).
- Produces (`src/api.ts`):
  - `class ApiError extends Error { status: number }` (mensaje = `error` del body JSON si existe)
  - `fetchTile(tx: number, ty: number): Promise<ParcelaFeature[]>` — cacheado en memoria por `tx,ty` (promesa compartida; si falla se borra de la caché).
  - `fetchManzana(s: string, m: string): Promise<ParcelaFeature[]>`
  - `fetchPlanos(s: string, m: string): Promise<Plano[]>`
  - `pdfUrl(path: string, opts?: { download?: boolean; nombre?: string }): string`
- Produces (`MapView` props):
  ```ts
  { estados: Map<string, "con" | "sin">;          // key de parcela → color
    seleccionada: string | null;                   // key
    manzanaExtra: ParcelaFeature[];                // parcelas de la manzana consultada (aseguran dibujo aunque el tile no haya cargado)
    focus: { bounds: [[number, number], [number, number]] } | null;  // fitBounds cuando cambia
    onSelect: (p: ParcelaFeature) => void }
  ```
  Constantes: `CENTRO_ROSARIO = [-32.9468, -60.6393]`, zoom inicial 14, `MIN_ZOOM_PARCELAS = 17`.

- [ ] **Step 1: Tests que fallan** (`src/api.test.ts`, fetch mockeado):
  - `fetchTile(1,2)` dos veces → un solo `fetch`; si el primero falla, el segundo vuelve a llamar.
  - respuesta 502 `{error:"x"}` → `ApiError` con `status 502`, `message "x"`.
  - `pdfUrl("pl_mens/1953/2808.pdf", {download:true, nombre:"a.pdf"})` → `/api/pdf?path=pl_mens%2F1953%2F2808.pdf&download=1&nombre=a.pdf`.
- [ ] **Step 2:** `npx vitest run src/api.test.ts` → FAIL.
- [ ] **Step 3:** Implementar `src/api.ts`.
- [ ] **Step 4:** `npx vitest run src/api.test.ts` → PASS.
- [ ] **Step 5:** Implementar `MapView` con react-leaflet: capa OSM (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`, attribution OSM). En `moveend`/`zoomend` con zoom ≥ 17: `tilesForBounds(map.getBounds())` → `fetchTile` de los que falten → acumular features por key (dedupe). Zoom < 17: ocultar parcelas y mostrar aviso "Acercate para ver las parcelas". Estilo: `con` → relleno verde semitransparente; `sin` → gris; sin estado → sólo borde fino; `seleccionada` → borde azul grueso. Click → `onSelect`. `App.tsx` provisional: layout mapa a pantalla completa y log de la selección.
- [ ] **Step 6:** Verificación manual con `npm run dev`: abrir `localhost:5173`, acercar a zoom 17 en el centro → se dibujan parcelas; click → consola muestra la nomenclatura. Commit `feat: mapa con parcelas por tiles`.

---

### Task 7: Panel de parcela, tarjetas de plano, visor PDF, coloreo y leyenda

**Files:**
- Create: `src/useManzana.ts`, `src/components/ParcelPanel.tsx`, `src/components/PlanoCard.tsx`, `src/components/PdfViewer.tsx`, `src/components/Legend.tsx`
- Modify: `src/App.tsx`, `src/styles.css`
- Test: `src/useManzana.test.ts`, `src/components/ParcelPanel.test.tsx`, `src/components/PlanoCard.test.tsx`

**Interfaces:**
- Consumes: `fetchManzana`, `fetchPlanos`, `pdfUrl`, `ApiError` (Task 6); `planosDeParcela`, `otrosPlanosDeManzana`, `parcelasConPlano`, `formatNomenclatura`, `manzanaKey` (Task 2); `nombreDescarga` (Task 3); `MapView` (Task 6).
- Produces:
  - `useManzana(s: string | null, m: string | null): { status: "idle" | "loading" | "ok" | "error"; parcelas: ParcelaFeature[]; planos: Plano[]; error: string | null; retry: () => void }` — pide `fetchManzana` y `fetchPlanos` en paralelo; caché en memoria por `manzanaKey` (sólo éxitos).
  - `ParcelPanel` props: `{ parcela: Nomenclatura | null; manzana: ReturnType<typeof useManzana>; onVerPdf: (p: Plano, a: ArchivoPlano) => void; onClose: () => void }`
  - `PlanoCard` props: `{ plano: Plano; onVer: (a: ArchivoPlano) => void; esPantallaChica: boolean }`
  - `PdfViewer` props: `{ plano: Plano; archivo: ArchivoPlano; onClose: () => void }` — modal con `<iframe src={pdfUrl(path)}>`, botones "Abrir en pestaña nueva" y "Descargar".
  - `useEsPantallaChica(): boolean` (en `PdfViewer.tsx` o `src/`) — `matchMedia("(max-width: 768px)")`.

- [ ] **Step 1: Tests que fallan** (fetch/`src/api` mockeado; Testing Library):
  - `useManzana("1","10")`: pasa por `loading` → `ok` con planos; segundo montaje con la misma manzana no vuelve a llamar; si `fetchPlanos` rechaza con `ApiError(502)` → `status "error"`, `error` con el mensaje; `retry()` vuelve a llamar.
  - `ParcelPanel` con parcela `(1,2,26,1)` y planos [plano que la cita, plano que cita `(1,2,99)`] → muestra encabezado `"Sec 1 · Mz 2 · Gr 26 · Sd 1"`, `"1 plano"`, una tarjeta, y sección plegable `"Otros planos de esta manzana (1)"`.
  - Parcela sin planos que la citen y `otros` no vacío → texto `"No hay planos que citen esta parcela; revisá 'Otros planos de esta manzana'"`. Sin planos en toda la manzana → `"Esta parcela no tiene planos de mensura registrados"`.
  - `status "loading"` → indicador de carga; `status "error"` → mensaje + botón `"Reintentar"` que llama `retry`.
  - `PlanoCard`: muestra Nº, año, tipo, fecha, profesionales (o "Sin profesional informado"), otras catastrales; por archivo, botón "Ver" y link "Descargar" con `href = pdfUrl(path,{download:true,nombre:nombreDescarga(...)})`; con `archivosNoDisponibles: 1` → texto `"Archivo no disponible"`; con `esPantallaChica: true`, "Ver" es un `<a target="_blank">` a `pdfUrl(path)` en vez de llamar `onVer`.
- [ ] **Step 2:** `npx vitest run src` → FAIL.
- [ ] **Step 3:** Implementar hook y componentes. En `App.tsx`: estado `seleccionada: ParcelaFeature | null`; `useManzana(sel.seccion, sel.manzana)`; `estados` = `con` para `parcelasConPlano(...)`, `sin` para el resto de las parcelas de manzanas ya consultadas (acumular entre manzanas en un `Map`); `Legend` con "Tiene plano asociado" / "Ningún plano la cita directamente" / "Sin consultar". Layout desktop: mapa + panel derecho 380 px; ≤ 768 px: panel como bottom sheet (máx. 60 vh, scroll interno, se cierra con ✕).
- [ ] **Step 4:** `npx vitest run src` → PASS; `npm run typecheck` → OK.
- [ ] **Step 5:** Verificación manual (`npm run dev`): tocar una parcela de Sec 8 · Mz 186 → panel con plano Nº 762 (1937) en ≤ ~2 s, manzana coloreada; "Ver" abre el visor con el PDF; "Descargar" baja `plano-mensura-762-1937.pdf`. Con DevTools en modo celular, "Ver" abre pestaña nueva y el panel es bottom sheet.
- [ ] **Step 6:** Commit `feat: panel de planos, visor PDF y coloreo por manzana`.

---

### Task 8: Búsqueda por nomenclatura y links compartibles

**Files:**
- Create: `src/url.ts`, `src/components/SearchBar.tsx`
- Modify: `src/App.tsx`
- Test: `src/url.test.ts`, `src/components/SearchBar.test.tsx`

**Interfaces:**
- Consumes: `normNum`, `parcelaKey` (Task 2); `fetchManzana` (Task 6); `App`/`MapView.focus` (Tasks 6–7).
- Produces:
  - `readSeleccion(search: string): Partial<Nomenclatura> | null` — params `s, m, g, sd, sp` normalizados con `normNum`; `null` si falta `s` o `m`.
  - `writeSeleccion(n: Partial<Nomenclatura>): string` — `"?s=8&m=186&g=1"` omitiendo vacíos.
  - `SearchBar` props: `{ onBuscar: (n: Partial<Nomenclatura>) => void }` — campos Sección*, Manzana*, Gráfico, Subdivisión; botón "Buscar".

- [ ] **Step 1: Tests que fallan:**
  - `readSeleccion("?s=08&m=0186&g=1")` → `{seccion:"8", manzana:"186", grafico:"1", subdivision:"", subparcela:""}`; `readSeleccion("?s=8")` → `null`; `readSeleccion("?s= 8 &m=186")` → seccion `"8"`.
  - `writeSeleccion({seccion:"8",manzana:"186",grafico:"1",subdivision:"",subparcela:""})` → `"?s=8&m=186&g=1"`.
  - `SearchBar`: enviar sin manzana → muestra "Completá sección y manzana" y no llama `onBuscar`; con `8` / `186` / `1` → `onBuscar({seccion:"8",manzana:"186",grafico:"1",subdivision:""})`.
- [ ] **Step 2:** `npx vitest run src/url.test.ts src/components/SearchBar.test.tsx` → FAIL.
- [ ] **Step 3:** Implementar. En `App.tsx`: al buscar (o al cargar con querystring) → `fetchManzana(s,m)`; si hay gráfico, seleccionar la parcela que coincida (si hay varias subdivisiones y no se indicó, la primera ordenada; si no existe, panel de la manzana con aviso "No se encontró el gráfico N en esta manzana" y sus planos en "Otros planos"); `focus` = bounds de la parcela (o de la manzana); si la manzana no tiene parcelas → mensaje "No se encontró la manzana". Cada selección actualiza la URL con `history.replaceState(null, "", writeSeleccion(sel))`.
- [ ] **Step 4:** Mismo comando de tests → PASS; `npm test` completo → PASS.
- [ ] **Step 5:** Verificación manual: abrir `localhost:5173/?s=8&m=186&g=1` → el mapa centra la parcela y el panel muestra el plano 762; buscar `1 / 2 / 26` → selecciona 26/1.
- [ ] **Step 6:** Commit `feat: búsqueda por nomenclatura y links compartibles`.

---

### Task 9: Verificación end-to-end local + README

**Files:**
- Create: `README.md` (qué es, cómo correr local con `npm install && npm run dev`, endpoints, origen de datos, aviso de que depende de servicios municipales, y nota de que está listo para Vercel con `vercel deploy` cuando se quiera)

- [ ] **Step 1:** `npm test && npm run typecheck && npm run build` → todo OK.
- [ ] **Step 2:** Con `npm run dev`:
  - `curl -s localhost:5173/api/health` → los tres `ok: true`.
  - `curl -sI "localhost:5173/api/planos?s=8&m=186"` → 200, `cache-control` con `s-maxage=86400`.
  - `curl -s -o /dev/null -w "%{http_code}" "localhost:5173/api/pdf?path=../../etc/passwd"` → `400`.
  - En el navegador (y en modo celular de DevTools): flujo Sec 8 · Mz 186 → plano 762 → Ver y Descargar; abrir `localhost:5173/?s=1&m=2&g=26` en pestaña nueva → selecciona 26/1.
- [ ] **Step 3:** Commit `docs: README` y reportar al usuario cómo correrlo.

## Self-review notes

- Spec coverage: mapa + parcelas (T6), click → panel con planos (T7), Ver/Descargar (T7), mensaje sin planos (T7), coloreo por manzana (T7), otros planos de la manzana (T7), búsqueda por nomenclatura (T8), mobile (T7), servidor local + chequeo de alcance (T1, T9; deploy a Vercel postergado por decisión del usuario), caché y rate limit y validación (T5), URL compartible (T8), errores con reintentar (T5, T7). Fuera de v1 según spec: planos de obra/históricos, geocodificador por dirección (dejado a criterio; no incluido en este plan), botón "analizar manzanas visibles" (extra opcional; no incluido).
