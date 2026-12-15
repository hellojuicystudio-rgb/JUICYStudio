import { createClient } from "npm:@supabase/supabase-js@2";
import { hasCompleteOtpInviteClaims, isInviteCommitConfirmed, isOtpInviteResumable, readBoundedJsonBody } from "./guards.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ??
  JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}").default;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? "";

if (!SUPABASE_URL || !SERVICE_KEY) throw new Error("SUPABASE_SERVER_CONFIG_MISSING");

// Validade do convite (segundos). Deve ser igual ao padrão de team_invites.expires_at no banco.
const INVITE_TTL_SECONDS = 60;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

const client = () => createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});

const authClient = () => {
  if (!ANON_KEY) throw Object.assign(new Error("AUTH_PUBLIC_KEY_MISSING"), { status: 503 });
  return createClient(SUPABASE_URL, ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
};

async function sha256(value: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(bytes)].map((v) => v.toString(16).padStart(2, "0")).join("");
}

function validEmail(value: unknown): value is string {
  return typeof value === "string" && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
function validPassword(value: unknown): value is string {
  return typeof value === "string" && value.length >= 12 && value.length <= 128;
}
function validName(value: unknown): value is string {
  return typeof value === "string" && value.trim().length >= 2 && value.trim().length <= 120;
}
function validCode(value: unknown): value is string {
  return typeof value === "string" && /^\d{6}$/.test(value);
}
function randomOtp() {
  const n = new Uint32Array(1);
  crypto.getRandomValues(n);
  return String(100000 + (n[0] % 900000));
}
async function limited(db: ReturnType<typeof client>, req: Request, action: string, subject: string) {
  const ip = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const checks = [
    { key: await sha256(`${action}:${ip}:global`), max: 20, scope: "ip" },
    { key: await sha256(`${action}:${ip}:${subject.toLowerCase().slice(0, 160)}`), max: action === "identify" || action === "register" || action === "otp" ? 8 : 10, scope: "subject" },
  ];
  // Limite OTP compartilhado entre todos os IPs.
  if (action === "otp") checks.push({ key: await sha256("otp:all"), max: 100, scope: "global_otp" });
  for (const check of checks) {
    const { data, error } = await db.rpc("check_auth_rate_limit", {
      p_bucket_key: check.key,
      p_max_attempts: check.max,
      p_window_seconds: 60,
    });
    if (error || data !== true) {
      // Log agregado para acompanhar bloqueios sem registrar IP, e-mail ou OTP.
      console.warn("AUTH_RATE_LIMITED", { action, scope: check.scope });
      throw Object.assign(new Error("RATE_LIMITED"), { status: 429 });
    }
  }
}
async function readBody(req: Request) {
  return await readBoundedJsonBody(req);
}
function bearer(req: Request) {
  const header = req.headers.get("authorization") ?? "";
  if (!header.startsWith("Bearer ")) throw Object.assign(new Error("UNAUTHORIZED"), { status: 401 });
  return header.slice(7);
}
async function inviteIsCommitted(
  db: ReturnType<typeof client>,
  metadata: Record<string, unknown>,
  userId: string,
): Promise<boolean> {
  if (!hasCompleteOtpInviteClaims(metadata)) return false;
  const flow = metadata.registration_flow;
  if (flow !== "juicy-auth-otp-v9" && flow !== "juicy-auth-otp-v10") return true;

  const inviteId = metadata.invite_id as string;
  const reservationId = metadata.invite_reservation_id as string;
  const { data: invite, error } = await db.from("team_invites")
    .select("used_at,consumed_by").eq("id", inviteId).maybeSingle();
  if (error || !invite?.used_at || invite.consumed_by !== reservationId) return false;

  // v10 claims are valid only for the Auth user durably pinned to this invite.
  // v9 accounts predate the durable registration table and retain the consumed-
  // reservation compatibility check above.
  if (flow === "juicy-auth-otp-v9") return true;
  const { data: registration, error: registrationError } = await db.from("team_invite_registrations")
    .select("user_id,state")
    .eq("invite_id", inviteId)
    .eq("reservation_id", reservationId)
    .maybeSingle();
  return !registrationError && registration?.user_id === userId && registration.state === "committed";
}

async function authenticatePassword(email: string, password: string) {
  // Isolated client: never replace the service-role identity used by privileged RPCs.
  const authDb = authClient();
  const { data, error } = await authDb.auth.signInWithPassword({ email, password });
  if (error || !data.session || !data.user) {
    throw Object.assign(new Error("INVALID_CREDENTIALS"), { status: 401 });
  }
  return { session: data.session, user: data.user };
}

async function ensureRegistrationProfile(
  db: ReturnType<typeof client>,
  user: { id: string; email?: string; user_metadata?: Record<string, unknown>; app_metadata?: Record<string, unknown> },
  registration?: { project_id?: string; role?: string; display_name?: string },
) {
  const metadata = user.app_metadata ?? {};
  const projectId = registration?.project_id ?? metadata.project_id;
  const role = registration?.role ?? metadata.role;
  const displayName = registration?.display_name ?? user.user_metadata?.display_name;
  if (typeof projectId !== "string" || typeof role !== "string" ||
      typeof displayName !== "string" || typeof user.email !== "string") return false;

  const { data: existing, error: readError } = await db.from("profiles")
    .select("id,project_id,role,email,active").eq("id", user.id).maybeSingle();
  if (readError) return false;
  if (existing) {
    if (existing.project_id !== projectId || existing.role !== role ||
        existing.email?.toLowerCase() !== user.email.toLowerCase()) return false;
    // Registration recovery may finish provisioning, but must never override
    // an operator's later deactivation of an already provisioned member.
    return existing.active === true;
  }

  const { error } = await db.rpc("create_profile_for_user", {
    p_user_id: user.id,
    p_project_id: projectId,
    p_display_name: displayName,
    p_email: user.email,
    p_role: role,
  });
  if (!error) return true;

  const { data: after, error: afterError } = await db.from("profiles")
    .select("id,project_id,role,email,active").eq("id", user.id).maybeSingle();
  return !afterError && Boolean(after && after.project_id === projectId && after.role === role &&
    after.email?.toLowerCase() === user.email.toLowerCase() && after.active);
}

async function activateRegistrationUser(
  db: ReturnType<typeof client>,
  user: { id: string; app_metadata?: Record<string, unknown> },
  registration: { project_id: string; role: string; display_name: string },
) {
  const appMetadata = { ...(user.app_metadata ?? {}), project_id: registration.project_id, role: registration.role };
  const { data, error } = await db.auth.admin.updateUserById(user.id, { app_metadata: appMetadata });
  let finalUser = data?.user;
  if (error || !finalUser) {
    const { data: reread, error: rereadError } = await db.auth.admin.getUserById(user.id);
    if (rereadError || !reread?.user) return null;
    finalUser = reread.user;
  }
  if (finalUser.app_metadata?.project_id !== registration.project_id ||
      finalUser.app_metadata?.role !== registration.role) return null;
  if (!await ensureRegistrationProfile(db, finalUser, registration)) return null;
  return finalUser;
}

async function findPendingRegistration(db: ReturnType<typeof client>, email: string) {
  const { data, error } = await db.from("team_invite_registrations")
    .select("invite_id,reservation_id,user_id,email,project_id,role,display_name,state")
    .eq("email", email).maybeSingle();
  if (error) throw Object.assign(new Error("REGISTRATION_LOOKUP_FAILED"), { status: 500 });
  return data;
}

async function getProfile(db: ReturnType<typeof client>, token: string) {
  const { data: authData, error: authError } = await db.auth.getUser(token);
  if (authError || !authData.user) throw Object.assign(new Error("UNAUTHORIZED"), { status: 401 });
  if (!await inviteIsCommitted(db, authData.user.app_metadata ?? {}, authData.user.id)) {
    throw Object.assign(new Error("REGISTRATION_PENDING"), { status: 403 });
  }
  const { data: profile, error } = await db.from("profiles")
    .select("id,project_id,display_name,user_code,role,email,active")
    .eq("id", authData.user.id).maybeSingle();
  if (error || !profile || !profile.active) throw Object.assign(new Error("PROFILE_NOT_FOUND"), { status: 403 });
  return { user: authData.user, profile };
}
async function resolveIdentifier(db: ReturnType<typeof client>, raw: unknown) {
  if (typeof raw !== "string" || raw.trim().length < 2 || raw.length > 254) return null;
  const value = raw.trim();
  let query = db.from("profiles").select("id,email,display_name,user_code,role,project_id,active");
  if (value.includes("@")) {
    query = query.eq("email", value.toLowerCase());
  } else if (/^JS-\d{3,}$/i.test(value)) {
    query = query.eq("user_code", value.toUpperCase());
  } else if (value.length === 36 && value[8] === "-" && value[13] === "-" && value[18] === "-" && value[23] === "-") {
    query = query.eq("id", value);
  } else {
    query = query.ilike("display_name", value.replace(/[\\%_]/g, "\\$&"));
  }
  const { data, error } = await query.eq("active", true).limit(2);
  if (error || !data?.length) return null;
  if (data.length > 1) throw Object.assign(new Error("IDENTIFIER_AMBIGUOUS"), { status: 409 });
  return data[0];
}

async function loginWithPassword(db: ReturnType<typeof client>, email: string, password: string) {
  const auth = await authenticatePassword(email, password);
  if (!await inviteIsCommitted(db, auth.user.app_metadata ?? {}, auth.user.id)) {
    throw Object.assign(new Error("REGISTRATION_PENDING"), { status: 403 });
  }
  const { data: profile, error } = await db.from("profiles")
    .select("display_name,role,project_id,user_code,email")
    .eq("id", auth.user.id).eq("active", true).maybeSingle();
  if (error || !profile) throw Object.assign(new Error("PROFILE_NOT_FOUND"), { status: 403 });
  return {
    session: auth.session,
    user: { id: auth.user.id, email: profile.email, name: profile.display_name, role: profile.role, project_id: profile.project_id, user_code: profile.user_code },
  };
}

// Libera somente a reserva pertencente a esta tentativa. A validade original do OTP não é estendida.
async function releaseInvite(
  db: ReturnType<typeof client>,
  inviteId: string,
  reservationId: string,
): Promise<boolean> {
  const { data, error } = await db.rpc("release_team_invite", {
    p_invite_id: inviteId,
    p_reservation_id: reservationId,
  });
  if (error || data !== true) {
    console.error("INVITE_RELEASE_FAILED", inviteId);
    return false;
  }
  return true;
}

// Confirma o consumo com repetição idempotente e reconcilia a resposta com o estado persistido.
// Em resultado ambíguo, nunca apaga a conta nem libera a reserva: isso poderia desfazer
// um cadastro cujo commit já ocorreu no banco.
async function commitInvite(
  db: ReturnType<typeof client>,
  inviteId: string,
  reservationId: string,
): Promise<boolean> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const { data, error } = await db.rpc("commit_team_invite", {
      p_invite_id: inviteId,
      p_reservation_id: reservationId,
    });
    if (!error && data === true) return true;
  }

  const [{ data: invite, error: inviteReadError }, { data: registration, error: registrationReadError }] =
    await Promise.all([
      db.from("team_invites").select("used_at,consumed_by").eq("id", inviteId).maybeSingle(),
      db.from("team_invite_registrations").select("reservation_id,state")
        .eq("invite_id", inviteId).eq("reservation_id", reservationId).maybeSingle(),
    ]);

  // An invite marked consumed is not enough: the durable registration must
  // also be committed, otherwise RLS correctly keeps the account pending.
  return !inviteReadError && !registrationReadError &&
    isInviteCommitConfirmed(invite, registration, reservationId);
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });
  const url = new URL(req.url);
  const path = url.pathname;
  const db = client();
  try {
    if (req.method === "POST" && path.endsWith("/api/auth/identify")) {
      const body = await readBody(req);
      const identifier = typeof body.identifier === "string" ? body.identifier.trim() : (typeof body.value === "string" ? body.value.trim() : "");
      await limited(db, req, validCode(identifier) ? "otp" : "identify", validCode(identifier) ? "otp" : identifier || "empty");
      if (validCode(identifier)) {
        const codeHash = await sha256(identifier);
        const { data: invite, error } = await db.from("team_invites")
          .select("id,project_id,role,reservation_id,used_at,consumed_by,expires_at")
          .eq("code_hash", codeHash).maybeSingle();
        if (error || !invite) return json({ error: "OTP_INVALID_OR_EXPIRED" }, 400);

        // A page reload must not make a durably pinned or committed registration
        // unrecoverable merely because the one-time code was consumed or expired.
        let registration = null;
        if (invite.reservation_id || invite.used_at) {
          const { data, error: registrationError } = await db.from("team_invite_registrations")
            .select("reservation_id,state")
            .eq("invite_id", invite.id)
            .maybeSingle();
          if (registrationError) return json({ error: "REGISTRATION_LOOKUP_FAILED" }, 500);
          registration = data;
        }
        if (!isOtpInviteResumable(invite, registration)) {
          return json({ error: "OTP_INVALID_OR_EXPIRED" }, 400);
        }

        const { data: project } = await db.from("projects").select("name,active").eq("id", invite.project_id).maybeSingle();
        if (!project?.active) return json({ error: "PROJECT_INACTIVE" }, 403);
        return json({
          mode: "otp_register",
          team: project.name,
          role: invite.role,
          resume: Boolean(registration),
        });
      }
      const profile = await resolveIdentifier(db, identifier);
      if (!profile) return json({ error: "IDENTIFIER_NOT_FOUND" }, 404);
      return json({ mode: "login", role: profile.role, name: profile.display_name });
    }

    if (req.method === "POST" && path.endsWith("/api/auth/login")) {
      const body = await readBody(req);
      const identifier = typeof body.identifier === "string" ? body.identifier : (typeof body.value === "string" ? body.value : body.email);
      const password = body.password;
      await limited(db, req, "login", typeof identifier === "string" ? identifier : "unknown");
      if (typeof password !== "string" || password.length > 128) return json({ error: "INVALID_CREDENTIALS" }, 401);
      const profile = await resolveIdentifier(db, identifier);
      if (!profile) {
        // A pinned OTP registration has no active profile yet. Reveal that state
        // only after the password proves ownership of the pinned Auth account.
        if (validEmail(identifier)) {
          let pending;
          try {
            pending = await findPendingRegistration(db, identifier.trim().toLowerCase());
          } catch {
            return json({ error: "AUTH_UNAVAILABLE" }, 503);
          }
          if (pending) {
            let auth;
            try {
              auth = await authenticatePassword(identifier.trim().toLowerCase(), password);
            } catch (error) {
              // Indisponibilidade do Auth (ex.: chave pública ausente) não é senha inválida.
              const status = Number((error as { status?: number }).status) || 401;
              return json({ error: status === 503 ? "AUTH_UNAVAILABLE" : "INVALID_CREDENTIALS" }, status === 503 ? 503 : 401);
            }
            if (auth.user.id === pending.user_id) {
              return json({ error: "REGISTRATION_PENDING" }, 403);
            }
          }
        }
        return json({ error: "INVALID_CREDENTIALS" }, 401);
      }
      try {
        return json(await loginWithPassword(db, profile.email, password));
      } catch (error) {
        const status = Number((error as { status?: number }).status) || 401;
        const code = (error as { message?: string }).message === "PROFILE_NOT_FOUND"
          ? "PROFILE_NOT_FOUND"
          : status === 403 ? "REGISTRATION_PENDING" : status === 503 ? "AUTH_UNAVAILABLE" : "INVALID_CREDENTIALS";
        return json({ error: code }, status);
      }
    }

    if (req.method === "POST" && path.endsWith("/api/auth/register-otp")) {
      const body = await readBody(req);
      const code = body.code;
      const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      const displayName = typeof body.name === "string" ? body.name.trim() : (typeof body.display_name === "string" ? body.display_name.trim() : email.split("@")[0].replace(/[._-]+/g, " "));
      const password = body.password;
      await limited(db, req, "otp", "otp");
      if (!validCode(code)) return json({ error: "OTP_INVALID_OR_EXPIRED" }, 400);
      if (!validEmail(email)) return json({ error: "INVALID_EMAIL" }, 400);
      if (!validName(displayName)) return json({ error: "INVALID_NAME" }, 400);
      if (!validPassword(password)) return json({ error: "PASSWORD_TOO_WEAK" }, 400);

      // Recover by the durable server-side registration record, not by trusting
      // an email lookup alone. The record pins one Auth user to one invite.
      let pending;
      try {
        pending = await findPendingRegistration(db, email);
      } catch {
        return json({ error: "REGISTRATION_LOOKUP_FAILED" }, 500);
      }
      if (pending) {
        const { data: authRecord, error: authRecordError } = await db.auth.admin.getUserById(pending.user_id);
        const user = authRecord?.user;
        const metadata = user?.app_metadata ?? {};
        const validPending =
          !authRecordError &&
          user?.email?.toLowerCase() === email &&
          pending.email === email &&
          ["juicy-auth-otp-v9", "juicy-auth-otp-v10"].includes(String(metadata.registration_flow)) &&
          metadata.invite_id === pending.invite_id &&
          metadata.invite_reservation_id === pending.reservation_id &&
          typeof pending.project_id === "string" &&
          typeof pending.role === "string" &&
          typeof pending.display_name === "string";
        if (!validPending) return json({ error: "REGISTRATION_PENDING" }, 503);

        let auth;
        try {
          auth = await authenticatePassword(email, password);
        } catch (error) {
          const status = Number((error as { status?: number }).status) || 401;
          return json({ error: status === 503 ? "AUTH_UNAVAILABLE" : "INVALID_CREDENTIALS" }, status);
        }
        if (auth.user.id !== user.id) return json({ error: "REGISTRATION_PENDING" }, 503);
        const { data: pendingProject, error: pendingProjectError } = await db.from("projects")
          .select("active").eq("id", pending.project_id).maybeSingle();
        if (pendingProjectError) return json({ error: "REGISTRATION_PENDING" }, 503);
        if (!pendingProject?.active) return json({ error: "PROJECT_INACTIVE" }, 403);
        const committed = await commitInvite(db, pending.invite_id, pending.reservation_id);
        if (!committed) return json({ error: "REGISTRATION_PENDING" }, 503);
        const finalUser = await activateRegistrationUser(db, user, pending);
        if (!finalUser) return json({ error: "REGISTRATION_PENDING" }, 503);
        let finalAuth;
        try {
          finalAuth = await authenticatePassword(email, password);
        } catch {
          return json({ error: "REGISTRATION_PENDING" }, 503);
        }
        if (finalAuth.user.id !== user.id) return json({ error: "REGISTRATION_PENDING" }, 503);
        const { data: profile, error: profileError } = await db.from("profiles")
          .select("display_name,role,project_id,user_code,email")
          .eq("id", user.id).eq("active", true).maybeSingle();
        if (profileError || !profile) return json({ error: "REGISTRATION_PENDING" }, 503);
        return json({
          session: finalAuth.session,
          user: { id: finalUser.id, email: profile.email, name: profile.display_name, role: profile.role, project_id: profile.project_id, user_code: profile.user_code },
        }, 200);
      }

      // Recover an Auth account that was created but never durably pinned because
      // createUser or the pin RPC returned an ambiguous network/database result.
      // The lookup is service-role-only and the account must prove its password.
      const { data: orphanRows, error: orphanLookupError } = await db.rpc(
        "find_otp_registration_by_email",
        { p_email: email },
      );
      if (orphanLookupError) return json({ error: "REGISTRATION_LOOKUP_FAILED" }, 500);
      const orphan = Array.isArray(orphanRows) ? orphanRows[0] : orphanRows;
      if (orphan) {
        const { data: authRecord, error: authRecordError } = await db.auth.admin.getUserById(orphan.user_id);
        const user = authRecord?.user;
        const metadata = user?.app_metadata ?? {};
        const validOrphan =
          !authRecordError &&
          user?.email?.toLowerCase() === email &&
          metadata.registration_flow === "juicy-auth-otp-v10" &&
          metadata.invite_id === orphan.invite_id &&
          metadata.invite_reservation_id === orphan.reservation_id;
        if (!validOrphan) return json({ error: "REGISTRATION_PENDING" }, 503);

        let auth;
        try {
          auth = await authenticatePassword(email, password);
        } catch (error) {
          const status = Number((error as { status?: number }).status) || 401;
          return json({ error: status === 503 ? "AUTH_UNAVAILABLE" : "INVALID_CREDENTIALS" }, status);
        }

        const { data: invite, error: inviteError } = await db.from("team_invites")
          .select("project_id,role,reservation_id,used_at,consumed_by,expires_at")
          .eq("id", orphan.invite_id).maybeSingle();
        if (inviteError || !invite) return json({ error: "REGISTRATION_PENDING" }, 503);
        const { data: orphanProject, error: orphanProjectError } = await db.from("projects")
          .select("active").eq("id", invite.project_id).maybeSingle();
        if (orphanProjectError) return json({ error: "REGISTRATION_PENDING" }, 503);
        if (!orphanProject?.active) return json({ error: "PROJECT_INACTIVE" }, 403);
        const orphanName = typeof user.user_metadata?.display_name === "string"
          ? user.user_metadata.display_name.trim()
          : displayName;
        if (!validName(orphanName)) return json({ error: "REGISTRATION_PENDING" }, 503);

        const { data: pinned, error: pinError } = await db.rpc("pin_team_invite_registration", {
          p_invite_id: orphan.invite_id,
          p_reservation_id: orphan.reservation_id,
          p_user_id: user.id,
          p_email: email,
          p_project_id: invite.project_id,
          p_role: invite.role,
          p_display_name: orphanName,
        });
        // Mesmo com erro na RPC, a fixação pode ter sido concluída antes da falha:
        // sempre confere o registro gravado antes de decidir (nunca libera sessão sem confirmar).
        let pinConfirmed = !pinError && pinned === true;
        if (!pinConfirmed) {
          const { data: pinRecord, error: pinReadError } = await db.from("team_invite_registrations")
            .select("reservation_id,user_id,email")
            .eq("invite_id", orphan.invite_id).maybeSingle();
          if (pinReadError) return json({ error: "REGISTRATION_PENDING" }, 503);
          pinConfirmed = Boolean(pinRecord &&
            pinRecord.reservation_id === orphan.reservation_id &&
            pinRecord.user_id === user.id &&
            pinRecord.email === email);
          if (!pinConfirmed) {
            const reservationStillOurs = invite.reservation_id === orphan.reservation_id &&
              invite.used_at === null && new Date(invite.expires_at).getTime() > Date.now();
            const alreadyConsumedByUs = invite.used_at !== null &&
              invite.consumed_by === orphan.reservation_id;
            if (reservationStillOurs || alreadyConsumedByUs) {
              return json({ error: "REGISTRATION_PENDING" }, 503);
            }
            // The definitive false result plus a successful empty pin read proves
            // this account never acquired the invite. It has no profile or claims.
            const { data: mayDelete, error: cleanupGateError } = await db.rpc("may_delete_unpinned_otp_user", {
              p_invite_id: orphan.invite_id,
              p_reservation_id: orphan.reservation_id,
              p_user_id: user.id,
            });
            if (cleanupGateError || mayDelete !== true) return json({ error: "REGISTRATION_PENDING" }, 503);
            const { error: deleteError } = await db.auth.admin.deleteUser(user.id);
            if (deleteError) return json({ error: "REGISTRATION_PENDING" }, 503);
            return json({ error: "OTP_INVALID_OR_EXPIRED" }, 400);
          }
        }

        if (auth.user.id !== user.id) return json({ error: "REGISTRATION_PENDING" }, 503);
        const committed = await commitInvite(db, orphan.invite_id, orphan.reservation_id);
        if (!committed) return json({ error: "REGISTRATION_PENDING" }, 503);
        const finalUser = await activateRegistrationUser(db, user, {
          project_id: invite.project_id,
          role: invite.role,
          display_name: orphanName,
        });
        if (!finalUser) return json({ error: "REGISTRATION_PENDING" }, 503);
        const { data: profile, error: profileError } = await db.from("profiles")
          .select("display_name,role,project_id,user_code,email")
          .eq("id", user.id).eq("active", true).maybeSingle();
        if (profileError || !profile) return json({ error: "REGISTRATION_PENDING" }, 503);
        let finalAuth;
        try {
          finalAuth = await authenticatePassword(email, password);
        } catch {
          return json({ error: "REGISTRATION_PENDING" }, 503);
        }
        if (finalAuth.user.id !== user.id) return json({ error: "REGISTRATION_PENDING" }, 503);
        return json({
          session: finalAuth.session,
          user: { id: finalUser.id, email: profile.email, name: profile.display_name, role: profile.role, project_id: profile.project_id, user_code: profile.user_code },
        }, 200);
      }

      const { data: existing, error: existingError } = await db.from("profiles")
        .select("id,project_id,role,display_name,user_code,email,active")
        .eq("email", email).maybeSingle();
      if (existingError) return json({ error: "EMAIL_CHECK_FAILED" }, 500);
      if (existing) {
        const { data: authRecord, error: authRecordError } = await db.auth.admin.getUserById(existing.id);
        const user = authRecord?.user;
        const metadata = user?.app_metadata ?? {};
        const legacyPending =
          !authRecordError &&
          user?.email?.toLowerCase() === email &&
          metadata.registration_flow === "juicy-auth-otp-v9" &&
          typeof metadata.invite_id === "string" &&
          typeof metadata.invite_reservation_id === "string" &&
          metadata.project_id === existing.project_id &&
          metadata.role === existing.role;
        if (!legacyPending) return json({ error: "EMAIL_ALREADY_REGISTERED" }, 409);

        let auth;
        try {
          auth = await authenticatePassword(email, password);
        } catch (error) {
          const status = Number((error as { status?: number }).status) || 401;
          return json({ error: status === 503 ? "AUTH_UNAVAILABLE" : "INVALID_CREDENTIALS" }, status);
        }
        if (auth.user.id !== user.id) return json({ error: "REGISTRATION_PENDING" }, 503);
        const { data: legacyProject, error: legacyProjectError } = await db.from("projects")
          .select("active").eq("id", existing.project_id).maybeSingle();
        if (legacyProjectError) return json({ error: "REGISTRATION_PENDING" }, 503);
        if (!legacyProject?.active) return json({ error: "PROJECT_INACTIVE" }, 403);
        const { data: pinned, error: pinError } = await db.rpc("pin_team_invite_registration", {
          p_invite_id: metadata.invite_id,
          p_reservation_id: metadata.invite_reservation_id,
          p_user_id: user.id,
          p_email: email,
          p_project_id: metadata.project_id,
          p_role: metadata.role,
          p_display_name: typeof user.user_metadata?.display_name === "string" ? user.user_metadata.display_name : displayName,
        });
        if (pinError || pinned !== true) {
          const { data: pinRecord, error: pinReadError } = await db.from("team_invite_registrations")
            .select("reservation_id,user_id,email").eq("invite_id", metadata.invite_id).maybeSingle();
          if (pinReadError || pinRecord?.reservation_id !== metadata.invite_reservation_id ||
              pinRecord?.user_id !== user.id || pinRecord?.email !== email) {
            return json({ error: "REGISTRATION_PENDING" }, 503);
          }
        }
        const committed = await commitInvite(db, metadata.invite_id, metadata.invite_reservation_id);
        if (!committed) return json({ error: "REGISTRATION_PENDING" }, 503);
        const finalUser = await activateRegistrationUser(db, user, {
          project_id: existing.project_id, role: existing.role,
          display_name: typeof user.user_metadata?.display_name === "string" ? user.user_metadata.display_name : existing.display_name,
        });
        if (!finalUser) return json({ error: "REGISTRATION_PENDING" }, 503);
        let finalAuth;
        try {
          finalAuth = await authenticatePassword(email, password);
        } catch {
          return json({ error: "REGISTRATION_PENDING" }, 503);
        }
        if (finalAuth.user.id !== user.id) return json({ error: "REGISTRATION_PENDING" }, 503);
        return json({
          session: finalAuth.session,
          user: { id: finalUser.id, email: existing.email, name: existing.display_name, role: existing.role, project_id: existing.project_id, user_code: existing.user_code },
        }, 200);
      }

      // Cada tentativa recebe um identificador próprio. A reserva é atômica no Postgres.
      const reservationId = crypto.randomUUID();
      const { data: reserved, error: reserveError } = await db.rpc("reserve_team_invite", {
        p_code_hash: await sha256(code),
        p_reservation_id: reservationId,
      });
      const invite = Array.isArray(reserved) ? reserved[0] : reserved;
      if (reserveError || !invite) return json({ error: "OTP_INVALID_OR_EXPIRED" }, 400);

      const { data: project, error: projectError } = await db.from("projects")
        .select("id,active").eq("id", invite.project_id).maybeSingle();
      if (projectError) {
        await releaseInvite(db, invite.invite_id, reservationId);
        return json({ error: "PROJECT_CHECK_FAILED" }, 500);
      }
      if (!project?.active) {
        await releaseInvite(db, invite.invite_id, reservationId);
        return json({ error: "PROJECT_INACTIVE" }, 403);
      }

      const { data: created, error: createError } = await db.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        app_metadata: {
          // Team claims are deliberately absent until the invitation is committed.
          registration_flow: "juicy-auth-otp-v10",
          invite_id: invite.invite_id,
          invite_reservation_id: reservationId,
        },
        user_metadata: { display_name: displayName },
      });
      if (createError || !created.user) {
        if (createError?.message?.toLowerCase().includes("already")) {
          // A prior Auth creation may have succeeded despite an ambiguous response.
          // Keep the lease to expire naturally; do not release a possibly related invite.
          return json({ error: "EMAIL_ALREADY_REGISTERED" }, 409);
        }
        return json({ error: "ACCOUNT_CREATION_FAILED" }, 409);
      }

      // Pin the invite to this Auth user before creating a profile. The database
      // refuses a second reservation once this durable registration exists.
      const { data: pinned, error: pinError } = await db.rpc("pin_team_invite_registration", {
        p_invite_id: invite.invite_id,
        p_reservation_id: reservationId,
        p_user_id: created.user.id,
        p_email: email,
        p_project_id: invite.project_id,
        p_role: invite.role,
        p_display_name: displayName,
      });
      let pinConfirmed = !pinError && pinned === true;
      if (!pinConfirmed) {
        // Reconcile an ambiguous RPC response before any cleanup. Deleting an Auth
        // user after a successful pin would strand the invitation permanently.
        const { data: pinRecord, error: pinReadError } = await db.from("team_invite_registrations")
          .select("reservation_id,user_id,email")
          .eq("invite_id", invite.invite_id).maybeSingle();
        if (!pinReadError && pinRecord?.reservation_id === reservationId &&
            pinRecord?.user_id === created.user.id && pinRecord?.email === email) {
          pinConfirmed = true;
        } else if (pinReadError || pinError) {
          // A failed RPC response is ambiguous even when an immediate read sees
          // no row: the original transaction may still be committing.
          console.error("INVITE_PIN_RECONCILIATION_PENDING", created.user.id);
          return json({ error: "REGISTRATION_PENDING" }, 503);
        }
      }
      if (!pinConfirmed) {
        // Only an explicit false plus a successful read can prove no pin exists.
        // This account has no profile or session yet, so cleanup is then safe.
        const { data: mayDelete, error: cleanupGateError } = await db.rpc("may_delete_unpinned_otp_user", {
          p_invite_id: invite.invite_id,
          p_reservation_id: reservationId,
          p_user_id: created.user.id,
        });
        if (cleanupGateError || mayDelete !== true) return json({ error: "REGISTRATION_PENDING" }, 503);
        const { error: deleteError } = await db.auth.admin.deleteUser(created.user.id);
        if (deleteError) return json({ error: "REGISTRATION_PENDING" }, 503);
        const released = await releaseInvite(db, invite.invite_id, reservationId);
        if (!released) return json({ error: "REGISTRATION_PENDING" }, 503);
        return json({ error: "OTP_RESERVATION_LOST" }, 409);
      }

      let auth;
      try {
        auth = await authenticatePassword(email, password);
      } catch (error) {
        const status = Number((error as { status?: number }).status) || 401;
        return json({ error: status === 503 ? "AUTH_UNAVAILABLE" : "INVALID_CREDENTIALS" }, status);
      }

      if (auth.user.id !== created.user.id) return json({ error: "REGISTRATION_PENDING" }, 503);
      const committed = await commitInvite(db, invite.invite_id, reservationId);
      if (!committed) return json({ error: "REGISTRATION_PENDING" }, 503);
      const finalUser = await activateRegistrationUser(db, created.user, {
        project_id: invite.project_id, role: invite.role, display_name: displayName,
      });
      if (!finalUser) return json({ error: "REGISTRATION_PENDING" }, 503);
      let finalAuth;
      try {
        finalAuth = await authenticatePassword(email, password);
      } catch {
        return json({ error: "REGISTRATION_PENDING" }, 503);
      }
      if (finalAuth.user.id !== created.user.id) return json({ error: "REGISTRATION_PENDING" }, 503);
      const { data: profile, error: profileError } = await db.from("profiles")
        .select("display_name,role,project_id,user_code,email")
        .eq("id", created.user.id).eq("active", true).maybeSingle();
      if (profileError || !profile) return json({ error: "REGISTRATION_PENDING" }, 503);

      return json({
        session: finalAuth.session,
        user: { id: finalUser.id, email: profile.email, name: profile.display_name, role: profile.role, project_id: profile.project_id, user_code: profile.user_code },
      }, 201);
    }

    if (req.method === "POST" && path.endsWith("/api/invites/generate")) {
      const { profile } = await getProfile(db, bearer(req));
      if (!["developer", "administrador", "parceiro"].includes(profile.role)) return json({ error: "FORBIDDEN" }, 403);
      await limited(db, req, "invite", profile.id);
      const body = await readBody(req);
      const requestedRole = body.role;
      const inviteRole = requestedRole === "developer" ? "developer" : requestedRole === "parceiro" ? "parceiro" : "membro";
      if (inviteRole === "developer" && !["developer", "administrador"].includes(profile.role)) return json({ error: "FORBIDDEN" }, 403);
      if (profile.role === "parceiro" && inviteRole !== "membro") return json({ error: "FORBIDDEN" }, 403);
      const otp = randomOtp();
      const { data: project } = await db.from("projects").select("name,active").eq("id", profile.project_id).maybeSingle();
      if (!project?.active) return json({ error: "PROJECT_INACTIVE" }, 403);
      const { error } = await db.from("team_invites").insert({
        project_id: profile.project_id,
        role: inviteRole,
        code_hash: await sha256(otp),
        created_by: profile.id,
      });
      if (error) return json({ error: "INVITE_CREATE_FAILED" }, 500);
      return json({ code: otp, role: inviteRole, team: project.name, expires_in: INVITE_TTL_SECONDS }, 201);
    }

    if (req.method === "GET" && path.endsWith("/api/auth/me")) {
      const { profile, user } = await getProfile(db, bearer(req));
      return json({ user: { id: user.id, email: profile.email, name: profile.display_name, role: profile.role, project_id: profile.project_id, user_code: profile.user_code } });
    }

    if (req.method === "POST" && path.endsWith("/api/auth/refresh")) {
      const body = await readBody(req);
      if (typeof body.refreshToken !== "string") return json({ error: "INVALID_REFRESH_TOKEN" }, 400);
      const authDb = authClient();
      const { data, error } = await authDb.auth.refreshSession({ refresh_token: body.refreshToken });
      if (error || !data.session || !data.user) return json({ error: "INVALID_REFRESH_TOKEN" }, 401);
      if (!await inviteIsCommitted(db, data.user.app_metadata ?? {}, data.user.id)) {
        return json({ error: "REGISTRATION_PENDING" }, 403);
      }
      const { data: profile, error: profileError } = await db.from("profiles")
        .select("id").eq("id", data.user.id).eq("active", true).maybeSingle();
      if (profileError || !profile) return json({ error: "PROFILE_NOT_FOUND" }, 403);
      return json({ session: data.session });
    }

    return json({ error: "NOT_FOUND" }, 404);
  } catch (error) {
    const status = Number((error as { status?: number }).status) || 500;
    const message = status >= 500 ? "INTERNAL_ERROR" : (error as Error).message;
    const res = json({ error: message }, status);
    if (status === 429) res.headers.set("Retry-After", "60");
    return res;
  }
});
