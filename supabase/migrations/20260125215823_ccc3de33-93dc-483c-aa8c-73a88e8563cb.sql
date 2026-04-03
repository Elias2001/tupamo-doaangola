-- Add columns to track reactivation emails for inactive donors
ALTER TABLE public.donors 
ADD COLUMN IF NOT EXISTS last_reactivation_email_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS reactivation_emails_sent INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS reactivation_status TEXT DEFAULT 'active' CHECK (reactivation_status IN ('active', 'inactive', 'reactivating', 'unsubscribed'));

-- Create index for efficient querying of inactive donors
CREATE INDEX IF NOT EXISTS idx_donors_inactive_lookup 
ON public.donors (last_donation_date, last_reactivation_email_at, reactivation_status)
WHERE user_id IS NOT NULL;

-- Comment for documentation
COMMENT ON COLUMN public.donors.last_reactivation_email_at IS 'Last time a reactivation email was sent to this donor';
COMMENT ON COLUMN public.donors.reactivation_emails_sent IS 'Total number of reactivation emails sent to this donor';
COMMENT ON COLUMN public.donors.reactivation_status IS 'Status: active (donating), inactive (6+ months), reactivating (email sent), unsubscribed';