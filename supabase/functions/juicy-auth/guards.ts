export function hasCompleteOtpInviteClaims(metadata: Record<string, unknown>): boolean {
  const flow = metadata.registration_flow;
  if (flow !== "juicy-auth-otp-v9" && flow !== "juicy-auth-otp-v10") return true;
  return typeof metadata.invite_id === "string" && metadata.invite_id.length > 0 &&
    typeof metadata.invite_reservation_id === "string" && metadata.invite_reservation_id.length > 0;
}

export async function readBoundedJsonBody(
  req: Request,
  maxBytes = 16_384,
): Promise<Record<string, unknown>> {
  const lengthHeader = req.headers.get("content-length");
  const length = lengthHeader === null ? null : Number(lengthHeader);
  if (length !== null && Number.isFinite(length) && length > maxBytes) {
    throw Object.assign(new Error("PAYLOAD_TOO_LARGE"), { status: 413 });
  }
  if (!req.body) throw Object.assign(new Error("INVALID_JSON"), { status: 400 });

  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        throw Object.assign(new Error("PAYLOAD_TOO_LARGE"), { status: 413 });
      }
      chunks.push(value);
    }
  } catch (error) {
    if ((error as { status?: number } | null)?.status === 413) throw error;
    throw Object.assign(new Error("INVALID_JSON"), { status: 400 });
  }

  try {
    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    const value: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error();
    return value as Record<string, unknown>;
  } catch {
    throw Object.assign(new Error("INVALID_JSON"), { status: 400 });
  }
}
