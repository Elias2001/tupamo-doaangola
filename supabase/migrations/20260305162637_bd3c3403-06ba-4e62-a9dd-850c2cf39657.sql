
-- 1. Stock movements history table
CREATE TABLE public.stock_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stock_id uuid REFERENCES public.blood_stock(id) ON DELETE SET NULL,
  blood_type text NOT NULL,
  quantity_ml integer NOT NULL,
  movement_type text NOT NULL, -- 'entry', 'exit', 'reserve', 'expire', 'transfer', 'adjust'
  previous_status text,
  new_status text,
  location text,
  donor_id uuid REFERENCES public.donors(id) ON DELETE SET NULL,
  performed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  organization_id uuid REFERENCES public.organizations(id) ON DELETE SET NULL,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Stock alert thresholds (configurable min per blood type per org)
CREATE TABLE public.stock_alert_thresholds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE NOT NULL,
  blood_type text NOT NULL,
  min_quantity_ml integer NOT NULL DEFAULT 2000,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, blood_type)
);

-- 3. Enable RLS
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_alert_thresholds ENABLE ROW LEVEL SECURITY;

-- 4. RLS for stock_movements
CREATE POLICY "Staff can view their org movements"
  ON public.stock_movements FOR SELECT TO authenticated
  USING (
    has_role(auth.uid(), 'admin'::app_role) 
    OR is_org_staff(auth.uid(), organization_id)
  );

CREATE POLICY "Staff can insert movements"
  ON public.stock_movements FOR INSERT TO authenticated
  WITH CHECK (
    has_role(auth.uid(), 'admin'::app_role)
    OR is_org_staff(auth.uid(), organization_id)
  );

-- 5. RLS for stock_alert_thresholds
CREATE POLICY "Staff can view their org thresholds"
  ON public.stock_alert_thresholds FOR SELECT TO authenticated
  USING (
    has_role(auth.uid(), 'admin'::app_role)
    OR is_org_staff(auth.uid(), organization_id)
  );

CREATE POLICY "Managers can manage thresholds"
  ON public.stock_alert_thresholds FOR ALL TO authenticated
  USING (
    has_role(auth.uid(), 'admin'::app_role)
    OR is_org_admin_or_manager(auth.uid(), organization_id)
  )
  WITH CHECK (
    has_role(auth.uid(), 'admin'::app_role)
    OR is_org_admin_or_manager(auth.uid(), organization_id)
  );

-- 6. Trigger to auto-log stock movements on blood_stock changes
CREATE OR REPLACE FUNCTION public.log_stock_movement()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO stock_movements (stock_id, blood_type, quantity_ml, movement_type, new_status, location, donor_id, performed_by, organization_id, notes)
    VALUES (NEW.id, NEW.blood_type, NEW.quantity_ml, 'entry', NEW.status, NEW.location, NEW.donor_id, auth.uid(), NEW.organization_id, NEW.notes);
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    -- Log status changes
    IF OLD.status IS DISTINCT FROM NEW.status THEN
      INSERT INTO stock_movements (stock_id, blood_type, quantity_ml, movement_type, previous_status, new_status, location, donor_id, performed_by, organization_id, notes)
      VALUES (NEW.id, NEW.blood_type, NEW.quantity_ml,
        CASE 
          WHEN NEW.status = 'reserved' THEN 'reserve'
          WHEN NEW.status = 'used' THEN 'exit'
          WHEN NEW.status = 'expired' THEN 'expire'
          ELSE 'adjust'
        END,
        OLD.status, NEW.status, NEW.location, NEW.donor_id, auth.uid(), NEW.organization_id, NEW.notes);
    -- Log quantity adjustments
    ELSIF OLD.quantity_ml IS DISTINCT FROM NEW.quantity_ml THEN
      INSERT INTO stock_movements (stock_id, blood_type, quantity_ml, movement_type, previous_status, new_status, location, donor_id, performed_by, organization_id, notes)
      VALUES (NEW.id, NEW.blood_type, NEW.quantity_ml, 'adjust', OLD.status, NEW.status, NEW.location, NEW.donor_id, auth.uid(), NEW.organization_id, 
        'Ajuste: ' || OLD.quantity_ml || 'ml → ' || NEW.quantity_ml || 'ml');
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO stock_movements (stock_id, blood_type, quantity_ml, movement_type, previous_status, location, donor_id, performed_by, organization_id, notes)
    VALUES (OLD.id, OLD.blood_type, OLD.quantity_ml, 'exit', OLD.status, OLD.location, OLD.donor_id, auth.uid(), OLD.organization_id, 'Removido do sistema');
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

CREATE TRIGGER on_blood_stock_change
  AFTER INSERT OR UPDATE OR DELETE ON public.blood_stock
  FOR EACH ROW EXECUTE FUNCTION public.log_stock_movement();

-- 7. Function to auto-expire old stock (to be called periodically or on demand)
CREATE OR REPLACE FUNCTION public.auto_expire_stock()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  expired_count integer;
BEGIN
  UPDATE blood_stock
  SET status = 'expired', updated_at = now()
  WHERE status = 'available'
    AND expiry_date < CURRENT_DATE;
  
  GET DIAGNOSTICS expired_count = ROW_COUNT;
  RETURN expired_count;
END;
$$;

-- 8. Enable realtime for stock_movements
ALTER PUBLICATION supabase_realtime ADD TABLE public.stock_movements;
