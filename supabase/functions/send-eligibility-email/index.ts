import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface EligibilityEmailRequest {
  donor_email: string;
  donor_name: string;
  blood_type: string;
  gender: string;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { donor_email, donor_name, blood_type, gender }: EligibilityEmailRequest = await req.json();

    console.log(`Sending eligibility email to ${donor_email}`);

    const nextDonationDays = gender === "male" ? 90 : 120;
    const genderText = gender === "male" ? "masculino" : "feminino";

    const emailResponse = await resend.emails.send({
      from: "DoaAngola <onboarding@resend.dev>",
      to: [donor_email],
      subject: "🎉 Boas notícias! Você já pode doar sangue novamente",
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background: #f5f5f5; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 40px 30px; text-align: center; border-radius: 16px 16px 0 0; }
            .header h1 { margin: 0; font-size: 28px; }
            .header .emoji { font-size: 48px; margin-bottom: 16px; }
            .content { background: #fff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; }
            .highlight-box { background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%); padding: 24px; border-radius: 12px; text-align: center; margin: 24px 0; border: 2px solid #f59e0b; }
            .highlight-box .title { font-size: 20px; font-weight: bold; color: #92400e; margin: 0 0 8px; }
            .highlight-box .subtitle { color: #b45309; margin: 0; }
            .blood-badge { display: inline-block; background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%); color: white; padding: 12px 24px; border-radius: 30px; font-size: 24px; font-weight: bold; margin: 16px 0; }
            .benefits { background: #f0fdf4; padding: 24px; border-radius: 12px; margin: 24px 0; }
            .benefits h3 { color: #166534; margin: 0 0 16px; font-size: 18px; }
            .benefits ul { margin: 0; padding-left: 20px; }
            .benefits li { margin: 10px 0; color: #15803d; }
            .tips-box { background: #eff6ff; padding: 24px; border-radius: 12px; margin: 24px 0; border-left: 4px solid #3b82f6; }
            .tips-box h3 { color: #1e40af; margin: 0 0 16px; font-size: 18px; }
            .tips-box ul { margin: 0; padding-left: 20px; }
            .tips-box li { margin: 8px 0; color: #1e3a8a; }
            .cta-section { text-align: center; margin: 32px 0; }
            .cta-button { display: inline-block; background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%); color: white; padding: 16px 32px; text-decoration: none; border-radius: 30px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 14px rgba(220, 38, 38, 0.4); }
            .stats { display: flex; justify-content: space-around; margin: 24px 0; padding: 20px; background: #fafafa; border-radius: 12px; }
            .stat { text-align: center; }
            .stat-number { font-size: 28px; font-weight: bold; color: #dc2626; }
            .stat-label { font-size: 12px; color: #6b7280; }
            .footer { text-align: center; padding: 24px; color: #6b7280; font-size: 12px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 16px 16px; background: #fafafa; }
            .footer strong { color: #dc2626; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="emoji">🎉</div>
              <h1>Você pode doar novamente!</h1>
              <p style="margin: 10px 0 0; opacity: 0.9;">Seu período de recuperação terminou</p>
            </div>
            <div class="content">
              <p>Olá <strong>${donor_name}</strong>,</p>
              
              <div class="highlight-box">
                <p class="title">Seu corpo está pronto para uma nova doação!</p>
                <p class="subtitle">Os ${nextDonationDays} dias de intervalo recomendados já passaram</p>
              </div>
              
              <p style="text-align: center;">Seu tipo sanguíneo:</p>
              <p style="text-align: center;"><span class="blood-badge">${blood_type}</span></p>
              
              <div class="benefits">
                <h3>❤️ Por que doar sangue?</h3>
                <ul>
                  <li><strong>Salva até 4 vidas</strong> com uma única doação</li>
                  <li><strong>É seguro</strong> - materiais descartáveis e equipe especializada</li>
                  <li><strong>Faz bem à saúde</strong> - estimula a renovação celular</li>
                  <li><strong>Leva apenas 30 minutos</strong> do seu dia</li>
                </ul>
              </div>
              
              <div class="stats">
                <div class="stat">
                  <div class="stat-number">1</div>
                  <div class="stat-label">doação</div>
                </div>
                <div class="stat">
                  <div class="stat-number">=</div>
                  <div class="stat-label"></div>
                </div>
                <div class="stat">
                  <div class="stat-number">4</div>
                  <div class="stat-label">vidas salvas</div>
                </div>
              </div>
              
              <div class="tips-box">
                <h3>📋 Dicas antes de doar</h3>
                <ul>
                  <li>Durma bem na noite anterior (pelo menos 6 horas)</li>
                  <li>Evite alimentos gordurosos nas 3 horas que antecedem a doação</li>
                  <li>Beba bastante água e líquidos</li>
                  <li>Não esteja em jejum - faça uma refeição leve</li>
                  <li>Traga um documento de identidade com foto</li>
                </ul>
              </div>
              
              <div class="cta-section">
                <p style="color: #6b7280; margin-bottom: 16px;">Pronto para fazer a diferença?</p>
                <a href="#" class="cta-button">
                  🩸 Agendar Minha Doação
                </a>
              </div>
              
              <p style="text-align: center; color: #9ca3af; font-size: 14px; margin-top: 24px;">
                Lembre-se: doadores do gênero ${genderText} podem doar a cada ${nextDonationDays} dias.
              </p>
            </div>
            <div class="footer">
              <p><strong>DoaAngola</strong> - Conectando doadores, salvando vidas</p>
              <p>Você recebeu este email porque está cadastrado como doador de sangue.</p>
              <p>Para alterar suas preferências de notificação, acesse as configurações do seu perfil.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    });

    console.log("Eligibility email sent successfully:", emailResponse);

    return new Response(
      JSON.stringify({ success: true, message: "Eligibility email sent" }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (error: any) {
    console.error("Error sending eligibility email:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
