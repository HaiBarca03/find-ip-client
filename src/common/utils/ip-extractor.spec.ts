import { Request } from 'express';
import { describe, expect, it } from 'vitest';
import { extractClientIp, isPrivateIp, normalizeIpCandidate } from './ip-extractor';

function mockRequest(
  headers: Record<string, string | string[] | undefined>,
  ip?: string,
  remoteAddress?: string,
): Request {
  return {
    headers,
    ip,
    socket: { remoteAddress },
  } as unknown as Request;
}

describe('ip-extractor', () => {
  it('normalizes IPv4, IPv4-mapped IPv6, and bracketed IPv6 with port', () => {
    expect(normalizeIpCandidate('203.113.130.5:443')).toBe('203.113.130.5');
    expect(normalizeIpCandidate('::ffff:203.113.130.5')).toBe('203.113.130.5');
    expect(normalizeIpCandidate('[2402:800:6314:1a2b::1]:51234')).toBe('2402:800:6314:1a2b::1');
    expect(normalizeIpCandidate('not-an-ip')).toBeNull();
  });

  it('prefers cf-connecting-ip over x-forwarded-for for both IPv4 and IPv6', () => {
    const v6Req = mockRequest({
      'cf-connecting-ip': '2402:800:6314:1a2b::1',
      'x-forwarded-for': '10.2.15.56',
    });
    expect(extractClientIp(v6Req)).toEqual({
      ip: '2402:800:6314:1a2b::1',
      version: 6,
      source: 'cf-connecting-ip',
      isPrivate: false,
    });

    const v4Req = mockRequest({
      'cf-connecting-ip': '203.113.130.5',
      'x-forwarded-for': '10.2.15.56',
    });
    expect(extractClientIp(v4Req)).toEqual({
      ip: '203.113.130.5',
      version: 4,
      source: 'cf-connecting-ip',
      isPrivate: false,
    });
  });

  it('falls back to x-forwarded-for and socket.remoteAddress', () => {
    const xffReq = mockRequest({ 'x-forwarded-for': '14.231.10.20, 10.0.0.1' });
    expect(extractClientIp(xffReq)).toEqual({
      ip: '14.231.10.20',
      version: 4,
      source: 'x-forwarded-for',
      isPrivate: false,
    });

    const sockReq = mockRequest({}, undefined, '::ffff:127.0.0.1');
    expect(extractClientIp(sockReq)).toEqual({
      ip: '127.0.0.1',
      version: 4,
      source: 'socket.remoteAddress',
      isPrivate: true,
    });
  });

  it('identifies private and loopback addresses', () => {
    expect(isPrivateIp('10.2.15.56')).toBe(true);
    expect(isPrivateIp('172.16.0.1')).toBe(true);
    expect(isPrivateIp('192.168.1.1')).toBe(true);
    expect(isPrivateIp('::1')).toBe(true);
    expect(isPrivateIp('fe80::1')).toBe(true);
    expect(isPrivateIp('2402:800:6314:1a2b::1')).toBe(false);
    expect(isPrivateIp('14.231.10.20')).toBe(false);
  });
});
