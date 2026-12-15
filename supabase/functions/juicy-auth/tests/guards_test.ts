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

import { isOtpInviteResumable } from "../guards.ts";

Deno.test("fresh unused OTP invite can start before expiry", () => {
  assert(isOtpInviteResumable({ reservation_id: null, used_at: null, consumed_by: null, expires_at: new Date(2_000).toISOString() }, null, 1_000), "Fresh invite should be accepted");
});

Deno.test("pinned OTP registration can resume after invite expiry", () => {
  assert(isOtpInviteResumable({ reservation_id: "reservation-a", used_at: null, consumed_by: null, expires_at: new Date(1_000).toISOString() }, { reservation_id: "reservation-a", state: "pending" }, 2_000), "Durable pin should survive original OTP expiry");
});

Deno.test("committed OTP registration can resume after page reload", () => {
  assert(isOtpInviteResumable({ reservation_id: null, used_at: new Date(1_000).toISOString(), consumed_by: "reservation-a", expires_at: new Date(1_000).toISOString() }, { reservation_id: "reservation-a", state: "committed" }, 2_000), "Committed invite should remain recoverable for its pinned registration");
});

Deno.test("OTP resume rejects mismatched reservation and missing registration", () => {
  const invite = { reservation_id: "reservation-a", used_at: new Date(1_000).toISOString(), consumed_by: "reservation-a", expires_at: new Date(1_000).toISOString() };
  assert(!isOtpInviteResumable(invite, { reservation_id: "reservation-b", state: "committed" }, 2_000), "Different reservation must not resume");
  assert(!isOtpInviteResumable(invite, null, 2_000), "Consumed invite without durable registration must not resume");
});

Deno.test("expired unpinned OTP invite cannot start a registration", () => {
  assert(!isOtpInviteResumable({ reservation_id: null, used_at: null, consumed_by: null, expires_at: new Date(1_000).toISOString() }, null, 2_000), "Expired unpinned invite must be rejected");
});

import { isInviteCommitConfirmed } from "../guards.ts";

Deno.test("ambiguous commit is confirmed only when invite and registration are committed", () => {
  const invite = { used_at: new Date(1_000).toISOString(), consumed_by: "reservation-a" };
  assert(isInviteCommitConfirmed(invite, { reservation_id: "reservation-a", state: "committed" }, "reservation-a"), "Matching committed records should confirm");
  assert(!isInviteCommitConfirmed(invite, { reservation_id: "reservation-a", state: "pending" }, "reservation-a"), "Pending registration must not confirm commit");
  assert(!isInviteCommitConfirmed(invite, { reservation_id: "reservation-b", state: "committed" }, "reservation-a"), "Different reservation must not confirm commit");
  assert(!isInviteCommitConfirmed({ used_at: null, consumed_by: null }, { reservation_id: "reservation-a", state: "committed" }, "reservation-a"), "Unconsumed invite must not confirm commit");
});
