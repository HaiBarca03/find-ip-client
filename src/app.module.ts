import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { validateEnv } from './config/app.config';
import { IpProbeModule } from './modules/ip-probe/ip-probe.module';
import { TrackingModule } from './modules/tracking/tracking.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
    }),
    IpProbeModule,
    TrackingModule,
  ],
})
export class AppModule {}
