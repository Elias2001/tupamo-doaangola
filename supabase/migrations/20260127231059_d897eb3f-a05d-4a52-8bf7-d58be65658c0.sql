-- =====================================================
-- FASE 1: Isolamento de Dados Organizacionais
-- =====================================================

-- 1.1 Adicionar organization_id à tabela campaigns
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS organization_id uuid REFERENCES public.organizations(id);

-- 1.2 Migrar campanhas existentes para associar à organização do criador
UPDATE public.campaigns c 
SET organization_id = (
  SELECT om.organization_id 
  FROM public.organization_members om 
  WHERE om.user_id = c.created_by 
  LIMIT 1
)
WHERE c.organization_id IS NULL;

-- =====================================================
-- 2. ATUALIZAR RLS POLICIES - BLOOD_STOCK
-- =====================================================

-- Remover política global de visualização
DROP POLICY IF EXISTS "Everyone can view blood stock" ON public.blood_stock;

-- Staff só pode ver stock da sua organização (ou admin global vê tudo)
CREATE POLICY "Staff can view their org blood stock"
ON public.blood_stock FOR SELECT
USING (
  has_role(auth.uid(), 'admin'::app_role) OR
  is_org_staff(auth.uid(), organization_id)
);

-- =====================================================
-- 3. ATUALIZAR RLS POLICIES - HOSPITAL_REQUESTS
-- =====================================================

-- Remover políticas globais conflitantes
DROP POLICY IF EXISTS "Everyone can view requests" ON public.hospital_requests;
DROP POLICY IF EXISTS "Anyone can view request by tracking code" ON public.hospital_requests;
DROP POLICY IF EXISTS "Anyone can view requests by tracking code" ON public.hospital_requests;

-- Staff só pode ver pedidos da sua organização (+ tracking code público + doador vê seus próprios)
CREATE POLICY "Staff can view their org requests"
ON public.hospital_requests FOR SELECT
USING (
  has_role(auth.uid(), 'admin'::app_role) OR
  is_org_staff(auth.uid(), organization_id) OR
  submitted_by = auth.uid() OR
  tracking_code IS NOT NULL
);

-- =====================================================
-- 4. ATUALIZAR RLS POLICIES - DONATIONS
-- =====================================================

-- Atualizar política de managers para incluir filtro de organização
DROP POLICY IF EXISTS "Managers and admins can view all donations" ON public.donations;

CREATE POLICY "Staff can view their org donations"
ON public.donations FOR SELECT
USING (
  has_role(auth.uid(), 'admin'::app_role) OR
  is_org_staff(auth.uid(), organization_id) OR
  EXISTS (
    SELECT 1 FROM public.donors d 
    WHERE d.id = donations.donor_id AND d.user_id = auth.uid()
  )
);

-- =====================================================
-- 5. ATUALIZAR RLS POLICIES - CAMPAIGNS
-- =====================================================

-- Remover políticas existentes de campanhas
DROP POLICY IF EXISTS "Everyone can view campaigns" ON public.campaigns;
DROP POLICY IF EXISTS "Managers and admins can manage campaigns" ON public.campaigns;

-- Campanhas ativas são visíveis publicamente, mas draft/completed só para staff da org
CREATE POLICY "Public can view active campaigns"
ON public.campaigns FOR SELECT
USING (
  status = 'active' OR
  has_role(auth.uid(), 'admin'::app_role) OR
  is_org_staff(auth.uid(), organization_id)
);

-- Staff pode gerenciar campanhas da sua organização
CREATE POLICY "Staff can manage their org campaigns"
ON public.campaigns FOR ALL
USING (
  has_role(auth.uid(), 'admin'::app_role) OR
  is_org_admin_or_manager(auth.uid(), organization_id)
)
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role) OR
  is_org_admin_or_manager(auth.uid(), organization_id)
);

-- =====================================================
-- 6. ADICIONAR organization_id A NOTIFICATION_HISTORY
-- =====================================================

ALTER TABLE public.notification_history ADD COLUMN IF NOT EXISTS organization_id uuid REFERENCES public.organizations(id);

-- Atualizar RLS para notification_history
DROP POLICY IF EXISTS "Managers and admins can view notification history" ON public.notification_history;
DROP POLICY IF EXISTS "Managers and admins can insert notification history" ON public.notification_history;

CREATE POLICY "Staff can view their org notification history"
ON public.notification_history FOR SELECT
USING (
  has_role(auth.uid(), 'admin'::app_role) OR
  is_org_admin_or_manager(auth.uid(), organization_id)
);

CREATE POLICY "Staff can insert their org notification history"
ON public.notification_history FOR INSERT
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role) OR
  is_org_admin_or_manager(auth.uid(), organization_id)
);