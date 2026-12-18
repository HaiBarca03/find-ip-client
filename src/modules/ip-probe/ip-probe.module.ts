import { Module } from '@nestjs/common';
import { IpProbeController } from './ip-probe.controller';
import { IpProbeService } from './ip-probe.service';

@Module({
  controllers: [IpProbeController],
  providers: [IpProbeService],
  exports: [IpProbeService],
})
export class IpProbeModule {}
