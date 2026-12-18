import { Injectable } from '@nestjs/common';
import { TrackingVisitRecord } from './dto/tracking-log-response.dto';

const MAX_LOG_RECORDS = 1000;

@Injectable()
export class TrackingRepository {
  private readonly recordsById = new Map<string, TrackingVisitRecord>();
  private readonly insertionOrder: string[] = [];

  create(record: TrackingVisitRecord): TrackingVisitRecord {
    if (this.insertionOrder.length >= MAX_LOG_RECORDS) {
      const oldestId = this.insertionOrder.shift();
      if (oldestId) {
        this.recordsById.delete(oldestId);
      }
    }

    this.recordsById.set(record.visitId, record);
    this.insertionOrder.push(record.visitId);
    return record;
  }

  findById(visitId: string): TrackingVisitRecord | undefined {
    return this.recordsById.get(visitId);
  }

  update(visitId: string, patch: Partial<TrackingVisitRecord>): TrackingVisitRecord | undefined {
    const existing = this.recordsById.get(visitId);
    if (!existing) return undefined;

    const updated: TrackingVisitRecord = {
      ...existing,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    this.recordsById.set(visitId, updated);
    return updated;
  }

  findMany(limit: number, offset: number, code?: string): { items: TrackingVisitRecord[]; total: number } {
    const ordered = Array.from(this.recordsById.values()).reverse();
    const filtered = code ? ordered.filter((item) => item.code === code) : ordered;
    const total = filtered.length;
    const items = filtered.slice(offset, offset + limit);
    return { items, total };
  }

  count(): number {
    return this.recordsById.size;
  }
}
