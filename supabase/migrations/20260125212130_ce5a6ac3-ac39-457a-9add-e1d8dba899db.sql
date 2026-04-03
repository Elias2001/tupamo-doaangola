-- Add reminder tracking columns to appointment_bookings
ALTER TABLE public.appointment_bookings
ADD COLUMN IF NOT EXISTS reminder_sent BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS reminder_sent_at TIMESTAMP WITH TIME ZONE;

-- Create index for efficient reminder queries
CREATE INDEX IF NOT EXISTS idx_appointment_bookings_reminder 
ON public.appointment_bookings(status, reminder_sent) 
WHERE status = 'confirmed' AND reminder_sent = false;