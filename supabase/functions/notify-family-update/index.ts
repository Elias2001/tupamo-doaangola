import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "https://esm.sh/resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// =============================================================================
// VALIDATION HELPERS
// =============================================================================

interface ValidationError {
  field: string;
  message: string;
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

// =============================================================================
// TYPES
// =============================================================================

interface FamilyUpdateRequest {
  request_id: string;
  update_type: "volunteer_confirmed" | "donation_completed" | "request_completed";
}

const VALID_UPDATE_TYPES = ["volunteer_confirmed", "donation_completed", "request_completed"];

// =============================================================================
// EMAIL TEMPLATES
// =============================================================================

const generateProgressBar = (current: number, total: number): string => {
  const percentage = Math.min((current / total) * 100, 100);
  const filledWidth = Math.round(percentage * 2); // 200px max width
  
  return `
    <div style="background-color: #e5e7eb; border-radius: 9999px; height: 24px; width: 200px; overflow: hidden;">
      <div style="background: linear-gradient(90deg, #dc2626, #ef4444); height: 100%; width: ${filledWidth}px; border-radius: 9999px;"></div>
    </div>
  `;
};

const sanitizeString = (str: string | null): string => {
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;")
    .slice(0, 200); // Limit length
};

const generateVolunteerConfirmedEmail = (
  patientName: string,
  hospitalName: string,
  bloodType: string,
  confirmedCount: number,
  totalNeeded: number,
  trackingUrl: string
): string => {
  const safePatientName = sanitizeString(patientName);
  const safeHospitalName = sanitizeString(hospitalName);
  const safeBloodType = sanitizeString(bloodType);
  
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #1f2937; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%); border-radius: 16px; padding: 32px; margin-bottom: 24px;">
    <h1 style="color: #92400e; margin: 0 0 8px 0; font-size: 28px;">🎉 Boas Notícias!</h1>
    <p style="color: #92400e; margin: 0; font-size: 18px; font-weight: 500;">Um doador se disponibilizou para ajudar${safePatientName ? ` ${safePatientName}` : ''}!</p>
  </div>
  
  <div style="background: #f9fafb; border-radius: 12px; padding: 24px; margin-bottom: 24px;">
    <h2 style="color: #374151; margin: 0 0 16px 0; font-size: 16px; font-weight: 600;">📊 Progresso do Pedido</h2>
    ${generateProgressBar(confirmedCount, totalNeeded)}
    <p style="color: #6b7280; margin: 12px 0 0 0; font-size: 14px;">
      <strong style="color: #dc2626;">${confirmedCount}</strong> de <strong>${totalNeeded}</strong> doadores confirmados
    </p>
  </div>
  
  <div style="background: #ffffff; border: 1px solid #e5e7eb; border-radius: 12px; padding: 20px; margin-bottom: 24px;">
    <table style="width: 100%; border-collapse: collapse;">
      <tr>
        <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">🏥 Hospital</td>
        <td style="padding: 8px 0; color: #1f2937; font-size: 14px; font-weight: 500; text-align: right;">${safeHospitalName}</td>
      </tr>
      <tr>
        <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">🩸 Tipo Sanguíneo</td>
        <td style="padding: 8px 0; color: #dc2626; font-size: 14px; font-weight: 600; text-align: right;">${safeBloodType}</td>
      </tr>
    </table>
  </div>
  
  <div style="text-align: center; margin-bottom: 24px;">
    <a href="${trackingUrl}" style="display: inline-block; background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%); color: white; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; font-size: 16px;">
      Acompanhar Pedido
    </a>
  </div>
  
  <p style="color: #9ca3af; font-size: 12px; text-align: center; margin: 0;">
    A solidariedade está a funcionar! ❤️<br>
    DoaAngola - Conectando vidas através da doação de sangue
  </p>
</body>
</html>
  `;
};

const generateDonationCompletedEmail = (
  patientName: string,
  hospitalName: string,
  donatedCount: number,
  totalNeeded: number,
  volumeDonated: number,
  volumeNeeded: number,
  trackingUrl: string
): string => {
  const safePatientName = sanitizeString(patientName);
  const safeHospitalName = sanitizeString(hospitalName);
  
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #1f2937; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: linear-gradient(135deg, #fce7f3 0%, #fbcfe8 100%); border-radius: 16px; padding: 32px; margin-bottom: 24px;">
    <h1 style="color: #be185d; margin: 0 0 8px 0; font-size: 28px;">❤️ Doação Realizada!</h1>
    <p style="color: #be185d; margin: 0; font-size: 18px; font-weight: 500;">Um doador concluiu a doação${safePatientName ? ` para ${safePatientName}` : ''}!</p>
  </div>
  
  <div style="background: #f9fafb; border-radius: 12px; padding: 24px; margin-bottom: 24px;">
    <h2 style="color: #374151; margin: 0 0 16px 0; font-size: 16px; font-weight: 600;">📊 Progresso do Pedido</h2>
    ${generateProgressBar(donatedCount, totalNeeded)}
    <p style="color: #6b7280; margin: 12px 0 0 0; font-size: 14px;">
      <strong style="color: #dc2626;">${donatedCount}</strong> de <strong>${totalNeeded}</strong> doações realizadas
    </p>
    <p style="color: #6b7280; margin: 8px 0 0 0; font-size: 14px;">
      Volume doado: <strong style="color: #059669;">${volumeDonated}ml</strong> / ${volumeNeeded}ml
    </p>
  </div>
  
  <div style="background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 12px; padding: 16px; margin-bottom: 24px; text-align: center;">
    <p style="color: #065f46; margin: 0; font-size: 14px;">
      ✨ Cada doação faz a diferença.<br>
      Obrigado por confiar no DoaAngola!
    </p>
  </div>
  
  <div style="text-align: center; margin-bottom: 24px;">
    <a href="${trackingUrl}" style="display: inline-block; background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%); color: white; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; font-size: 16px;">
      Acompanhar Pedido
    </a>
  </div>
  
  <p style="color: #9ca3af; font-size: 12px; text-align: center; margin: 0;">
    Mais uma vida sendo salva! 🩸<br>
    DoaAngola - Conectando vidas através da doação de sangue
  </p>
</body>
</html>
  `;
};

const generateRequestCompletedEmail = (
  patientName: string,
  hospitalName: string,
  totalDonors: number,
  totalVolume: number,
  volumeNeeded: number,
  trackingUrl: string
): string => {
  const safePatientName = sanitizeString(patientName);
  const safeHospitalName = sanitizeString(hospitalName);
  
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #1f2937; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%); border-radius: 16px; padding: 32px; margin-bottom: 24px;">
    <h1 style="color: #065f46; margin: 0 0 8px 0; font-size: 28px;">🎊 Pedido Concluído!</h1>
    <p style="color: #065f46; margin: 0; font-size: 18px; font-weight: 500;">A meta de doação${safePatientName ? ` para ${safePatientName}` : ''} foi atingida!</p>
  </div>
  
  <div style="background: #f9fafb; border-radius: 12px; padding: 24px; margin-bottom: 24px;">
    <div style="display: flex; justify-content: center; margin-bottom: 16px;">
      <div style="background: #059669; color: white; border-radius: 50%; width: 64px; height: 64px; display: flex; align-items: center; justify-content: center; font-size: 32px;">
        ✓
      </div>
    </div>
    
    <table style="width: 100%; border-collapse: collapse;">
      <tr>
        <td style="padding: 12px 0; color: #6b7280; font-size: 14px; border-bottom: 1px solid #e5e7eb;">✅ Total de doadores</td>
        <td style="padding: 12px 0; color: #059669; font-size: 18px; font-weight: 700; text-align: right; border-bottom: 1px solid #e5e7eb;">${totalDonors}</td>
      </tr>
      <tr>
        <td style="padding: 12px 0; color: #6b7280; font-size: 14px; border-bottom: 1px solid #e5e7eb;">✅ Volume total</td>
        <td style="padding: 12px 0; color: #059669; font-size: 18px; font-weight: 700; text-align: right; border-bottom: 1px solid #e5e7eb;">${totalVolume}ml</td>
      </tr>
      <tr>
        <td style="padding: 12px 0; color: #6b7280; font-size: 14px;">✅ Meta</td>
        <td style="padding: 12px 0; color: #059669; font-size: 18px; font-weight: 700; text-align: right;">${volumeNeeded}ml</td>
      </tr>
    </table>
  </div>
  
  <div style="background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 12px; padding: 20px; margin-bottom: 24px; text-align: center;">
    <p style="color: #065f46; margin: 0; font-size: 16px; font-weight: 500;">
      🏥 O hospital ${safeHospitalName} tem agora o sangue necessário.
    </p>
    <p style="color: #059669; margin: 8px 0 0 0; font-size: 14px;">
      Obrigado por confiar no DoaAngola!
    </p>
  </div>
  
  <div style="text-align: center; margin-bottom: 24px;">
    <a href="${trackingUrl}" style="display: inline-block; background: linear-gradient(135deg, #059669 0%, #047857 100%); color: white; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; font-size: 16px;">
      Ver Detalhes
    </a>
  </div>
  
  <p style="color: #9ca3af; font-size: 12px; text-align: center; margin: 0;">
    A solidariedade venceu! 🎉<br>
    DoaAngola - Conectando vidas através da doação de sangue
  </p>
</body>
</html>
  `;
};

// =============================================================================
// MAIN HANDLER
// =============================================================================

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const body: FamilyUpdateRequest = await req.json();
    const { request_id, update_type } = body;

    // =============================================================================
    // INPUT VALIDATION
    // =============================================================================
    const errors: ValidationError[] = [];

    const requestIdError = validateUUID(request_id, "request_id", true);
    if (requestIdError) errors.push(requestIdError);

    const updateTypeError = validateEnum(update_type, "update_type", VALID_UPDATE_TYPES, true);
    if (updateTypeError) errors.push(updateTypeError);

    if (errors.length > 0) {
      console.error("Validation errors:", errors);
      return new Response(
        JSON.stringify({ error: "Dados inválidos", details: errors }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Fetch request data
    const { data: request, error: requestError } = await supabase
      .from("hospital_requests")
      .select("*")
      .eq("id", request_id)
      .single();

    if (requestError || !request) {
      console.error("Request not found:", requestError);
      return new Response(
        JSON.stringify({ error: "Pedido não encontrado" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Only send notifications for family requests with valid email
    if (request.source !== "family") {
      console.log("Skipping notification - not a family request");
      return new Response(
        JSON.stringify({ message: "Notificação ignorada - não é pedido de familiar" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!request.contact_email) {
      console.log("Skipping notification - no contact email");
      return new Response(
        JSON.stringify({ message: "Notificação ignorada - sem email de contacto" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate email format before sending
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(request.contact_email)) {
      console.log("Skipping notification - invalid email format");
      return new Response(
        JSON.stringify({ message: "Notificação ignorada - email inválido" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Fetch volunteer stats
    const { data: volunteers, error: volunteersError } = await supabase
      .from("request_volunteers")
      .select("status, outcome")
      .eq("request_id", request_id);

    if (volunteersError) {
      console.error("Error fetching volunteers:", volunteersError);
    }

    const confirmedCount = volunteers?.filter(v => 
      v.status === "confirmed" || v.status === "donated"
    ).length || 0;
    
    const donatedCount = volunteers?.filter(v => 
      v.outcome === "donated"
    ).length || 0;

    // Calculate volumes
    const volumePerDonation = 450;
    const volumeDonated = donatedCount * volumePerDonation;
    const volumeNeeded = request.quantity_needed;
    const donorsNeeded = Math.ceil(volumeNeeded / volumePerDonation);

    // Generate tracking URL
    const appUrl = Deno.env.get("APP_URL") || "https://id-preview--6e41feb2-059c-43e2-a9bc-40a07a986c62.lovable.app";
    const trackingUrl = `${appUrl}/track-request?code=${encodeURIComponent(request.tracking_code || "")}`;

    let emailHtml = "";
    let emailSubject = "";
    const safePatientName = sanitizeString(request.patient_name);

    switch (update_type) {
      case "volunteer_confirmed":
        emailSubject = `🎉 Novo doador para ${safePatientName || "o seu pedido"} - DoaAngola`;
        emailHtml = generateVolunteerConfirmedEmail(
          request.patient_name || "",
          request.hospital_name,
          request.blood_type,
          confirmedCount,
          donorsNeeded,
          trackingUrl
        );
        break;

      case "donation_completed":
        emailSubject = `❤️ Doação realizada para ${safePatientName || "o seu pedido"} - DoaAngola`;
        emailHtml = generateDonationCompletedEmail(
          request.patient_name || "",
          request.hospital_name,
          donatedCount,
          donorsNeeded,
          volumeDonated,
          volumeNeeded,
          trackingUrl
        );
        break;

      case "request_completed":
        emailSubject = `🎊 Pedido concluído - ${safePatientName || "Meta atingida"} - DoaAngola`;
        emailHtml = generateRequestCompletedEmail(
          request.patient_name || "",
          request.hospital_name,
          donatedCount,
          volumeDonated,
          volumeNeeded,
          trackingUrl
        );
        break;
    }

    // Send email via Resend
    const { data: emailData, error: emailError } = await resend.emails.send({
      from: "DoaAngola <noreply@resend.dev>",
      to: [request.contact_email],
      subject: emailSubject.slice(0, 200), // Limit subject length
      html: emailHtml,
    });

    if (emailError) {
      console.error("Error sending email:", emailError);
      return new Response(
        JSON.stringify({ error: "Erro ao enviar email", details: emailError }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Family notification sent: ${update_type} for request ${request_id} to ${request.contact_email}`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: "Notificação enviada com sucesso",
        email_id: emailData?.id 
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error: any) {
    console.error("Error in notify-family-update:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
