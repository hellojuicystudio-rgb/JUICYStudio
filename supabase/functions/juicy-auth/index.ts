import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ??
  JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}").default;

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
  const length = Number(req.headers.get("content-length") ?? 0);
  if (length > 16384) throw Object.assign(new Error("PAYLOAD_TOO_LARGE"), { status: 413 });
  try {
    const value = await req.json();
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error();
    return value as Record<string, unknown>;
  } catch {
    throw Object.assign(new Error("INVALID_JSON"), { status: 400 });
  }
}
function bearer(req: Request) {
  const header = req.headers.get("authorization") ?? "";
  if (!header.startsWith("Bearer ")) throw Object.assign(new Error("UNAUTHORIZED"), { status: 401 });
  return header.slice(7);
}
async function inviteIsCommitted(db: ReturnType<typeof client>, metadata: Record<string, unknown>): Promise<boolean> {
  if (metadata.registration_flow !== "juicy-auth-otp-v9" ||
      typeof metadata.invite_id !== "string" ||
      typeof metadata.invite_reservation_id !== "string") return true;
  const { data: invite, error } = await db.from("team_invites")
    .select("used_at,consumed_by").eq("id", metadata.invite_id).maybeSingle();
  return !error && Boolean(invite?.used_at && invite.consumed_by === metadata.invite_reservation_id);
}

