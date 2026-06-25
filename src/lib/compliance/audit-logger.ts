import db from '@/lib/db';
import { logger } from '@/lib/logger';

export async function auditLog(
  action: string,
  entityType: string,
  entityId?: string | null,
  metadata?: Record<string, unknown>,
  ip?: string,
): Promise<void> {
  try {
    await db.auditLog.create({
      data: {
        action,
        entityType,
        entityId: entityId || null,
        metadata: metadata ? (metadata as object) : undefined,
        ip: ip || null,
      },
    });
  } catch (err) {
    logger.error('Audit log failed', { action, error: (err as Error).message });
  }
}

export async function getAuditLogs(options: {
  action?: string;
  entityType?: string;
  entityId?: string;
  limit?: number;
  offset?: number;
}) {
  return db.auditLog.findMany({
    where: {
      ...(options.action ? { action: options.action } : {}),
      ...(options.entityType ? { entityType: options.entityType } : {}),
      ...(options.entityId ? { entityId: options.entityId } : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: options.limit || 50,
    skip: options.offset || 0,
  });
}
