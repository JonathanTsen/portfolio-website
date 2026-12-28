// The only code that runs on the server: POST /api/757 keeps what people write on the /757 page in a D1
// database. Everything else is a static file, served without calling this Worker (run_worker_first).
import { AREAS, CONSENT_VERSION, GOALS, isEmail, isFullName, NO_CONSENT } from '../src/data/comunidade';

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  DB: { prepare(sql: string): { bind(...values: unknown[]): { run(): Promise<unknown> } } };
  LIMIT: { limit(options: { key: string }): Promise<{ success: boolean }> };
}

const MAX_BYTES = 4096;
const reply = (status: number, error?: string) =>
  Response.json(error ? { error } : { ok: true }, {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  });

async function signUp(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') return reply(405, 'method');
  // Only this site's own page may post here.
  if (request.headers.get('Origin') !== new URL(request.url).origin) return reply(403, 'origin');
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) return reply(415, 'type');

  const { success } = await env.LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') ?? 'local' });
  if (!success) return reply(429, 'limit');

  const text = await request.text();
  if (text.length > MAX_BYTES) return reply(413, 'size');
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(text);
  } catch {
    return reply(400, 'json');
  }
  if (!body || typeof body !== 'object') return reply(400, 'json');

  // A field people do not see: only robots fill it in. They get the same answer as everybody.
  if (body.site) return reply(200);

  const name = typeof body.name === 'string' ? body.name.trim().replace(/\s+/g, ' ') : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const goals = Array.isArray(body.goals)
    ? GOALS.filter((goal) => (body.goals as unknown[]).includes(goal))
    : [];
  const area = AREAS.find((option) => option === body.area);
  if (!isFullName(name)) return reply(422, 'name');
  if (!isEmail(email)) return reply(422, 'email');
  if (!goals.length) return reply(422, 'goals');
  if (!area) return reply(422, 'area');
  // Optional: only the people who said yes may get e-mails.
  const consent = body.consent === true ? CONSENT_VERSION : NO_CONSENT;

  try {
    await env.DB.prepare(
      `INSERT INTO inscritos (email, nome, busca, area, consentimento) VALUES (?1, ?2, ?3, ?4, ?5)
       ON CONFLICT (email) DO UPDATE SET nome = ?2, busca = ?3, area = ?4, consentimento = ?5,
         atualizado_em = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')`,
    )
      .bind(email, name, goals.join(', '), area, consent)
      .run();
  } catch (error) {
    // No personal data in the logs.
    console.error('sign-up not saved', error instanceof Error ? error.message : 'unknown');
    return reply(500, 'server');
  }
  return reply(200);
}

export default {
  fetch(request: Request, env: Env): Promise<Response> | Response {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/757') return signUp(request, env);
    return pathname.startsWith('/api/') ? reply(404, 'not-found') : env.ASSETS.fetch(request);
  },
};
