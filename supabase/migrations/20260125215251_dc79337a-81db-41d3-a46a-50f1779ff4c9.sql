-- Create table for tracking notification responses by blood type
CREATE TABLE public.notification_responses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  request_id UUID REFERENCES hospital_requests(id) ON DELETE CASCADE,
  donor_id UUID NOT NULL REFERENCES donors(id) ON DELETE CASCADE,
  blood_type TEXT NOT NULL,
  was_notified BOOLEAN NOT NULL DEFAULT false,
  notification_sent_at TIMESTAMP WITH TIME ZONE,
  volunteered_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  response_time_minutes INTEGER,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.notification_responses ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Managers and admins can view notification responses"
ON public.notification_responses
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role));

CREATE POLICY "System can insert notification responses"
ON public.notification_responses
FOR INSERT
WITH CHECK (true);

-- Create index for better query performance
CREATE INDEX idx_notification_responses_blood_type ON notification_responses(blood_type);
CREATE INDEX idx_notification_responses_request_id ON notification_responses(request_id);

-- Function to track volunteer response
CREATE OR REPLACE FUNCTION public.track_volunteer_notification_response()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  donor_blood_type TEXT;
  notification_time TIMESTAMP WITH TIME ZONE;
  was_donor_notified BOOLEAN := false;
  response_mins INTEGER;
BEGIN
  -- Get donor's blood type
  SELECT blood_type INTO donor_blood_type
  FROM donors
  WHERE id = NEW.donor_id;
  
  -- Check if this donor was notified for this request (check notification_reach_stats timing)
  SELECT created_at INTO notification_time
  FROM notification_reach_stats
  WHERE request_id = NEW.request_id
  ORDER BY created_at DESC
  LIMIT 1;
  
  -- If there was a notification for this request, assume the donor was notified
  -- (they might have seen it in-app or received email)
  IF notification_time IS NOT NULL THEN
    was_donor_notified := true;
    response_mins := EXTRACT(EPOCH FROM (NEW.created_at - notification_time)) / 60;
  END IF;
  
  -- Insert response tracking record
  INSERT INTO notification_responses (
    request_id,
    donor_id,
    blood_type,
    was_notified,
    notification_sent_at,
    volunteered_at,
    response_time_minutes
  ) VALUES (
    NEW.request_id,
    NEW.donor_id,
    donor_blood_type,
    was_donor_notified,
    notification_time,
    NEW.created_at,
    response_mins
  );
  
  RETURN NEW;
END;
$$;

-- Create trigger for tracking responses
DROP TRIGGER IF EXISTS trigger_track_volunteer_response ON request_volunteers;
CREATE TRIGGER trigger_track_volunteer_response
  AFTER INSERT ON request_volunteers
  FOR EACH ROW
  EXECUTE FUNCTION public.track_volunteer_notification_response();

-- Create view for blood type conversion statistics
CREATE OR REPLACE VIEW public.blood_type_conversion_stats AS
SELECT 
  blood_type,
  COUNT(*) as total_volunteers,
  COUNT(*) FILTER (WHERE was_notified = true) as notified_volunteers,
  COUNT(*) FILTER (WHERE was_notified = false) as organic_volunteers,
  ROUND(AVG(response_time_minutes) FILTER (WHERE was_notified = true), 0) as avg_response_minutes,
  MIN(response_time_minutes) FILTER (WHERE was_notified = true) as min_response_minutes,
  MAX(response_time_minutes) FILTER (WHERE was_notified = true) as max_response_minutes
FROM notification_responses
GROUP BY blood_type
ORDER BY total_volunteers DESC;