-- Fase 1: Criar tabela donor_organization_visits para rastrear relação doador-hospital

-- Adicionar coluna registered_by_organization_id aos doadores
ALTER TABLE public.donors 
ADD COLUMN IF NOT EXISTS registered_by_organization_id UUID REFERENCES public.organizations(id);

-- Criar índice para a nova coluna
CREATE INDEX IF NOT EXISTS idx_donors_registered_by_org ON public.donors(registered_by_organization_id);

-- Criar tabela para rastrear visitas de doadores a organizações
CREATE TABLE IF NOT EXISTS public.donor_organization_visits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  donor_id UUID NOT NULL REFERENCES public.donors(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  first_visit_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_visit_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  visit_count INTEGER NOT NULL DEFAULT 1,
  registered_here BOOLEAN NOT NULL DEFAULT false,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(donor_id, organization_id)
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_donor_org_visits_donor ON public.donor_organization_visits(donor_id);
CREATE INDEX IF NOT EXISTS idx_donor_org_visits_org ON public.donor_organization_visits(organization_id);

-- Habilitar RLS
ALTER TABLE public.donor_organization_visits ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para donor_organization_visits
CREATE POLICY "Managers and admins can view all visits" 
ON public.donor_organization_visits 
FOR SELECT 
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role));

CREATE POLICY "Managers and admins can insert visits" 
ON public.donor_organization_visits 
FOR INSERT 
WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role));

CREATE POLICY "Managers and admins can update visits" 
ON public.donor_organization_visits 
FOR UPDATE 
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role));

CREATE POLICY "Donors can view their own visits" 
ON public.donor_organization_visits 
FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM public.donors 
  WHERE donors.id = donor_organization_visits.donor_id 
  AND donors.user_id = auth.uid()
));

-- Trigger para atualizar updated_at
CREATE OR REPLACE FUNCTION public.update_donor_org_visits_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER trigger_donor_org_visits_updated_at
  BEFORE UPDATE ON public.donor_organization_visits
  FOR EACH ROW
  EXECUTE FUNCTION public.update_donor_org_visits_updated_at();

-- Função para buscar doador por email ou telefone
CREATE OR REPLACE FUNCTION public.search_donor_by_contact(search_email TEXT DEFAULT NULL, search_phone TEXT DEFAULT NULL)
RETURNS TABLE (
  donor_id UUID,
  user_id UUID,
  full_name TEXT,
  email TEXT,
  phone TEXT,
  blood_type blood_type,
  is_eligible BOOLEAN,
  last_donation_date DATE,
  total_donations INTEGER,
  registered_org_name TEXT,
  registered_org_id UUID
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    d.id as donor_id,
    d.user_id,
    p.full_name,
    p.email,
    p.phone,
    d.blood_type,
    d.is_eligible,
    d.last_donation_date,
    d.total_donations,
    o.name as registered_org_name,
    d.registered_by_organization_id as registered_org_id
  FROM public.donors d
  JOIN public.profiles p ON d.user_id = p.id
  LEFT JOIN public.organizations o ON d.registered_by_organization_id = o.id
  WHERE 
    (search_email IS NOT NULL AND LOWER(p.email) = LOWER(search_email))
    OR (search_phone IS NOT NULL AND p.phone = search_phone)
  LIMIT 1;
$$;