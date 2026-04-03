-- Add column for O- universal donor special notifications
ALTER TABLE public.notification_preferences 
ADD COLUMN IF NOT EXISTS notify_all_critical boolean NOT NULL DEFAULT false;

-- Add comment explaining the purpose
COMMENT ON COLUMN public.notification_preferences.notify_all_critical IS 'If true, O- donors will be notified for ALL critical requests regardless of requested blood type';

-- Create function to check universal donor shortage
CREATE OR REPLACE FUNCTION public.check_universal_donor_shortage()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  eligible_o_negative_count INTEGER;
  threshold INTEGER := 10; -- Alert if below this number
  admin_id UUID;
BEGIN
  -- Count eligible O- donors
  SELECT COUNT(*) INTO eligible_o_negative_count
  FROM donors
  WHERE blood_type = 'O-'
    AND is_eligible = true
    AND user_id IS NOT NULL;
  
  RAISE LOG 'Universal donor check: % eligible O- donors (threshold: %)', eligible_o_negative_count, threshold;
  
  -- If below threshold, notify all admins
  IF eligible_o_negative_count < threshold THEN
    FOR admin_id IN 
      SELECT user_id FROM user_roles WHERE role = 'admin'
    LOOP
      INSERT INTO notifications (user_id, title, message, type)
      VALUES (
        admin_id,
        '⚠️ Alerta: Escassez de Doadores Universais',
        'Atenção! Existem apenas ' || eligible_o_negative_count || ' doadores O- (universais) elegíveis no sistema. ' ||
        'Considere iniciar uma campanha de recrutamento focada neste tipo sanguíneo crítico.',
        'urgent'
      );
    END LOOP;
    
    RAISE LOG 'Universal donor shortage alert sent to admins';
  END IF;
END;
$$;