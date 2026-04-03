-- Fix security definer view by using security invoker
DROP VIEW IF EXISTS public.blood_type_conversion_stats;

CREATE VIEW public.blood_type_conversion_stats 
WITH (security_invoker = true)
AS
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