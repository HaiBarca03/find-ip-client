import { isIP } from 'node:net';
import { Request } from 'express';

export type IpVersion = 4 | 6;

export interface ExtractedIp {
  ip: string | null;
  version: IpVersion | null;
  source: string | null;
  isPrivate: boolean;
}

const PRIVATE_IP_REGEX =
  /^(10\.|127\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.0\.0\.0$|::1$|::$|f[cd][0-9a-f]{2}:|fe80:)/i;

/**
 * Normalizes an IP candidate by stripping whitespace, IPv4-mapped IPv6 prefix,
 * bracketed IPv6 ports ([::1]:8080), and IPv4 ports (1.2.3.4:8080).
 */
export function normalizeIpCandidate(raw: string): string | null {
  let candidate = raw.trim();
  if (!candidate) return null;

  if (candidate.startsWith('[')) {
    const closingIdx = candidate.indexOf(']');
    if (closingIdx === -1) return null;
    candidate = candidate.slice(1, closingIdx);
  } else {
    const colonCount = (candidate.match(/:/g) ?? []).length;
    if (colonCount === 1) {
      candidate = candidate.split(':')[0];
    }
  }

  candidate = candidate.replace(/^::ffff:/i, '');
  const version = isIP(candidate);
  return version === 4 || version === 6 ? candidate : null;
}

export function isPrivateIp(ip: string): boolean {
  return PRIVATE_IP_REGEX.test(ip.trim());
}

function headerToFirstString(value: string | string[] | undefined): string | null {
  if (typeof value === 'string') return value;
  if (Array.isArray(value) && typeof value[0] === 'string') return value[0];
  return null;
}

function extractFromForwardedFor(headerValue: string | string[] | undefined): string | null {
  const raw = headerToFirstString(headerValue);
  if (!raw) return null;

  for (const part of raw.split(',')) {
    const normalized = normalizeIpCandidate(part);
    if (normalized) return normalized;
  }
  return null;
}

export function extractClientIp(req: Request): ExtractedIp {
  const singleHeaders: Array<[string, string | string[] | undefined]> = [
    ['cf-connecting-ip', req.headers['cf-connecting-ip']],
    ['true-client-ip', req.headers['true-client-ip']],
    ['fastly-client-ip', req.headers['fastly-client-ip']],
  ];

  for (const [source, headerValue] of singleHeaders) {
    const raw = headerToFirstString(headerValue);
    const normalized = raw ? normalizeIpCandidate(raw) : null;
    if (normalized) {
      return buildExtractedIp(normalized, source);
    }
  }

  const forwarded = extractFromForwardedFor(req.headers['x-forwarded-for']);
  if (forwarded) {
    return buildExtractedIp(forwarded, 'x-forwarded-for');
  }

  const fallbackHeaders: Array<[string, string | string[] | undefined]> = [
    ['x-real-ip', req.headers['x-real-ip']],
    ['x-client-ip', req.headers['x-client-ip']],
  ];

  for (const [source, headerValue] of fallbackHeaders) {
    const raw = headerToFirstString(headerValue);
    const normalized = raw ? normalizeIpCandidate(raw) : null;
    if (normalized) {
      return buildExtractedIp(normalized, source);
    }
  }

  const remoteCandidates: Array<[string, string | undefined]> = [
    ['req.ip', req.ip],
    ['socket.remoteAddress', req.socket?.remoteAddress],
  ];

  for (const [source, candidate] of remoteCandidates) {
    const normalized = candidate ? normalizeIpCandidate(candidate) : null;
    if (normalized) {
      return buildExtractedIp(normalized, source);
    }
  }

  return { ip: null, version: null, source: null, isPrivate: false };
}

function buildExtractedIp(ip: string, source: string): ExtractedIp {
  const version = isIP(ip) as IpVersion;
  return {
    ip,
    version,
    source,
    isPrivate: isPrivateIp(ip),
  };
}
