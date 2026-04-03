import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface DonorNotificationRequest {
  request_id: string;
  hospital_name: string;
  blood_type: string;
  quantity_needed: number;
  urgency: string;
  city?: string;
  latitude?: number;
  longitude?: number;
}

// Haversine formula to calculate distance between two points
function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

// Get app URL for links
function getAppUrl(supabaseUrl: string): string {
  return supabaseUrl.replace(".supabase.co", ".lovable.app");
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { request_id, hospital_name, blood_type, quantity_needed, urgency, city, latitude, longitude }: DonorNotificationRequest = await req.json();

    console.log(`Processing donor notification for request: ${request_id}`);
    console.log(`Hospital: ${hospital_name}, Blood Type: ${blood_type}, Urgency: ${urgency}`);
    console.log(`Location: lat=${latitude}, lng=${longitude}, city=${city}`);

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Blood type compatibility map
    const compatibleDonors: Record<string, string[]> = {
      'AB+': ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
      'AB-': ['A-', 'B-', 'AB-', 'O-'],
      'A+': ['A+', 'A-', 'O+', 'O-'],
      'A-': ['A-', 'O-'],
      'B+': ['B+', 'B-', 'O+', 'O-'],
      'B-': ['B-', 'O-'],
      'O+': ['O+', 'O-'],
      'O-': ['O-'],
    };

    const compatibleTypes = compatibleDonors[blood_type] || [blood_type];

    // Build query for eligible donors
    let query = supabase
      .from('donors')
      .select(`
        id,
        user_id,
        blood_type,
        city,
        latitude,
        longitude,
        profiles!inner(email, full_name)
      `)
      .eq('is_eligible', true)
      .in('blood_type', compatibleTypes);

    // Filter by city if provided and no coordinates
    if (city && !latitude) {
      query = query.eq('city', city);
    }

    const { data: donors, error: donorsError } = await query;

    if (donorsError) {
      console.error("Error fetching donors:", donorsError);
      throw donorsError;
    }

    console.log(`Found ${donors?.length || 0} eligible donors`);

    if (!donors || donors.length === 0) {
      return new Response(
        JSON.stringify({ message: "No eligible donors found", emailsSent: 0 }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Get notification preferences for these donors
    const userIds = donors.map(d => d.user_id).filter(Boolean);
    const { data: preferences } = await supabase
      .from('notification_preferences')
      .select('user_id, email_enabled, urgency_filter, max_distance_km, notify_all_critical')
      .in('user_id', userIds);
    
    // For critical requests, also get O- donors with notify_all_critical enabled
    // who may not be in the compatible types list
    let additionalONegativeDonors: typeof donors = [];
    if (urgency === 'critical' && blood_type !== 'O-') {
      const { data: oNegativeDonors } = await supabase
        .from('donors')
        .select(`
          id,
          user_id,
          blood_type,
          city,
          latitude,
          longitude,
          profiles!inner(email, full_name)
        `)
        .eq('is_eligible', true)
        .eq('blood_type', 'O-');
      
      if (oNegativeDonors) {
        // Get their preferences to check notify_all_critical
        const oNegUserIds = oNegativeDonors.map(d => d.user_id).filter(Boolean);
        const { data: oNegPrefs } = await supabase
          .from('notification_preferences')
          .select('user_id, notify_all_critical')
          .in('user_id', oNegUserIds)
          .eq('notify_all_critical', true);
        
        const oNegPrefsSet = new Set(oNegPrefs?.map(p => p.user_id) || []);
        
        // Filter to only those with notify_all_critical enabled and not already in donors list
        const existingDonorIds = new Set(donors.map(d => d.id));
        additionalONegativeDonors = oNegativeDonors.filter(d => 
          oNegPrefsSet.has(d.user_id) && !existingDonorIds.has(d.id)
        );
        
        if (additionalONegativeDonors.length > 0) {
          console.log(`Found ${additionalONegativeDonors.length} additional O- universal donors with notify_all_critical enabled`);
        }
      }
    }
    
    // Merge additional O- donors into the main list
    const allDonors = [...donors, ...additionalONegativeDonors];

    const preferencesMap = new Map(preferences?.map(p => [p.user_id, p]) || []);

    // Calculate distances if hospital coordinates are available
    const donorsWithDistance = allDonors.map(donor => {
      let distance: number | null = null;
      if (latitude && longitude && donor.latitude && donor.longitude) {
        distance = calculateDistanceKm(latitude, longitude, donor.latitude, donor.longitude);
      }
      return { ...donor, distance };
    });

    // Sort by distance if available (closest first)
    donorsWithDistance.sort((a, b) => {
      if (a.distance === null && b.distance === null) return 0;
      if (a.distance === null) return 1;
      if (b.distance === null) return -1;
      return a.distance - b.distance;
    });

    let emailsSent = 0;
    let donorsTooFar = 0;
    let donorsEmailDisabled = 0;
    let donorsUrgencyFiltered = 0;
    const distances: number[] = [];
    const urgencyLevel = urgency === 'critical' ? 3 : urgency === 'high' ? 2 : 1;

    for (const donor of donorsWithDistance) {
      const profileData = donor.profiles as unknown as { email: string; full_name: string } | { email: string; full_name: string }[];
      const profile = Array.isArray(profileData) ? profileData[0] : profileData;
      if (!profile?.email) continue;

      // Track distance for stats
      if (donor.distance !== null) {
        distances.push(donor.distance);
      }

      // Check preferences
      const prefs = preferencesMap.get(donor.user_id);
      
      // Default to sending if no preferences set
      if (prefs) {
        // Check if email is disabled
        if (!prefs.email_enabled) {
          console.log(`Skipping donor ${donor.id}: email notifications disabled`);
          donorsEmailDisabled++;
          continue;
        }

        // Check max distance preference
        if (prefs.max_distance_km !== null && donor.distance !== null) {
          if (donor.distance > prefs.max_distance_km) {
            console.log(`Skipping donor ${donor.id}: distance ${Math.round(donor.distance)}km exceeds max ${prefs.max_distance_km}km`);
            donorsTooFar++;
            continue;
          }
        }

        // Check urgency filter
        const filterLevel = prefs.urgency_filter === 'critical' ? 3 : prefs.urgency_filter === 'high' ? 2 : 1;
        if (urgencyLevel < filterLevel) {
          console.log(`Skipping donor ${donor.id}: urgency ${urgency} below filter ${prefs.urgency_filter}`);
          donorsUrgencyFiltered++;
          continue;
        }
      }

      const urgencyEmoji = urgency === 'critical' ? '🚨' : urgency === 'high' ? '⚠️' : '❤️';
      const urgencyText = urgency === 'critical' ? 'CRÍTICO' : urgency === 'high' ? 'URGENTE' : 'Normal';

      // Build distance text
      let distanceText = '';
      if (donor.distance !== null) {
        if (donor.distance < 1) {
          distanceText = `Você está a menos de 1 km do hospital!`;
        } else {
          distanceText = `Você está a aproximadamente ${Math.round(donor.distance)} km do hospital.`;
        }
      }

      const appUrl = getAppUrl(supabaseUrl);
      const unsubscribeUrl = `${appUrl}/unsubscribe?email=${encodeURIComponent(profile.email)}`;

      try {
        await resend.emails.send({
          from: "DoaAngola <onboarding@resend.dev>",
          to: [profile.email],
          subject: `${urgencyEmoji} ${hospital_name} precisa de sangue ${blood_type}${donor.distance !== null ? ` - ${Math.round(donor.distance)}km de você` : ''}`,
          headers: {
            "List-Unsubscribe": `<${unsubscribeUrl}>`,
            "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
          },
          html: `
            <!DOCTYPE html>
            <html>
            <head>
              <meta charset="utf-8">
              <style>
                body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%); color: white; padding: 30px; text-align: center; border-radius: 12px 12px 0 0; }
                .content { background: #fff; padding: 30px; border: 1px solid #e5e7eb; }
                .urgency-badge { display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; margin-bottom: 16px; }
                .urgency-critical { background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; }
                .urgency-high { background: #fef3c7; color: #d97706; border: 1px solid #fde68a; }
                .urgency-normal { background: #ecfdf5; color: #059669; border: 1px solid #a7f3d0; }
                .info-box { background: #f9fafb; padding: 20px; border-radius: 8px; margin: 20px 0; }
                .info-row { display: flex; justify-content: space-between; margin: 8px 0; }
                .distance-box { background: #eff6ff; padding: 16px; border-radius: 8px; margin: 16px 0; border-left: 4px solid #3b82f6; }
                .cta-button { display: inline-block; background: #dc2626; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; margin-top: 20px; }
                .footer { text-align: center; padding: 20px; color: #6b7280; font-size: 12px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 12px 12px; background: #f9fafb; }
                .unsubscribe { margin-top: 16px; padding-top: 16px; border-top: 1px solid #e5e7eb; }
                .unsubscribe a { color: #6b7280; text-decoration: underline; }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="header">
                  <h1 style="margin: 0; font-size: 24px;">${urgencyEmoji} Pedido de Doação</h1>
                  <p style="margin: 10px 0 0; opacity: 0.9;">Sua doação pode salvar vidas</p>
                </div>
                <div class="content">
                  <span class="urgency-badge urgency-${urgency === 'critical' ? 'critical' : urgency === 'high' ? 'high' : 'normal'}">
                    ${urgencyText}
                  </span>
                  
                  <p>Olá <strong>${profile.full_name}</strong>,</p>
                  
                  <p>O <strong>${hospital_name}</strong> precisa urgentemente de doadores de sangue tipo <strong>${blood_type}</strong>.</p>
                  
                  ${distanceText ? `
                  <div class="distance-box">
                    <strong>📍 ${distanceText}</strong>
                  </div>
                  ` : ''}
                  
                  <div class="info-box">
                    <div class="info-row">
                      <span>🏥 Hospital:</span>
                      <strong>${hospital_name}</strong>
                    </div>
                    <div class="info-row">
                      <span>🩸 Tipo sanguíneo:</span>
                      <strong>${blood_type}</strong>
                    </div>
                    <div class="info-row">
                      <span>📊 Quantidade:</span>
                      <strong>${quantity_needed}ml</strong>
                    </div>
                    ${city ? `
                    <div class="info-row">
                      <span>📍 Cidade:</span>
                      <strong>${city}</strong>
                    </div>
                    ` : ''}
                  </div>
                  
                  <p>Você foi identificado como um doador compatível e elegível. Sua contribuição pode fazer toda a diferença!</p>
                  
                  <center>
                    <a href="${appUrl}/dashboard" class="cta-button">
                      Ver Detalhes
                    </a>
                  </center>
                </div>
                <div class="footer">
                  <p><strong>DoaAngola</strong> - Conectando doadores, salvando vidas</p>
                  <p>Este email foi enviado pelo sistema DoaAngola.</p>
                  <div class="unsubscribe">
                    <p>Para gerenciar suas preferências de notificação ou cancelar o recebimento de emails, <a href="${unsubscribeUrl}">clique aqui</a>.</p>
                    <p style="margin-top: 8px; font-size: 11px;">Em conformidade com a Lei Geral de Proteção de Dados (LGPD).</p>
                  </div>
                </div>
              </div>
            </body>
            </html>
          `,
        });
        
        emailsSent++;
        console.log(`Email sent to donor ${donor.id}${donor.distance !== null ? ` (${Math.round(donor.distance)}km away)` : ''}`);
      } catch (emailError) {
        console.error(`Failed to send email to donor ${donor.id}:`, emailError);
      }
    }

    console.log(`Total emails sent: ${emailsSent}`);
    console.log(`Stats - Too far: ${donorsTooFar}, Email disabled: ${donorsEmailDisabled}, Urgency filtered: ${donorsUrgencyFiltered}`);

    // Calculate distance statistics
    const avgDistance = distances.length > 0 
      ? distances.reduce((a, b) => a + b, 0) / distances.length 
      : null;
    const minDistance = distances.length > 0 ? Math.min(...distances) : null;
    const maxDistance = distances.length > 0 ? Math.max(...distances) : null;

    // Save notification reach stats
    try {
      const { error: statsError } = await supabase
        .from('notification_reach_stats')
        .insert({
          request_id,
          hospital_name,
          blood_type,
          urgency,
          total_eligible_donors: donors.length,
          donors_notified: emailsSent,
          donors_too_far: donorsTooFar,
          donors_email_disabled: donorsEmailDisabled,
          donors_urgency_filtered: donorsUrgencyFiltered,
          avg_distance_km: avgDistance,
          min_distance_km: minDistance,
          max_distance_km: maxDistance,
        });

      if (statsError) {
        console.error("Error saving notification stats:", statsError);
      } else {
        console.log("Notification reach stats saved successfully");
      }
    } catch (statsErr) {
      console.error("Exception saving stats:", statsErr);
    }

    return new Response(
      JSON.stringify({ 
        message: "Donor notifications sent successfully",
        emailsSent,
        totalDonors: donors.length,
        donorsTooFar,
        donorsEmailDisabled,
        donorsUrgencyFiltered,
        avgDistanceKm: avgDistance,
      }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (error: any) {
    console.error("Error in send-donor-notification:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);