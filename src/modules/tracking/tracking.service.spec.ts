import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { Request } from 'express';
import { describe, expect, it } from 'vitest';
import { validateEnv } from '../../config/app.config';
import { TrackingRepository } from './tracking.repository';
import { TrackingService } from './tracking.service';

describe('TrackingService', () => {
  async function createService() {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          ignoreEnvFile: true,
          validate: validateEnv,
        }),
      ],
      providers: [TrackingService, TrackingRepository],
    }).compile();

    return moduleRef.get(TrackingService);
  }

  it('creates a visit on /r/:code and enriches it with both IPv4 and IPv6 on collect', async () => {
    const service = await createService();
    const initialReq = {
      headers: { 'cf-connecting-ip': '2402:800:6314:1a2b::1', 'user-agent': 'Mozilla/5.0' },
      query: { utm_source: 'facebook' },
      socket: {},
    } as unknown as Request;

    const visit = service.startVisit(initialReq, 'demo', 'https://upbeauty.vn');
    expect(visit.initialIp).toBe('2402:800:6314:1a2b::1');
    expect(visit.ipv6).toBe('2402:800:6314:1a2b::1');
    expect(visit.ipv4).toBeNull();

    const updated = service.collectProbeResult(initialReq, {
      visitId: visit.visitId,
      code: 'demo',
      ipv4: '203.113.130.5',
      ipv6: '2402:800:6314:1a2b::1',
      probeLatencyMs: 142,
    });

    expect(updated.visitId).toBe(visit.visitId);
    expect(updated.ipv4).toBe('203.113.130.5');
    expect(updated.ipv6).toBe('2402:800:6314:1a2b::1');
    expect(updated.probeLatencyMs).toBe(142);

    const logs = service.listLogs({ limit: 20, offset: 0 });
    expect(logs.meta.total).toBe(1);
    expect(logs.data[0].query).toEqual({ utm_source: 'facebook' });
  });

  it('rejects unsafe javascript: redirect query targets and falls back safely', async () => {
    const service = await createService();
    expect(service.resolveTargetUrl('demo', 'javascript:alert(1)')).toBe('https://upbeauty.vn');
    expect(service.resolveTargetUrl('demo', 'https://example.com/landing')).toBe('https://example.com/landing');
  });
});
