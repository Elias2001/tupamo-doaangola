-- Create helper function to check if user is staff in an organization
CREATE OR REPLACE FUNCTION public.is_org_staff(_user_id uuid, _organization_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_members
    WHERE user_id = _user_id
      AND organization_id = _organization_id
      AND role IN ('admin', 'manager', 'staff')
  )
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.is_org_staff(uuid, uuid) TO authenticated;