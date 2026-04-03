import { useCallback, useRef } from "react";
import { z } from "zod";
import { sanitizeString } from "@/lib/validations";
import { toast } from "sonner";

interface RateLimitConfig {
  maxAttempts: number;
  windowMs: number;
  key?: string;
}

interface UseSecureFormOptions<T extends z.ZodSchema> {
  schema: T;
  onSuccess: (data: z.infer<T>) => Promise<void> | void;
  onError?: (errors: Record<string, string>) => void;
  sanitize?: boolean;
  rateLimit?: RateLimitConfig;
}

type FormResult<T> =
  | { success: true; data: T }
  | { success: false; errors: Record<string, string> };

interface RateLimitRecord {
  count: number;
  resetTime: number;
  blockedUntil?: number;
}

/**
 * Hook for secure form handling with validation, sanitization, and rate limiting
 */
export function useSecureForm<T extends z.ZodSchema>({
  schema,
  onSuccess,
  onError,
  sanitize = true,
  rateLimit,
}: UseSecureFormOptions<T>) {
  // Store rate limit state in ref to persist across renders
  const rateLimitRef = useRef<RateLimitRecord>({
    count: 0,
    resetTime: 0,
  });

  const checkRateLimit = useCallback((): { allowed: boolean; waitTime: number } => {
    if (!rateLimit) return { allowed: true, waitTime: 0 };

    const now = Date.now();
    const record = rateLimitRef.current;

    // Check if currently blocked
    if (record.blockedUntil && now < record.blockedUntil) {
      const waitTime = Math.ceil((record.blockedUntil - now) / 1000);
      return { allowed: false, waitTime };
    }

    // Reset window if expired
    if (now > record.resetTime) {
      rateLimitRef.current = {
        count: 1,
        resetTime: now + rateLimit.windowMs,
      };
      return { allowed: true, waitTime: 0 };
    }

    // Check if limit exceeded
    if (record.count >= rateLimit.maxAttempts) {
      // Block for the remainder of the window
      const waitTime = Math.ceil((record.resetTime - now) / 1000);
      rateLimitRef.current.blockedUntil = record.resetTime;
      return { allowed: false, waitTime };
    }

    // Increment counter
    rateLimitRef.current.count++;
    return { allowed: true, waitTime: 0 };
  }, [rateLimit]);

  const handleSubmit = useCallback(
    async (formData: unknown): Promise<FormResult<z.infer<T>>> => {
      // Check rate limit before processing
      const rateLimitCheck = checkRateLimit();
      if (!rateLimitCheck.allowed) {
        const message = `Muitas tentativas. Aguarde ${rateLimitCheck.waitTime} segundos.`;
        toast.error(message);
        return { success: false, errors: { _rateLimit: message } };
      }

      // Sanitize string fields if enabled
      let processedData = formData;
      if (sanitize && typeof formData === "object" && formData !== null) {
        processedData = Object.fromEntries(
          Object.entries(formData as Record<string, unknown>).map(
            ([key, value]) => [
              key,
              typeof value === "string" ? sanitizeString(value) : value,
            ]
          )
        );
      }

      // Validate against schema
      const parseResult = schema.safeParse(processedData);

      if (!parseResult.success) {
        // Convert Zod errors to our format
        const errors: Record<string, string> = {};
        parseResult.error.errors.forEach((err) => {
          const path = err.path.join(".");
          if (!errors[path]) {
            errors[path] = err.message;
          }
        });

        // Show first error as toast
        const firstError = Object.values(errors)[0];
        if (firstError) {
          toast.error(firstError);
        }

        // Call custom error handler
        onError?.(errors);
        return { success: false, errors };
      }

      try {
        await onSuccess(parseResult.data);
        return { success: true, data: parseResult.data };
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Erro ao processar formulário";
        toast.error(message);
        return { success: false, errors: { _form: message } };
      }
    },
    [schema, onSuccess, onError, sanitize, checkRateLimit]
  );

  const resetRateLimit = useCallback(() => {
    rateLimitRef.current = { count: 0, resetTime: 0 };
  }, []);

  const getRateLimitStatus = useCallback(() => {
    if (!rateLimit) return { remaining: Infinity, blocked: false, waitTime: 0 };
    
    const now = Date.now();
    const record = rateLimitRef.current;
    
    if (record.blockedUntil && now < record.blockedUntil) {
      return {
        remaining: 0,
        blocked: true,
        waitTime: Math.ceil((record.blockedUntil - now) / 1000),
      };
    }
    
    if (now > record.resetTime) {
      return { remaining: rateLimit.maxAttempts, blocked: false, waitTime: 0 };
    }
    
    return {
      remaining: Math.max(0, rateLimit.maxAttempts - record.count),
      blocked: record.count >= rateLimit.maxAttempts,
      waitTime: record.count >= rateLimit.maxAttempts 
        ? Math.ceil((record.resetTime - now) / 1000) 
        : 0,
    };
  }, [rateLimit]);

  return { handleSubmit, resetRateLimit, getRateLimitStatus };
}

/**
 * Standalone hook for rate limiting (for use outside forms)
 */
export function useRateLimiter(
  maxAttempts: number = 5,
  windowMs: number = 60000
) {
  const attemptsRef = useRef<Map<string, RateLimitRecord>>(new Map());

  const checkRateLimit = useCallback(
    (key: string): { allowed: boolean; remainingAttempts: number; waitTime: number } => {
      const now = Date.now();
      const attempts = attemptsRef.current;
      const record = attempts.get(key);

      if (!record || now > record.resetTime) {
        attempts.set(key, { count: 1, resetTime: now + windowMs });
        return { allowed: true, remainingAttempts: maxAttempts - 1, waitTime: 0 };
      }

      if (record.count >= maxAttempts) {
        const waitTime = Math.ceil((record.resetTime - now) / 1000);
        return { allowed: false, remainingAttempts: 0, waitTime };
      }

      record.count++;
      return { 
        allowed: true, 
        remainingAttempts: maxAttempts - record.count,
        waitTime: 0,
      };
    },
    [maxAttempts, windowMs]
  );

  const resetRateLimit = useCallback((key: string) => {
    attemptsRef.current.delete(key);
  }, []);

  const resetAll = useCallback(() => {
    attemptsRef.current.clear();
  }, []);

  return { checkRateLimit, resetRateLimit, resetAll };
}
