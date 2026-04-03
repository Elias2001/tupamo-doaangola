-- Adicionar campo username único e nullable
ALTER TABLE profiles 
  ADD COLUMN IF NOT EXISTS username TEXT UNIQUE;

-- Adicionar constraint de formato para username (apenas se não existir)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'username_format'
  ) THEN
    ALTER TABLE profiles
      ADD CONSTRAINT username_format 
      CHECK (username IS NULL OR username ~ '^[a-z0-9._-]{3,30}$');
  END IF;
END $$;

-- Adicionar flag para indicar tipo de conta
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS account_type TEXT DEFAULT 'donor';

-- Adicionar constraint para account_type (apenas se não existir)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'account_type_check'
  ) THEN
    ALTER TABLE profiles
      ADD CONSTRAINT account_type_check 
      CHECK (account_type IN ('donor', 'staff'));
  END IF;
END $$;

-- Função para buscar email por username (security definer)
CREATE OR REPLACE FUNCTION public.get_email_by_username(p_username TEXT)
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT email FROM profiles WHERE username = lower(p_username) LIMIT 1;
$$;

-- Índice para melhorar performance de lookup por username
CREATE INDEX IF NOT EXISTS idx_profiles_username ON profiles(username) WHERE username IS NOT NULL;