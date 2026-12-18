export interface AppConfig {
  port: number;
  trustProxy: boolean;
  allowedOrigins: string[];
  ipv4ProbeUrl: string;
  ipv6ProbeUrl: string;
  probeTimeoutMs: number;
  defaultRedirectUrl: string;
}

function parseBoolean(value: unknown, fallback: boolean): boolean {
  if (typeof value !== 'string') return fallback;
  const normalized = value.trim().toLowerCase();
  if (normalized === 'true' || normalized === '1') return true;
  if (normalized === 'false' || normalized === '0') return false;
  throw new Error(`Invalid boolean env value: ${value}`);
}

function parsePositiveInt(value: unknown, fallback: number, name: string, max: number): number {
  if (value === undefined || value === null || value === '') return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > max) {
    throw new Error(`${name} must be an integer between 1 and ${max}`);
  }
  return parsed;
}

function parseHttpUrl(value: unknown, fallback: string, name: string): string {
  const raw = typeof value === 'string' && value.trim() ? value.trim() : fallback;
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error(`${name} must be a valid URL`);
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`${name} must use http or https protocol`);
  }
  return raw;
}

function parseOrigins(value: unknown): string[] {
  if (typeof value !== 'string' || !value.trim()) return ['*'];
  return value
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export function validateEnv(env: Record<string, unknown>): Record<string, unknown> {
  const config: AppConfig = {
    port: parsePositiveInt(env.PORT, 3000, 'PORT', 65535),
    trustProxy: parseBoolean(env.TRUST_PROXY, true),
    allowedOrigins: parseOrigins(env.ALLOWED_ORIGINS),
    ipv4ProbeUrl: parseHttpUrl(env.IPV4_PROBE_URL, 'https://api4.ipify.org?format=json', 'IPV4_PROBE_URL'),
    ipv6ProbeUrl: parseHttpUrl(env.IPV6_PROBE_URL, 'https://api6.ipify.org?format=json', 'IPV6_PROBE_URL'),
    probeTimeoutMs: parsePositiveInt(env.PROBE_TIMEOUT_MS, 1500, 'PROBE_TIMEOUT_MS', 15000),
    defaultRedirectUrl: parseHttpUrl(env.DEFAULT_REDIRECT_URL, 'https://upbeauty.vn', 'DEFAULT_REDIRECT_URL'),
  };

  return {
    ...env,
    app: config,
  };
}
