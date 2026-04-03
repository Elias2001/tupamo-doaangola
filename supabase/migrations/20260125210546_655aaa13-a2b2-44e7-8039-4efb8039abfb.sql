-- Remove the overly permissive policy that exposes all donor data
DROP POLICY IF EXISTS "Authenticated users can view all donors for ranking" ON public.donors;

-- Create a more restrictive VIEW for public ranking data only
CREATE OR REPLACE VIEW public.donor_ranking_public
WITH (security_invoker = on) AS
SELECT 
  d.id,
  p.full_name,
  d.city,
  d.points,
  d.total_donations,
  public.get_donor_level(d.points) as level
FROM public.donors d
INNER JOIN public.profiles p ON p.id = d.user_id
WHERE d.user_id IS NOT NULL;

-- Grant SELECT on the view to authenticated users
GRANT SELECT ON public.donor_ranking_public TO authenticated;

-- Also grant to anon for public leaderboards if needed
GRANT SELECT ON public.donor_ranking_public TO anon;