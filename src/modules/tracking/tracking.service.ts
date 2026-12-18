import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { sanitizeRedirectUrl } from '../../common/utils/html-escape';
import { extractClientIp } from '../../common/utils/ip-extractor';
import { AppConfig } from '../../config/app.config';
import { CollectTrackingDto } from './dto/collect-tracking.dto';
import { ListTrackingLogsQueryDto } from './dto/list-tracking-logs.dto';
import { TrackingLogListResponseDto, TrackingVisitRecord } from './dto/tracking-log-response.dto';
import { TrackingRepository } from './tracking.repository';

const REDIRECT_TARGETS: Record<string, string> = {
  demo: 'https://upbeauty.vn',
  google: 'https://www.google.com',
};

@Injectable()
export class TrackingService {
  constructor(
    @Inject(TrackingRepository) private readonly repository: TrackingRepository,
    @Inject(ConfigService) private readonly configService: ConfigService,
  ) {}

  getAppConfig(): AppConfig {
    const config = this.configService.get<AppConfig>('app');
    if (!config) {
      throw new Error('AppConfig is not initialized');
    }
    return config;
  }

  resolveTargetUrl(code: string, queryTo?: string): string {
    const appConfig = this.getAppConfig();
    const mapped = REDIRECT_TARGETS[code] ?? appConfig.defaultRedirectUrl;
    return sanitizeRedirectUrl(queryTo, mapped);
  }

  startVisit(req: Request, code: string, targetUrl: string): TrackingVisitRecord {
    const extracted = extractClientIp(req);
    const now = new Date().toISOString();
    const query: Record<string, string> = {};

    for (const [key, value] of Object.entries(req.query)) {
      if (typeof value === 'string') {
        query[key] = value;
      } else if (Array.isArray(value) && typeof value[0] === 'string') {
        query[key] = value[0];
      }
    }

    const record: TrackingVisitRecord = {
      visitId: randomUUID(),
      code,
      targetUrl,
      initialIp: extracted.ip,
      initialIpVersion: extracted.version,
      initialIpSource: extracted.source,
      ipv4: extracted.version === 4 && !extracted.isPrivate ? extracted.ip : null,
      ipv6: extracted.version === 6 && !extracted.isPrivate ? extracted.ip : null,
      fallbackIp: extracted.ip,
      probeLatencyMs: null,
      v4Error: null,
      v6Error: null,
      userAgent: typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : '',
      referer: typeof req.headers.referer === 'string' ? req.headers.referer : null,
      query,
      createdAt: now,
      updatedAt: now,
    };

    return this.repository.create(record);
  }

  collectProbeResult(req: Request, dto: CollectTrackingDto): TrackingVisitRecord {
    const extracted = extractClientIp(req);

    if (dto.visitId) {
      const existing = this.repository.findById(dto.visitId);
      if (existing) {
        const updated = this.repository.update(dto.visitId, {
          ipv4: dto.ipv4 ?? existing.ipv4,
          ipv6: dto.ipv6 ?? existing.ipv6,
          fallbackIp: existing.fallbackIp ?? extracted.ip,
          probeLatencyMs: dto.probeLatencyMs ?? existing.probeLatencyMs,
          v4Error: dto.v4Error ?? null,
          v6Error: dto.v6Error ?? null,
        });
        if (updated) return updated;
      }
    }

    const now = new Date().toISOString();
    const record: TrackingVisitRecord = {
      visitId: dto.visitId ?? randomUUID(),
      code: dto.code,
      targetUrl: this.resolveTargetUrl(dto.code),
      initialIp: extracted.ip,
      initialIpVersion: extracted.version,
      initialIpSource: extracted.source,
      ipv4: dto.ipv4 ?? (extracted.version === 4 && !extracted.isPrivate ? extracted.ip : null),
      ipv6: dto.ipv6 ?? (extracted.version === 6 && !extracted.isPrivate ? extracted.ip : null),
      fallbackIp: extracted.ip,
      probeLatencyMs: dto.probeLatencyMs ?? null,
      v4Error: dto.v4Error ?? null,
      v6Error: dto.v6Error ?? null,
      userAgent: typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : '',
      referer: typeof req.headers.referer === 'string' ? req.headers.referer : null,
      query: {},
      createdAt: now,
      updatedAt: now,
    };

    return this.repository.create(record);
  }

  listLogs(query: ListTrackingLogsQueryDto): TrackingLogListResponseDto {
    const { items, total } = this.repository.findMany(query.limit, query.offset, query.code);
    return {
      data: items,
      meta: {
        limit: query.limit,
        offset: query.offset,
        total,
      },
    };
  }

  getTotalLogs(): number {
    return this.repository.count();
  }
}
