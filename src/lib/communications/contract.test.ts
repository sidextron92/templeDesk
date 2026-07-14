import { describe, expect, it } from "vitest";

import {
  communicationSummaryBatchSchema,
  hashCommunicationSummary,
} from "./contract";

const validPayload = {
  schemaVersion: "1.0",
  ownerEmail: "Owner@Example.com",
  source: "slack",
  records: [
    {
      externalId: "C123:1721041200.000100",
      conversationId: "C123",
      summary: "A named owner is needed for the launch checklist.",
      participants: ["Priya", "Alex"],
      occurredAt: "2026-07-15T09:00:00+05:30",
      metadata: { channelName: "launch", threadReplies: 3 },
    },
  ],
} as const;

describe("communication summary ingestion contract", () => {
  it("normalizes a valid versioned batch", () => {
    const result = communicationSummaryBatchSchema.parse(validPayload);

    expect(result.ownerEmail).toBe("owner@example.com");
    expect(result.records[0]?.participants).toEqual(["Priya", "Alex"]);
  });

  it("rejects unsupported sources and oversized batches", () => {
    expect(() =>
      communicationSummaryBatchSchema.parse({
        ...validPayload,
        source: "teams",
      }),
    ).toThrow();
    expect(() =>
      communicationSummaryBatchSchema.parse({
        ...validPayload,
        records: Array.from({ length: 101 }, () => validPayload.records[0]),
      }),
    ).toThrow();
  });

  it("produces stable hashes and detects material changes", () => {
    const payload = communicationSummaryBatchSchema.parse(validPayload);
    const firstHash = hashCommunicationSummary(
      payload.source,
      payload.records[0]!,
    );
    const retryHash = hashCommunicationSummary(payload.source, {
      ...payload.records[0]!,
      metadata: { threadReplies: 3, channelName: "launch" },
    });
    const changedHash = hashCommunicationSummary(payload.source, {
      ...payload.records[0]!,
      summary: "The launch checklist now has an assigned owner.",
    });

    expect(retryHash).toBe(firstHash);
    expect(changedHash).not.toBe(firstHash);
  });
});
