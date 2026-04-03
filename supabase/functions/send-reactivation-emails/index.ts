import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { Resend } from "https://esm.sh/resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));
const APP_URL = Deno.env.get("SUPABASE_URL")?.replace(".supabase.co", ".lovable.app") || "https://doaangola.app";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Motivational messages for reactivation emails
const MOTIVATIONAL_MESSAGES = [
  {
    subject: "🩸 Sentimos sua falta! Vidas esperam por você",
    headline: "Cada gota conta, e a sua faz toda a diferença",
    message: "Faz algum tempo que não nos vemos, mas a necessidade de sangue nunca para. Pacientes em hospitais de todo o país aguardam por doadores como você.",
  },
  {
    subject: "❤️ Você é um herói! Que tal voltar a salvar vidas?",
    headline: "Heróis não usam capa, eles doam sangue",
    message: "Sua última doação ajudou até 4 pessoas. Imagine quantas mais você pode ajudar! O processo é rápido, seguro e pode fazer toda a diferença para quem precisa.",
  },
  {
    subject: "🌟 Sua doação faz a diferença - Volte a doar!",
    headline: "Uma pequena ação, um grande impacto",
    message: "Sabemos que a vida fica corrida, mas reservar 30 minutos pode literalmente salvar vidas. Estamos aqui para tornar sua experiência de doação o mais fácil possível.",
  },
  {
    subject: "💪 Pronto para fazer a diferença novamente?",
    headline: "O sangue não pode ser fabricado, mas você pode doá-lo",
    message: "Você já provou que se importa. Agora, convidamos você a renovar esse compromisso. Os estoques de sangue precisam ser repostos constantemente.",
  },
  {
    subject: "🎯 Meta do mês: Salvar mais vidas com sua ajuda!",
    headline: "Junte-se a nós nesta missão",
    message: "Este mês temos uma meta especial e contamos com doadores experientes como você. Sua participação é fundamental para alcançarmos nosso objetivo de ajudar mais pacientes.",
  },
];

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log("Starting inactive donor reactivation check...");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Find donors who:
    // 1. Haven't donated in 6+ months
    // 2. Haven't received a reactivation email in the last 30 days
    // 3. Are not unsubscribed
    // 4. Have a valid user_id and email
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const { data: inactiveDonors, error: donorsError } = await supabase
      .from("donors")
      .select(`
        id,
        user_id,
        blood_type,
        total_donations,
        last_donation_date,
        reactivation_emails_sent,
        reactivation_status,
        profiles!inner(email, full_name)
      `)
      .not("user_id", "is", null)
      .neq("reactivation_status", "unsubscribed")
      .or(`last_donation_date.is.null,last_donation_date.lt.${sixMonthsAgo.toISOString().split('T')[0]}`)
      .or(`last_reactivation_email_at.is.null,last_reactivation_email_at.lt.${thirtyDaysAgo.toISOString()}`);

    if (donorsError) {
      console.error("Error fetching inactive donors:", donorsError);
      throw donorsError;
    }

    console.log(`Found ${inactiveDonors?.length || 0} inactive donors to reactivate`);

    let emailsSent = 0;
    let donorsUpdated = 0;
    const unsubscribeBaseUrl = `${APP_URL}/unsubscribe`;

    for (const donor of inactiveDonors || []) {
      const profileData = donor.profiles as unknown as { email: string; full_name: string } | { email: string; full_name: string }[];
      const profile = Array.isArray(profileData) ? profileData[0] : profileData;

      if (!profile?.email) continue;

      // Select a motivational message (rotate based on emails sent)
      const messageIndex = (donor.reactivation_emails_sent || 0) % MOTIVATIONAL_MESSAGES.length;
      const motivational = MOTIVATIONAL_MESSAGES[messageIndex];

      const unsubscribeUrl = `${unsubscribeBaseUrl}?email=${encodeURIComponent(profile.email)}`;

      try {
        const donationText = donor.total_donations > 0 
          ? `Você já fez ${donor.total_donations} doação${donor.total_donations > 1 ? 'ões' : ''} e salvou até ${donor.total_donations * 4} vidas!`
          : "Sua primeira doação pode salvar até 4 vidas!";

        const lastDonationText = donor.last_donation_date 
          ? `Sua última doação foi em ${new Date(donor.last_donation_date).toLocaleDateString('pt-BR')}.`
          : "";

        await resend.emails.send({
          from: "DoaAngola <onboarding@resend.dev>",
          to: [profile.email],
          subject: motivational.subject,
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
                body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background: #f5f5f5; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%); color: white; padding: 40px 30px; text-align: center; border-radius: 16px 16px 0 0; }
                .header h1 { margin: 0; font-size: 24px; line-height: 1.3; }
                .header .emoji { font-size: 48px; margin-bottom: 16px; }
                .content { background: #fff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; }
                .motivation-box { background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%); padding: 24px; border-radius: 12px; text-align: center; margin: 24px 0; border: 2px solid #f59e0b; }
                .motivation-box .quote { font-size: 18px; font-weight: 600; color: #92400e; margin: 0; font-style: italic; }
                .stats-box { background: #f0fdf4; padding: 20px; border-radius: 12px; margin: 24px 0; text-align: center; }
                .stats-box .stat { font-size: 28px; font-weight: bold; color: #16a34a; }
                .stats-box .label { font-size: 14px; color: #166534; }
                .blood-badge { display: inline-block; background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%); color: white; padding: 8px 20px; border-radius: 30px; font-size: 18px; font-weight: bold; margin: 16px 0; }
                .cta-section { text-align: center; margin: 32px 0; }
                .cta-button { display: inline-block; background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%); color: white; padding: 16px 32px; text-decoration: none; border-radius: 30px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 14px rgba(220, 38, 38, 0.4); }
                .benefits { background: #eff6ff; padding: 20px; border-radius: 12px; margin: 24px 0; }
                .benefits h3 { color: #1e40af; margin: 0 0 12px; font-size: 16px; }
                .benefits ul { margin: 0; padding-left: 20px; }
                .benefits li { margin: 8px 0; color: #1e3a8a; }
                .footer { text-align: center; padding: 24px; color: #6b7280; font-size: 12px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 16px 16px; background: #fafafa; }
                .footer strong { color: #dc2626; }
                .unsubscribe { margin-top: 16px; padding-top: 16px; border-top: 1px solid #e5e7eb; }
                .unsubscribe a { color: #6b7280; text-decoration: underline; }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="header">
                  <div class="emoji">🩸</div>
                  <h1>${motivational.headline}</h1>
                </div>
                <div class="content">
                  <p>Olá <strong>${profile.full_name}</strong>,</p>
                  
                  <p>${motivational.message}</p>
                  
                  <div class="motivation-box">
                    <p class="quote">"${donationText}"</p>
                    ${lastDonationText ? `<p style="margin: 10px 0 0; color: #b45309; font-size: 14px;">${lastDonationText}</p>` : ''}
                  </div>
                  
                  <p style="text-align: center;">Seu tipo sanguíneo:</p>
                  <p style="text-align: center;"><span class="blood-badge">${donor.blood_type}</span></p>
                  
                  <div class="benefits">
                    <h3>📋 Por que voltar a doar?</h3>
                    <ul>
                      <li>Os estoques de sangue precisam ser repostos a cada 42 dias</li>
                      <li>Não existe substituto artificial para o sangue humano</li>
                      <li>Sua doação pode ajudar em cirurgias, tratamentos e emergências</li>
                      <li>O processo é rápido, seguro e praticamente indolor</li>
                    </ul>
                  </div>
                  
                  <div class="cta-section">
                    <p style="color: #6b7280; margin-bottom: 16px;">Que tal agendar sua próxima doação?</p>
                    <a href="${APP_URL}/dashboard" class="cta-button">
                      🩸 Voltar a Doar
                    </a>
                  </div>
                  
                  <p style="text-align: center; color: #9ca3af; font-size: 14px; margin-top: 24px;">
                    Milhares de pessoas contam com doadores como você. Sua participação faz toda a diferença!
                  </p>
                </div>
                <div class="footer">
                  <p><strong>DoaAngola</strong> - Conectando doadores, salvando vidas</p>
                  <p>Você recebeu este email porque está cadastrado como doador de sangue.</p>
                  <div class="unsubscribe">
                    <p>Para gerenciar suas preferências ou cancelar o recebimento de emails, <a href="${unsubscribeUrl}">clique aqui</a>.</p>
                    <p style="margin-top: 8px; font-size: 11px;">Em conformidade com a Lei Geral de Proteção de Dados (LGPD).</p>
                  </div>
                </div>
              </div>
            </body>
            </html>
          `,
        });

        // Update donor record
        const { error: updateError } = await supabase
          .from("donors")
          .update({
            last_reactivation_email_at: new Date().toISOString(),
            reactivation_emails_sent: (donor.reactivation_emails_sent || 0) + 1,
            reactivation_status: "reactivating",
            updated_at: new Date().toISOString(),
          })
          .eq("id", donor.id);

        if (updateError) {
          console.error(`Error updating donor ${donor.id}:`, updateError);
          continue;
        }

        // Create in-app notification
        if (donor.user_id) {
          await supabase.from("notifications").insert({
            user_id: donor.user_id,
            title: "❤️ Sentimos sua falta!",
            message: "Faz tempo que não nos vemos. Que tal voltar a doar sangue e continuar salvando vidas? Sua participação faz toda a diferença!",
            type: "info",
          });
        }

        emailsSent++;
        donorsUpdated++;
        console.log(`Reactivation email sent to ${profile.email}`);
      } catch (emailError) {
        console.error(`Error sending email to ${profile.email}:`, emailError);
      }
    }

    console.log(`Reactivation completed. Emails sent: ${emailsSent}, Donors updated: ${donorsUpdated}`);

    return new Response(
      JSON.stringify({
        success: true,
        message: "Donor reactivation emails completed",
        emailsSent,
        donorsUpdated,
        timestamp: new Date().toISOString(),
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error: any) {
    console.error("Error in send-reactivation-emails function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
