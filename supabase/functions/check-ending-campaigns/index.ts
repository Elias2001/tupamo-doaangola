import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log("Checking for campaigns ending soon...");

    // Get active campaigns ending in less than 3 days that haven't reached their goal
    const threeDaysFromNow = new Date();
    threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);

    const { data: campaigns, error: campaignsError } = await supabase
      .from("campaigns")
      .select("id, title, goal_quantity, current_quantity, end_date, created_by, location")
      .eq("status", "active")
      .lt("end_date", threeDaysFromNow.toISOString())
      .gt("end_date", new Date().toISOString());

    if (campaignsError) {
      console.error("Error fetching campaigns:", campaignsError);
      throw campaignsError;
    }

    console.log(`Found ${campaigns?.length || 0} active campaigns ending soon`);

    const alertsSent: string[] = [];

    for (const campaign of campaigns || []) {
      // Skip campaigns that already reached their goal
      if (campaign.current_quantity >= campaign.goal_quantity) {
        console.log(`Campaign "${campaign.title}" already reached goal, skipping`);
        continue;
      }

      const progress = Math.round((campaign.current_quantity / campaign.goal_quantity) * 100);
      const remaining = campaign.goal_quantity - campaign.current_quantity;
      const endDate = new Date(campaign.end_date);
      const daysLeft = Math.ceil((endDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));

      console.log(`Campaign "${campaign.title}": ${progress}% complete, ${daysLeft} days left`);

      // Get all managers and admins to notify
      const { data: managers, error: managersError } = await supabase
        .from("user_roles")
        .select("user_id")
        .in("role", ["admin", "manager"]);

      if (managersError) {
        console.error("Error fetching managers:", managersError);
        continue;
      }

      // Also notify the campaign creator
      const usersToNotify = new Set<string>();
      managers?.forEach((m) => usersToNotify.add(m.user_id));
      if (campaign.created_by) {
        usersToNotify.add(campaign.created_by);
      }

      // Get compatible donors to notify
      const { data: donors, error: donorsError } = await supabase
        .from("donors")
        .select("user_id")
        .eq("is_eligible", true)
        .not("user_id", "is", null);

      if (donorsError) {
        console.error("Error fetching donors:", donorsError);
      }

      // Create notifications for managers/admins
      for (const userId of usersToNotify) {
        const { error: notifError } = await supabase.from("notifications").insert({
          user_id: userId,
          title: `⏰ Campanha a terminar: ${campaign.title}`,
          message: `A campanha "${campaign.title}" termina em ${daysLeft} dia${daysLeft > 1 ? "s" : ""} e está apenas ${progress}% completa. Faltam ${remaining}ml para atingir a meta.${campaign.location ? ` Local: ${campaign.location}` : ""}`,
          type: "urgent",
        });

        if (notifError) {
          console.error(`Error creating notification for user ${userId}:`, notifError);
        }
      }

      // Create notifications for eligible donors (limit to avoid spam)
      const donorsToNotify = (donors || []).slice(0, 50); // Limit to 50 donors
      for (const donor of donorsToNotify) {
        if (donor.user_id && !usersToNotify.has(donor.user_id)) {
          const { error: donorNotifError } = await supabase.from("notifications").insert({
            user_id: donor.user_id,
            title: `❤️ Ajude a campanha "${campaign.title}"`,
            message: `A campanha termina em ${daysLeft} dia${daysLeft > 1 ? "s" : ""} e precisa da sua ajuda! Apenas ${progress}% da meta foi alcançada.${campaign.location ? ` Local: ${campaign.location}` : ""}`,
            type: "info",
          });

          if (donorNotifError) {
            console.error(`Error creating donor notification:`, donorNotifError);
          }
        }
      }

      alertsSent.push(campaign.title);
    }

    console.log(`Alerts sent for campaigns: ${alertsSent.join(", ") || "none"}`);

    return new Response(
      JSON.stringify({
        success: true,
        campaignsChecked: campaigns?.length || 0,
        alertsSent: alertsSent.length,
        campaigns: alertsSent,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error in check-ending-campaigns:", errorMessage);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});
