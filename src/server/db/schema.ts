import { boolean, index, integer, pgTable, text, timestamp, check } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

/** Una fila por personaje de `src/content/characters.ts`, enlazada por `id`. */
export const characters = pgTable("characters", {
  id: text("id").primaryKey(),
  codeHash: text("code_hash"),
  codeRotatedAt: timestamp("code_rotated_at", { withTimezone: true }),
  linkedAt: timestamp("linked_at", { withTimezone: true }),
});

export const sessions = pgTable(
  "sessions",
  {
    tokenHash: text("token_hash").primaryKey(),
    characterId: text("character_id")
      .notNull()
      .references(() => characters.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("sessions_character_idx").on(t.characterId)],
);

export const loginAttempts = pgTable(
  "login_attempts",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    characterId: text("character_id").notNull(),
    /** Hash del cliente (IP): el bloqueo es por personaje + cliente, para que nadie pueda bloquear a otro. */
    clientKey: text("client_key").notNull().default(""),
    attemptedAt: timestamp("attempted_at", { withTimezone: true }).notNull(),
    ok: boolean("ok").notNull(),
  },
  (t) => [
    index("login_attempts_character_time_idx").on(t.characterId, t.attemptedAt),
    index("login_attempts_character_client_time_idx").on(t.characterId, t.clientKey, t.attemptedAt),
  ],
);

/** Fila única (id = 1) con el estado global del evento. */
export const eventState = pgTable(
  "event_state",
  {
    id: integer("id").primaryKey(),
    drawStatus: text("draw_status", { enum: ["pending", "done"] }).notNull().default("pending"),
    drawnAt: timestamp("drawn_at", { withTimezone: true }),
    deliveryStartedAt: timestamp("delivery_started_at", { withTimezone: true }),
  },
  (t) => [
    check("event_state_singleton", sql`${t.id} = 1`),
    check("event_state_draw_status", sql`${t.drawStatus} in ('pending', 'done')`),
  ],
);

export const assignments = pgTable(
  "assignments",
  {
    giverId: text("giver_id")
      .primaryKey()
      .references(() => characters.id),
    receiverId: text("receiver_id")
      .notNull()
      .unique()
      .references(() => characters.id),
    revealedAt: timestamp("revealed_at", { withTimezone: true }),
  },
  (t) => [check("assignments_not_self", sql`${t.giverId} <> ${t.receiverId}`)],
);
