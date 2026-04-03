
-- Function to check if a donor has visited (has donations at) the current user's organization
CREATE OR REPLACE FUNCTION public.donor_has_visited_user_org(_donor_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM donations d
    JOIN organization_members om ON om.organization_id = d.organization_id
    WHERE d.donor_id = _donor_id
      AND om.user_id = auth.uid()
  )
$$;

-- Allow staff to view ALL donations of donors who have visited their organization
CREATE POLICY "Staff can view cross-org donations of visiting donors"
ON public.donations FOR SELECT
USING (
  public.donor_has_visited_user_org(donor_id)
  AND EXISTS (
    SELECT 1 FROM organization_members om
    WHERE om.user_id = auth.uid()
      AND om.role IN ('admin', 'manager', 'technician', 'staff')
  )
);
