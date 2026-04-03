import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));
const APP_URL = Deno.env.get("SUPABASE_URL")?.replace(".supabase.co", ".lovable.app") || "https://doaangola.app";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ValidationEmailRequest {
  donor_email: string;
  donor_name: string;
  blood_type: string;
  is_eligible: boolean;
  ineligibility_reason?: string | null;
  reassessment_date?: string | null;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { donor_email, donor_name, blood_type, is_eligible, ineligibility_reason, reassessment_date }: ValidationEmailRequest = await req.json();

    console.log(`Sending validation email to ${donor_email}`);

    const eligibilityText = is_eligible
      ? "Você está apto(a) para doar sangue. Obrigado por fazer parte da nossa comunidade de doadores!"
      : `No momento você está temporariamente inapto para doação.${reassessment_date ? ` Você poderá ser reavaliado(a) em ${reassessment_date}.` : ""} Consulte o hospital para mais informações.`;

    const eligibilityBadge = is_eligible
      ? '<span style="background: #dcfce7; color: #166534; padding: 6px 12px; border-radius: 20px; font-size: 14px; font-weight: 600;">✓ Apto para Doação</span>'
      : '<span style="background: #fef3c7; color: #92400e; padding: 6px 12px; border-radius: 20px; font-size: 14px; font-weight: 600;">⏸ Temporariamente Inapto</span>';

    const unsubscribeUrl = `${APP_URL}/unsubscribe?email=${encodeURIComponent(donor_email)}`;

    const emailResponse = await resend.emails.send({
      from: "DoaAngola <onboarding@resend.dev>",
      to: [donor_email],
      subject: `✅ Seu cadastro foi validado - Tipo sanguíneo ${blood_type}`,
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
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%); color: white; padding: 40px 30px; text-align: center; border-radius: 12px 12px 0 0; }
            .header h1 { margin: 0; font-size: 28px; }
            .header p { margin: 10px 0 0; opacity: 0.9; font-size: 16px; }
            .content { background: #fff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; }
            .blood-type-box { background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%); color: white; padding: 30px; border-radius: 12px; text-align: center; margin: 24px 0; }
            .blood-type { font-size: 48px; font-weight: bold; margin: 0; }
            .blood-type-label { font-size: 14px; opacity: 0.9; margin-top: 8px; }
            .info-box { background: #f9fafb; padding: 20px; border-radius: 8px; margin: 20px 0; }
            .eligibility-section { text-align: center; margin: 24px 0; }
            .next-steps { background: #eff6ff; padding: 20px; border-radius: 8px; margin: 24px 0; border-left: 4px solid #3b82f6; }
            .next-steps h3 { margin: 0 0 12px; color: #1e40af; }
            .next-steps ul { margin: 0; padding-left: 20px; }
            .next-steps li { margin: 8px 0; }
            .cta-button { display: inline-block; background: #dc2626; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; margin-top: 20px; }
            .footer { text-align: center; padding: 20px; color: #6b7280; font-size: 12px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 12px 12px; background: #f9fafb; }
            .unsubscribe { margin-top: 16px; padding-top: 16px; border-top: 1px solid #e5e7eb; }
            .unsubscribe a { color: #6b7280; text-decoration: underline; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>✅ Cadastro Validado!</h1>
              <p>Suas informações foram verificadas pelo hospital</p>
            </div>
            <div class="content">
              <p>Olá <strong>${donor_name}</strong>,</p>
              
              <p>Temos ótimas notícias! Seu cadastro como doador de sangue foi verificado e validado pela equipe hospitalar.</p>
              
              <div class="blood-type-box">
                <p class="blood-type">${blood_type}</p>
                <p class="blood-type-label">Seu tipo sanguíneo confirmado</p>
              </div>
              
              <div class="eligibility-section">
                ${eligibilityBadge}
                <p style="margin-top: 16px; color: #6b7280;">${eligibilityText}</p>
              </div>
              
              ${is_eligible ? `
              <div class="next-steps">
                <h3>📋 Próximos Passos</h3>
                <ul>
                  <li>Mantenha seus dados atualizados no aplicativo</li>
                  <li>Fique atento às notificações de campanhas e pedidos urgentes</li>
                  <li>Lembre-se: homens podem doar a cada 90 dias, mulheres a cada 120 dias</li>
                  <li>Alimente-se bem e hidrate-se antes de doar</li>
                </ul>
              </div>
              ` : `
              <div class="info-box">
                <p style="margin: 0 0 12px; color: #6b7280;">
                  Se você tiver dúvidas sobre sua elegibilidade, entre em contato com o hospital ou centro de doação mais próximo para mais informações.
                </p>
                ${reassessment_date ? `
                <p style="margin: 0; padding-top: 12px; border-top: 1px solid #e5e7eb; color: #92400e;">
                  <strong>📅 Data de Reavaliação:</strong> ${reassessment_date}
                </p>
                ` : ''}
              </div>
              `}
              
              <center>
                <a href="${APP_URL}/dashboard" class="cta-button">
                  Acessar Minha Conta
                </a>
              </center>
            </div>
            <div class="footer">
              <p><strong>DoaAngola</strong> - Conectando doadores, salvando vidas</p>
              <p>Este email foi enviado porque você se cadastrou como doador de sangue.</p>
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

    console.log("Validation email sent successfully:", emailResponse);

    return new Response(
      JSON.stringify({ success: true, message: "Validation email sent" }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (error: any) {
    console.error("Error sending validation email:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
