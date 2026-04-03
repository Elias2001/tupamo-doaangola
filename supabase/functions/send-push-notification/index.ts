import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// =============================================================================
// VALIDATION HELPERS
// =============================================================================

interface ValidationError {
  field: string;
  message: string;
}

function validateString(
  value: unknown, 
  field: string, 
  options: { maxLength?: number; required?: boolean } = {}
): ValidationError | null {
  const { maxLength = 500, required = false } = options;
  
  if (value === undefined || value === null || value === "") {
    if (required) {
      return { field, message: `${field} é obrigatório` };
    }
    return null;
  }
  
  if (typeof value !== "string") {
    return { field, message: `${field} deve ser uma string` };
  }
  
  if (value.length > maxLength) {
    return { field, message: `${field} deve ter menos de ${maxLength} caracteres` };
  }
  
  return null;
}

function validateUUID(value: unknown, field: string, required = false): ValidationError | null {
  if (value === undefined || value === null || value === "") {
    if (required) {
      return { field, message: `${field} é obrigatório` };
    }
    return null;
  }
  
  if (typeof value !== "string") {
    return { field, message: `${field} deve ser uma string` };
  }
  
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(value)) {
    return { field, message: `${field} não é um UUID válido` };
  }
  
  return null;
}

function validateEnum(
  value: unknown, 
  field: string, 
  validValues: string[], 
  required = false
): ValidationError | null {
  if (value === undefined || value === null || value === "") {
    if (required) {
      return { field, message: `${field} é obrigatório` };
    }
    return null;
  }
  
  if (!validValues.includes(value as string)) {
    return { field, message: `${field} inválido. Valores aceitos: ${validValues.join(", ")}` };
  }
  
  return null;
}

function validateBoolean(value: unknown, field: string): ValidationError | null {
  if (value === undefined || value === null) {
    return null;
  }
  
  if (typeof value !== "boolean") {
    return { field, message: `${field} deve ser verdadeiro ou falso` };
  }
  
  return null;
}

// =============================================================================
// TYPES
// =============================================================================

interface PushNotificationRequest {
  requestId?: string;
  hospitalName?: string;
  bloodType?: string;
  urgency?: string;
  city?: string;
  test?: boolean;
  userId?: string;
}

const VALID_BLOOD_TYPES = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];
const VALID_URGENCIES = ['low', 'medium', 'high', 'critical'];

