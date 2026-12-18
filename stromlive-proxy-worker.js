// Stromnetz live – kleiner Proxy für Cloudflare Workers (kostenloser Tarif reicht)
//
// Wozu: Manche Datenquellen erlauben keinen Abruf direkt aus dem Browser (CORS).
// Dieser Worker holt die Daten serverseitig und gibt sie mit Freigabe-Header weiter.
// Er leitet nur an die unten erlaubten Datenquellen weiter, ist also kein offener Proxy.
//
// Einrichten:
// 1. Auf dash.cloudflare.com → Workers & Pages → "Create Worker"
// 2. Diesen Code einfügen und "Deploy" drücken
// 3. Die Worker-Adresse plus "/?url=" in Stromnetz live unter "Eigener Proxy" eintragen,
//    z. B. https://stromnetz-live.dein-name.workers.dev/?url=

const ERLAUBT = [
  'api.energy-charts.info',
  'www.smard.de',
  'api.brightsky.dev',
  'api.open-meteo.com',
  'api.awattar.de',
  'api.corrently.io',
  'www.netzfrequenz.info',
];

export default {
  async fetch(req) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors() });
    if (req.method !== 'GET') return json({ fehler: 'Nur GET erlaubt' }, 405);

    const ziel = new URL(req.url).searchParams.get('url');
    if (!ziel) return json({ hinweis: 'Aufruf: ?url=<Adresse der Datenquelle>', erlaubt: ERLAUBT }, 400);

    let url;
    try { url = new URL(ziel); } catch { return json({ fehler: 'Ungültige Adresse' }, 400); }
    if (url.protocol !== 'https:' || !ERLAUBT.includes(url.hostname)) {
      return json({ fehler: 'Diese Quelle ist nicht freigegeben', erlaubt: ERLAUBT }, 403);
    }

    // Frequenz fast ungepuffert, alles andere 30 Sekunden zwischenspeichern
    const ttl = url.hostname === 'www.netzfrequenz.info' ? 1 : 30;
    const antwort = await fetch(url.toString(), {
      headers: { 'User-Agent': 'StromnetzLive-Proxy/1.0' },
      cf: { cacheTtl: ttl, cacheEverything: true },
    });

    const kopf = new Headers(antwort.headers);
    for (const [k, v] of Object.entries(cors())) kopf.set(k, v);
    kopf.set('Cache-Control', `public, max-age=${ttl}`);
    return new Response(antwort.body, { status: antwort.status, headers: kopf });
  },
};

function cors() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': '*',
  };
}

function json(obj, status) {
  return new Response(JSON.stringify(obj, null, 2), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors() },
  });
}
