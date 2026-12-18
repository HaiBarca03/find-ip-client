import { IsIP, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

export class CollectTrackingDto {
  @IsOptional()
  @IsUUID()
  visitId?: string;

  @IsString()
  @MaxLength(64)
  code!: string;

  @IsOptional()
  @IsIP(4)
  ipv4?: string;

  @IsOptional()
  @IsIP(6)
  ipv6?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(60000)
  probeLatencyMs?: number;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  v4Error?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  v6Error?: string;
}
