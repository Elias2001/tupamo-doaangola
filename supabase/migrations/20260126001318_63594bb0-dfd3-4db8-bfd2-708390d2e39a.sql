-- ============================================
-- FASE 1: Reestruturação do Sistema de Roles
-- ============================================

-- 1. Primeiro, remover a check constraint existente
ALTER TABLE public.organization_members 
DROP CONSTRAINT IF EXISTS organization_members_role_check;

-- 2. Criar nova check constraint com 'technician' incluído
ALTER TABLE public.organization_members 
ADD CONSTRAINT organization_members_role_check 
CHECK (role IN ('admin', 'manager', 'staff', 'technician'));

-- 3. Renomear 'staff' para 'technician' na tabela organization_members
UPDATE public.organization_members 
SET role = 'technician' 
WHERE role = 'staff';

-- 4. Remover role 'manager' do sistema (os utilizadores ficam com as roles de organização)
DELETE FROM public.user_roles WHERE role = 'manager';

-- 5. Criar função is_org_technician para verificar se user é técnico de uma organização
CREATE OR REPLACE FUNCTION public.is_org_technician(_user_id uuid, _organization_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_members
    WHERE user_id = _user_id
      AND organization_id = _organization_id
      AND role = 'technician'
  )
$function$;

-- 6. Atualizar is_org_staff para também incluir technician (retrocompatibilidade)
CREATE OR REPLACE FUNCTION public.is_org_staff(_user_id uuid, _organization_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_members
    WHERE user_id = _user_id
      AND organization_id = _organization_id
      AND role IN ('admin', 'manager', 'technician', 'staff')
  )
$function$;

-- 7. Atualizar RLS policies que usavam has_role(auth.uid(), 'manager')

-- blood_stock: Managers e admins podem inserir/atualizar
DROP POLICY IF EXISTS "Managers and admins can insert blood stock" ON public.blood_stock;
CREATE POLICY "Managers and admins can insert blood stock" 
ON public.blood_stock 
FOR INSERT 
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM organization_members om 
    WHERE om.user_id = auth.uid() 
    AND om.role IN ('admin', 'manager')
  )
);

DROP POLICY IF EXISTS "Managers and admins can update blood stock" ON public.blood_stock;
CREATE POLICY "Managers and admins can update blood stock" 
ON public.blood_stock 
FOR UPDATE 
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM organization_members om 
    WHERE om.user_id = auth.uid() 
    AND om.role IN ('admin', 'manager')
  )
);

-- campaigns: Managers e admins podem gerir
DROP POLICY IF EXISTS "Managers and admins can manage campaigns" ON public.campaigns;
CREATE POLICY "Managers and admins can manage campaigns" 
ON public.campaigns 
FOR ALL 
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM organization_members om 
    WHERE om.user_id = auth.uid() 
    AND om.role IN ('admin', 'manager')
  )
);

-- campaign_donations
DROP POLICY IF EXISTS "Managers and admins can manage campaign donations" ON public.campaign_donations;
CREATE POLICY "Managers and admins can manage campaign donations" 
ON public.campaign_donations 
FOR ALL 
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM organization_members om 
    WHERE om.user_id = auth.uid() 
    AND om.role IN ('admin', 'manager')
  )
);

-- hospital_requests: Managers e admins podem criar/atualizar
DROP POLICY IF EXISTS "Managers and admins can create requests" ON public.hospital_requests;
CREATE POLICY "Managers and admins can create requests" 
ON public.hospital_requests 
FOR INSERT 
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM organization_members om 
    WHERE om.user_id = auth.uid() 
    AND om.role IN ('admin', 'manager')
  )
);

DROP POLICY IF EXISTS "Managers and admins can update requests" ON public.hospital_requests;
CREATE POLICY "Managers and admins can update requests" 
ON public.hospital_requests 
FOR UPDATE 
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM organization_members om 
    WHERE om.user_id = auth.uid() 
    AND om.role IN ('admin', 'manager')
  )
);

