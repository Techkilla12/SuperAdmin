export const SESSION_COOKIE_NAME = 'tk_admin_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24;

function isPlaceholder(value: string): boolean {
  const lower = value.trim().toLowerCase();
  return (
    !lower ||
    lower.startsWith('replace_with') ||
    lower.startsWith('change_me') ||
    lower === 'admin123'
  );
}

function getAuthSecret(): string {
  const configured = process.env.SUPERADMIN_AUTH_SECRET || process.env.SUPERADMIN_API_TOKEN || '';
  if (configured.trim().length >= 16 && !isPlaceholder(configured)) {
    return configured.trim();
  }
  if (process.env.NODE_ENV === 'production') {
    return '';
  }
  return 'dev-only-superadmin-auth-secret-not-for-prod';
}

function getConfiguredCredentials(): { email: string; password: string; token: string } {
  const email = (process.env.SUPERADMIN_EMAIL || 'admin@techkilla.com').trim().toLowerCase();
  const rawPassword = (process.env.SUPERADMIN_PASSWORD || '').trim();
  const rawToken = (process.env.SUPERADMIN_API_TOKEN || '').trim();

  if (process.env.NODE_ENV === 'production') {
    return {
      email,
      password: isPlaceholder(rawPassword) ? '' : rawPassword,
      token: isPlaceholder(rawToken) ? '' : rawToken,
    };
  }

  return {
    email,
    password: rawPassword || 'admin123',
    token: rawToken,
  };
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function timingSafeEqualString(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function signPayload(payloadB64: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payloadB64));
  return toHex(sig);
}

export async function verifyAdminCredentials(
  emailInput: string,
  passwordInput: string
): Promise<{ ok: boolean; error?: string; email?: string }> {
  const secret = getAuthSecret();
  const { email, password, token } = getConfiguredCredentials();

  if (!secret || (!password && !token)) {
    return {
      ok: false,
      error: 'SuperAdmin authentication secrets are not configured on this server.',
    };
  }

  const submittedEmail = emailInput.trim().toLowerCase();
  const submittedPassword = passwordInput.trim();

  if (password && submittedEmail === email && timingSafeEqualString(submittedPassword, password)) {
    return { ok: true, email };
  }

  if (token && timingSafeEqualString(submittedPassword, token)) {
    return { ok: true, email: submittedEmail || email };
  }

  return { ok: false, error: 'Invalid email or password.' };
}

export async function createSessionCookieValue(email: string): Promise<string> {
  const secret = getAuthSecret();
  if (!secret) {
    throw new Error('SUPERADMIN_AUTH_SECRET is required in production.');
  }
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const payloadB64 = toBase64Url(JSON.stringify({ email, exp }));
  const sig = await signPayload(payloadB64, secret);
  return `${payloadB64}.${sig}`;
}

export async function verifySessionCookieValue(cookieValue?: string): Promise<{ email: string } | null> {
  if (!cookieValue || !cookieValue.includes('.')) {
    return null;
  }
  const secret = getAuthSecret();
  if (!secret) {
    return null;
  }

  const [payloadB64, sigHex] = cookieValue.split('.', 2);
  if (!payloadB64 || !sigHex) {
    return null;
  }

  const expectedSig = await signPayload(payloadB64, secret);
  if (!timingSafeEqualString(sigHex, expectedSig)) {
    return null;
  }

  try {
    const parsed = JSON.parse(fromBase64Url(payloadB64)) as { email?: string; exp?: number };
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return { email: parsed.email || 'admin@techkilla.com' };
  } catch {
    return null;
  }
}

export async function createTelemetryEphemeralToken(): Promise<string> {
  const telemetrySecret = (process.env.SUPERADMIN_API_TOKEN || '').trim();
  if (!telemetrySecret) return '';
  const exp = Math.floor(Date.now() / 1000) + 300;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(telemetrySecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const rawSig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`telemetry:${exp}`));
  return `${exp}.${toHex(rawSig)}`;
}
