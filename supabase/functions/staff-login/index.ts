import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface StaffLoginRequest {
  username: string;
  password: string;
}

// Simple in-memory rate limiter
const loginAttempts = new Map<string, { count: number; firstAttempt: number }>();
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_ATTEMPTS = 5;

function isRateLimited(identifier: string): boolean {
  const now = Date.now();
  const record = loginAttempts.get(identifier);
  
  if (!record) {
    loginAttempts.set(identifier, { count: 1, firstAttempt: now });
    return false;
  }
  
  // Reset if window expired
  if (now - record.firstAttempt > RATE_LIMIT_WINDOW_MS) {
    loginAttempts.set(identifier, { count: 1, firstAttempt: now });
    return false;
  }
  
  // Check if over limit
  if (record.count >= MAX_ATTEMPTS) {
    return true;
  }
  
  // Increment count
  record.count++;
  return false;
}

function resetRateLimit(identifier: string): void {
  loginAttempts.delete(identifier);
}

// Clean up old entries periodically
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of loginAttempts.entries()) {
    if (now - value.firstAttempt > RATE_LIMIT_WINDOW_MS) {
      loginAttempts.delete(key);
    }
  }
}, 60000); // Clean every minute

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Parse request body
    const body: StaffLoginRequest = await req.json();
    const { username, password } = body;

    // Validate input
    if (!username || !password) {
      return new Response(
        JSON.stringify({ error: "Username e senha são obrigatórios" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Normalize username to lowercase
    const normalizedUsername = username.toLowerCase().trim();

    // SECURITY: Rate limiting check
    const clientIP = req.headers.get("x-forwarded-for")?.split(",")[0] || "unknown";
    const rateLimitKey = `${clientIP}:${normalizedUsername}`;
    
    if (isRateLimited(rateLimitKey)) {
      console.warn(`Rate limit exceeded for: ${rateLimitKey}`);
      return new Response(
        JSON.stringify({ error: "Demasiadas tentativas. Tente novamente em 15 minutos." }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate username format
    const usernameRegex = /^[a-z0-9._-]{3,30}$/;
    if (!usernameRegex.test(normalizedUsername)) {
      return new Response(
        JSON.stringify({ error: "Username inválido. Use apenas letras minúsculas, números, pontos, hífens e underscores (3-30 caracteres)" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create admin client to look up email by username
    const adminClient = createClient(supabaseUrl, supabaseServiceKey);

    // Look up the email associated with this username
    const { data: profile, error: profileError } = await adminClient
      .from("profiles")
      .select("email, account_type")
      .eq("username", normalizedUsername)
      .maybeSingle();

    if (profileError) {
      console.error("Error looking up username:", profileError);
      return new Response(
        JSON.stringify({ error: "Erro ao verificar credenciais" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!profile) {
      // Don't reveal if username exists or not
      return new Response(
        JSON.stringify({ error: "Credenciais inválidas" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Verify this is a staff account
    if (profile.account_type !== "staff") {
      return new Response(
        JSON.stringify({ error: "Esta conta não é de funcionário. Use o login por email." }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create anon client for sign in
    const anonClient = createClient(supabaseUrl, supabaseAnonKey);

    // Attempt to sign in with the email and provided password
    const { data: authData, error: authError } = await anonClient.auth.signInWithPassword({
      email: profile.email,
      password: password,
    });

    if (authError) {
      // Audit log: failed login attempt (no PII)
      await adminClient.from("audit_logs").insert({
        user_id: null,
        action: "staff_login_failed",
        table_name: "auth.users",
        record_id: null,
        new_data: { login_type: "staff", ip: clientIP },
      });

      console.warn("Staff login failed for ip:", clientIP);
      return new Response(
        JSON.stringify({ error: "Credenciais inválidas" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!authData.session) {
      return new Response(
        JSON.stringify({ error: "Erro ao criar sessão" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Reset rate limit on successful login
    resetRateLimit(rateLimitKey);

    // Audit log: successful staff login
    await adminClient.from("audit_logs").insert({
      user_id: authData.user.id,
      action: "staff_login_success",
      table_name: "auth.users",
      record_id: authData.user.id,
      new_data: { login_type: "staff", ip: clientIP },
    });
    
    console.log(`Staff login successful for user_id: ${authData.user.id}`);

    // Return the session
    return new Response(
      JSON.stringify({
        success: true,
        session: authData.session,
        user: authData.user,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Unexpected error:", error);
    return new Response(
      JSON.stringify({ error: "Erro interno do servidor" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