-- donations: Managers e admins podem criar/atualizar/ver
DROP POLICY IF EXISTS "Managers and admins can create donations" ON public.donations;
CREATE POLICY "Managers and admins can create donations" 
ON public.donations 
FOR INSERT 
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM organization_members om 
    WHERE om.user_id = auth.uid() 
    AND om.role IN ('admin', 'manager')
  )
);

DROP POLICY IF EXISTS "Managers and admins can update donations" ON public.donations;
CREATE POLICY "Managers and admins can update donations" 
ON public.donations 
FOR UPDATE 
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM organization_members om 
    WHERE om.user_id = auth.uid() 
    AND om.role IN ('admin', 'manager')
  )
);

DROP POLICY IF EXISTS "Managers and admins can view all donations" ON public.donations;
CREATE POLICY "Managers and admins can view all donations" 
ON public.donations 
FOR SELECT 
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM organization_members om 
    WHERE om.user_id = auth.uid() 
    AND om.role IN ('admin', 'manager', 'technician')
  )
);

-- donors: Managers e admins podem atualizar/ver
DROP POLICY IF EXISTS "Managers and admins can update donors" ON public.donors;
CREATE POLICY "Managers and admins can update donors" 
ON public.donors 
FOR UPDATE 
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM organization_members om 
    WHERE om.user_id = auth.uid() 
    AND om.role IN ('admin', 'manager', 'technician')
  )
);

DROP POLICY IF EXISTS "Managers and admins can view all donors" ON public.donors;
CREATE POLICY "Managers and admins can view all donors" 
ON public.donors 
FOR SELECT 
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM organization_members om 
    WHERE om.user_id = auth.uid() 
    AND om.role IN ('admin', 'manager', 'technician')
  )
);

-- donor_organization_visits
DROP POLICY IF EXISTS "Managers and admins can insert visits" ON public.donor_organization_visits;
CREATE POLICY "Managers and admins can insert visits" 
ON public.donor_organization_visits 
FOR INSERT 
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM organization_members om 
    WHERE om.user_id = auth.uid() 
    AND om.role IN ('admin', 'manager', 'technician')
  )
);

DROP POLICY IF EXISTS "Managers and admins can update visits" ON public.donor_organization_visits;
CREATE POLICY "Managers and admins can update visits" 
ON public.donor_organization_visits 
FOR UPDATE 
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM organization_members om 
    WHERE om.user_id = auth.uid() 
    AND om.role IN ('admin', 'manager', 'technician')
  )
);

DROP POLICY IF EXISTS "Managers and admins can view all visits" ON public.donor_organization_visits;
CREATE POLICY "Managers and admins can view all visits" 
ON public.donor_organization_visits 
FOR SELECT 
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM organization_members om 
    WHERE om.user_id = auth.uid() 
    AND om.role IN ('admin', 'manager', 'technician')
  )
);

-- donation_tracking
DROP POLICY IF EXISTS "Managers and admins can insert tracking" ON public.donation_tracking;
CREATE POLICY "Managers and admins can insert tracking" 
ON public.donation_tracking 
FOR INSERT 
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM organization_members om 
    WHERE om.user_id = auth.uid() 
    AND om.role IN ('admin', 'manager', 'technician')
  )
);

DROP POLICY IF EXISTS "Managers and admins can update tracking" ON public.donation_tracking;
CREATE POLICY "Managers and admins can update tracking" 
ON public.donation_tracking 
FOR UPDATE 
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM organization_members om 
    WHERE om.user_id = auth.uid() 
    AND om.role IN ('admin', 'manager', 'technician')
  )
);

-- notification_history
DROP POLICY IF EXISTS "Managers and admins can insert notification history" ON public.notification_history;
CREATE POLICY "Managers and admins can insert notification history" 
ON public.notification_history 
FOR INSERT 
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM organization_members om 
    WHERE om.user_id = auth.uid() 
    AND om.role IN ('admin', 'manager')
  )
);

