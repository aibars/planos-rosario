# Planos Rosario

Mapa de Rosario donde tocás una parcela y ves al instante si tiene **planos de mensura**
registrados en el municipio, con sus datos y el PDF para ver o descargar. Reemplaza el
recorrido manual del [infomapa](https://infomapa.rosario.gov.ar/emapa/mapa.htm)
(click en parcela → Consulta de planos → Planos de mensura → Catastral → tipear la nomenclatura).

## Correr local

```bash
npm install
npm run dev        # http://localhost:5173
```

- Acercate (zoom ≥ 17) para ver las parcelas y tocá una.
- O buscá por Sección / Manzana / Gráfico / Subdivisión.
- Links compartibles: `http://localhost:5173/?s=8&m=186&g=1`

Colores del mapa (sólo en manzanas ya consultadas):
- **Verde**: algún plano cita esa parcela.
- **Gris**: ningún plano la cita directamente (puede haber planos con numeración vieja:
  ver "Otros planos de esta manzana" en el panel).

## Cómo funciona

Los servicios del municipio no permiten llamadas directas desde el navegador (sin CORS),
así que hay un proxy chico en `api/` (funciones con firma de Vercel Functions,
`GET(req: Request): Response`). En desarrollo las sirve un plugin de Vite (`dev/apiPlugin.ts`).

| Endpoint | Qué hace |
|---|---|
| `GET /api/parcelas?tx=&ty=` | Parcelas de un tile de 500 m (WFS municipal, EPSG:22185 → GeoJSON WGS84) |
| `GET /api/parcelas?s=&m=` | Parcelas de una manzana |
| `GET /api/planos?s=&m=` | Planos de mensura de una manzana (normalizados) |
| `GET /api/pdf?path=pl_mens/…pdf[&download=1&nombre=]` | PDF del plano (sólo paths `pl_mens/…`) |
| `GET /api/health` | Chequea que los servicios del municipio respondan |

La búsqueda por dirección no pasa por este proxy: el servicio de ubicaciones del municipio
(`ws.rosario.gob.ar/ubicaciones`) no responde desde los servidores de Vercel, pero sí desde el
navegador y con CORS abierto, así que el typeahead lo consulta directo (`src/api.ts`).

Fuentes: `infomapa.rosario.gov.ar` y, como respaldo, `wgis2.rosario.gov.ar` (el balanceador
de infomapa a veces deriva a nodos que responden 404). La búsqueda de planos del municipio
tarda ~7 s; las respuestas se cachean en memoria en el navegador.

**Depende de servicios no documentados de la Municipalidad de Rosario**: si cambian, esto
deja de funcionar. Usalo con moderación.

## Tests

```bash
npm test
npm run typecheck
```

## Publicar (más adelante)

Está listo para Vercel (`vercel deploy`): las funciones de `api/` corren sin cambios,
`vercel.json` fija la región `gru1` (São Paulo). Antes de publicar, chequear `/api/health`
desde Vercel: el municipio podría bloquear IPs de fuera de Argentina.

Analytics: PostHog (proyecto US), sólo si está `VITE_POSTHOG_KEY` (la Project API key `phc_…`)
en las variables de entorno de Vercel. Sin la variable, como en dev local, no se carga ni se manda
nada. Eventos propios en `src/analytics.ts`, sin autocapture. Los eventos salen por `/ingest`, que
`vercel.json` reenvía a PostHog para que los bloqueadores no los corten.

Diseño y plan: `docs/superpowers/`.
