-- Drop all existing policies on organization_members
DROP POLICY IF EXISTS "Admins can manage memberships" ON public.organization_members;
DROP POLICY IF EXISTS "Members can view their organization members" ON public.organization_members;
DROP POLICY IF EXISTS "Org managers can delete members" ON public.organization_members;
DROP POLICY IF EXISTS "Org managers can insert members" ON public.organization_members;
DROP POLICY IF EXISTS "Org managers can update members" ON public.organization_members;
DROP POLICY IF EXISTS "Staff can insert their own membership" ON public.organization_members;

-- Create security definer function to check org membership role without recursion
CREATE OR REPLACE FUNCTION public.check_org_membership_role(_user_id uuid, _organization_id uuid, _roles text[])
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
      AND role = ANY(_roles)
  )
$$;

-- Create security definer function to get user's organization ids
CREATE OR REPLACE FUNCTION public.get_user_organization_ids(_user_id uuid)
RETURNS SETOF uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT organization_id
  FROM public.organization_members
  WHERE user_id = _user_id
$$;

-- SELECT: Users can view members of organizations they belong to
CREATE POLICY "Members can view org members" 
ON public.organization_members FOR SELECT 
USING (
  has_role(auth.uid(), 'admin'::app_role)
  OR auth.uid() = user_id
  OR organization_id IN (SELECT public.get_user_organization_ids(auth.uid()))
);

-- INSERT: System admins or org admins/managers can add members
CREATE POLICY "Managers can add org members" 
ON public.organization_members FOR INSERT 
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role)
  OR public.check_org_membership_role(auth.uid(), organization_id, ARRAY['admin', 'manager'])
);

-- UPDATE: System admins or org admins/managers can update members
CREATE POLICY "Managers can update org members" 
ON public.organization_members FOR UPDATE 
USING (
  has_role(auth.uid(), 'admin'::app_role)
  OR public.check_org_membership_role(auth.uid(), organization_id, ARRAY['admin', 'manager'])
);

-- DELETE: System admins or org admins/managers can remove members
CREATE POLICY "Managers can delete org members" 
ON public.organization_members FOR DELETE 
USING (
  has_role(auth.uid(), 'admin'::app_role)
  OR public.check_org_membership_role(auth.uid(), organization_id, ARRAY['admin', 'manager'])
);