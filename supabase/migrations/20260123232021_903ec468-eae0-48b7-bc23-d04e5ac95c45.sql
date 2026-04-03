-- Fase 1: Corrigir Políticas RLS da Tabela user_roles

-- Remover política insegura que permite auto-atribuição de qualquer role
DROP POLICY IF EXISTS "Users can insert their own role" ON user_roles;

-- Nova política: Utilizadores só podem inserir role 'donor' para si mesmos
-- Apenas admins podem atribuir roles privilegiados (admin, manager)
CREATE POLICY "Users can only self-assign donor role"
ON user_roles
FOR INSERT
TO authenticated
WITH CHECK (
  (auth.uid() = user_id AND role = 'donor'::app_role)
  OR has_role(auth.uid(), 'admin'::app_role)
);

-- Fase 2: Adicionar trigger de auditoria para promoções de roles
CREATE OR REPLACE FUNCTION public.audit_role_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO audit_logs (user_id, action, table_name, record_id, new_data)
    VALUES (
      auth.uid(),
      'role_assigned',
      'user_roles',
      NEW.id,
      jsonb_build_object('user_id', NEW.user_id, 'role', NEW.role)
    );
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO audit_logs (user_id, action, table_name, record_id, old_data, new_data)
    VALUES (
      auth.uid(),
      'role_changed',
      'user_roles',
      NEW.id,
      jsonb_build_object('user_id', OLD.user_id, 'role', OLD.role),
      jsonb_build_object('user_id', NEW.user_id, 'role', NEW.role)
    );
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO audit_logs (user_id, action, table_name, record_id, old_data)
    VALUES (
      auth.uid(),
      'role_removed',
      'user_roles',
      OLD.id,
      jsonb_build_object('user_id', OLD.user_id, 'role', OLD.role)
    );
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

-- Criar trigger para auditoria de mudanças de roles
DROP TRIGGER IF EXISTS audit_role_changes_trigger ON user_roles;
CREATE TRIGGER audit_role_changes_trigger
AFTER INSERT OR UPDATE OR DELETE ON user_roles
FOR EACH ROW
EXECUTE FUNCTION public.audit_role_changes();