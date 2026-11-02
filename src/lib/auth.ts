// Shared-demo login gate. One username/password pair from environment variables; the session is an
// HMAC-signed, expiring cookie. Uses Web Crypto only so it runs in both the proxy and route handlers.
// Nothing here is a user database: it exists so the demo link is not open to anyone who guesses it.

export const SESSION_COOKIE = "athena_session";
const SESSION_DAYS = 14;

const enc = new TextEncoder();

async function hmac(secret: string, message: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function safeEqual(a: string, b: string) {
  let diff = a.length ^ b.length;
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

/** Auth is enforced whenever credentials are configured. In production with none configured, everything is locked. */
export function authConfig() {
  const user = process.env.DEMO_USER;
  const password = process.env.DEMO_PASSWORD;
  const secret = process.env.DEMO_SESSION_SECRET;
  const configured = !!(user && password && secret);
  const enforced = configured || process.env.NODE_ENV === "production";
  return { user, password, secret, configured, enforced };
}

export async function checkCredentials(user: string, password: string) {
  const cfg = authConfig();
  if (!cfg.configured) return false;
  const a = await hmac(cfg.secret!, `u:${user.trim().toLowerCase()}|p:${password}`);
  const b = await hmac(cfg.secret!, `u:${cfg.user!.toLowerCase()}|p:${cfg.password}`);
  return safeEqual(a, b);
}

export async function createSessionValue() {
  const cfg = authConfig();
  const exp = Date.now() + SESSION_DAYS * 86_400_000;
  const sig = await hmac(cfg.secret!, `exp:${exp}`);
  return `${exp}.${sig}`;
}

export async function verifySessionValue(value: string | undefined) {
  const cfg = authConfig();
  if (!value || !cfg.secret) return false;
  const [exp, sig] = value.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return safeEqual(sig, await hmac(cfg.secret, `exp:${exp}`));
}

export const SESSION_MAX_AGE = SESSION_DAYS * 86_400;
