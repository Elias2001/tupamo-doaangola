import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface CreateUserRequest {
  // For donor accounts (email-based)
  email?: string;
  // For staff accounts (username-based)
  username?: string;
  password: string;
  full_name: string;
  phone?: string;
  // System-level roles: only admin and donor
  roles?: ("admin" | "donor")[];
  // Organization association
  organization_id?: string;
  organization_role?: "admin" | "manager" | "technician";
  // Account type: donor (email login) or staff (username login)
  account_type?: "donor" | "staff";
  // Donor-specific fields
  create_donor?: boolean;
  blood_type?: string;
  date_of_birth?: string;
  gender?: string;
  city?: string;
  address?: string;
  weight_kg?: number;
  has_chronic_conditions?: boolean;
  chronic_conditions_notes?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  terms_accepted?: boolean;
  notification_consent?: boolean;
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Validate authorization header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Não autorizado" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create user client to validate the caller
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    // Validate the caller
    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await userClient.auth.getClaims(token);
    
    if (claimsError || !claimsData?.claims) {
      return new Response(
        JSON.stringify({ error: "Sessão inválida" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const callerId = claimsData.claims.sub;

    // Create admin client for privileged operations
    const adminClient = createClient(supabaseUrl, supabaseServiceKey);

    // Check if caller is admin or manager
    const { data: callerRoles, error: rolesError } = await adminClient
      .from("user_roles")
      .select("role")
      .eq("user_id", callerId);

    if (rolesError) {
      console.error("Error fetching caller roles:", rolesError);
      return new Response(
        JSON.stringify({ error: "Erro ao verificar permissões" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const isAdmin = callerRoles?.some((r) => r.role === "admin");

    // Check if caller has org admin/manager permissions AND get their org ID
    let callerOrgRole = null;
    let callerOrgId = null;
    if (!isAdmin) {
      const { data: callerOrg } = await adminClient
        .from("organization_members")
        .select("role, organization_id")
        .eq("user_id", callerId)
        .maybeSingle();
      
      callerOrgRole = callerOrg?.role;
      callerOrgId = callerOrg?.organization_id;
    }

    const canCreateUsers = isAdmin || callerOrgRole === "admin" || callerOrgRole === "manager";

    if (!canCreateUsers) {
      return new Response(
        JSON.stringify({ error: "Apenas administradores e gestores podem criar utilizadores" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Parse request body
    const body: CreateUserRequest = await req.json();
    const {
      email: providedEmail,
      username,
      password,
      full_name,
      phone,
      roles = ["donor"],
      organization_id,
      organization_role = "technician",
      account_type = "donor",
      create_donor = false,
      blood_type,
      date_of_birth,
      gender,
      city,
      address,
      weight_kg,
      has_chronic_conditions,
      chronic_conditions_notes,
      emergency_contact_name,
      emergency_contact_phone,
      terms_accepted,
      notification_consent,
    } = body;

    // Determine email based on account type
    let email: string;
    
    if (account_type === "staff") {
      // Staff accounts use username and generate internal email
      if (!username) {
        return new Response(
          JSON.stringify({ error: "Username é obrigatório para contas de funcionário" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
      // Validate username format
      const normalizedUsername = username.toLowerCase().trim();
      const usernameRegex = /^[a-z0-9._-]{3,30}$/;
      if (!usernameRegex.test(normalizedUsername)) {
        return new Response(
          JSON.stringify({ error: "Username inválido. Use apenas letras minúsculas, números, pontos, hífens e underscores (3-30 caracteres)" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
      // Check if username already exists
      const { data: existingUser } = await adminClient
        .from("profiles")
        .select("id")
        .eq("username", normalizedUsername)
        .maybeSingle();
      
      if (existingUser) {
        return new Response(
          JSON.stringify({ error: "Este username já está em uso" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
      // Generate internal email for Supabase Auth
      email = `${normalizedUsername}@doaangola.internal`;
    } else {
      // Donor accounts use provided email
      if (!providedEmail) {
        return new Response(
          JSON.stringify({ error: "Email é obrigatório para contas de doador" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      email = providedEmail;
    }

    // Validate required fields
    if (!password || !full_name) {
      return new Response(
        JSON.stringify({ error: "Senha e nome são obrigatórios" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Only system admins can assign admin role
    if (roles.includes("admin") && !isAdmin) {
      return new Response(
        JSON.stringify({ error: "Apenas administradores podem atribuir a role de admin" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // SECURITY: Org admins/managers can only create users in their own organization
    if (!isAdmin && organization_id && callerOrgId && organization_id !== callerOrgId) {
      return new Response(
        JSON.stringify({ error: "Não pode criar utilizadores noutra organização" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // SECURITY: Org managers cannot create org admins
    if (!isAdmin && callerOrgRole === "manager" && organization_role === "admin") {
      return new Response(
        JSON.stringify({ error: "Gestores não podem criar administradores de organização" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate organization_role values
    const validOrgRoles = ["admin", "manager", "technician"];
    if (organization_id && organization_role && !validOrgRoles.includes(organization_role)) {
      return new Response(
        JSON.stringify({ error: "Função de organização inválida" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create the user using admin API (doesn't affect caller's session)
    const { data: newUser, error: createError } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name },
    });

    if (createError) {
      console.error("Error creating user:", createError);
      
      // Handle specific errors - check both code and message for compatibility
      const isEmailExists = (createError as any).code === "email_exists" || 
                            createError.message?.includes("already registered");
      
      if (isEmailExists) {
        // For staff accounts, the issue is the username (generates internal email)
        const errorMessage = account_type === "staff" 
          ? "Este username já está em uso. Escolha outro username."
          : "Este email já está registado";
        return new Response(
          JSON.stringify({ error: errorMessage }),
          { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
      return new Response(
        JSON.stringify({ error: "Erro ao criar utilizador: " + createError.message }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const userId = newUser.user.id;

    // Create profile directly (don't rely on trigger)
    // Set profile role based on priority: admin > donor
    const profileRole = roles.includes("admin") ? "admin" : "donor";
    const normalizedUsername = account_type === "staff" && username ? username.toLowerCase().trim() : null;
    
    const { error: profileError } = await adminClient
      .from("profiles")
      .upsert({
        id: userId,
        email,
        full_name,
        phone: phone || null,
        role: profileRole,
        username: normalizedUsername,
        account_type: account_type,
      }, { onConflict: "id" });

    if (profileError) {
      console.error("Error creating profile:", profileError);
      // Clean up the created user
      await adminClient.auth.admin.deleteUser(userId);
      return new Response(
        JSON.stringify({ error: "Erro ao criar perfil: " + profileError.message }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Add system-level roles (only admin and donor)
    for (const role of roles) {
      // Skip if role is not a valid system role
      if (role !== "admin" && role !== "donor") continue;
      
      const { error: roleError } = await adminClient
        .from("user_roles")
        .upsert(
          { user_id: userId, role },
          { onConflict: "user_id,role" }
        );

      if (roleError) {
        console.error(`Error adding role ${role}:`, roleError);
      }
    }

    // Create donor record if requested
    let donorId: string | null = null;
    if (create_donor && blood_type && date_of_birth && gender && city) {
      const { data: donorData, error: donorError } = await adminClient
        .from("donors")
        .insert({
          user_id: userId,
          blood_type,
          date_of_birth,
          gender,
          city,
          address: address || null,
          weight_kg: weight_kg || null,
          has_chronic_conditions: has_chronic_conditions || false,
          chronic_conditions_notes: chronic_conditions_notes || null,
          emergency_contact_name: emergency_contact_name || null,
          emergency_contact_phone: emergency_contact_phone || null,
          terms_accepted_at: terms_accepted ? new Date().toISOString() : null,
          notification_consent: notification_consent !== false,
        })
        .select("id")
        .single();

      if (donorError) {
        console.error("Error creating donor:", donorError);
      } else {
        donorId = donorData?.id || null;
      }
    }

    // Associate with organization if provided
    if (organization_id) {
      const { error: orgError } = await adminClient
        .from("organization_members")
        .insert({
          user_id: userId,
          organization_id,
          role: organization_role,
        });

      if (orgError) {
        console.error("Error associating organization:", orgError);
      }
    }

    // Audit log: user creation
    await adminClient.from("audit_logs").insert({
      user_id: callerId,
      action: "user_created",
      table_name: "profiles",
      record_id: userId,
      new_data: {
        account_type,
        roles,
        organization_id: organization_id || null,
        organization_role: organization_id ? organization_role : null,
        create_donor,
      },
    });

    console.log("User created successfully:", userId, "by:", callerId);

    return new Response(
      JSON.stringify({
        success: true,
        userId,
        donorId,
        message: "Utilizador criado com sucesso",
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
