import { randomUUID } from "node:crypto";

import { communicationSummaryBatchSchema } from "@/lib/communications/contract";
import {
  ingestCommunicationSummaryBatch,
  IngestionOwnerNotFoundError,
  isValidIngestionAuthorization,
} from "@/lib/communications/ingestion";
import { getCommunicationIngestionSecret } from "@/lib/env";

export const runtime = "nodejs";

const maximumBodyBytes = 1_048_576;

function errorResponse(
  status: number,
  code: string,
  message: string,
  requestId: string,
  details?: unknown,
) {
  return Response.json(
    { error: { code, message, details }, requestId },
    { status },
  );
}

export async function POST(request: Request) {
  const requestId = randomUUID();
  let secret: string;
  try {
    secret = getCommunicationIngestionSecret();
  } catch {
    return errorResponse(
      503,
      "ingestion_not_configured",
      "Communication ingestion is not configured.",
      requestId,
    );
  }

  if (
    !isValidIngestionAuthorization(request.headers.get("authorization"), secret)
  ) {
    return errorResponse(
      401,
      "invalid_credentials",
      "A valid bearer token is required.",
      requestId,
    );
  }

  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return errorResponse(
      415,
      "unsupported_media_type",
      "Content-Type must be application/json.",
      requestId,
    );
  }

  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > maximumBodyBytes) {
    return errorResponse(
      413,
      "payload_too_large",
      "Request body must not exceed 1 MiB.",
      requestId,
    );
  }

  const rawBody = await request.text();
  if (Buffer.byteLength(rawBody, "utf8") > maximumBodyBytes) {
    return errorResponse(
      413,
      "payload_too_large",
      "Request body must not exceed 1 MiB.",
      requestId,
    );
  }

  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return errorResponse(
      400,
      "invalid_json",
      "Request body must be valid JSON.",
      requestId,
    );
  }

  const parsed = communicationSummaryBatchSchema.safeParse(json);
  if (!parsed.success) {
    return errorResponse(
      400,
      "invalid_payload",
      "Request body does not match schema version 1.0.",
      requestId,
      parsed.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    );
  }

  try {
    const results = await ingestCommunicationSummaryBatch(parsed.data);
    const counts = results.reduce(
      (totals, result) => {
        totals[result.status] += 1;
        return totals;
      },
      { inserted: 0, updated: 0, duplicate: 0 },
    );

    return Response.json(
      {
        requestId,
        schemaVersion: parsed.data.schemaVersion,
        counts,
        records: results,
      },
      { status: 202 },
    );
  } catch (error) {
    if (error instanceof IngestionOwnerNotFoundError) {
      return errorResponse(404, "owner_not_found", error.message, requestId);
    }
    console.error("Communication summary ingestion failed.", { requestId });
    return errorResponse(
      500,
      "ingestion_failed",
      "Communication summaries could not be stored.",
      requestId,
    );
  }
}
