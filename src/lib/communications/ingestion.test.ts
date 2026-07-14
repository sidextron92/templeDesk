import { describe, expect, it } from "vitest";

import { isValidIngestionAuthorization } from "./ingestion";

describe("communication ingestion authorization", () => {
  const secret = "a-secure-ingestion-secret-with-32-characters";

  it("accepts only the exact bearer secret", () => {
    expect(isValidIngestionAuthorization(`Bearer ${secret}`, secret)).toBe(
      true,
    );
    expect(
      isValidIngestionAuthorization("Bearer incorrect-secret", secret),
    ).toBe(false);
    expect(isValidIngestionAuthorization(null, secret)).toBe(false);
  });
});
