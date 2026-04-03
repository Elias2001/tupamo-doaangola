-- =============================================
-- FASE 1: Criar tabela de organizações (hospitais/hemocentros)
-- =============================================

CREATE TABLE public.organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('hospital', 'hemocenter', 'clinic', 'blood_bank')),
  city TEXT NOT NULL,
  address TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  contact_phone TEXT,
  contact_email TEXT,
  logo_url TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;

-- Everyone can view active organizations
CREATE POLICY "Everyone can view active organizations"
ON public.organizations FOR SELECT
USING (is_active = true);

-- Admins can manage all organizations
CREATE POLICY "Admins can manage organizations"
ON public.organizations FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- =============================================
-- FASE 2: Criar tabela de membros da organização
-- =============================================

CREATE TABLE public.organization_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'manager', 'staff')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(organization_id, user_id)
);

-- Enable RLS
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;

-- Users can view their own memberships
CREATE POLICY "Users can view their own memberships"
ON public.organization_members FOR SELECT
USING (auth.uid() = user_id);

-- Admins can view all memberships
CREATE POLICY "Admins can view all memberships"
ON public.organization_members FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

-- Admins can manage memberships
CREATE POLICY "Admins can manage memberships"
ON public.organization_members FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Organization admins can manage their org memberships
CREATE POLICY "Org admins can manage their org memberships"
ON public.organization_members FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.organization_members om
    WHERE om.organization_id = organization_members.organization_id
    AND om.user_id = auth.uid()
    AND om.role = 'admin'
  )
);

-- =============================================
-- FASE 3: Adicionar organization_id às doações
-- =============================================

ALTER TABLE public.donations 
ADD COLUMN organization_id UUID REFERENCES public.organizations(id);

-- Create index for performance
CREATE INDEX idx_donations_organization_id ON public.donations(organization_id);

-- =============================================
-- FASE 4: Adicionar organization_id ao blood_stock
-- =============================================

ALTER TABLE public.blood_stock 
ADD COLUMN organization_id UUID REFERENCES public.organizations(id);

CREATE INDEX idx_blood_stock_organization_id ON public.blood_stock(organization_id);

-- =============================================
-- FASE 5: Adicionar organization_id aos hospital_requests
-- =============================================

ALTER TABLE public.hospital_requests 
ADD COLUMN organization_id UUID REFERENCES public.organizations(id);

CREATE INDEX idx_hospital_requests_organization_id ON public.hospital_requests(organization_id);

-- =============================================
-- Função helper para obter a organização do utilizador atual
-- =============================================

CREATE OR REPLACE FUNCTION public.get_user_organization_id()
RETURNS UUID AS $$
  SELECT organization_id 
  FROM public.organization_members 
  WHERE user_id = auth.uid() 
  LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- =============================================
-- Trigger para atualizar updated_at
-- =============================================

CREATE TRIGGER update_organizations_updated_at
BEFORE UPDATE ON public.organizations
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_organization_members_updated_at
BEFORE UPDATE ON public.organization_members
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();