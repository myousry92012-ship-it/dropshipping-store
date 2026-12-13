import { createClient } from "@supabase/supabase-js";

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error("Missing server environment variable: " + name);
  return value;
}

export function getPublicConfig() {
  return {
    url: required("SUPABASE_URL"),
    anonKey: required("SUPABASE_ANON_KEY")
  };
}

export function getAuthClient() {
  const { url, anonKey } = getPublicConfig();
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
  });
}

export function getServiceClient() {
  // Prefer the current Supabase secret API key (sb_secret_...). The legacy
  // service_role JWT remains accepted for existing projects during migration.
  const secretKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secretKey) {
    const error = new Error("Missing server environment variable: SUPABASE_SECRET_KEY");
    error.status = 503;
    throw error;
  }
  return createClient(required("SUPABASE_URL"), secretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
  });
}

export async function requireUser(req) {
  const authorization = req.headers?.authorization || "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    const error = new Error("Sign in is required.");
    error.status = 401;
    throw error;
  }
  const auth = getAuthClient();
  const { data, error } = await auth.auth.getUser(match[1]);
  if (error || !data?.user) {
    const invalid = new Error("Your session is invalid or expired. Please sign in again.");
    invalid.status = 401;
    throw invalid;
  }
  return data.user;
}

export async function requireAdmin(req) {
  const user = await requireUser(req);
  const service = getServiceClient();
  const { data, error } = await service
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (error) throw new Error("Could not verify admin role.");
  if (data?.role !== "owner_admin") {
    const denied = new Error("Parent/owner admin access is required.");
    denied.status = 403;
    throw denied;
  }
  return { user, service };
}
