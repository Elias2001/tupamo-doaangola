import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface DeleteUserRequest {
  userId: string;
  permanent?: boolean; // If true, permanently delete; if false/undefined, soft delete
}

const SYSTEM_PROFILE_EMAIL = "system@doaangola.local";
const SYSTEM_PROFILE_NAME = "Sistema";

async function getOrCreateSystemProfileId(adminClient: any): Promise<string> {
  const { data: existing, error: existingError } = await adminClient
    .from("profiles")
    .select("id")
    .eq("email", SYSTEM_PROFILE_EMAIL)
    .maybeSingle();

  if (existingError) {
    throw new Error("Erro ao obter perfil do sistema: " + existingError.message);
  }

  if (existing?.id) return existing.id;

  const systemId = crypto.randomUUID();
  const { error: insertError } = await adminClient
    .from("profiles")
    .insert({
      id: systemId,
      email: SYSTEM_PROFILE_EMAIL,
      full_name: SYSTEM_PROFILE_NAME,
      role: "admin",
      account_type: "system",
    });

  if (insertError) {
    throw new Error("Erro ao criar perfil do sistema: " + insertError.message);
  }

  return systemId;
}

serve(async (req: Request) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get the authorization header from the request
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      console.error("Missing authorization header");
      return new Response(
        JSON.stringify({ error: "Não autorizado" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create a client with the user's JWT to verify they are authenticated
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    // Get the calling user
    const { data: { user: callingUser }, error: userError } = await userClient.auth.getUser();
    if (userError || !callingUser) {
      console.error("Error getting user:", userError);
      return new Response(
        JSON.stringify({ error: "Utilizador não autenticado" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Calling user ID:", callingUser.id);

    // Check if the calling user is an admin using service role
    const adminClient = createClient(supabaseUrl, supabaseServiceKey);
    
    const { data: roles, error: rolesError } = await adminClient
      .from("user_roles")
      .select("role")
      .eq("user_id", callingUser.id);

    if (rolesError) {
      console.error("Error fetching roles:", rolesError);
      return new Response(
        JSON.stringify({ error: "Erro ao verificar permissões" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const isAdmin = roles?.some((r) => r.role === "admin");
    if (!isAdmin) {
      console.error("User is not an admin");
      return new Response(
        JSON.stringify({ error: "Apenas administradores podem eliminar utilizadores" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get the user ID to delete from the request body
    const { userId, permanent = false } = await req.json() as DeleteUserRequest;

    if (!userId) {
      return new Response(
        JSON.stringify({ error: "ID do utilizador é obrigatório" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Processing user ID:", userId, "Permanent:", permanent);

    // Prevent admin from deleting themselves
    if (userId === callingUser.id) {
      return new Response(
        JSON.stringify({ error: "Não é possível eliminar sua própria conta" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!permanent) {
      // SOFT DELETE: Just mark the profile as deleted
      const { error: softDeleteError } = await adminClient
        .from("profiles")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", userId);

      if (softDeleteError) {
        console.error("Error soft deleting user:", softDeleteError);
        return new Response(
          JSON.stringify({ error: "Erro ao desativar utilizador: " + softDeleteError.message }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      console.log("User soft deleted successfully:", userId);

      return new Response(
        JSON.stringify({ success: true, message: "Utilizador desativado com sucesso. Pode ser restaurado." }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // PERMANENT DELETE: Remove all data
    // Delete related data first (using service role for admin access)
    
    // 1. Delete user roles
    const { error: rolesDeleteError } = await adminClient
      .from("user_roles")
      .delete()
      .eq("user_id", userId);

    if (rolesDeleteError) {
      console.error("Error deleting user roles:", rolesDeleteError);
    }

    // 2. Delete notifications
    const { error: notificationsDeleteError } = await adminClient
      .from("notifications")
      .delete()
      .eq("user_id", userId);

    if (notificationsDeleteError) {
      console.error("Error deleting notifications:", notificationsDeleteError);
    }

    // 3. Delete notification preferences
    const { error: prefsDeleteError } = await adminClient
      .from("notification_preferences")
      .delete()
      .eq("user_id", userId);

    if (prefsDeleteError) {
      console.error("Error deleting notification preferences:", prefsDeleteError);
    }

    // 4. Delete organization members
    const { error: orgMembersDeleteError } = await adminClient
      .from("organization_members")
      .delete()
      .eq("user_id", userId);

    if (orgMembersDeleteError) {
      console.error("Error deleting organization members:", orgMembersDeleteError);
    }

    // 5. Campaigns.created_by is NOT NULL. We must reassign it before deleting the profile.
    //    Reassign to a dedicated "system" profile to preserve historical records.
    let systemProfileId: string;
    try {
      systemProfileId = await getOrCreateSystemProfileId(adminClient);
    } catch (e: any) {
      console.error("Error preparing system profile:", e);
      return new Response(
        JSON.stringify({ error: e?.message ?? "Erro ao preparar perfil do sistema" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const { error: campaignsUpdateError } = await adminClient
      .from("campaigns")
      .update({ created_by: systemProfileId })
      .eq("created_by", userId);

    if (campaignsUpdateError) {
      console.error("Error updating campaigns:", campaignsUpdateError);
      return new Response(
        JSON.stringify({
          error: "Erro ao transferir campanhas do utilizador: " + campaignsUpdateError.message,
        }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // 6. Nullify hospital requests created/delivered by this user
    const { error: requestsCreatorUpdateError } = await adminClient
      .from("hospital_requests")
      .update({ created_by: null })
      .eq("created_by", userId);

    if (requestsCreatorUpdateError) {
      console.error("Error updating hospital requests creator:", requestsCreatorUpdateError);
    }

    const { error: requestsDeliveredUpdateError } = await adminClient
      .from("hospital_requests")
      .update({ delivered_by: null })
      .eq("delivered_by", userId);

    if (requestsDeliveredUpdateError) {
      console.error("Error updating hospital requests delivered_by:", requestsDeliveredUpdateError);
    }

    // 7. Nullify appointment slots created by this user
    const { error: slotsUpdateError } = await adminClient
      .from("appointment_slots")
      .update({ created_by: null })
      .eq("created_by", userId);

    if (slotsUpdateError) {
      console.error("Error updating appointment slots:", slotsUpdateError);
    }

    // 8. Nullify donation tracking updated_by
    const { error: trackingUpdateError } = await adminClient
      .from("donation_tracking")
      .update({ updated_by: null })
      .eq("updated_by", userId);

    if (trackingUpdateError) {
      console.error("Error updating donation tracking:", trackingUpdateError);
    }

    // 9. Nullify notification history sent_by
    const { error: notifHistoryUpdateError } = await adminClient
      .from("notification_history")
      .update({ sent_by: null })
      .eq("sent_by", userId);

    if (notifHistoryUpdateError) {
      console.error("Error updating notification history:", notifHistoryUpdateError);
    }

    // 10. Check if user has a donor profile and handle related data
    const { data: donor } = await adminClient
      .from("donors")
      .select("id")
      .eq("user_id", userId)
      .maybeSingle();

    if (donor) {
      // Nullify blood stock donor reference (preserve stock records)
      const { error: bloodStockUpdateError } = await adminClient
        .from("blood_stock")
        .update({ donor_id: null })
        .eq("donor_id", donor.id);

      if (bloodStockUpdateError) {
        console.error("Error updating blood stock:", bloodStockUpdateError);
      }

      // Delete appointment bookings
      const { error: bookingsDeleteError } = await adminClient
        .from("appointment_bookings")
        .delete()
        .eq("donor_id", donor.id);

      if (bookingsDeleteError) {
        console.error("Error deleting appointment bookings:", bookingsDeleteError);
      }

      // Delete donations associated with this donor
      const { error: donationsDeleteError } = await adminClient
        .from("donations")
        .delete()
        .eq("donor_id", donor.id);

      if (donationsDeleteError) {
        console.error("Error deleting donations:", donationsDeleteError);
      }

      // Delete reward redemptions
      const { error: redemptionsDeleteError } = await adminClient
        .from("reward_redemptions")
        .delete()
        .eq("donor_id", donor.id);

      if (redemptionsDeleteError) {
        console.error("Error deleting reward redemptions:", redemptionsDeleteError);
      }

      // Delete badges
      const { error: badgesDeleteError } = await adminClient
        .from("badges")
        .delete()
        .eq("donor_id", donor.id);

      if (badgesDeleteError) {
        console.error("Error deleting badges:", badgesDeleteError);
      }

      // Delete request_volunteers
      const { error: volunteersDeleteError } = await adminClient
        .from("request_volunteers")
        .delete()
        .eq("donor_id", donor.id);

      if (volunteersDeleteError) {
        console.error("Error deleting request volunteers:", volunteersDeleteError);
      }

      // Delete notification responses
      const { error: notifResponsesDeleteError } = await adminClient
        .from("notification_responses")
        .delete()
        .eq("donor_id", donor.id);

      if (notifResponsesDeleteError) {
        console.error("Error deleting notification responses:", notifResponsesDeleteError);
      }

      // Delete donor organization visits
      const { error: visitsDeleteError } = await adminClient
        .from("donor_organization_visits")
        .delete()
        .eq("donor_id", donor.id);

      if (visitsDeleteError) {
        console.error("Error deleting donor organization visits:", visitsDeleteError);
      }

      // Delete donor profile
      const { error: donorDeleteError } = await adminClient
        .from("donors")
        .delete()
        .eq("id", donor.id);

      if (donorDeleteError) {
        console.error("Error deleting donor:", donorDeleteError);
        return new Response(
          JSON.stringify({ error: "Erro ao eliminar dados do doador: " + donorDeleteError.message }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    // 11. Delete campaign participants
    const { error: participantsDeleteError } = await adminClient
      .from("campaign_participants")
      .delete()
      .eq("user_id", userId);

    if (participantsDeleteError) {
      console.error("Error deleting campaign participants:", participantsDeleteError);
    }

    // 12. Delete push subscriptions
    const { error: pushSubsDeleteError } = await adminClient
      .from("push_subscriptions")
      .delete()
      .eq("user_id", userId);

    if (pushSubsDeleteError) {
      console.error("Error deleting push subscriptions:", pushSubsDeleteError);
    }

    // 13. Delete notification preferences audit
    const { error: prefsAuditDeleteError } = await adminClient
      .from("notification_preferences_audit")
      .delete()
      .eq("user_id", userId);

    if (prefsAuditDeleteError) {
      console.error("Error deleting notification preferences audit:", prefsAuditDeleteError);
    }

    // 14. Delete profile
    const { error: profileDeleteError } = await adminClient
      .from("profiles")
      .delete()
      .eq("id", userId);

    if (profileDeleteError) {
      console.error("Error deleting profile:", profileDeleteError);
      return new Response(
        JSON.stringify({ error: "Erro ao eliminar perfil: " + profileDeleteError.message }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 7. Finally, delete from auth.users using admin API
    const { error: authDeleteError } = await adminClient.auth.admin.deleteUser(userId);

    if (authDeleteError) {
      console.error("Error deleting auth user:", authDeleteError);
      return new Response(
        JSON.stringify({ error: "Erro ao eliminar utilizador do sistema de autenticação: " + authDeleteError.message }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("User permanently deleted:", userId);

    return new Response(
      JSON.stringify({ success: true, message: "Utilizador eliminado permanentemente" }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Unexpected error:", error);
    return new Response(
      JSON.stringify({ error: "Erro inesperado: " + error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
