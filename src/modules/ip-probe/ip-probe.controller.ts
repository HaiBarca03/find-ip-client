import { Controller, Get, Header, Inject, Req } from '@nestjs/common';
import { Request } from 'express';
import { IpProbeResponseDto } from './dto/ip-probe-response.dto';
import { IpProbeService } from './ip-probe.service';

@Controller('api/ip')
export class IpProbeController {
  constructor(@Inject(IpProbeService) private readonly ipProbeService: IpProbeService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  getAnyIp(@Req() req: Request): IpProbeResponseDto {
    return this.ipProbeService.detectIp(req);
  }

  @Get('v4')
  @Header('Cache-Control', 'no-store')
  getIpv4(@Req() req: Request): IpProbeResponseDto {
    return this.ipProbeService.detectIp(req, 4);
  }

  @Get('v6')
  @Header('Cache-Control', 'no-store')
  getIpv6(@Req() req: Request): IpProbeResponseDto {
    return this.ipProbeService.detectIp(req, 6);
  }
}
