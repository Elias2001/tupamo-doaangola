
DROP POLICY "Managers and admins can manage rewards" ON public.rewards;

CREATE POLICY "Managers and admins can manage rewards"
ON public.rewards
FOR ALL
USING (
  has_role(auth.uid(), 'admin'::app_role)
  OR EXISTS (
    SELECT 1 FROM organization_members om
    WHERE om.user_id = auth.uid()
    AND om.role IN ('admin', 'manager')
  )
)
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role)
  OR EXISTS (
    SELECT 1 FROM organization_members om
    WHERE om.user_id = auth.uid()
    AND om.role IN ('admin', 'manager')
  )
);
