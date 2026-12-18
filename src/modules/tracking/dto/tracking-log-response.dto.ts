import { IpVersion } from '../../../common/utils/ip-extractor';

export interface TrackingVisitRecord {
  visitId: string;
  code: string;
  targetUrl: string;
  initialIp: string | null;
  initialIpVersion: IpVersion | null;
  initialIpSource: string | null;
  ipv4: string | null;
  ipv6: string | null;
  fallbackIp: string | null;
  probeLatencyMs: number | null;
  v4Error: string | null;
  v6Error: string | null;
  userAgent: string;
  referer: string | null;
  query: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export interface TrackingLogListResponseDto {
  data: TrackingVisitRecord[];
  meta: {
    limit: number;
    offset: number;
    total: number;
  };
}
