export const RECOVERY_WINDOW_MS = 48 * 60 * 60 * 1000;
export const ON_TIME_XP = 25;
export const RECOVERY_XP = 15;
export const CHALLENGE_XP = 80;

export type TaskStatus =
  | "pending"
  | "completed"
  | "missed"
  | "recovery"
  | "recovered"
  | "escalated"
  | "exception"
  | "cancelled";

export type AccountabilityTask = {
  id: string;
  title: string;
  status: TaskStatus;
  dueAt: string;
  isRecovery: boolean;
  parentTaskId: string | null;
  recoveryDeadline: string | null;
  failureCount: number;
  penaltyOpen: boolean;
  recurrence: "none" | "daily" | "weekdays" | "weekly";
  occurrenceDate: string | null;
  seriesId: string | null;
  neverEscalate?: boolean;
  optional?: boolean;
  commitment?: boolean;
  kind?: string;
};

export type TaskEventType =
  | "created"
  | "completed"
  | "missed"
  | "recovery_created"
  | "recovery_completed"
  | "recovery_missed"
  | "escalated"
  | "second_failure"
  | "reassessed"
  | "exception"
  | "cancelled"
  | "xp_awarded";

export type EngineEvent = {
  type: TaskEventType;
  taskId: string;
  payload?: Record<string, unknown>;
};

export type MissResult = {
  task: AccountabilityTask;
  recovery: AccountabilityTask | null;
  events: EngineEvent[];
};

export function recoveryDeadlineFrom(missedAt: Date): Date {
  return new Date(missedAt.getTime() + RECOVERY_WINDOW_MS);
}

export function isOnTime(dueAt: Date, completedAt: Date): boolean {
  return completedAt.getTime() <= dueAt.getTime();
}

export function completeTask(
  task: AccountabilityTask,
  completedAt: Date,
): { task: AccountabilityTask; xp: number; events: EngineEvent[] } {
  if (task.status === "completed" || task.status === "recovered") {
    return { task, xp: 0, events: [] };
  }
  const due = new Date(task.dueAt);
  const onTime = isOnTime(due, completedAt);
  const next: AccountabilityTask = {
    ...task,
    status: task.isRecovery ? "recovered" : "completed",
    penaltyOpen: false,
  };
  const xp = task.isRecovery ? RECOVERY_XP : onTime ? ON_TIME_XP : Math.round(ON_TIME_XP / 2);
  const events: EngineEvent[] = [
    {
      type: task.isRecovery ? "recovery_completed" : "completed",
      taskId: task.id,
      payload: { onTime, xp },
    },
    { type: "xp_awarded", taskId: task.id, payload: { xp, reason: task.isRecovery ? "recovery" : "completion" } },
  ];
  return { task: next, xp, events };
}

export function missTask(
  task: AccountabilityTask,
  missedAt: Date,
  recoveryId: string,
): MissResult {
  if (task.status !== "pending" && task.status !== "recovery") {
    return { task, recovery: null, events: [] };
  }

  if (task.isRecovery) {
    return missRecovery(task, missedAt, recoveryId);
  }

  const deadline = recoveryDeadlineFrom(missedAt);
  const missed: AccountabilityTask = {
    ...task,
    status: "missed",
    penaltyOpen: true,
    failureCount: task.failureCount + 1,
  };
  const recovery: AccountabilityTask = {
    id: recoveryId,
    title: `Recover: ${task.title}`,
    status: "recovery",
    dueAt: deadline.toISOString(),
    isRecovery: true,
    parentTaskId: task.id,
    recoveryDeadline: deadline.toISOString(),
    failureCount: missed.failureCount,
    penaltyOpen: true,
    recurrence: "none",
    occurrenceDate: task.occurrenceDate,
    seriesId: task.seriesId,
  };
  return {
    task: missed,
    recovery,
    events: [
      { type: "missed", taskId: task.id, payload: { missedAt: missedAt.toISOString() } },
      {
        type: "recovery_created",
        taskId: recovery.id,
        payload: { parentTaskId: task.id, deadline: deadline.toISOString(), windowHours: 48 },
      },
    ],
  };
}

