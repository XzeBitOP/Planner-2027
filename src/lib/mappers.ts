import type { AccountabilityTask, TaskStatus } from "@/lib/engines/accountability";
import type { LedgerType } from "@/lib/engines/debt";

export function num(value: string | number | null | undefined): number {
  return Number(value ?? 0);
}

export function toEngineTask(row: {
  id: string;
  title: string;
  status: string;
  dueAt: Date;
  isRecovery: boolean;
  parentTaskId: string | null;
  recoveryDeadline: Date | null;
  failureCount: number;
  penaltyOpen: boolean;
  recurrence: string;
  occurrenceDate: string | null;
  seriesId: string | null;
  neverEscalate?: boolean;
  optional?: boolean;
  commitment?: boolean;
  kind?: string;
}): AccountabilityTask {
  return {
    id: row.id,
    title: row.title,
    status: row.status as TaskStatus,
    dueAt: row.dueAt.toISOString(),
    isRecovery: row.isRecovery,
    parentTaskId: row.parentTaskId,
    recoveryDeadline: row.recoveryDeadline ? row.recoveryDeadline.toISOString() : null,
    failureCount: row.failureCount,
    penaltyOpen: row.penaltyOpen,
    recurrence: (row.recurrence as AccountabilityTask["recurrence"]) ?? "none",
    occurrenceDate: row.occurrenceDate,
    seriesId: row.seriesId,
    neverEscalate: row.neverEscalate,
    optional: row.optional,
    commitment: row.commitment,
    kind: row.kind,
  };
}

export function asLedgerType(value: string): LedgerType {
  return value as LedgerType;
}
