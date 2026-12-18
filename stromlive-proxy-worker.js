// Stromnetz live – kleiner Proxy für Cloudflare Workers (kostenloser Tarif reicht)
// © 2026 Philipp Uphoff. Alle Rechte vorbehalten.
//
// Wozu: Energy-Charts (Fraunhofer ISE) und netzfrequenz.info erlauben keinen Abruf
// direkt aus fremden Webseiten (CORS). Dieser Worker holt die Daten serverseitig
// und gibt sie an Stromnetz live weiter.
//
// Schutz:
// - Er leitet nur an die unten erlaubten Datenquellen weiter, ist also kein offener Proxy.
// - Browser anderer Webseiten weist er ab (nur die Adressen in SEITEN dürfen ihn nutzen).
//   Das schont das kostenlose Tageslimit von Cloudflare (100.000 Aufrufe pro Tag).
// - Kurzer Zwischenspeicher, damit die Datenquellen nicht unnötig oft abgefragt werden.
//
// Einrichten: Cloudflare → Workers & Pages → Create application → Import a repository
// → dieses GitHub-Repository wählen → Save and Deploy. Die Einstellungen stehen in wrangler.jsonc.
// Eigene Domain später? Dann die neue Adresse unten bei SEITEN ergänzen.

const SEITEN = [
  'https://philos2022.github.io',
];

const ERLAUBT = [
  'api.energy-charts.info',
  'www.netzfrequenz.info',
  'www.smard.de',
  'api.brightsky.dev',
  'api.open-meteo.com',
  'api.awattar.de',
  'api.corrently.io',
];

// Sekunden im Zwischenspeicher je Quelle (Frequenz fast ungepuffert)
const TTL = { 'www.netzfrequenz.info': 1 };
const TTL_STANDARD = 30;
const SPEICHER = new Map();
const SPEICHER_MAX = 60;

export default {
  async fetch(req) {
    const herkunft = req.headers.get('Origin');
    if (herkunft && !SEITEN.includes(herkunft)) {
      return json({ fehler: 'Dieser Proxy ist nur für Stromnetz live freigegeben' }, 403, null);
    }
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(herkunft) });
    if (req.method !== 'GET') return json({ fehler: 'Nur GET erlaubt' }, 405, herkunft);

    const ziel = new URL(req.url).searchParams.get('url');
    if (!ziel) return json({ hinweis: 'Aufruf: ?url=<Adresse der Datenquelle>', erlaubt: ERLAUBT }, 400, herkunft);

    let url;
    try { url = new URL(ziel); } catch { return json({ fehler: 'Ungültige Adresse' }, 400, herkunft); }
    if (url.protocol !== 'https:' || url.port || url.username || url.password || !ERLAUBT.includes(url.hostname)) {
      return json({ fehler: 'Diese Quelle ist nicht freigegeben', erlaubt: ERLAUBT }, 403, herkunft);
    }

    const ttl = TTL[url.hostname] ?? TTL_STANDARD;
    const schluessel = url.toString();
    const treffer = SPEICHER.get(schluessel);
    if (treffer && Date.now() - treffer.zeit < ttl * 1000) return antworten(treffer, ttl, herkunft, 'HIT');

    let quelle;
    try {
      quelle = await fetch(schluessel, {
        headers: { 'User-Agent': 'StromnetzLive-Proxy/1.1 (+https://philos2022.github.io/stromnetz-live/)' },
        cf: { cacheTtl: ttl, cacheEverything: true },
      });
    } catch (e) {
      return json({ fehler: 'Datenquelle nicht erreichbar' }, 502, herkunft);
    }

    const eintrag = {
      zeit: Date.now(),
      status: quelle.status,
      typ: quelle.headers.get('Content-Type') || 'application/json',
      inhalt: await quelle.arrayBuffer(),
    };
    if (quelle.ok) {
      SPEICHER.delete(schluessel);
      SPEICHER.set(schluessel, eintrag);
      if (SPEICHER.size > SPEICHER_MAX) SPEICHER.delete(SPEICHER.keys().next().value);
    }
    return antworten(eintrag, ttl, herkunft, 'MISS');
  },
};

function antworten(e, ttl, herkunft, cache) {
  const kopf = new Headers(cors(herkunft));
  kopf.set('Content-Type', e.typ);
  kopf.set('Cache-Control', `public, max-age=${ttl}`);
  kopf.set('X-Proxy-Cache', cache);
  return new Response(e.inhalt.slice(0), { status: e.status, headers: kopf });
}

function cors(herkunft) {
  const kopf = {
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
  if (herkunft) kopf['Access-Control-Allow-Origin'] = herkunft;
  return kopf;
}

function json(obj, status, herkunft) {
  return new Response(JSON.stringify(obj, null, 2), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(herkunft) },
  });
}
