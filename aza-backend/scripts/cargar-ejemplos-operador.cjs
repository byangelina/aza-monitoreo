// Envía inspecciones de ejemplo (con sus imágenes) a /api/ingesta/inspecciones para la vista Operador.
// Las imágenes viven en aza-frontend/public/ejemplos y se sirven desde el frontend.
// Uso (PowerShell, en tu propia terminal; no pegues la clave en el chat):
//   $env:API_URL="https://aza-backend-pffz.onrender.com/api"; $env:FRONTEND_URL="https://aza-frontend.onrender.com";
//   $env:INGESTA_API_KEY="<clave de Render>"; $env:RECETA="<nombre exacto de la receta>"; $env:LOTE="<código de un lote abierto>";
//   node scripts/cargar-ejemplos-operador.cjs
// Por defecto registra solo casos APROBADOS. Un RECHAZADO genera una alarma activa; para incluirlo: $env:INCLUIR_RECHAZADO="1".
// Las fechas son "ahora" menos unos minutos, así el último caso es el que muestra el Operador.
const {API_URL, FRONTEND_URL, INGESTA_API_KEY, RECETA, LOTE, INCLUIR_RECHAZADO} = process.env;
for (const [k, v] of Object.entries({API_URL, FRONTEND_URL, INGESTA_API_KEY, RECETA, LOTE})) if (!v) throw new Error(`Falta la variable ${k}.`);
const img = (trigger, tipo) => `${FRONTEND_URL.replace(/\/$/, '')}/ejemplos/${trigger}-${tipo}.png`;
const casos = [
  {trigger: 'trigger-0231', angulo: 313.7, estado: 'RECHAZADO', minutosAtras: 6, solo: 'rechazado'},
  {trigger: 'trigger-0240', angulo: 8.8, estado: 'APROBADO', minutosAtras: 3},
  {trigger: 'trigger-0241', angulo: 8.9, estado: 'APROBADO', minutosAtras: 1},
].filter(c => c.solo !== 'rechazado' || INCLUIR_RECHAZADO === '1');
const corrida = new Date().toISOString().slice(0, 10);
(async () => {
  for (const c of casos) {
    const res = await fetch(`${API_URL.replace(/\/$/, '')}/ingesta/inspecciones`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json', 'x-api-key': INGESTA_API_KEY, 'x-idempotency-key': `ejemplo-${c.trigger}-${corrida}`},
      body: JSON.stringify({angulo: c.angulo, estado: c.estado, fecha: new Date(Date.now() - c.minutosAtras * 60000).toISOString(), receta: RECETA, lote: LOTE, carpeta: 'EJEMPLOS-OPERADOR', operador: 'Ejemplo de validación visual', imagenAnalisisUrl: img(c.trigger, 'analisis'), imagenCapturaUrl: img(c.trigger, 'captura')}),
    });
    console.log(c.trigger, res.status, (await res.text()).slice(0, 200));
  }
})().catch(e => { console.error(e.message); process.exitCode = 1; });
