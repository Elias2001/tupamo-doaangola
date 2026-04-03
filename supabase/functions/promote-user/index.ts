import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface PromoteUserRequest {
  targetUserId: string;
  role: "admin" | "manager" | "donor";
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get the authorization header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create Supabase client with the user's JWT to verify their identity
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Client with user's auth to check their permissions
    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    // Get the calling user
    const { data: { user: callingUser }, error: userError } = await userClient.auth.getUser();
    if (userError || !callingUser) {
      return new Response(
        JSON.stringify({ error: "Invalid or expired token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Parse the request body
    const { targetUserId, role } = await req.json() as PromoteUserRequest;

    if (!targetUserId || !role) {
      return new Response(
        JSON.stringify({ error: "Missing targetUserId or role" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate role
    const validRoles = ["admin", "manager", "donor"];
    if (!validRoles.includes(role)) {
      return new Response(
        JSON.stringify({ error: "Invalid role. Must be admin, manager, or donor" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Use service role client to bypass RLS for checking admin status
    const adminClient = createClient(supabaseUrl, supabaseServiceKey);

    // Check if the calling user is an admin
    const { data: callerRoles, error: rolesError } = await adminClient
      .from("user_roles")
      .select("role")
      .eq("user_id", callingUser.id);

    if (rolesError) {
      console.error("Error checking caller roles:", rolesError);
      return new Response(
        JSON.stringify({ error: "Error verifying permissions" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const isAdmin = callerRoles?.some((r) => r.role === "admin");

    // Only admins can assign privileged roles
    if (!isAdmin && (role === "admin" || role === "manager")) {
      console.warn(`User ${callingUser.id} attempted to assign ${role} role without admin privileges`);
      return new Response(
        JSON.stringify({ error: "Only administrators can assign admin or manager roles" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check if target user already has a role
    const { data: existingRoles, error: existingError } = await adminClient
      .from("user_roles")
      .select("id, role")
      .eq("user_id", targetUserId);

    if (existingError) {
      console.error("Error checking existing roles:", existingError);
      return new Response(
        JSON.stringify({ error: "Error checking existing roles" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let result;
    
    if (existingRoles && existingRoles.length > 0) {
      // Check if already has the requested role
      const hasRole = existingRoles.some((r) => r.role === role);
      if (hasRole) {
        return new Response(
          JSON.stringify({ message: "User already has this role", alreadyHasRole: true }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Update existing role or add new one
      // For simplicity, we'll upsert - update the first role found
      const { data, error } = await adminClient
        .from("user_roles")
        .update({ role })
        .eq("id", existingRoles[0].id)
        .select()
        .single();

      if (error) {
        console.error("Error updating role:", error);
        return new Response(
          JSON.stringify({ error: "Error updating role" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      result = data;
    } else {
      // Insert new role
      const { data, error } = await adminClient
        .from("user_roles")
        .insert({ user_id: targetUserId, role })
        .select()
        .single();

      if (error) {
        console.error("Error inserting role:", error);
        return new Response(
          JSON.stringify({ error: "Error assigning role" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      result = data;
    }

    // Log the promotion for audit
    console.log(`User ${callingUser.id} (admin: ${isAdmin}) assigned role ${role} to user ${targetUserId}`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `Role ${role} assigned successfully`,
        data: result 
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Unexpected error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
