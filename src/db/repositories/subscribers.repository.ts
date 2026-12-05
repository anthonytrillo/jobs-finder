import { count, eq } from "drizzle-orm";
import type { JobCategory } from "../../domain/constants.js";
import { db } from "../client.js";
import { subscribers } from "../schema.js";

export interface SubscriberInput {
  email: string;
  name: string;
  interests: JobCategory[];
}

export class DuplicateSubscriberError extends Error {
  constructor() {
    super("Subscriber already exists");
    this.name = "DuplicateSubscriberError";
  }
}

export async function createSubscriber(input: SubscriberInput) {
  try {
    const rows = await db
      .insert(subscribers)
      .values({
        email: input.email.toLowerCase(),
        name: input.name,
        interests: input.interests,
      })
      .returning();
    const created = rows[0];
    if (!created) {
      throw new Error("Subscriber insert returned no row");
    }
    return created;
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new DuplicateSubscriberError();
    }
    throw error;
  }
}

export async function listSubscribers() {
  return db
    .select({
      id: subscribers.id,
      email: subscribers.email,
      name: subscribers.name,
      interests: subscribers.interests,
      isActive: subscribers.isActive,
      createdAt: subscribers.createdAt,
    })
    .from(subscribers)
    .orderBy(subscribers.createdAt);
}

export async function countActiveSubscribers(): Promise<number> {
  const rows = await db
    .select({ total: count() })
    .from(subscribers)
    .where(eq(subscribers.isActive, true));
  return Number(rows[0]?.total ?? 0);
}

export async function listActiveSubscribers() {
  return db
    .select()
    .from(subscribers)
    .where(eq(subscribers.isActive, true));
}

export async function deactivateByToken(token: string): Promise<void> {
  await db.update(subscribers).set({ isActive: false }).where(eq(subscribers.unsubscribeToken, token));
}

function isUniqueViolation(error: unknown): boolean {
  const seen = new Set<unknown>();
  let current: unknown = error;
  while (current && typeof current === "object" && !seen.has(current)) {
    seen.add(current);
    if ("code" in current && current.code === "23505") {
      return true;
    }
    current = "cause" in current ? current.cause : undefined;
  }
  return false;
}
