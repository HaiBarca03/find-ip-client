import { IpVersion } from '../../../common/utils/ip-extractor';

export interface IpProbeResponseDto {
  ip: string | null;
  version: IpVersion | null;
  source: string | null;
  isPrivate: boolean;
  observedAt: string;
}