export function missRecovery(
  recovery: AccountabilityTask,
  missedAt: Date,
  nextRecoveryId: string,
): MissResult {
  const failureCount = recovery.failureCount + 1;
  const events: EngineEvent[] = [
    {
      type: "recovery_missed",
      taskId: recovery.id,
      payload: { missedAt: missedAt.toISOString(), historyRetained: true },
    },
  ];

  if (recovery.neverEscalate) {
    const held: AccountabilityTask = {
      ...recovery,
      status: "missed",
      penaltyOpen: true,
      failureCount,
    };
    events.push({
      type: "recovery_missed",
      taskId: recovery.id,
      payload: {
        missedAt: missedAt.toISOString(),
        historyRetained: true,
        escalated: false,
        reason: "consistency practice is never escalated",
      },
    });
    return { task: held, recovery: null, events };
  }

  if (failureCount < 3) {
    const escalated: AccountabilityTask = {
      ...recovery,
      status: "escalated",
      penaltyOpen: true,
      failureCount,
    };
    events.push({
      type: "escalated",
      taskId: recovery.id,
      payload: { destination: "weekly_review", historyRetained: true },
    });
    return { task: escalated, recovery: null, events };
  }

  const deadline = recoveryDeadlineFrom(missedAt);
  const reassessed: AccountabilityTask = {
    ...recovery,
    status: "escalated",
    penaltyOpen: true,
    failureCount,
  };
  const plan: AccountabilityTask = {
    id: nextRecoveryId,
    title: `Reassessed recovery: ${recovery.title.replace(/^Recover: /, "").replace(/^Reassessed recovery: /, "")}`,
    status: "recovery",
    dueAt: deadline.toISOString(),
    isRecovery: true,
    parentTaskId: recovery.parentTaskId ?? recovery.id,
    recoveryDeadline: deadline.toISOString(),
    failureCount,
    penaltyOpen: true,
    recurrence: "none",
    occurrenceDate: recovery.occurrenceDate,
    seriesId: recovery.seriesId,
  };
  events.push(
    { type: "second_failure", taskId: recovery.id, payload: { failureCount } },
    {
      type: "reassessed",
      taskId: plan.id,
      payload: { deadline: deadline.toISOString(), note: "Workload reassessed; new recovery plan created." },
    },
  );
  return { task: reassessed, recovery: plan, events };
}

export function completeRecovery(
  original: AccountabilityTask,
  recovery: AccountabilityTask,
  completedAt: Date,
): { original: AccountabilityTask; recovery: AccountabilityTask; xp: number; events: EngineEvent[] } {
  const done = completeTask(recovery, completedAt);
  const cleared: AccountabilityTask = {
    ...original,
    status: original.status === "missed" || original.status === "escalated" ? "recovered" : original.status,
    penaltyOpen: false,
  };
  return {
    original: cleared,
    recovery: done.task,
    xp: done.xp,
    events: [
      ...done.events,
      { type: "recovery_completed", taskId: original.id, payload: { penaltyCleared: true } },
    ],
  };
}

export function documentException(
  task: AccountabilityTask,
  reason: string,
  documentedAt: Date,
): { task: AccountabilityTask; events: EngineEvent[] } {
  return {
    task: { ...task, status: "exception", penaltyOpen: false },
    events: [
      {
        type: "exception",
        taskId: task.id,
        payload: { reason, documentedAt: documentedAt.toISOString(), historyRetained: true },
      },
    ],
  };
}

export function shouldCreateRecovery(task: AccountabilityTask, now: Date): boolean {
  if (task.status !== "pending") return false;
  if (task.optional) return false;
  if (task.kind === "todo" && !task.commitment) return false;
  return now.getTime() > new Date(task.dueAt).getTime();
}

export function skipOptional(
  task: AccountabilityTask,
  skippedAt: Date,
): { task: AccountabilityTask; events: EngineEvent[] } {
  return {
    task: { ...task, status: "cancelled", penaltyOpen: false },
    events: [
      {
        type: "cancelled",
        taskId: task.id,
        payload: { skippedAt: skippedAt.toISOString(), optional: true, penalty: false },
      },
    ],
  };
}

export function shouldEscalateRecovery(task: AccountabilityTask, now: Date): boolean {
  if (task.status !== "recovery" || !task.recoveryDeadline) return false;
  return now.getTime() > new Date(task.recoveryDeadline).getTime();
}
