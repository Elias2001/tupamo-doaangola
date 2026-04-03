import { z } from "zod";

// Blood type validation
export const bloodTypeSchema = z.enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"], {
  errorMap: () => ({ message: "Tipo sanguíneo inválido" }),
});

// Urgency level validation
export const urgencyLevelSchema = z.enum(["low", "medium", "high", "critical"], {
  errorMap: () => ({ message: "Nível de urgência inválido" }),
});

// Phone validation (Angolan format: +244 9XX XXX XXX)
export const phoneSchema = z
  .string()
  .trim()
  .transform((val) => val.replace(/\s/g, "")) // Remove spaces for validation
  .refine(
    (val) => !val || /^(\+244)?9\d{8}$/.test(val),
    { message: "Número de telefone inválido. Formato: 9XX XXX XXX" }
  )
  .optional()
  .or(z.literal(""));

/**
 * Formats an Angolan phone number as user types
 * Input: 923456789 or +244923456789
 * Output: 923 456 789
 */
export function formatAngolaPhone(value: string): string {
  // Remove all non-digit characters except +
  const cleaned = value.replace(/[^\d+]/g, "");
  
  // Remove +244 prefix if present for formatting
  let digits = cleaned.startsWith("+244") ? cleaned.slice(4) : cleaned.startsWith("244") ? cleaned.slice(3) : cleaned;
  
  // Only keep first 9 digits
  digits = digits.slice(0, 9);
  
  // Format as XXX XXX XXX
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)} ${digits.slice(3)}`;
  return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
}

// Email validation
export const emailSchema = z
  .string()
  .trim()
  .email({ message: "Email inválido" })
  .max(255, { message: "Email deve ter menos de 255 caracteres" });

// Name validation
export const nameSchema = z
  .string()
  .trim()
  .min(2, { message: "Nome deve ter pelo menos 2 caracteres" })
  .max(100, { message: "Nome deve ter menos de 100 caracteres" })
  .regex(/^[a-zA-ZÀ-ÿ\s'-]+$/, { message: "Nome contém caracteres inválidos" });

// Hospital name validation
export const hospitalNameSchema = z
  .string()
  .trim()
  .min(3, { message: "Nome do hospital deve ter pelo menos 3 caracteres" })
  .max(200, { message: "Nome do hospital deve ter menos de 200 caracteres" });

// City validation
export const citySchema = z
  .string()
  .trim()
  .min(2, { message: "Cidade deve ter pelo menos 2 caracteres" })
  .max(100, { message: "Cidade deve ter menos de 100 caracteres" });

// Address validation
export const addressSchema = z
  .string()
  .trim()
  .max(300, { message: "Endereço deve ter menos de 300 caracteres" })
  .optional()
  .or(z.literal(""));

// Quantity validation
export const quantitySchema = z
  .number()
  .int({ message: "Quantidade deve ser um número inteiro" })
  .positive({ message: "Quantidade deve ser positiva" })
  .max(50000, { message: "Quantidade máxima é 50000ml" });

// Date validation
export const futureDateSchema = z
  .string()
  .refine((val) => !val || new Date(val) > new Date(), {
    message: "Data deve ser no futuro",
  });

// Notes/reason validation
export const notesSchema = z
  .string()
  .trim()
  .max(1000, { message: "Notas devem ter menos de 1000 caracteres" })
  .optional()
  .or(z.literal(""));

// =============================================================================
// FORM SCHEMAS
// =============================================================================

// Hospital Request Schema
export const hospitalRequestSchema = z.object({
  hospital_name: hospitalNameSchema,
  blood_type: bloodTypeSchema,
  quantity_needed: quantitySchema,
  urgency: urgencyLevelSchema,
  patient_name: nameSchema.optional().or(z.literal("")),
  reason: notesSchema,
  city: citySchema.optional().or(z.literal("")),
  contact_phone: phoneSchema,
  contact_email: emailSchema.optional().or(z.literal("")),
  required_by: z.string().optional(),
  terms_accepted: z.boolean().refine((val) => val === true, {
    message: "Você deve aceitar os termos",
  }),
});

export type HospitalRequestInput = z.infer<typeof hospitalRequestSchema>;

// Family Request Schema
export const familyRequestSchema = z.object({
  hospital_name: hospitalNameSchema,
  blood_type: bloodTypeSchema,
  quantity_needed: quantitySchema,
  urgency: urgencyLevelSchema,
  patient_name: nameSchema,
  reason: z
    .string()
    .trim()
    .min(10, { message: "Descreva o motivo com pelo menos 10 caracteres" })
    .max(1000, { message: "Motivo deve ter menos de 1000 caracteres" }),
  city: citySchema,
  contact_phone: z
    .string()
    .trim()
    .min(10, { message: "Telefone de contacto é obrigatório" }),
  contact_email: emailSchema,
  terms_accepted: z.boolean().refine((val) => val === true, {
    message: "Você deve aceitar os termos",
  }),
});

export type FamilyRequestInput = z.infer<typeof familyRequestSchema>;

// Weight validation (min 50kg to donate)
export const weightSchema = z
  .number()
  .min(50, { message: "Peso mínimo para doar é 50kg" })
  .max(300, { message: "Peso inválido" })
  .optional();

// =============================================================================
// PASSWORD VALIDATION
// =============================================================================

/**
 * Strong password schema requiring:
 * - Minimum 8 characters
 * - At least one uppercase letter
 * - At least one lowercase letter
 * - At least one number
 * - At least one special character
 */
export const strongPasswordSchema = z
  .string()
  .min(8, { message: "A senha deve ter no mínimo 8 caracteres" })
  .regex(/[A-Z]/, { message: "A senha deve conter pelo menos uma letra maiúscula" })
  .regex(/[a-z]/, { message: "A senha deve conter pelo menos uma letra minúscula" })
  .regex(/[0-9]/, { message: "A senha deve conter pelo menos um número" })
  .regex(/[^A-Za-z0-9]/, { message: "A senha deve conter pelo menos um caractere especial (!@#$%^&*)" });

/**
 * Returns password strength info for UI feedback
 */
export function getPasswordStrength(password: string): {
  score: number; // 0-5
  label: string;
  color: string;
} {
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[a-z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (score <= 1) return { score, label: "Muito fraca", color: "destructive" };
  if (score === 2) return { score, label: "Fraca", color: "destructive" };
  if (score === 3) return { score, label: "Razoável", color: "warning" };
  if (score === 4) return { score, label: "Forte", color: "success" };
  return { score, label: "Muito forte", color: "success" };
}

// Emergency contact phone validation (Angolan format)
export const emergencyPhoneSchema = z
  .string()
  .trim()
  .min(9, { message: "Telefone de emergência é obrigatório" })
  .refine(
    (val) => /^(\+244)?9\d{8}$/.test(val.replace(/\s/g, "")),
    { message: "Número de telefone inválido. Formato: 9XX XXX XXX" }
  );

// Donor Registration Schema (multi-step)
export const donorRegistrationSchema = z.object({
  // Step 1: Personal Data
  full_name: nameSchema,
  email: emailSchema,
  phone: phoneSchema,
  date_of_birth: z
    .string()
    .refine(
      (val) => {
        const date = new Date(val);
        const age = (Date.now() - date.getTime()) / (1000 * 60 * 60 * 24 * 365);
        return age >= 18 && age <= 65;
      },
      { message: "Doador deve ter entre 18 e 65 anos" }
    ),
  gender: z.enum(["male", "female"], {
    errorMap: () => ({ message: "Gênero inválido" }),
  }),
  
  // Step 2: Location
  city: citySchema,
  address: addressSchema,
  
  // Step 3: Health Info (self-declared)
  blood_type: bloodTypeSchema.optional(), // Optional - can be verified by hospital later
  weight_kg: z.coerce.number().min(50, { message: "Peso mínimo para doar é 50kg" }).max(300).optional(),
  has_chronic_conditions: z.boolean().default(false),
  chronic_conditions_notes: z.string().max(500).optional(),
  current_medications: z.string().max(500).optional(),
  
  // Step 4: Emergency Contact
  emergency_contact_name: z.string().trim().min(2, { message: "Nome do contato é obrigatório" }).max(100).optional(),
  emergency_contact_phone: z.string().trim().optional(),
  
  // Step 5: Terms
  terms_accepted: z.boolean().refine((val) => val === true, {
    message: "Você deve aceitar os termos de uso",
  }),
  notification_consent: z.boolean().default(true),
});

export type DonorRegistrationInput = z.infer<typeof donorRegistrationSchema>;

// Campaign Schema
export const campaignSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, { message: "Título deve ter pelo menos 5 caracteres" })
    .max(100, { message: "Título deve ter menos de 100 caracteres" }),
  description: z
    .string()
    .trim()
    .min(20, { message: "Descrição deve ter pelo menos 20 caracteres" })
    .max(2000, { message: "Descrição deve ter menos de 2000 caracteres" }),
  blood_type: bloodTypeSchema.optional().nullable(),
  goal_quantity: quantitySchema,
  start_date: z.string().min(1, { message: "Data de início é obrigatória" }),
  end_date: z.string().min(1, { message: "Data de término é obrigatória" }),
  location: citySchema.optional().or(z.literal("")),
});

export type CampaignInput = z.infer<typeof campaignSchema>;

// Donation Schedule Schema
export const donationScheduleSchema = z.object({
  scheduled_date: z.string().refine(
    (val) => {
      const date = new Date(val);
      return date > new Date();
    },
    { message: "Data deve ser no futuro" }
  ),
  location: z
    .string()
    .trim()
    .min(3, { message: "Local é obrigatório" })
    .max(200, { message: "Local deve ter menos de 200 caracteres" }),
  notes: notesSchema,
});

export type DonationScheduleInput = z.infer<typeof donationScheduleSchema>;

// Tracking Code Schema
export const trackingCodeSchema = z.object({
  tracking_code: z
    .string()
    .trim()
    .regex(/^BL-[A-Z0-9]{8}$/, {
      message: "Código de rastreio inválido. Formato: BL-XXXXXXXX",
    }),
});

export type TrackingCodeInput = z.infer<typeof trackingCodeSchema>;

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

/**
 * Validates data against a schema and returns formatted errors
 */
export function validateInput<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): { success: true; data: T } | { success: false; errors: Record<string, string> } {
  const result = schema.safeParse(data);

  if (result.success) {
    return { success: true, data: result.data };
  }

  const errors: Record<string, string> = {};
  result.error.errors.forEach((err) => {
    const path = err.path.join(".");
    if (!errors[path]) {
      errors[path] = err.message;
    }
  });

  return { success: false, errors };
}

/**
 * Sanitizes a string to prevent XSS attacks
 */
export function sanitizeString(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");
}

/**
 * Validates and encodes a string for URL parameters
 */
export function sanitizeUrlParam(str: string): string {
  return encodeURIComponent(str.trim().slice(0, 500));
}