DROP POLICY IF EXISTS "Managers and admins can view notification history" ON public.notification_history;
CREATE POLICY "Managers and admins can view notification history" 
ON public.notification_history 
FOR SELECT 
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM organization_members om 
    WHERE om.user_id = auth.uid() 
    AND om.role IN ('admin', 'manager')
  )
);

-- notification_reach_stats
DROP POLICY IF EXISTS "Managers and admins can view notification stats" ON public.notification_reach_stats;
CREATE POLICY "Managers and admins can view notification stats" 
ON public.notification_reach_stats 
FOR SELECT 
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM organization_members om 
    WHERE om.user_id = auth.uid() 
    AND om.role IN ('admin', 'manager')
  )
);

-- notification_responses
DROP POLICY IF EXISTS "Managers and admins can view notification responses" ON public.notification_responses;
CREATE POLICY "Managers and admins can view notification responses" 
ON public.notification_responses 
FOR SELECT 
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM organization_members om 
    WHERE om.user_id = auth.uid() 
    AND om.role IN ('admin', 'manager')
  )
);

-- notifications
DROP POLICY IF EXISTS "Managers can create notifications for any user" ON public.notifications;
CREATE POLICY "Managers can create notifications for any user" 
ON public.notifications 
FOR INSERT 
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM organization_members om 
    WHERE om.user_id = auth.uid() 
    AND om.role IN ('admin', 'manager')
  )
);

-- partners
DROP POLICY IF EXISTS "Managers and admins can manage partners" ON public.partners;
CREATE POLICY "Managers and admins can manage partners" 
ON public.partners 
FOR ALL 
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM organization_members om 
    WHERE om.user_id = auth.uid() 
    AND om.role IN ('admin', 'manager')
  )
) 
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM organization_members om 
    WHERE om.user_id = auth.uid() 
    AND om.role IN ('admin', 'manager')
  )
);

-- profiles
DROP POLICY IF EXISTS "Admins and managers can view all profiles" ON public.profiles;
CREATE POLICY "Admins and managers can view all profiles" 
ON public.profiles 
FOR SELECT 
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM organization_members om 
    WHERE om.user_id = auth.uid() 
    AND om.role IN ('admin', 'manager', 'technician')
  )
);

-- request_volunteers
DROP POLICY IF EXISTS "Managers and admins can update all volunteers" ON public.request_volunteers;
CREATE POLICY "Managers and admins can update all volunteers" 
ON public.request_volunteers 
FOR UPDATE 
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM organization_members om 
    WHERE om.user_id = auth.uid() 
    AND om.role IN ('admin', 'manager', 'technician')
  )
);

DROP POLICY IF EXISTS "Managers and admins can view all volunteers" ON public.request_volunteers;
CREATE POLICY "Managers and admins can view all volunteers" 
ON public.request_volunteers 
FOR SELECT 
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM organization_members om 
    WHERE om.user_id = auth.uid() 
    AND om.role IN ('admin', 'manager', 'technician')
  )
);

-- reward_redemptions
DROP POLICY IF EXISTS "Managers and admins can update redemptions" ON public.reward_redemptions;
CREATE POLICY "Managers and admins can update redemptions" 
ON public.reward_redemptions 
FOR UPDATE 
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM organization_members om 
    WHERE om.user_id = auth.uid() 
    AND om.role IN ('admin', 'manager')
  )
);

DROP POLICY IF EXISTS "Managers and admins can view all redemptions" ON public.reward_redemptions;
CREATE POLICY "Managers and admins can view all redemptions" 
ON public.reward_redemptions 
FOR SELECT 
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM organization_members om 
    WHERE om.user_id = auth.uid() 
    AND om.role IN ('admin', 'manager')
  )
);

-- audit_logs
DROP POLICY IF EXISTS "Only managers and admins can insert audit logs" ON public.audit_logs;
CREATE POLICY "Only managers and admins can insert audit logs" 
ON public.audit_logs 
FOR INSERT 
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM organization_members om 
    WHERE om.user_id = auth.uid() 
    AND om.role IN ('admin', 'manager')
  )
);