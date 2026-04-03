-- Function to auto-complete request when donation goal is reached
CREATE OR REPLACE FUNCTION public.auto_complete_request_on_donation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  donation_count INTEGER;
  request_record RECORD;
BEGIN
  -- Only process when outcome changes to 'donated'
  IF NEW.outcome = 'donated' AND (OLD.outcome IS NULL OR OLD.outcome != 'donated') THEN
    -- Get request details
    SELECT id, quantity_needed, status INTO request_record
    FROM hospital_requests
    WHERE id = NEW.request_id;
    
    -- Count completed donations for this request
    SELECT COUNT(*) INTO donation_count
    FROM request_volunteers
    WHERE request_id = NEW.request_id
      AND outcome = 'donated';
    
    -- If goal reached and request is still approved, mark as completed
    IF donation_count >= request_record.quantity_needed AND request_record.status = 'approved' THEN
      UPDATE hospital_requests
      SET status = 'completed',
          updated_at = NOW()
      WHERE id = NEW.request_id;
      
      RAISE LOG 'Request % auto-completed: %/% donations', NEW.request_id, donation_count, request_record.quantity_needed;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger for auto-completion
DROP TRIGGER IF EXISTS trigger_auto_complete_request ON request_volunteers;
CREATE TRIGGER trigger_auto_complete_request
  AFTER UPDATE ON request_volunteers
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_complete_request_on_donation();