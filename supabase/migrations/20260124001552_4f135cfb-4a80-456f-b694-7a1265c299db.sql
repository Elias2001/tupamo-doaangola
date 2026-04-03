-- First drop ALL existing policies on organization_members
DROP POLICY IF EXISTS "Admins can manage memberships" ON public.organization_members;
DROP POLICY IF EXISTS "Members can view their organization members" ON public.organization_members;
DROP POLICY IF EXISTS "Members can view org members" ON public.organization_members;
DROP POLICY IF EXISTS "Org managers can delete members" ON public.organization_members;
DROP POLICY IF EXISTS "Org managers can insert members" ON public.organization_members;
DROP POLICY IF EXISTS "Org managers can update members" ON public.organization_members;
DROP POLICY IF EXISTS "Staff can insert their own membership" ON public.organization_members;
DROP POLICY IF EXISTS "Managers can add org members" ON public.organization_members;
DROP POLICY IF EXISTS "Managers can update org members" ON public.organization_members;
DROP POLICY IF EXISTS "Managers can delete org members" ON public.organization_members;

-- Recreate security definer functions with proper naming
CREATE OR REPLACE FUNCTION public.get_user_org_ids(_user_id uuid)
RETURNS uuid[]
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT COALESCE(array_agg(organization_id), '{}')
  FROM public.organization_members
  WHERE user_id = _user_id
$$;

CREATE OR REPLACE FUNCTION public.is_org_admin_or_manager(_user_id uuid, _organization_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_members
    WHERE user_id = _user_id
      AND organization_id = _organization_id
      AND role IN ('admin', 'manager')
  )
$$;

-- SELECT: System admins can view all, users can view their own and their org members
CREATE POLICY "View org members" 
ON public.organization_members FOR SELECT 
USING (
  has_role(auth.uid(), 'admin'::app_role)
  OR auth.uid() = user_id
  OR organization_id = ANY(public.get_user_org_ids(auth.uid()))
);

-- INSERT: System admins or org admins/managers
CREATE POLICY "Insert org members" 
ON public.organization_members FOR INSERT 
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role)
  OR public.is_org_admin_or_manager(auth.uid(), organization_id)
);

-- UPDATE: System admins or org admins/managers
CREATE POLICY "Update org members" 
ON public.organization_members FOR UPDATE 
USING (
  has_role(auth.uid(), 'admin'::app_role)
  OR public.is_org_admin_or_manager(auth.uid(), organization_id)
);

-- DELETE: System admins or org admins/managers
CREATE POLICY "Delete org members" 
ON public.organization_members FOR DELETE 
USING (
  has_role(auth.uid(), 'admin'::app_role)
  OR public.is_org_admin_or_manager(auth.uid(), organization_id)
);