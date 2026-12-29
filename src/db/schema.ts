import {
  boolean,
  date,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const profiles = pgTable(
  "profiles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    displayName: text("display_name"),
    recoveryWage: numeric("recovery_wage", { precision: 12, scale: 2 }).notNull().default("200"),
    workHoursPerDay: numeric("work_hours_per_day", { precision: 6, scale: 2 }).notNull().default("8"),
    timezone: text("timezone").notNull().default("Asia/Kolkata"),
    notificationLevel: text("notification_level").notNull().default("important"),
    onboarded: boolean("onboarded").notNull().default(false),
    xp: integer("xp").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("profiles_user_id_idx").on(t.userId)],
);

export const tasks = pgTable("tasks", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  title: text("title").notNull(),
  notes: text("notes"),
  domain: text("domain").notNull().default("discipline"),
  dueAt: timestamp("due_at", { withTimezone: true }).notNull(),
  status: text("status").notNull().default("pending"),
  recurrence: text("recurrence").notNull().default("none"),
  weeklyWeekday: integer("weekly_weekday"),
  seriesId: uuid("series_id"),
  occurrenceDate: date("occurrence_date"),
  isRecovery: boolean("is_recovery").notNull().default(false),
  parentTaskId: uuid("parent_task_id"),
  recoveryDeadline: timestamp("recovery_deadline", { withTimezone: true }),
  failureCount: integer("failure_count").notNull().default(0),
  penaltyOpen: boolean("penalty_open").notNull().default(false),
  xpReward: integer("xp_reward").notNull().default(25),
  kind: text("kind").notNull().default("general"),
  templateKey: text("template_key"),
  defaultMinutes: integer("default_minutes"),
  actualMinutes: integer("actual_minutes"),
  optional: boolean("optional").notNull().default(false),
  neverEscalate: boolean("never_escalate").notNull().default(false),
  consistencyOnly: boolean("consistency_only").notNull().default(false),
  bonusXp: integer("bonus_xp").notNull().default(0),
  exercises: jsonb("exercises").$type<string[]>().default([]),
  commitment: boolean("commitment").notNull().default(true),
  todoType: text("todo_type"),
  priority: text("priority").notNull().default("normal"),
  sortOrder: integer("sort_order").notNull().default(0),
  payLink: boolean("pay_link").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const taskEvents = pgTable("task_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  taskId: uuid("task_id").notNull(),
  eventType: text("event_type").notNull(),
  payload: jsonb("payload").$type<Record<string, unknown>>().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const creditCards = pgTable("credit_cards", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  name: text("name").notNull(),
  last4: text("last4"),
  creditLimit: numeric("credit_limit", { precision: 12, scale: 2 }).notNull().default("0"),
  openingDebt: numeric("opening_debt", { precision: 12, scale: 2 }).notNull().default("0"),
  statementBalance: numeric("statement_balance", { precision: 12, scale: 2 }).notNull().default("0"),
  amountDue: numeric("amount_due", { precision: 12, scale: 2 }).notNull().default("0"),
  statementDay: integer("statement_day"),
  dueDay: integer("due_day"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const cardLedger = pgTable("card_ledger", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  cardId: uuid("card_id")
    .notNull()
    .references(() => creditCards.id),
  type: text("type").notNull(),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  description: text("description"),
  occurredAt: timestamp("occurred_at", { withTimezone: true }).defaultNow().notNull(),
  recoveryHours: numeric("recovery_hours", { precision: 12, scale: 4 }).notNull().default("0"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const weeklyChallenges = pgTable("weekly_challenges", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  weekStart: date("week_start").notNull(),
  domain: text("domain").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  metric: text("metric").notNull(),
  baseline: numeric("baseline", { precision: 12, scale: 2 }).notNull(),
  target: numeric("target", { precision: 12, scale: 2 }).notNull(),
  actual: numeric("actual", { precision: 12, scale: 2 }),
  difficulty: integer("difficulty").notNull().default(1),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  evaluatedAt: timestamp("evaluated_at", { withTimezone: true }),
});

export const smokingLog = pgTable("smoking_log", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  kind: text("kind").notNull(),
  occurredAt: timestamp("occurred_at", { withTimezone: true }).defaultNow().notNull(),
  istDate: date("ist_date").notNull(),
  intensity: integer("intensity"),
  trigger: text("trigger"),
  note: text("note"),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const smokingSettings = pgTable(
  "smoking_settings",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => users.id),
    quitDeadline: date("quit_deadline").notNull().default("2027-01-31"),
    cessationStatus: text("cessation_status").notNull().default("smoking"),
    quitStartedAt: timestamp("quit_started_at", { withTimezone: true }),
    lastLapseAt: timestamp("last_lapse_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
);

export const aiConversations = pgTable("ai_conversations", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  role: text("role").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const pushSubscriptions = pgTable(
  "push_subscriptions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    endpoint: text("endpoint").notNull(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("push_subscriptions_endpoint_idx").on(t.endpoint)],
);

export const notificationLog = pgTable(
  "notification_log",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    dedupeKey: text("dedupe_key").notNull(),
    kind: text("kind").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    important: boolean("important").notNull().default(true),
    dismissed: boolean("dismissed").notNull().default(false),
    pushed: boolean("pushed").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("notification_log_dedupe_idx").on(t.userId, t.dedupeKey)],
);

export const loginAttempts = pgTable("login_attempts", {
  id: uuid("id").defaultRandom().primaryKey(),
  ip: text("ip").notNull(),
  success: boolean("success").notNull().default(false),
  attemptedAt: timestamp("attempted_at", { withTimezone: true }).defaultNow().notNull(),
});

export const xpLedger = pgTable("xp_ledger", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  amount: integer("amount").notNull(),
  reason: text("reason").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const domainScores = pgTable("domain_scores", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  weekStart: date("week_start").notNull(),
  domain: text("domain").notNull(),
  score: numeric("score", { precision: 12, scale: 2 }).notNull().default("0"),
});

export const workoutLogs = pgTable("workout_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  taskId: uuid("task_id").notNull(),
  exercise: text("exercise").notNull(),
  sets: integer("sets").notNull().default(0),
  reps: integer("reps").notNull().default(0),
  weightKg: numeric("weight_kg", { precision: 8, scale: 2 }).notNull().default("0"),
  loggedAt: timestamp("logged_at", { withTimezone: true }).defaultNow().notNull(),
});

export const waterLogs = pgTable(
  "water_logs",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    istDate: date("ist_date").notNull(),
    glasses: integer("glasses").notNull().default(0),
    goal: integer("goal").notNull().default(8),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("water_logs_user_date_idx").on(t.userId, t.istDate)],
);

export const journalEntries = pgTable(
  "journal_entries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    istDate: date("ist_date").notNull(),
    body: text("body").notNull().default(""),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("journal_entries_user_date_idx").on(t.userId, t.istDate)],
);

export const focusSessions = pgTable("focus_sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  taskId: uuid("task_id"),
  minutes: integer("minutes").notNull(),
  startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
  endedAt: timestamp("ended_at", { withTimezone: true }).defaultNow().notNull(),
});

export const progressionSuggestions = pgTable("progression_suggestions", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  exercise: text("exercise").notNull(),
  currentWeightKg: numeric("current_weight_kg", { precision: 8, scale: 2 }).notNull().default("0"),
  currentReps: integer("current_reps").notNull().default(0),
  suggestedWeightKg: numeric("suggested_weight_kg", { precision: 8, scale: 2 }).notNull().default("0"),
  suggestedReps: integer("suggested_reps").notNull().default(0),
  reason: text("reason").notNull(),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
