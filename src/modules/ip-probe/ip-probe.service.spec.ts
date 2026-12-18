import { Test } from '@nestjs/testing';
import { Request } from 'express';
import { describe, expect, it } from 'vitest';
import { DomainError } from '../../common/filters/all-exceptions.filter';
import { IpProbeService } from './ip-probe.service';

describe('IpProbeService', () => {
  it('returns detected IPv4 or IPv6 when no expected version is forced', async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [IpProbeService],
    }).compile();

    const service = moduleRef.get(IpProbeService);
    const req = { headers: { 'cf-connecting-ip': '2402:800:6314:1a2b::1' }, socket: {} } as unknown as Request;

    const result = service.detectIp(req);
    expect(result.ip).toBe('2402:800:6314:1a2b::1');
    expect(result.version).toBe(6);
    expect(result.source).toBe('cf-connecting-ip');
  });

  it('throws DomainError when expected IP version does not match incoming request', async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [IpProbeService],
    }).compile();

    const service = moduleRef.get(IpProbeService);
    const v4Req = { headers: { 'cf-connecting-ip': '203.113.130.5' }, socket: {} } as unknown as Request;

    expect(() => service.detectIp(v4Req, 6)).toThrow(DomainError);
    expect(() => service.detectIp(v4Req, 4)).not.toThrow();
  });
});