async function getProfile(db: ReturnType<typeof client>, token: string) {
  const { data: authData, error: authError } = await db.auth.getUser(token);
  if (authError || !authData.user) throw Object.assign(new Error("UNAUTHORIZED"), { status: 401 });
  if (!await inviteIsCommitted(db, authData.user.app_metadata ?? {})) {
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

async function loginWithPassword(db: ReturnType<typeof client>, email: string, password: string, allowPendingRegistration = false) {
  // Keep password proof isolated from the service-role client used for invite RPCs.
  const authDb = client();
  const { data, error } = await authDb.auth.signInWithPassword({ email, password });
  if (error || !data.session || !data.user) throw Object.assign(new Error("INVALID_CREDENTIALS"), { status: 401 });
  const committed = await inviteIsCommitted(db, data.user.app_metadata ?? {});
  if (!committed && !allowPendingRegistration) {
    throw Object.assign(new Error("REGISTRATION_PENDING"), { status: 403 });
  }
  const { data: profile, error: profileError } = await db.from("profiles")
    .select("display_name,role,project_id,user_code,email")
    .eq("id", data.user.id).eq("active", true).maybeSingle();
  if (profileError || !profile) throw Object.assign(new Error("PROFILE_NOT_FOUND"), { status: 403 });
  return {
    session: data.session,
    user: { id: data.user.id, email: profile.email, name: profile.display_name, role: profile.role, project_id: profile.project_id, user_code: profile.user_code },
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

  const { data: invite, error: readError } = await db.from("team_invites")
    .select("used_at,consumed_by,reservation_id")
    .eq("id", inviteId)
    .maybeSingle();

  return !readError && Boolean(
    invite?.used_at && invite.consumed_by === reservationId
  );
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
          .select("project_id,role").eq("code_hash", codeHash).is("used_at", null)
          .gt("expires_at", new Date().toISOString()).maybeSingle();
        if (error || !invite) return json({ error: "OTP_INVALID_OR_EXPIRED" }, 400);
        const { data: project } = await db.from("projects").select("name,active").eq("id", invite.project_id).maybeSingle();
        if (!project?.active) return json({ error: "PROJECT_INACTIVE" }, 403);
        return json({ mode: "otp_register", team: project.name, role: invite.role });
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
      if (!profile) return json({ error: "INVALID_CREDENTIALS" }, 401);
      try {
        return json(await loginWithPassword(db, profile.email, password));
      } catch (error) {
        const status = Number((error as { status?: number }).status) || 401;
        return json({ error: status === 403 ? "REGISTRATION_PENDING" : "INVALID_CREDENTIALS" }, status);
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

      // Se uma tentativa anterior chegou a criar usuário/perfil, reconcilia o commit
      // usando metadados de servidor gravados na criação. Nunca trata um usuário comum
      // como cadastro pendente nem permite que o cliente forneça esses identificadores.
      const { data: existing, error: existingError } = await db.from("profiles")
        .select("id,project_id,role").eq("email", email).maybeSingle();
      if (existingError) return json({ error: "EMAIL_CHECK_FAILED" }, 500);
      if (existing) {
        const { data: authRecord, error: authRecordError } = await db.auth.admin.getUserById(existing.id);
        const metadata = authRecord?.user?.app_metadata ?? {};
        const isPendingRegistration =
          !authRecordError &&
          authRecord?.user?.email?.toLowerCase() === email &&
          metadata.registration_flow === "juicy-auth-otp-v9" &&
          typeof metadata.invite_id === "string" &&
          typeof metadata.invite_reservation_id === "string" &&
          metadata.project_id === existing.project_id &&
          metadata.role === existing.role;

        if (!isPendingRegistration) return json({ error: "EMAIL_ALREADY_REGISTERED" }, 409);

        // Prove account ownership before mutating the invitation. Password auth
        // runs on an isolated client, leaving the service-role client privileged.
        let pendingSession: Awaited<ReturnType<typeof loginWithPassword>>;
        try {
          pendingSession = await loginWithPassword(db, email, password, true);
        } catch {
          return json({ error: "INVALID_CREDENTIALS" }, 401);
        }
        const recovered = await commitInvite(db, metadata.invite_id, metadata.invite_reservation_id);
        if (!recovered) return json({ error: "REGISTRATION_PENDING" }, 503);
        return json(pendingSession, 200);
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
          project_id: invite.project_id,
          role: invite.role,
          registration_flow: "juicy-auth-otp-v9",
          invite_id: invite.invite_id,
          invite_reservation_id: reservationId,
        },
        user_metadata: { display_name: displayName },
      });
      if (createError || !created.user) {
        // Só libera em erro determinístico de duplicidade. Falhas ambíguas mantêm
        // a reserva até o lease expirar, evitando duas contas para o mesmo convite.
        if (createError?.message?.toLowerCase().includes("already")) {
          await releaseInvite(db, invite.invite_id, reservationId);
          return json({ error: "EMAIL_ALREADY_REGISTERED" }, 409);
        }
        return json({ error: "ACCOUNT_CREATION_FAILED" }, 409);
      }

      const { error: profileError } = await db.rpc("create_profile_for_user", {
        p_user_id: created.user.id,
        p_project_id: invite.project_id,
        p_display_name: displayName,
        p_email: email,
        p_role: invite.role,
      });
      if (profileError) {
        // The profile RPC may have committed even if its response failed. Do not
        // delete the Auth account or release its invite during an ambiguous result.
        console.error("PROFILE_CREATION_PENDING", created.user.id);
        return json({ error: "REGISTRATION_PENDING" }, 503);
      }

      // Verify the password on an isolated client, but never expose the session
      // until the invitation commit has been confirmed.
      let loginResult: Awaited<ReturnType<typeof loginWithPassword>>;
      try {
        loginResult = await loginWithPassword(db, email, password, true);
      } catch {
        return json({ error: "INVALID_CREDENTIALS" }, 401);
      }

      // Consome o convite apenas depois de usuário, perfil e sessão estarem prontos.
      // Se a resposta do Postgres for ambígua, preserva a conta e a reserva para
      // reconciliação segura numa nova tentativa com o mesmo e-mail/OTP.
      const committed = await commitInvite(db, invite.invite_id, reservationId);
      if (!committed) return json({ error: "REGISTRATION_PENDING" }, 503);

      return json(loginResult, 201);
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
      const { data, error } = await db.auth.refreshSession({ refresh_token: body.refreshToken });
      if (error || !data.session) return json({ error: "INVALID_REFRESH_TOKEN" }, 401);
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
