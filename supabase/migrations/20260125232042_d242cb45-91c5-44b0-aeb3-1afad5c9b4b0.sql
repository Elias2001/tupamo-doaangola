-- Permitir técnicos (staff) inserir doações para sua organização
CREATE POLICY "Staff can insert donations for their org"
ON public.donations FOR INSERT
WITH CHECK (
  is_org_staff(auth.uid(), organization_id)
);

-- Permitir técnicos adicionar stock para sua organização
CREATE POLICY "Staff can insert blood stock for their org"  
ON public.blood_stock FOR INSERT
WITH CHECK (
  is_org_staff(auth.uid(), organization_id)
);

-- Permitir técnicos atualizar bookings da sua organização
CREATE POLICY "Staff can update bookings for their org"
ON public.appointment_bookings FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM appointment_slots s
    WHERE s.id = appointment_bookings.slot_id
    AND is_org_staff(auth.uid(), s.organization_id)
  )
);

-- Permitir técnicos visualizar bookings da sua organização
CREATE POLICY "Staff can view bookings for their org"
ON public.appointment_bookings FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM appointment_slots s
    WHERE s.id = appointment_bookings.slot_id
    AND is_org_staff(auth.uid(), s.organization_id)
  )
);