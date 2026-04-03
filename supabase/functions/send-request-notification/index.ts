import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface NotificationRequest {
  request_id: string;
  status: "approved" | "rejected";
  validation_notes?: string;
}

// Validate UUID format
function isValidUUID(id: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRegex.test(id);
}

const handler = async (req: Request): Promise<Response> => {
  console.log("send-request-notification: Received request");

  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // SECURITY: Validate authorization header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      console.error("Missing or invalid authorization header");
      return new Response(
        JSON.stringify({ error: "Não autorizado" }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Validate the caller's session
    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user: callingUser }, error: userError } = await userClient.auth.getUser();
    if (userError || !callingUser) {
      console.error("Invalid user session:", userError);
      return new Response(
        JSON.stringify({ error: "Sessão inválida" }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Check if caller has manager/admin permissions
    const adminClient = createClient(supabaseUrl, supabaseServiceKey);
    
    const { data: callerRoles } = await adminClient
      .from("user_roles")
      .select("role")
      .eq("user_id", callingUser.id);
    
    const isAdmin = callerRoles?.some((r) => r.role === "admin");
    
    // Also check org membership
    const { data: orgMembership } = await adminClient
      .from("organization_members")
      .select("role")
      .eq("user_id", callingUser.id)
      .maybeSingle();
    
    const isOrgManager = orgMembership?.role === "admin" || orgMembership?.role === "manager";
    
    if (!isAdmin && !isOrgManager) {
      console.error("User lacks permission:", callingUser.id);
      return new Response(
        JSON.stringify({ error: "Apenas gestores podem enviar notificações de pedidos" }),
        { status: 403, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const { request_id, status, validation_notes }: NotificationRequest = await req.json();
    
    // Validate inputs
    if (!request_id || !isValidUUID(request_id)) {
      return new Response(
        JSON.stringify({ error: "ID do pedido inválido" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }
    
    if (!status || !["approved", "rejected"].includes(status)) {
      return new Response(
        JSON.stringify({ error: "Status inválido" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }
    
    console.log(`User ${callingUser.id} processing notification for request ${request_id}, status: ${status}`);

    // Use the adminClient already created above for fetching request details

    // Fetch request details
    const { data: request, error: fetchError } = await adminClient
      .from("hospital_requests")
      .select("*")
      .eq("id", request_id)
      .single();

    if (fetchError || !request) {
      console.error("Error fetching request:", fetchError);
      throw new Error("Request not found");
    }

    // Only send email for family requests
    if (request.source !== "family") {
      console.log("Skipping: not a family request");
      return new Response(
        JSON.stringify({ message: "No notification needed" }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Use contact_email field first, fallback to contact_info
    const recipientEmail = request.contact_email || request.contact_info;
    
    // Check if we have an email to send to
    if (!recipientEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
      console.log("No valid email found, skipping email notification");
      return new Response(
        JSON.stringify({ message: "No valid email, notification skipped" }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const patientName = request.patient_name || "seu familiar";
    const hospitalName = request.hospital_name;
    const bloodType = request.blood_type || "não especificado";
    const trackingCode = request.tracking_code || "";
    const trackingUrl = `https://esafrtzrpynbbhoqezzg.lovable.app/track-request`;

    let subject: string;
    let htmlContent: string;

    if (status === "approved") {
      subject = "✅ Pedido de Doação de Sangue Aprovado - DoaAngola";
      htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #dc2626, #b91c1c); color: white; padding: 30px; text-align: center; border-radius: 12px 12px 0 0; }
            .content { background: #f8fafc; padding: 30px; border: 1px solid #e2e8f0; }
            .footer { background: #1e293b; color: #94a3b8; padding: 20px; text-align: center; border-radius: 0 0 12px 12px; font-size: 14px; }
            .success-badge { background: #dcfce7; color: #166534; padding: 12px 24px; border-radius: 8px; display: inline-block; font-weight: bold; margin: 20px 0; }
            .info-box { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #dc2626; }
            .tracking-box { background: #eff6ff; padding: 20px; border-radius: 8px; margin: 20px 0; text-align: center; border: 2px dashed #3b82f6; }
            .tracking-code { font-size: 24px; font-weight: bold; color: #1d4ed8; font-family: monospace; letter-spacing: 2px; }
            .btn { display: inline-block; background: #dc2626; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold; margin-top: 10px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>❤️ DoaAngola</h1>
              <p>Sistema de Gestão de Doação de Sangue</p>
            </div>
            <div class="content">
              <div class="success-badge">✅ PEDIDO APROVADO</div>
              <p>Olá,</p>
              <p>Temos boas notícias! O seu pedido de doação de sangue para <strong>${patientName}</strong> foi <strong>aprovado</strong> pelo hospital.</p>
              
              <div class="info-box">
                <p><strong>Detalhes do Pedido:</strong></p>
                <p>🏥 Hospital: ${hospitalName}</p>
                <p>🩸 Tipo Sanguíneo: ${bloodType}</p>
                <p>👤 Paciente: ${patientName}</p>
              </div>

              ${trackingCode ? `
              <div class="tracking-box">
                <p style="margin: 0 0 10px 0; color: #64748b;">Código de Acompanhamento:</p>
                <div class="tracking-code">${trackingCode}</div>
                <p style="margin: 15px 0 0 0; font-size: 14px; color: #64748b;">Use este código para acompanhar o estado do pedido</p>
                <a href="${trackingUrl}" class="btn">Acompanhar Pedido</a>
              </div>
              ` : ""}
              
              <p>A necessidade de doação será agora divulgada aos doadores registados no sistema. O hospital entrará em contacto consigo para mais informações.</p>
            </div>
            <div class="footer">
              <p>DoaAngola - Salvando vidas através da doação</p>
              <p>Este é um email automático, por favor não responda.</p>
            </div>
          </div>
        </body>
        </html>
      `;
    } else {
      subject = "❌ Atualização sobre Pedido de Doação - DoaAngola";
      htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #dc2626, #b91c1c); color: white; padding: 30px; text-align: center; border-radius: 12px 12px 0 0; }
            .content { background: #f8fafc; padding: 30px; border: 1px solid #e2e8f0; }
            .footer { background: #1e293b; color: #94a3b8; padding: 20px; text-align: center; border-radius: 0 0 12px 12px; font-size: 14px; }
            .rejected-badge { background: #fee2e2; color: #991b1b; padding: 12px 24px; border-radius: 8px; display: inline-block; font-weight: bold; margin: 20px 0; }
            .info-box { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #dc2626; }
            .reason-box { background: #fef3c7; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #f59e0b; }
            .tracking-box { background: #f1f5f9; padding: 20px; border-radius: 8px; margin: 20px 0; text-align: center; }
            .tracking-code { font-size: 20px; font-weight: bold; color: #475569; font-family: monospace; letter-spacing: 2px; }
            .btn { display: inline-block; background: #dc2626; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold; margin-top: 10px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>❤️ DoaAngola</h1>
              <p>Sistema de Gestão de Doação de Sangue</p>
            </div>
            <div class="content">
              <div class="rejected-badge">❌ PEDIDO NÃO APROVADO</div>
              <p>Olá,</p>
              <p>Infelizmente, o seu pedido de doação de sangue para <strong>${patientName}</strong> não foi aprovado pelo hospital <strong>${hospitalName}</strong>.</p>
              
              ${validation_notes ? `
              <div class="reason-box">
                <p><strong>⚠️ Motivo:</strong></p>
                <p>${validation_notes}</p>
              </div>
              ` : ""}

              ${trackingCode ? `
              <div class="tracking-box">
                <p style="margin: 0 0 10px 0; color: #64748b;">Código do Pedido:</p>
                <div class="tracking-code">${trackingCode}</div>
              </div>
              ` : ""}
              
              <div class="info-box">
                <p><strong>O que fazer agora?</strong></p>
                <p>• Contacte diretamente o hospital para mais esclarecimentos</p>
                <p>• Verifique se todas as informações foram fornecidas corretamente</p>
                <p>• Pode submeter um novo pedido com informações atualizadas</p>
              </div>
              
              <p style="text-align: center;">
                <a href="${trackingUrl.replace('track-request', 'request-donation')}" class="btn">Fazer Novo Pedido</a>
              </p>
            </div>
            <div class="footer">
              <p>DoaAngola - Salvando vidas através da doação</p>
              <p>Este é um email automático, por favor não responda.</p>
            </div>
          </div>
        </body>
        </html>
      `;
    }

    console.log(`Sending email notification for request ${request_id}`);

    const emailResponse = await resend.emails.send({
      from: "DoaAngola <onboarding@resend.dev>",
      to: [recipientEmail],
      subject: subject,
      html: htmlContent,
    });

    console.log("Email sent successfully for request:", request_id);

    return new Response(
      JSON.stringify({ success: true, message: "Notification sent", data: emailResponse }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );

  } catch (error: any) {
    console.error("Error in send-request-notification:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
