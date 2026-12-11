import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import path from 'node:path';
import { KATALOG, type KatalogEintrag } from './katalog.js';
import { ausParameter, erkenneSystem, type System } from './geraet.js';
import { holeAlle, type Stand } from './releases.js';
import { angeboteFuer, seiteHtml } from './seite.js';

const VERSION = process.env.APP_VERSION ?? '0.0.0-dev';
const SHA = process.env.GIT_SHA ?? 'local';
const PUBLIC = path.join(process.cwd(), 'public');

function systemFuer(req: Request): System {
  const gewaehlt = ausParameter(req.query['system']);
  return gewaehlt ?? erkenneSystem(req.headers['user-agent']);
}

export function createApp(): Express {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          'default-src': ["'self'"],
          'script-src': ["'self'"],
          'style-src': ["'self'", "'unsafe-inline'"],
          'img-src': ["'self'", 'data:'],
          'connect-src': ["'self'"],
          'frame-ancestors': ["'none'"],
          // LAN-Zugriff läuft über http; ein erzwungenes Upgrade würde ihn brechen.
          'upgrade-insecure-requests': null,
        },
      },
      referrerPolicy: { policy: 'no-referrer' },
    }),
  );

  app.get('/healthz', (_req, res) => {
    res.type('text/plain').send('ok');
  });

  app.get('/api/version', (_req, res) => {
    res.json({ version: VERSION, sha: SHA });
  });

  app.get('/api/apps', async (_req, res, next) => {
    try {
      const stands = await holeAlle(KATALOG);
      res.set('cache-control', 'no-store');
      res.json({
        ok: true,
        version: VERSION,
        apps: KATALOG.map((eintrag) => beschreibe(eintrag, stands.get(eintrag.slug))),
      });
    } catch (fehler) {
      next(fehler);
    }
  });

  app.get('/', async (req, res, next) => {
    try {
      const system = systemFuer(req);
      const zeilen =
        system === 'andere'
          ? KATALOG.map((eintrag) => ({ eintrag, stand: leerStand('nicht-abgefragt') }))
          : await ladeZeilen();

      res.set('cache-control', 'no-store');
      res.set('vary', 'User-Agent');
      res.type('html').send(seiteHtml({ system, zeilen, standZeit: juengster(zeilen), version: VERSION }));
    } catch (fehler) {
      next(fehler);
    }
  });

  app.use(
    express.static(PUBLIC, {
      index: false,
      maxAge: '7d',
      setHeaders: (res, datei) => {
        // HTML gibt es hier nicht; alles andere trägt ?v=<version> als Cache-Buster.
        if (datei.endsWith('.css') || datei.endsWith('.js')) res.setHeader('cache-control', 'no-cache');
      },
    }),
  );

  app.use((req, res) => {
    if (req.path.startsWith('/api/')) {
      res.status(404).json({ error: 'unbekannter Endpunkt' });
      return;
    }
    res.status(404).type('text/plain').send('nicht gefunden');
  });

  app.use((fehler: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error(`[app] ${fehler.message}`);
    res.status(500).json({ error: 'interner Fehler' });
  });

  return app;
}

function leerStand(quelle: Stand['quelle'] = 'nicht-erreichbar'): Stand {
  return {
    version: null,
    veroeffentlicht: null,
    dateien: [],
    quelle,
    geholt: null,
  };
}

function beschreibe(eintrag: KatalogEintrag, stand: Stand | undefined) {
  const s = stand ?? leerStand();
  return {
    slug: eintrag.slug,
    name: eintrag.name,
    repo: eintrag.repo,
    version: s.version,
    veroeffentlicht: s.veroeffentlicht,
    quelle: s.quelle,
    dateien: s.dateien,
    androidUrl: angeboteFuer(s, 'android')[0]?.datei.url ?? null,
    windowsUrls: angeboteFuer(s, 'windows').map((a) => ({ titel: a.titel, url: a.datei.url })),
  };
}

async function ladeZeilen() {
  const stands = await holeAlle(KATALOG);
  return KATALOG.map((eintrag) => ({
    eintrag,
    stand: stands.get(eintrag.slug) ?? leerStand(),
  }));
}

function juengster(zeilen: { stand: Stand }[]): number | null {
  const zeiten = zeilen.map((z) => z.stand.geholt).filter((t): t is number => typeof t === 'number');
  return zeiten.length ? Math.max(...zeiten) : null;
}
