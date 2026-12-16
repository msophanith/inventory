import type { IncomingMessage, ServerResponse } from 'node:http';
import { loadEnv, type Plugin } from 'vite';

const LOGIN_EVENT_ROUTE = '/api/auth/login-event';
const MAX_DEV_BODY_BYTES = 16_384;

function readRequestBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;

    req.on('data', (chunk: Buffer) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_DEV_BODY_BYTES) {
        req.destroy();
        reject(new Error('Request body too large'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function buildHeaders(req: IncomingMessage): Headers {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (typeof value === 'string') headers.set(key, value);
    else if (Array.isArray(value)) headers.set(key, value.join(', '));
  }
  if (!headers.has('x-forwarded-for') && req.socket.remoteAddress) {
    headers.set('x-forwarded-for', req.socket.remoteAddress);
  }
  return headers;
}

async function sendWebResponse(webRes: Response, res: ServerResponse): Promise<void> {
  res.statusCode = webRes.status;
  webRes.headers.forEach((value, key) => {
    res.setHeader(key, value);
  });
  res.end(await webRes.text());
}

export function devApiPlugin(): Plugin {
  return {
    name: 'dev-auth-login-event-middleware',
    apply: 'serve',
    configureServer(server) {
      const serverEnv = loadEnv(server.config.mode, process.cwd(), '');

      server.middlewares.use(async (req, res, next) => {
        const pathname = req.url?.split('?')[0];
        if (pathname !== LOGIN_EVENT_ROUTE) {
          next();
          return;
        }

        try {
          const method = (req.method ?? 'GET').toUpperCase();
          const hasBody = method !== 'GET' && method !== 'HEAD';
          const body = hasBody ? await readRequestBody(req) : undefined;
          const origin = `http://${req.headers.host ?? 'localhost'}`;
          const webRequest = new Request(`${origin}${req.url ?? LOGIN_EVENT_ROUTE}`, {
            method,
            headers: buildHeaders(req),
            body,
          });

          const mod = await server.ssrLoadModule('/api/_lib/login-event-handler.ts');
          const webResponse: Response = await mod.handleLoginEventRequest(webRequest, {
            env: { ...process.env, ...serverEnv },
          });
          await sendWebResponse(webResponse, res);
        } catch {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ code: 'AUTH_UNAVAILABLE', error: 'Unable to process login event.' }));
        }
      });
    },
  };
}
