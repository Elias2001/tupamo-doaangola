-- Tabela de histórico de validações de doadores
CREATE TABLE public.donor_validations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  donor_id UUID NOT NULL REFERENCES public.donors(id) ON DELETE CASCADE,
  validated_by UUID REFERENCES auth.users(id),
  validated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  blood_type_result TEXT NOT NULL,
  is_eligible BOOLEAN NOT NULL,
  ineligibility_reason TEXT,
  reassessment_date DATE,
  triage_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Índice para consultas por doador
CREATE INDEX idx_donor_validations_donor ON public.donor_validations(donor_id);

-- Enable RLS
ALTER TABLE public.donor_validations ENABLE ROW LEVEL SECURITY;

-- Staff (admin, manager, technician) podem ver validações
CREATE POLICY "Staff can view validations"
ON public.donor_validations FOR SELECT
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM organization_members om 
    WHERE om.user_id = auth.uid() 
    AND om.role IN ('admin', 'manager', 'technician')
  )
);

-- Staff podem inserir validações
CREATE POLICY "Staff can insert validations"
ON public.donor_validations FOR INSERT
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM organization_members om 
    WHERE om.user_id = auth.uid() 
    AND om.role IN ('admin', 'manager', 'technician')
  )
);

-- Adicionar campos no donors para motivo e data de reavaliação
ALTER TABLE public.donors 
ADD COLUMN IF NOT EXISTS ineligibility_reason TEXT,
ADD COLUMN IF NOT EXISTS reassessment_date DATE;