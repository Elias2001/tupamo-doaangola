-- Create trigger to reset reactivation status when donor makes a donation
CREATE OR REPLACE FUNCTION public.reset_reactivation_status_on_donation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- When a donation is completed or volunteer outcome is 'donated', reset reactivation status
  IF TG_TABLE_NAME = 'donations' AND NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed') THEN
    UPDATE donors
    SET reactivation_status = 'active',
        updated_at = NOW()
    WHERE id = NEW.donor_id;
  ELSIF TG_TABLE_NAME = 'request_volunteers' AND NEW.outcome = 'donated' AND (OLD.outcome IS NULL OR OLD.outcome != 'donated') THEN
    UPDATE donors
    SET reactivation_status = 'active',
        updated_at = NOW()
    WHERE id = NEW.donor_id;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger on donations table
DROP TRIGGER IF EXISTS reset_reactivation_on_donation ON donations;
CREATE TRIGGER reset_reactivation_on_donation
  AFTER UPDATE ON donations
  FOR EACH ROW
  EXECUTE FUNCTION reset_reactivation_status_on_donation();

-- Create trigger on request_volunteers table
DROP TRIGGER IF EXISTS reset_reactivation_on_volunteer_donation ON request_volunteers;
CREATE TRIGGER reset_reactivation_on_volunteer_donation
  AFTER UPDATE ON request_volunteers
  FOR EACH ROW
  EXECUTE FUNCTION reset_reactivation_status_on_donation();