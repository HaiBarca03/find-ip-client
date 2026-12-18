import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { Request } from 'express';
import { CollectTrackingDto } from './dto/collect-tracking.dto';
import { ListTrackingLogsQueryDto } from './dto/list-tracking-logs.dto';
import { TrackingLogListResponseDto, TrackingVisitRecord } from './dto/tracking-log-response.dto';
import {
  renderDashboardHtml,
  renderProbeCss,
  renderProbeJs,
  renderRedirectHtml,
} from './tracking.renderer';
import { TrackingService } from './tracking.service';

@Controller()
export class TrackingController {
  constructor(@Inject(TrackingService) private readonly trackingService: TrackingService) {}

  @Get()
  @Header('Content-Type', 'text/html; charset=utf-8')
  @Header('Cache-Control', 'no-store')
  renderTesterPage(@Req() req: Request): string {
    const config = this.trackingService.getAppConfig();
    const visit = this.trackingService.startVisit(req, 'self-test', config.defaultRedirectUrl);
    return renderDashboardHtml(visit, config);
  }

  @Get('r/:code')
  @Header('Content-Type', 'text/html; charset=utf-8')
  @Header('Cache-Control', 'no-store')
  handleRedirect(
    @Req() req: Request,
    @Param('code') code: string,
    @Query('to') queryTo?: string,
  ): string {
    const config = this.trackingService.getAppConfig();
    const targetUrl = this.trackingService.resolveTargetUrl(code, queryTo);
    const visit = this.trackingService.startVisit(req, code, targetUrl);
    return renderRedirectHtml(visit, config);
  }

  @Get('assets/probe.js')
  @Header('Content-Type', 'application/javascript; charset=utf-8')
  @Header('Cache-Control', 'no-cache')
  getProbeScript(): string {
    return renderProbeJs();
  }

  @Get('assets/probe.css')
  @Header('Content-Type', 'text/css; charset=utf-8')
  @Header('Cache-Control', 'no-cache')
  getProbeStyles(): string {
    return renderProbeCss();
  }

  @Post('api/tracking/collect')
  @HttpCode(HttpStatus.OK)
  collect(
    @Req() req: Request,
    @Body() dto: CollectTrackingDto,
  ): { data: TrackingVisitRecord } {
    const record = this.trackingService.collectProbeResult(req, dto);
    return { data: record };
  }

  @Get('api/tracking/logs')
  @Header('Cache-Control', 'no-store')
  listLogs(@Query() query: ListTrackingLogsQueryDto): TrackingLogListResponseDto {
    return this.trackingService.listLogs(query);
  }

  @Get('health')
  health(): { status: string; uptimeSeconds: number; totalLogs: number } {
    return {
      status: 'ok',
      uptimeSeconds: Math.round(process.uptime()),
      totalLogs: this.trackingService.getTotalLogs(),
    };
  }
}
