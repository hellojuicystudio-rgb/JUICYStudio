import { hasCompleteOtpInviteClaims, readBoundedJsonBody } from "../guards.ts";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

async function expectStatus(promise: Promise<unknown>, status: number) {
  try {
    await promise;
  } catch (error) {
    assert((error as { status?: number }).status === status, `Expected HTTP ${status}`);
    return;
  }
  throw new Error(`Expected request to fail with HTTP ${status}`);
}

Deno.test("non-OTP accounts keep the existing claim behavior", () => {
  assert(hasCompleteOtpInviteClaims({}), "Unmarked account should pass this OTP-specific guard");
  assert(hasCompleteOtpInviteClaims({ registration_flow: "other" }), "Other flow should pass this OTP-specific guard");
});

Deno.test("OTP accounts fail closed when invite claims are incomplete", () => {
  assert(!hasCompleteOtpInviteClaims({ registration_flow: "juicy-auth-otp-v10" }), "Missing claims must fail closed");
  assert(!hasCompleteOtpInviteClaims({
    registration_flow: "juicy-auth-otp-v9",
    invite_id: "invite-id",
  }), "Missing reservation must fail closed");
  assert(hasCompleteOtpInviteClaims({
    registration_flow: "juicy-auth-otp-v10",
    invite_id: "invite-id",
    invite_reservation_id: "reservation-id",
  }), "Complete OTP claims should pass the shape check");
});

Deno.test("bounded body reader accepts a valid JSON object", async () => {
  const req = new Request("https://example.test", {
    method: "POST",
    body: JSON.stringify({ action: "register" }),
  });
  const body = await readBoundedJsonBody(req);
  assert(body.action === "register", "JSON body should be parsed");
});

Deno.test("bounded body reader rejects oversized chunked bodies without Content-Length", async () => {
  const payload = new TextEncoder().encode(`{"payload":"${"x".repeat(16_384)}"}`);
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(payload);
      controller.close();
    },
  });
  const req = new Request("https://example.test", { method: "POST", body: stream });
  assert(!req.headers.has("content-length"), "Test must exercise the missing Content-Length case");
  await expectStatus(readBoundedJsonBody(req), 413);
});

Deno.test("bounded body reader rejects non-object JSON", async () => {
  const req = new Request("https://example.test", { method: "POST", body: "[]" });
  await expectStatus(readBoundedJsonBody(req), 400);
});

Deno.test("bounded body reader rejects malformed JSON", async () => {
  const req = new Request("https://example.test", { method: "POST", body: "{" });
  await expectStatus(readBoundedJsonBody(req), 400);
});


Deno.test("bounded body reader maps undefined stream rejection to INVALID_JSON", async () => {
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      controller.error(undefined);
    },
  });
  const req = new Request("https://example.test", { method: "POST", body: stream });
  await expectStatus(readBoundedJsonBody(req), 400);
});
