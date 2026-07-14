# Communication summary ingestion

External Gmail and Slack collectors send normalized summaries to the Temple
Desk application. The application validates the request and stores it in the
Supabase Postgres table `td_communication_summaries`.

## Endpoint

`POST /api/v1/communication-summaries`

Headers:

```http
Authorization: Bearer <COMMUNICATION_INGESTION_SECRET>
Content-Type: application/json
```

The secret must contain at least 32 characters and must only be present in
server-side environments. Requests are limited to 1 MiB and 100 records.

## Version 1.0 request

```json
{
  "schemaVersion": "1.0",
  "ownerEmail": "owner@example.com",
  "source": "gmail",
  "records": [
    {
      "externalId": "18f84e0d2f40ab12",
      "sourceAccount": "owner@example.com",
      "conversationId": "18f84e0d2f40ab12",
      "title": "Launch checklist",
      "summary": "Priya asked Alex to publish the launch checklist by Friday.",
      "participants": ["priya@example.com", "alex@example.com"],
      "occurredAt": "2026-07-15T09:00:00+05:30",
      "capturedAt": "2026-07-15T09:05:00+05:30",
      "sourceUrl": "https://mail.google.com/mail/u/0/#inbox/18f84e0d2f40ab12",
      "metadata": {
        "labelIds": ["INBOX", "IMPORTANT"]
      }
    }
  ]
}
```

| Field            | Required | Meaning                                                                                                             |
| ---------------- | -------- | ------------------------------------------------------------------------------------------------------------------- |
| `schemaVersion`  | Yes      | Contract version. Currently `1.0`.                                                                                  |
| `ownerEmail`     | Yes      | Email of an existing Temple Desk user who owns the source account.                                                  |
| `source`         | Yes      | `gmail` or `slack`.                                                                                                 |
| `externalId`     | Yes      | Stable provider identifier used for idempotency. Use a Gmail message/thread ID or a Slack `channel:timestamp` pair. |
| `sourceAccount`  | No       | Gmail address or Slack workspace identifier that produced the record.                                               |
| `conversationId` | No       | Gmail thread ID or Slack channel/thread identifier.                                                                 |
| `title`          | No       | Email subject or Slack channel/thread title.                                                                        |
| `summary`        | Yes      | Plain-text communication summary, up to 20,000 characters. Do not send full message bodies.                         |
| `participants`   | No       | Normalized email addresses, Slack user IDs, or display names; maximum 100.                                          |
| `occurredAt`     | Yes      | Source event time as an ISO 8601 timestamp with an offset.                                                          |
| `capturedAt`     | No       | Collector timestamp. The API receive time is used when omitted.                                                     |
| `sourceUrl`      | No       | Deep link back to the provider, up to 2,000 characters.                                                             |
| `metadata`       | No       | Provider-specific structured values. Keep task-relevant fields only.                                                |

`ownerEmail` is normalized to lowercase. A record is uniquely identified by
`owner + source + externalId`. Retrying identical content returns `duplicate`;
changed content updates the existing row and resets it for processing.

## Response

Successful batches return `202 Accepted`:

```json
{
  "requestId": "4f987705-383d-47b5-b93a-1fd5aa55a9be",
  "schemaVersion": "1.0",
  "counts": { "inserted": 1, "updated": 0, "duplicate": 0 },
  "records": [
    {
      "externalId": "18f84e0d2f40ab12",
      "id": "5fa18647-3885-4b46-bf0f-e61ddcfd1382",
      "status": "inserted"
    }
  ]
}
```

Error responses include a stable error `code` and a `requestId`. Payload
validation errors also include field paths. `404 owner_not_found` means the
owner must sign in to Temple Desk before a collector can submit records.

## Example

```bash
curl -X POST "http://localhost:3001/api/v1/communication-summaries" \
  -H "Authorization: Bearer $COMMUNICATION_INGESTION_SECRET" \
  -H "Content-Type: application/json" \
  --data @communication-summaries.json
```

The same route is used on the deployed application host. The collector never
connects directly to Postgres and never receives a Supabase service-role key.