// =============================================================================
// MAIN HANDLER
// =============================================================================

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY');
    const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY');

    if (!vapidPublicKey || !vapidPrivateKey) {
      console.error('[send-push] VAPID keys not configured');
      return new Response(
        JSON.stringify({ error: 'VAPID keys not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const body: PushNotificationRequest = await req.json();
    const { 
      requestId, 
      hospitalName, 
      bloodType, 
      urgency, 
      city,
      test,
      userId 
    } = body;

    // =============================================================================
    // INPUT VALIDATION
    // =============================================================================
    const errors: ValidationError[] = [];

    const testError = validateBoolean(test, "test");
    if (testError) errors.push(testError);

    if (test) {
      // Test mode validation
      const userIdError = validateUUID(userId, "userId", true);
      if (userIdError) errors.push(userIdError);
    } else {
      // Normal mode validation
      const requestIdError = validateUUID(requestId, "requestId", true);
      if (requestIdError) errors.push(requestIdError);

      const bloodTypeError = validateEnum(bloodType, "bloodType", VALID_BLOOD_TYPES, true);
      if (bloodTypeError) errors.push(bloodTypeError);

      const urgencyError = validateEnum(urgency, "urgency", VALID_URGENCIES);
      if (urgencyError) errors.push(urgencyError);

      const hospitalNameError = validateString(hospitalName, "hospitalName", { maxLength: 200 });
      if (hospitalNameError) errors.push(hospitalNameError);

      const cityError = validateString(city, "city", { maxLength: 100 });
      if (cityError) errors.push(cityError);
    }

    if (errors.length > 0) {
      console.error('[send-push] Validation errors:', errors);
      return new Response(
        JSON.stringify({ error: 'Dados inválidos', details: errors }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('[send-push] Request received:', { requestId, hospitalName, bloodType, urgency, test });

    // If test mode, send only to the requesting user
    if (test && userId) {
      const { data: subscriptions, error: subError } = await supabase
        .from('push_subscriptions')
        .select('*')
        .eq('user_id', userId);

      if (subError) {
        console.error('[send-push] Error fetching test subscription:', subError);
        throw subError;
      }

      if (!subscriptions || subscriptions.length === 0) {
        return new Response(
          JSON.stringify({ success: false, message: 'No subscription found' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const payload = JSON.stringify({
        title: '🧪 Teste - DoaAngola',
        body: 'Esta é uma notificação de teste. Tudo está funcionando!',
        icon: '/pwa-192x192.png',
        tag: 'test',
        url: '/settings',
      });

      let successCount = 0;
      let failCount = 0;

      for (const sub of subscriptions) {
        try {
          const response = await fetch(sub.endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'TTL': '86400',
            },
            body: payload,
          });

          if (response.ok || response.status === 201) {
            successCount++;
          } else {
            console.error('[send-push] Push failed:', response.status, await response.text());
            failCount++;
          }
        } catch (error) {
          console.error('[send-push] Error sending to endpoint:', error);
          failCount++;
        }
      }

      return new Response(
        JSON.stringify({ success: true, sent: successCount, failed: failCount }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Normal mode - send to eligible donors
    // Get eligible donors with push subscriptions
    // Filter by blood type compatibility and preferences
    const { data: eligibleDonors, error: donorsError } = await supabase
      .from('donors')
      .select(`
        id,
        user_id,
        blood_type,
        city,
        latitude,
        longitude,
        notification_consent
      `)
      .eq('is_eligible', true)
      .eq('notification_consent', true);

    if (donorsError) {
      console.error('[send-push] Error fetching donors:', donorsError);
      throw donorsError;
    }

    // Blood type compatibility map
    const compatibleDonors: Record<string, string[]> = {
      'O-': ['O-'],
      'O+': ['O-', 'O+'],
      'A-': ['O-', 'A-'],
      'A+': ['O-', 'O+', 'A-', 'A+'],
      'B-': ['O-', 'B-'],
      'B+': ['O-', 'O+', 'B-', 'B+'],
      'AB-': ['O-', 'A-', 'B-', 'AB-'],
      'AB+': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
    };

    const compatibleTypes = compatibleDonors[bloodType!] || [];
    const filteredDonors = eligibleDonors?.filter(d => 
      compatibleTypes.includes(d.blood_type)
    ) || [];

    console.log(`[send-push] Found ${filteredDonors.length} compatible donors`);

    if (filteredDonors.length === 0) {
      return new Response(
        JSON.stringify({ success: true, sent: 0, message: 'No compatible donors found' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get push subscriptions for these donors
    const donorUserIds = filteredDonors.map(d => d.user_id);
    
    const { data: subscriptions, error: subError } = await supabase
      .from('push_subscriptions')
      .select('*')
      .in('user_id', donorUserIds);

    if (subError) {
      console.error('[send-push] Error fetching subscriptions:', subError);
      throw subError;
    }

    console.log(`[send-push] Found ${subscriptions?.length || 0} push subscriptions`);

    if (!subscriptions || subscriptions.length === 0) {
      return new Response(
        JSON.stringify({ success: true, sent: 0, message: 'No push subscriptions found' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Prepare notification payload
    const isCritical = urgency === 'critical';
    const emoji = isCritical ? '🚨' : '⚠️';
    const urgencyLabel = isCritical ? 'CRÍTICO' : 'URGENTE';
    const locationText = city ? ` em ${city}` : '';
    const safeHospitalName = (hospitalName || 'Hospital').slice(0, 100);

    const payload = JSON.stringify({
      title: `${emoji} Pedido ${urgencyLabel}!`,
      body: `${safeHospitalName} precisa de sangue tipo ${bloodType}${locationText}. Você pode ajudar?`,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: `request-${requestId}`,
      urgency: urgency,
      url: '/active-requests',
      requestId: requestId,
    });

    let successCount = 0;
    let failCount = 0;
    const failedEndpoints: string[] = [];

    // Send to all subscriptions
    for (const sub of subscriptions) {
      try {
        const response = await fetch(sub.endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'TTL': '86400',
          },
          body: payload,
        });

        if (response.ok || response.status === 201) {
          successCount++;
          console.log(`[send-push] Sent successfully to endpoint: ${sub.endpoint.substring(0, 50)}...`);
        } else {
          console.error('[send-push] Push failed:', response.status);
          failCount++;
          
          // If subscription is invalid (410 Gone), remove it
          if (response.status === 410) {
            failedEndpoints.push(sub.endpoint);
          }
        }
      } catch (error) {
        console.error('[send-push] Error sending to endpoint:', error);
        failCount++;
      }
    }

    // Clean up invalid subscriptions
    if (failedEndpoints.length > 0) {
      await supabase
        .from('push_subscriptions')
        .delete()
        .in('endpoint', failedEndpoints);
      
      console.log(`[send-push] Cleaned up ${failedEndpoints.length} invalid subscriptions`);
    }

    console.log(`[send-push] Results: ${successCount} sent, ${failCount} failed`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        sent: successCount, 
        failed: failCount,
        totalSubscriptions: subscriptions.length,
        compatibleDonors: filteredDonors.length,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    console.error('[send-push] Error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Internal server error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
