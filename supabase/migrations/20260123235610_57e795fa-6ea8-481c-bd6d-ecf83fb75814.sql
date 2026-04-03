-- Criar função para verificar se utilizador é gestor na organização
CREATE OR REPLACE FUNCTION public.is_org_manager(_user_id uuid, _organization_id uuid)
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
      AND role IN ('admin', 'manager')
  )
$$;

-- Adicionar política para managers de sistema verem e gerirem membros das suas orgs
CREATE POLICY "Managers can view members of their organizations"
ON public.organization_members
FOR SELECT
USING (
  has_role(auth.uid(), 'manager'::app_role) AND
  EXISTS (
    SELECT 1 FROM organization_members om
    WHERE om.user_id = auth.uid()
    AND om.organization_id = organization_members.organization_id
  )
);

CREATE POLICY "Managers can insert members to their organizations"
ON public.organization_members
FOR INSERT
WITH CHECK (
  has_role(auth.uid(), 'manager'::app_role) AND
  public.is_org_manager(auth.uid(), organization_id)
);

CREATE POLICY "Managers can update members in their organizations"
ON public.organization_members
FOR UPDATE
USING (
  has_role(auth.uid(), 'manager'::app_role) AND
  public.is_org_manager(auth.uid(), organization_id)
);

CREATE POLICY "Managers can delete members from their organizations"
ON public.organization_members
FOR DELETE
USING (
  has_role(auth.uid(), 'manager'::app_role) AND
  public.is_org_manager(auth.uid(), organization_id)
);