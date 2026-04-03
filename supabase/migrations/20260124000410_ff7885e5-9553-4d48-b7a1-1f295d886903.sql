-- Fix infinite recursion in organization_members RLS policies
-- Drop the problematic policy that causes recursion
DROP POLICY IF EXISTS "Managers can view members of their organizations" ON public.organization_members;

-- Recreate with a non-recursive approach using the is_org_manager function
CREATE POLICY "Managers can view members of their organizations" 
ON public.organization_members 
FOR SELECT 
USING (
  has_role(auth.uid(), 'manager'::app_role) 
  AND is_org_manager(organization_id, auth.uid())
);