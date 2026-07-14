import { createHash, timingSafeEqual } from "node:crypto";

import { and, eq, sql } from "drizzle-orm";

import { getDb } from "@/db";
import { communicationSummaries, users } from "@/db/schema";

import {
  hashCommunicationSummary,
  type CommunicationSummaryBatch,
  type CommunicationSummaryRecord,
} from "./contract";

export type IngestionRecordResult = {
  externalId: string;
  id: string;
  status: "inserted" | "updated" | "duplicate";
};

export class IngestionOwnerNotFoundError extends Error {
  constructor() {
    super("No application user matches ownerEmail.");
    this.name = "IngestionOwnerNotFoundError";
  }
}

function digestSecret(value: string) {
  return createHash("sha256").update(value).digest();
}

export function isValidIngestionAuthorization(
  authorizationHeader: string | null,
  secret: string,
) {
  if (!authorizationHeader?.startsWith("Bearer ")) return false;
  const token = authorizationHeader.slice("Bearer ".length).trim();
  if (!token) return false;
  return timingSafeEqual(digestSecret(token), digestSecret(secret));
}

function summaryValues(
  ownerId: string,
  batch: CommunicationSummaryBatch,
  record: CommunicationSummaryRecord,
  receivedAt: Date,
) {
  return {
    ownerId,
    schemaVersion: batch.schemaVersion,
    sourceType: batch.source,
    externalId: record.externalId,
    sourceAccount: record.sourceAccount ?? null,
    conversationId: record.conversationId ?? null,
    title: record.title ?? null,
    summary: record.summary,
    participants: record.participants,
    occurredAt: new Date(record.occurredAt),
    capturedAt: record.capturedAt ? new Date(record.capturedAt) : receivedAt,
    sourceUrl: record.sourceUrl ?? null,
    metadata: record.metadata,
    contentHash: hashCommunicationSummary(batch.source, record),
  };
}

export async function ingestCommunicationSummaryBatch(
  batch: CommunicationSummaryBatch,
  receivedAt = new Date(),
) {
  const db = getDb();
  const [owner] = await db
    .select({ id: users.id })
    .from(users)
    .where(sql`lower(${users.email}) = ${batch.ownerEmail}`)
    .limit(1);
  if (!owner) throw new IngestionOwnerNotFoundError();

  return db.transaction(async (transaction) => {
    const results: IngestionRecordResult[] = [];

    for (const record of batch.records) {
      const values = summaryValues(owner.id, batch, record, receivedAt);
      const [inserted] = await transaction
        .insert(communicationSummaries)
        .values(values)
        .onConflictDoNothing()
        .returning({ id: communicationSummaries.id });

      if (inserted) {
        results.push({
          externalId: record.externalId,
          id: inserted.id,
          status: "inserted",
        });
        continue;
      }

      const [existing] = await transaction
        .select({
          id: communicationSummaries.id,
          contentHash: communicationSummaries.contentHash,
        })
        .from(communicationSummaries)
        .where(
          and(
            eq(communicationSummaries.ownerId, owner.id),
            eq(communicationSummaries.sourceType, batch.source),
            eq(communicationSummaries.externalId, record.externalId),
          ),
        )
        .limit(1);
      if (!existing) throw new Error("Conflicting summary could not be read.");

      if (existing.contentHash === values.contentHash) {
        results.push({
          externalId: record.externalId,
          id: existing.id,
          status: "duplicate",
        });
        continue;
      }

      await transaction
        .update(communicationSummaries)
        .set({
          ...values,
          processingStatus: "pending",
          processingAttempts: 0,
          processedAt: null,
          lastError: null,
          updatedAt: receivedAt,
        })
        .where(eq(communicationSummaries.id, existing.id));
      results.push({
        externalId: record.externalId,
        id: existing.id,
        status: "updated",
      });
    }

    return results;
  });
}
