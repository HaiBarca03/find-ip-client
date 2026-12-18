import { HttpStatus, Injectable } from '@nestjs/common';
import { Request } from 'express';
import { DomainError } from '../../common/filters/all-exceptions.filter';
import { extractClientIp, IpVersion } from '../../common/utils/ip-extractor';
import { IpProbeResponseDto } from './dto/ip-probe-response.dto';

@Injectable()
export class IpProbeService {
  detectIp(req: Request, expectedVersion?: IpVersion): IpProbeResponseDto {
    const extracted = extractClientIp(req);

    if (expectedVersion && extracted.version !== expectedVersion) {
      throw new DomainError(
        `IPV${expectedVersion}_REQUIRED`,
        `Expected an IPv${expectedVersion} connection, but received ${extracted.version ? `IPv${extracted.version}` : 'no valid IP'}`,
        HttpStatus.BAD_REQUEST,
      );
    }

    return {
      ip: extracted.ip,
      version: extracted.version,
      source: extracted.source,
      isPrivate: extracted.isPrivate,
      observedAt: new Date().toISOString(),
    };
  }
}
