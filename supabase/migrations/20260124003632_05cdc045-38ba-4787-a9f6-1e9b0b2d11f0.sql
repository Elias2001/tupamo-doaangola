-- Drop existing restrictive policy
DROP POLICY IF EXISTS "Managers and admins can manage partners" ON public.partners;

-- Create proper permissive policy for managers and admins with both USING and WITH CHECK
CREATE POLICY "Managers and admins can manage partners"
ON public.partners
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role));