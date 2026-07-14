import { createHash } from "node:crypto";

import { z } from "zod";

const metadataSchema = z.record(z.string().max(100), z.unknown()).default({});

export const communicationSummaryRecordSchema = z.object({
  externalId: z.string().trim().min(1).max(500),
  sourceAccount: z.string().trim().min(1).max(320).optional(),
  conversationId: z.string().trim().min(1).max(500).optional(),
  title: z.string().trim().max(500).nullable().optional(),
  summary: z.string().trim().min(1).max(20_000),
  participants: z.array(z.string().trim().min(1).max(320)).max(100).default([]),
  occurredAt: z.iso.datetime({ offset: true }),
  capturedAt: z.iso.datetime({ offset: true }).optional(),
  sourceUrl: z.url().max(2_000).optional(),
  metadata: metadataSchema,
});

export const communicationSummaryBatchSchema = z.object({
  schemaVersion: z.literal("1.0"),
  ownerEmail: z.email().trim().toLowerCase(),
  source: z.enum(["gmail", "slack"]),
  records: z.array(communicationSummaryRecordSchema).min(1).max(100),
});

export type CommunicationSummaryBatch = z.infer<
  typeof communicationSummaryBatchSchema
>;
export type CommunicationSummaryRecord = z.infer<
  typeof communicationSummaryRecordSchema
>;

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, item]) => [key, canonicalize(item)]),
    );
  }
  return value;
}

export function hashCommunicationSummary(
  source: CommunicationSummaryBatch["source"],
  record: CommunicationSummaryRecord,
) {
  const normalized = {
    source,
    externalId: record.externalId,
    sourceAccount: record.sourceAccount ?? null,
    conversationId: record.conversationId ?? null,
    title: record.title ?? null,
    summary: record.summary,
    participants: record.participants,
    occurredAt: record.occurredAt,
    sourceUrl: record.sourceUrl ?? null,
    metadata: record.metadata,
  };

  return createHash("sha256")
    .update(JSON.stringify(canonicalize(normalized)))
    .digest("hex");
}
