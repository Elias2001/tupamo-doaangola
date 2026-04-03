-- Create table for appointment slots that hospitals can define
CREATE TABLE public.appointment_slots (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  max_capacity INTEGER NOT NULL DEFAULT 5,
  current_bookings INTEGER NOT NULL DEFAULT 0,
  location TEXT,
  notes TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT valid_time_range CHECK (end_time > start_time),
  CONSTRAINT positive_capacity CHECK (max_capacity > 0),
  CONSTRAINT bookings_within_capacity CHECK (current_bookings <= max_capacity)
);

-- Create table for donor bookings
CREATE TABLE public.appointment_bookings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  slot_id UUID NOT NULL REFERENCES public.appointment_slots(id) ON DELETE CASCADE,
  donor_id UUID NOT NULL REFERENCES public.donors(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled', 'completed', 'no_show')),
  notes TEXT,
  cancelled_at TIMESTAMP WITH TIME ZONE,
  cancelled_reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(slot_id, donor_id)
);

-- Enable RLS
ALTER TABLE public.appointment_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointment_bookings ENABLE ROW LEVEL SECURITY;

-- RLS Policies for appointment_slots
CREATE POLICY "Everyone can view active slots"
  ON public.appointment_slots FOR SELECT
  USING (is_active = true);

CREATE POLICY "Managers can manage their org slots"
  ON public.appointment_slots FOR ALL
  USING (
    has_role(auth.uid(), 'admin'::app_role) OR 
    is_org_admin_or_manager(auth.uid(), organization_id)
  )
  WITH CHECK (
    has_role(auth.uid(), 'admin'::app_role) OR 
    is_org_admin_or_manager(auth.uid(), organization_id)
  );

-- RLS Policies for appointment_bookings
CREATE POLICY "Donors can view their own bookings"
  ON public.appointment_bookings FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM donors d 
      WHERE d.id = donor_id AND d.user_id = auth.uid()
    )
  );

CREATE POLICY "Donors can create their own bookings"
  ON public.appointment_bookings FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM donors d 
      WHERE d.id = donor_id AND d.user_id = auth.uid()
    )
  );

CREATE POLICY "Donors can cancel their own bookings"
  ON public.appointment_bookings FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM donors d 
      WHERE d.id = donor_id AND d.user_id = auth.uid()
    )
  );

CREATE POLICY "Managers can view all bookings for their org"
  ON public.appointment_bookings FOR SELECT
  USING (
    has_role(auth.uid(), 'admin'::app_role) OR
    EXISTS (
      SELECT 1 FROM appointment_slots s
      WHERE s.id = slot_id AND is_org_admin_or_manager(auth.uid(), s.organization_id)
    )
  );

CREATE POLICY "Managers can manage all bookings for their org"
  ON public.appointment_bookings FOR ALL
  USING (
    has_role(auth.uid(), 'admin'::app_role) OR
    EXISTS (
      SELECT 1 FROM appointment_slots s
      WHERE s.id = slot_id AND is_org_admin_or_manager(auth.uid(), s.organization_id)
    )
  );

-- Function to increment bookings count
CREATE OR REPLACE FUNCTION public.increment_slot_bookings()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.status = 'confirmed' THEN
    UPDATE appointment_slots 
    SET current_bookings = current_bookings + 1,
        updated_at = now()
    WHERE id = NEW.slot_id;
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.status = 'confirmed' AND NEW.status != 'confirmed' THEN
      UPDATE appointment_slots 
      SET current_bookings = GREATEST(current_bookings - 1, 0),
          updated_at = now()
      WHERE id = NEW.slot_id;
    ELSIF OLD.status != 'confirmed' AND NEW.status = 'confirmed' THEN
      UPDATE appointment_slots 
      SET current_bookings = current_bookings + 1,
          updated_at = now()
      WHERE id = NEW.slot_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- Create trigger
CREATE TRIGGER update_slot_bookings
  AFTER INSERT OR UPDATE ON public.appointment_bookings
  FOR EACH ROW
  EXECUTE FUNCTION public.increment_slot_bookings();

-- Trigger for updated_at
CREATE TRIGGER update_appointment_slots_updated_at
  BEFORE UPDATE ON public.appointment_slots
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_appointment_bookings_updated_at
  BEFORE UPDATE ON public.appointment_bookings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create indexes for performance
CREATE INDEX idx_appointment_slots_org_date ON public.appointment_slots(organization_id, date);
CREATE INDEX idx_appointment_slots_date ON public.appointment_slots(date) WHERE is_active = true;
CREATE INDEX idx_appointment_bookings_slot ON public.appointment_bookings(slot_id);
CREATE INDEX idx_appointment_bookings_donor ON public.appointment_bookings(donor_id);