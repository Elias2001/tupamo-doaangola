import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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

function validateString(
  value: unknown, 
  field: string, 
  options: { minLength?: number; maxLength?: number; required?: boolean } = {}
): ValidationError | null {
  const { minLength = 0, maxLength = 1000, required = false } = options;
  
  if (value === undefined || value === null || value === "") {
    if (required) {
      return { field, message: `${field} é obrigatório` };
    }
    return null;
  }
  
  if (typeof value !== "string") {
    return { field, message: `${field} deve ser uma string` };
  }
  
  const trimmed = value.trim();
  if (required && trimmed.length === 0) {
    return { field, message: `${field} é obrigatório` };
  }
  
  if (trimmed.length < minLength) {
    return { field, message: `${field} deve ter pelo menos ${minLength} caracteres` };
  }
  
  if (trimmed.length > maxLength) {
    return { field, message: `${field} deve ter menos de ${maxLength} caracteres` };
  }
  
  return null;
}

function validatePhone(value: unknown, field: string): ValidationError | null {
  if (!value) return null;
  
  if (typeof value !== "string") {
    return { field, message: `${field} deve ser uma string` };
  }
  
  const cleaned = value.replace(/\D/g, "");
  if (cleaned.length < 9 || cleaned.length > 15) {
    return { field, message: `${field} inválido` };
  }
  
  return null;
}

function validateArray(
  value: unknown, 
  field: string, 
  options: { minLength?: number; maxLength?: number; required?: boolean } = {}
): ValidationError | null {
  const { minLength = 0, maxLength = 1000, required = false } = options;
  
  if (!Array.isArray(value)) {
    if (required) {
      return { field, message: `${field} deve ser uma lista` };
    }
    return null;
  }
  
  if (required && value.length === 0) {
    return { field, message: `${field} não pode estar vazio` };
  }
  
  if (value.length < minLength) {
    return { field, message: `${field} deve ter pelo menos ${minLength} itens` };
  }
  
  if (value.length > maxLength) {
    return { field, message: `${field} deve ter no máximo ${maxLength} itens` };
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

interface SMSRecipient {
  phone: string;
  name?: string;
}

interface BulkSMSRequest {
  recipients: SMSRecipient[];
  message: string;
  channel: "sms" | "whatsapp";
}

// =============================================================================
// MAIN HANDLER
// =============================================================================

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Check for Twilio credentials
    const twilioSid = Deno.env.get("TWILIO_ACCOUNT_SID");
    const twilioToken = Deno.env.get("TWILIO_AUTH_TOKEN");
    const twilioPhone = Deno.env.get("TWILIO_PHONE_NUMBER");
    const hasTwilio = twilioSid && twilioToken && twilioPhone;

    const body = await req.json();
    const { recipients, message, channel } = body as BulkSMSRequest;

    // =============================================================================
    // INPUT VALIDATION
    // =============================================================================
    const errors: ValidationError[] = [];

    const recipientsError = validateArray(recipients, "recipients", { required: true, minLength: 1, maxLength: 500 });
    if (recipientsError) errors.push(recipientsError);

    const messageError = validateString(message, "message", { required: true, minLength: 1, maxLength: 1600 });
    if (messageError) errors.push(messageError);

    const channelError = validateEnum(channel, "channel", ["sms", "whatsapp"], true);
    if (channelError) errors.push(channelError);

    // Validate each recipient
    if (Array.isArray(recipients)) {
      recipients.forEach((recipient, index) => {
        if (typeof recipient !== "object" || recipient === null) {
          errors.push({ field: `recipients[${index}]`, message: "Destinatário inválido" });
          return;
        }
        
        const phoneError = validatePhone(recipient.phone, `recipients[${index}].phone`);
        if (phoneError) errors.push(phoneError);
        
        if (recipient.phone && typeof recipient.phone === "string") {
          const cleaned = recipient.phone.replace(/\D/g, "");
          if (cleaned.length < 9) {
            errors.push({ field: `recipients[${index}].phone`, message: "Número de telefone muito curto" });
          }
        }
        
        if (recipient.name !== undefined && recipient.name !== null) {
          const nameError = validateString(recipient.name, `recipients[${index}].name`, { maxLength: 100 });
          if (nameError) errors.push(nameError);
        }
      });
    }

    if (errors.length > 0) {
      console.error("Validation errors:", errors);
      return new Response(
        JSON.stringify({ error: "Dados inválidos", details: errors }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // =============================================================================
    // PROCESS SMS/WHATSAPP
    // =============================================================================
    console.log(`Processing ${channel.toUpperCase()} request for ${recipients.length} recipient(s)`);
    console.log(`Message length: ${message.length} chars`);

    const results: Array<{ phone: string; success: boolean; error?: string; simulated?: boolean }> = [];

    for (const recipient of recipients) {
      if (!recipient.phone) {
        results.push({ phone: "unknown", success: false, error: "No phone number" });
        continue;
      }

      // Clean phone number
      const cleanPhone = recipient.phone.replace(/\D/g, "");
      
      if (cleanPhone.length < 9) {
        results.push({ phone: recipient.phone, success: false, error: "Invalid phone number" });
        continue;
      }

      if (hasTwilio) {
        // Real Twilio integration
        try {
          const toNumber = channel === "whatsapp" 
            ? `whatsapp:+${cleanPhone}` 
            : `+${cleanPhone}`;
          const fromNumber = channel === "whatsapp"
            ? `whatsapp:${twilioPhone}`
            : twilioPhone;

          const twilioResponse = await fetch(
            `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`,
            {
              method: "POST",
              headers: {
                "Authorization": `Basic ${btoa(`${twilioSid}:${twilioToken}`)}`,
                "Content-Type": "application/x-www-form-urlencoded",
              },
              body: new URLSearchParams({
                To: toNumber,
                From: fromNumber!,
                Body: message.slice(0, 1600), // Ensure max length
              }),
            }
          );

          const twilioResult = await twilioResponse.json();

          if (twilioResponse.ok) {
            console.log(`✅ ${channel.toUpperCase()} sent to ${recipient.phone}`);
            results.push({ phone: recipient.phone, success: true });
          } else {
            console.error(`❌ Failed to send to ${recipient.phone}:`, twilioResult);
            results.push({ phone: recipient.phone, success: false, error: twilioResult.message });
          }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : "Unknown error";
          console.error(`❌ Error sending to ${recipient.phone}:`, errorMessage);
          results.push({ phone: recipient.phone, success: false, error: errorMessage });
        }
      } else {
        // Simulated mode - just log
        console.log(`📱 [SIMULATED ${channel.toUpperCase()}] To: ${recipient.phone}`);
        console.log(`   Name: ${recipient.name || "Unknown"}`);
        console.log(`   Message: ${message.substring(0, 50)}...`);
        results.push({ phone: recipient.phone, success: true, simulated: true });
      }
    }

    const successCount = results.filter(r => r.success).length;
    const failCount = results.filter(r => !r.success).length;

    console.log(`Completed: ${successCount} success, ${failCount} failed`);

    return new Response(
      JSON.stringify({
        success: true,
        mode: hasTwilio ? "live" : "simulated",
        sent: successCount,
        failed: failCount,
        results,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error in send-sms:", errorMessage);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});
