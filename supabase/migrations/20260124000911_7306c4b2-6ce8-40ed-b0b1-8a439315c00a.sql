-- Drop policies that cause infinite recursion
DROP POLICY IF EXISTS "Managers can view members of their organizations" ON public.organization_members;
DROP POLICY IF EXISTS "Org admins can manage their org memberships" ON public.organization_members;
DROP POLICY IF EXISTS "Managers can delete members from their organizations" ON public.organization_members;
DROP POLICY IF EXISTS "Managers can insert members to their organizations" ON public.organization_members;
DROP POLICY IF EXISTS "Managers can update members in their organizations" ON public.organization_members;

-- Recreate policies using direct user_id check to avoid recursion
-- Policy for viewing: users can see members of orgs they belong to
CREATE POLICY "Members can view their organization members" 
ON public.organization_members 
FOR SELECT 
USING (
  auth.uid() = user_id  -- Can see own membership
  OR has_role(auth.uid(), 'admin'::app_role)  -- Admins can see all
  OR organization_id IN (
    SELECT om.organization_id FROM public.organization_members om WHERE om.user_id = auth.uid()
  )
);

-- Drop duplicate admin view policy since we include admin check above
DROP POLICY IF EXISTS "Admins can view all memberships" ON public.organization_members;
DROP POLICY IF EXISTS "Users can view their own memberships" ON public.organization_members;

-- Org admins and managers can insert members to their org
CREATE POLICY "Org managers can insert members" 
ON public.organization_members 
FOR INSERT 
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role)
  OR EXISTS (
    SELECT 1 FROM public.organization_members om 
    WHERE om.user_id = auth.uid() 
    AND om.organization_id = organization_members.organization_id
    AND om.role IN ('admin', 'manager')
  )
);

-- Org admins and managers can update members in their org  
CREATE POLICY "Org managers can update members" 
ON public.organization_members 
FOR UPDATE 
USING (
  has_role(auth.uid(), 'admin'::app_role)
  OR EXISTS (
    SELECT 1 FROM public.organization_members om 
    WHERE om.user_id = auth.uid() 
    AND om.organization_id = organization_members.organization_id
    AND om.role IN ('admin', 'manager')
  )
);

-- Org admins and managers can delete members from their org
CREATE POLICY "Org managers can delete members" 
ON public.organization_members 
FOR DELETE 
USING (
  has_role(auth.uid(), 'admin'::app_role)
  OR EXISTS (
    SELECT 1 FROM public.organization_members om 
    WHERE om.user_id = auth.uid() 
    AND om.organization_id = organization_members.organization_id
    AND om.role IN ('admin', 'manager')
  )
);