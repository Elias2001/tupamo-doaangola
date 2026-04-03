CREATE EXTENSION IF NOT EXISTS "pg_cron";
CREATE EXTENSION IF NOT EXISTS "pg_graphql";
CREATE EXTENSION IF NOT EXISTS "pg_net";
CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";
CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";
CREATE EXTENSION IF NOT EXISTS "plpgsql";
CREATE EXTENSION IF NOT EXISTS "supabase_vault";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";
BEGIN;

--
-- PostgreSQL database dump
--


-- Dumped from database version 17.6
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--



--
-- Name: achievement_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.achievement_type AS ENUM (
    'first_donation',
    'donations_5',
    'donations_10',
    'donations_25',
    'donations_50',
    'hero',
    'ambassador',
    'lifesaver'
);


--
-- Name: app_role; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.app_role AS ENUM (
    'admin',
    'manager',
    'donor'
);


--
-- Name: blood_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.blood_type AS ENUM (
    'A+',
    'A-',
    'B+',
    'B-',
    'AB+',
    'AB-',
    'O+',
    'O-'
);


--
-- Name: campaign_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.campaign_status AS ENUM (
    'draft',
    'active',
    'completed',
    'cancelled'
);


--
-- Name: donation_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.donation_status AS ENUM (
    'scheduled',
    'completed',
    'cancelled',
    'no_show'
);


--
-- Name: partner_category; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.partner_category AS ENUM (
    'pharmacy',
    'restaurant',
    'gym',
    'store',
    'entertainment',
    'health',
    'other'
);


--
-- Name: redemption_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.redemption_status AS ENUM (
    'pending',
    'used',
    'expired',
    'cancelled'
);


--
-- Name: request_source; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.request_source AS ENUM (
    'hospital',
    'family'
);


--
-- Name: request_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.request_status AS ENUM (
    'pending',
    'in_progress',
    'completed',
    'cancelled',
    'approved',
    'delivered'
);


--
-- Name: reward_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.reward_type AS ENUM (
    'discount',
    'free_item',
    'voucher',
    'experience'
);


--
-- Name: stock_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.stock_status AS ENUM (
    'available',
    'reserved',
    'expired',
    'used'
);


--
-- Name: tracking_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.tracking_status AS ENUM (
    'scheduled',
    'in_progress',
    'collection_complete',
    'processing',
    'stored',
    'used',
    'cancelled'
);


--
-- Name: urgency_level; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.urgency_level AS ENUM (
    'low',
    'medium',
    'high',
    'critical'
);


--
-- Name: user_role; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.user_role AS ENUM (
    'donor',
    'manager',
    'admin'
);


--
-- Name: award_badges(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.award_badges() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  donor_record RECORD;
  total_donations INTEGER;
BEGIN
  -- Get donor info
  SELECT * INTO donor_record FROM donors WHERE id = NEW.donor_id;
  total_donations := donor_record.total_donations;

  -- First donation badge
  IF total_donations = 1 THEN
    INSERT INTO badges (donor_id, achievement_type)
    VALUES (NEW.donor_id, 'first_donation')
    ON CONFLICT (donor_id, achievement_type) DO NOTHING;
  END IF;

  -- Milestone badges
  IF total_donations = 5 THEN
    INSERT INTO badges (donor_id, achievement_type)
    VALUES (NEW.donor_id, 'donations_5')
    ON CONFLICT (donor_id, achievement_type) DO NOTHING;
  END IF;

  IF total_donations = 10 THEN
    INSERT INTO badges (donor_id, achievement_type)
    VALUES (NEW.donor_id, 'donations_10')
    ON CONFLICT (donor_id, achievement_type) DO NOTHING;
  END IF;

  IF total_donations = 25 THEN
    INSERT INTO badges (donor_id, achievement_type)
    VALUES (NEW.donor_id, 'donations_25')
    ON CONFLICT (donor_id, achievement_type) DO NOTHING;
  END IF;

  IF total_donations = 50 THEN
    INSERT INTO badges (donor_id, achievement_type)
    VALUES (NEW.donor_id, 'donations_50')
    ON CONFLICT (donor_id, achievement_type) DO NOTHING;
    
    -- Hero badge for 50+ donations
    INSERT INTO badges (donor_id, achievement_type)
    VALUES (NEW.donor_id, 'hero')
    ON CONFLICT (donor_id, achievement_type) DO NOTHING;
  END IF;

  -- Lifesaver badge for 100+ donations
  IF total_donations >= 100 THEN
    INSERT INTO badges (donor_id, achievement_type)
    VALUES (NEW.donor_id, 'lifesaver')
    ON CONFLICT (donor_id, achievement_type) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;


--
-- Name: award_campaign_participation_points(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.award_campaign_participation_points() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  donor_record RECORD;
BEGIN
  -- Get donor_id from user_id
  SELECT id INTO donor_record
  FROM donors
  WHERE user_id = NEW.user_id;
  
  IF FOUND THEN
    -- Award 25 points for participating in a campaign
    UPDATE donors
    SET points = points + 25
    WHERE id = donor_record.id;
    
    RAISE LOG 'Awarded 25 campaign participation points to donor %', donor_record.id;
  END IF;
  
  RETURN NEW;
END;
$$;


--
-- Name: award_donation_points(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.award_donation_points() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  points_to_add integer := 0;
  request_urgency text;
BEGIN
  -- Only award points when status changes to completed
  IF NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed') THEN
    -- Base points for donation
    points_to_add := 100;
    
    -- Bonus points for request-related donations
    IF NEW.request_id IS NOT NULL THEN
      SELECT urgency INTO request_urgency
      FROM hospital_requests
      WHERE id = NEW.request_id;
      
      IF request_urgency = 'critical' THEN
        points_to_add := points_to_add + 150; -- +150 bonus for critical
      ELSIF request_urgency = 'high' THEN
        points_to_add := points_to_add + 100; -- +100 bonus for high urgency
      ELSIF request_urgency = 'medium' THEN
        points_to_add := points_to_add + 50; -- +50 bonus for medium
      END IF;
    END IF;
    
    -- Bonus for campaign donations
    IF NEW.campaign_id IS NOT NULL THEN
      points_to_add := points_to_add + 50; -- +50 bonus for campaign
    END IF;
    
    -- Update donor points
    UPDATE donors
    SET points = points + points_to_add
    WHERE id = NEW.donor_id;
    
    RAISE LOG 'Awarded % points to donor %', points_to_add, NEW.donor_id;
  END IF;
  
  RETURN NEW;
END;
$$;


--
-- Name: award_volunteer_points(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.award_volunteer_points() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  points_to_add integer := 0;
  request_urgency text;
BEGIN
  -- Award points when outcome is 'donated'
  IF NEW.outcome = 'donated' AND (OLD.outcome IS NULL OR OLD.outcome != 'donated') THEN
    points_to_add := 100; -- Base points
    
    -- Get request urgency for bonus
    SELECT urgency INTO request_urgency
    FROM hospital_requests
    WHERE id = NEW.request_id;
    
    IF request_urgency = 'critical' THEN
      points_to_add := points_to_add + 150;
    ELSIF request_urgency = 'high' THEN
      points_to_add := points_to_add + 100;
    ELSIF request_urgency = 'medium' THEN
      points_to_add := points_to_add + 50;
    END IF;
    
    -- Update donor points
    UPDATE donors
    SET points = points + points_to_add
    WHERE id = NEW.donor_id;
    
    RAISE LOG 'Awarded % volunteer points to donor %', points_to_add, NEW.donor_id;
  END IF;
  
  RETURN NEW;
END;
$$;


--
-- Name: calculate_distance_km(double precision, double precision, double precision, double precision); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.calculate_distance_km(lat1 double precision, lon1 double precision, lat2 double precision, lon2 double precision) RETURNS double precision
    LANGUAGE plpgsql IMMUTABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  R double precision := 6371; -- Earth's radius in km
  dlat double precision;
  dlon double precision;
  a double precision;
  c double precision;
BEGIN
  IF lat1 IS NULL OR lon1 IS NULL OR lat2 IS NULL OR lon2 IS NULL THEN
    RETURN NULL;
  END IF;
  
  dlat := radians(lat2 - lat1);
  dlon := radians(lon2 - lon1);
  
  a := sin(dlat/2) * sin(dlat/2) + 
       cos(radians(lat1)) * cos(radians(lat2)) * 
       sin(dlon/2) * sin(dlon/2);
  c := 2 * atan2(sqrt(a), sqrt(1-a));
  
  RETURN R * c;
END;
$$;


--
-- Name: check_and_award_badges(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.check_and_award_badges() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  donation_count INTEGER;
BEGIN
  -- Apenas processar quando status mudar para 'completed'
  IF NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed') THEN
    -- Conta total de doações completadas do doador
    SELECT COUNT(*) INTO donation_count
    FROM donations
    WHERE donor_id = NEW.donor_id AND status = 'completed';

    -- Primeira doação
    IF donation_count = 1 THEN
      INSERT INTO badges (donor_id, achievement_type)
      VALUES (NEW.donor_id, 'first_donation')
      ON CONFLICT (donor_id, achievement_type) DO NOTHING;
    END IF;

    -- 5 doações
    IF donation_count = 5 THEN
      INSERT INTO badges (donor_id, achievement_type)
      VALUES (NEW.donor_id, 'donations_5')
      ON CONFLICT (donor_id, achievement_type) DO NOTHING;
    END IF;

    -- 10 doações
    IF donation_count = 10 THEN
      INSERT INTO badges (donor_id, achievement_type)
      VALUES (NEW.donor_id, 'donations_10')
      ON CONFLICT (donor_id, achievement_type) DO NOTHING;
    END IF;

    -- 25 doações
    IF donation_count = 25 THEN
      INSERT INTO badges (donor_id, achievement_type)
      VALUES (NEW.donor_id, 'donations_25')
      ON CONFLICT (donor_id, achievement_type) DO NOTHING;
    END IF;

    -- 50 doações
    IF donation_count = 50 THEN
      INSERT INTO badges (donor_id, achievement_type)
      VALUES (NEW.donor_id, 'donations_50')
      ON CONFLICT (donor_id, achievement_type) DO NOTHING;
    END IF;

    -- 100 doações (Herói)
    IF donation_count >= 100 THEN
      INSERT INTO badges (donor_id, achievement_type)
      VALUES (NEW.donor_id, 'lifesaver')
      ON CONFLICT (donor_id, achievement_type) DO NOTHING;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;


--
-- Name: check_donor_eligibility(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.check_donor_eligibility() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  days_since_last_donation INTEGER;
  required_days INTEGER;
BEGIN
  IF NEW.last_donation_date IS NOT NULL THEN
    days_since_last_donation := EXTRACT(DAY FROM NOW() - NEW.last_donation_date);
    
    -- Men: 90 days, Women: 120 days
    IF NEW.gender = 'male' THEN
      required_days := 90;
    ELSE
      required_days := 120;
    END IF;
    
    NEW.is_eligible := days_since_last_donation >= required_days;
    
    -- Se a data de última doação mudou, resetar a flag de notificação
    IF OLD.last_donation_date IS DISTINCT FROM NEW.last_donation_date THEN
      NEW.eligibility_notified := false;
    END IF;
  ELSE
    NEW.is_eligible := true;
  END IF;
  
  RETURN NEW;
END;
$$;


--
-- Name: check_low_stock(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.check_low_stock() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  admin_user_id UUID;
BEGIN
  IF NEW.quantity_ml < 2000 AND NEW.status = 'available' THEN
    FOR admin_user_id IN 
      SELECT id FROM profiles WHERE role IN ('admin', 'manager')
    LOOP
      INSERT INTO notifications (user_id, title, message, type)
      VALUES (
        admin_user_id,
        '⚠️ Alerta: Estoque Baixo de ' || NEW.blood_type,
        'Atenção! O estoque de sangue tipo ' || NEW.blood_type || ' está com apenas ' || NEW.quantity_ml || 'ml em ' || NEW.location || '. Considere iniciar uma campanha de doação para repor o estoque.',
        'urgent'
      );
    END LOOP;
  END IF;
  
  RETURN NEW;
END;
$$;


--
-- Name: create_stock_from_volunteer_donation(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.create_stock_from_volunteer_donation() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  donor_blood_type blood_type;
  hospital_location text;
BEGIN
  -- Only process when outcome changes to 'donated'
  IF NEW.outcome = 'donated' AND (OLD.outcome IS NULL OR OLD.outcome != 'donated') THEN
    -- Get donor's blood type
    SELECT blood_type INTO donor_blood_type
    FROM donors
    WHERE id = NEW.donor_id;
    
    -- Get hospital name as location
    SELECT hospital_name INTO hospital_location
    FROM hospital_requests
    WHERE id = NEW.request_id;
    
    IF donor_blood_type IS NOT NULL AND hospital_location IS NOT NULL THEN
      -- Create blood stock entry (450ml standard, expires in 42 days)
      INSERT INTO blood_stock (
        blood_type,
        quantity_ml,
        location,
        expiry_date,
        status,
        donor_id,
        notes
      ) VALUES (
        donor_blood_type,
        450,
        hospital_location,
        CURRENT_DATE + INTERVAL '42 days',
        'available',
        NEW.donor_id,
        'Doação de voluntário - Pedido #' || LEFT(NEW.request_id::text, 8)
      );
      
      RAISE LOG 'Blood stock created for volunteer donation: donor_id=%, blood_type=%', NEW.donor_id, donor_blood_type;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;


--
-- Name: generate_redemption_code(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.generate_redemption_code() RETURNS text
    LANGUAGE sql
    AS $$
  SELECT 'BL-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8))
$$;


--
-- Name: generate_registration_number(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.generate_registration_number() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  IF NEW.registration_number IS NULL THEN
    NEW.registration_number := 'BLA-' || LPAD(NEXTVAL('donors_registration_seq')::TEXT, 6, '0');
  END IF;
  RETURN NEW;
END;
$$;


--
-- Name: generate_tracking_code(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.generate_tracking_code() RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  result text := '';
  i integer;
BEGIN
  FOR i IN 1..8 LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::integer, 1);
  END LOOP;
  RETURN 'BL-' || result;
END;
$$;


--
-- Name: get_donor_level(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.get_donor_level(donor_points integer) RETURNS text
    LANGUAGE plpgsql IMMUTABLE
    SET search_path TO 'public'
    AS $$
BEGIN
  IF donor_points >= 5000 THEN
    RETURN 'diamond';
  ELSIF donor_points >= 2500 THEN
    RETURN 'gold';
  ELSIF donor_points >= 1000 THEN
    RETURN 'silver';
  ELSE
    RETURN 'bronze';
  END IF;
END;
$$;


--
-- Name: get_donor_ranking(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.get_donor_ranking(limit_count integer DEFAULT 100) RETURNS TABLE(id uuid, full_name text, city text, points integer, total_donations integer, level text, rank bigint)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT 
    d.id,
    p.full_name,
    d.city,
    d.points,
    d.total_donations,
    get_donor_level(d.points) as level,
    ROW_NUMBER() OVER (ORDER BY d.points DESC) as rank
  FROM donors d
  INNER JOIN profiles p ON p.id = d.user_id
  WHERE d.user_id IS NOT NULL
  ORDER BY d.points DESC
  LIMIT limit_count;
$$;


--
-- Name: handle_new_user(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.handle_new_user() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  user_count INTEGER;
BEGIN
  -- Insert profile
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'User'),
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'donor')
  );
  
  -- Check if this is the first user
  SELECT COUNT(*) INTO user_count FROM public.profiles;
  
  -- If first user, assign admin role; otherwise assign donor role
  IF user_count = 1 THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'admin');
  ELSE
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'donor');
  END IF;
  
  RETURN NEW;
EXCEPTION
  WHEN others THEN
    RAISE LOG 'Error in handle_new_user: %', SQLERRM;
    RETURN NEW;
END;
$$;


--
-- Name: has_role(uuid, public.app_role); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.has_role(_user_id uuid, _role public.app_role) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;


--
-- Name: log_notification_preferences_changes(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.log_notification_preferences_changes() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  changed_fields_arr TEXT[] := '{}';
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO notification_preferences_audit (user_id, action, new_values, changed_fields)
    VALUES (
      NEW.user_id,
      'insert',
      jsonb_build_object(
        'email_enabled', NEW.email_enabled,
        'push_enabled', NEW.push_enabled,
        'urgency_filter', NEW.urgency_filter,
        'max_distance_km', NEW.max_distance_km
      ),
      ARRAY['email_enabled', 'push_enabled', 'urgency_filter', 'max_distance_km']
    );
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    -- Check which fields changed
    IF OLD.email_enabled IS DISTINCT FROM NEW.email_enabled THEN
      changed_fields_arr := array_append(changed_fields_arr, 'email_enabled');
    END IF;
    IF OLD.push_enabled IS DISTINCT FROM NEW.push_enabled THEN
      changed_fields_arr := array_append(changed_fields_arr, 'push_enabled');
    END IF;
    IF OLD.urgency_filter IS DISTINCT FROM NEW.urgency_filter THEN
      changed_fields_arr := array_append(changed_fields_arr, 'urgency_filter');
    END IF;
    IF OLD.max_distance_km IS DISTINCT FROM NEW.max_distance_km THEN
      changed_fields_arr := array_append(changed_fields_arr, 'max_distance_km');
    END IF;
    
    -- Only log if something actually changed
    IF array_length(changed_fields_arr, 1) > 0 THEN
      INSERT INTO notification_preferences_audit (user_id, action, old_values, new_values, changed_fields)
      VALUES (
        NEW.user_id,
        'update',
        jsonb_build_object(
          'email_enabled', OLD.email_enabled,
          'push_enabled', OLD.push_enabled,
          'urgency_filter', OLD.urgency_filter,
          'max_distance_km', OLD.max_distance_km
        ),
        jsonb_build_object(
          'email_enabled', NEW.email_enabled,
          'push_enabled', NEW.push_enabled,
          'urgency_filter', NEW.urgency_filter,
          'max_distance_km', NEW.max_distance_km
        ),
        changed_fields_arr
      );
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO notification_preferences_audit (user_id, action, old_values, changed_fields)
    VALUES (
      OLD.user_id,
      'delete',
      jsonb_build_object(
        'email_enabled', OLD.email_enabled,
        'push_enabled', OLD.push_enabled,
        'urgency_filter', OLD.urgency_filter,
        'max_distance_km', OLD.max_distance_km
      ),
      ARRAY['email_enabled', 'push_enabled', 'urgency_filter', 'max_distance_km']
    );
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;


--
-- Name: notify_badge_earned(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notify_badge_earned() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  donor_user_id UUID;
  badge_label TEXT;
  badge_message TEXT;
BEGIN
  SELECT user_id INTO donor_user_id
  FROM donors
  WHERE id = NEW.donor_id;

  IF donor_user_id IS NOT NULL THEN
    badge_label := CASE NEW.achievement_type
      WHEN 'first_donation' THEN 'Primeira Doação'
      WHEN 'donations_5' THEN '5 Doações'
      WHEN 'donations_10' THEN '10 Doações'
      WHEN 'donations_25' THEN '25 Doações'
      WHEN 'donations_50' THEN '50 Doações'
      WHEN 'hero' THEN 'Herói da Doação'
      WHEN 'lifesaver' THEN 'Salvador de Vidas'
      ELSE 'Nova Conquista'
    END;

    badge_message := CASE NEW.achievement_type
      WHEN 'first_donation' THEN 'Você deu o primeiro passo para salvar vidas. Obrigado por se tornar um doador!'
      WHEN 'donations_5' THEN 'Incrível! 5 doações significa que você já pode ter ajudado até 15 pessoas. Continue assim!'
      WHEN 'donations_10' THEN 'Uau! 10 doações! Você é uma inspiração para nossa comunidade de doadores.'
      WHEN 'donations_25' THEN 'Impressionante! Com 25 doações, você é um verdadeiro campeão da solidariedade.'
      WHEN 'donations_50' THEN 'Lendário! 50 doações fazem de você um herói de verdade. Milhares de vidas foram tocadas por você.'
      WHEN 'hero' THEN 'Você conquistou o título de Herói! Seu compromisso com a doação de sangue é extraordinário.'
      WHEN 'lifesaver' THEN 'Salvador de Vidas! Com mais de 100 doações, você é uma lenda viva. Obrigado por tudo!'
      ELSE 'Você desbloqueou uma nova conquista. Continue doando e salvando vidas!'
    END;

    INSERT INTO notifications (user_id, title, message, type)
    VALUES (
      donor_user_id,
      '🏆 Conquista Desbloqueada: ' || badge_label,
      badge_message,
      'success'
    );
  END IF;

  RETURN NEW;
END;
$$;


--
-- Name: notify_campaign_donors(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notify_campaign_donors() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  donor_record RECORD;
  campaign_message TEXT;
  location_text TEXT;
BEGIN
  IF NEW.status = 'active' THEN
    -- Build location text
    location_text := CASE 
      WHEN NEW.location IS NOT NULL THEN ' em ' || NEW.location
      ELSE ''
    END;
    
    -- Build campaign message
    campaign_message := CASE 
      WHEN NEW.blood_type IS NOT NULL THEN
        'A campanha "' || NEW.title || '" está buscando doadores de sangue tipo ' || NEW.blood_type || location_text || '. Sua participação faz toda a diferença!'
      ELSE
        'A campanha "' || NEW.title || '" está ativa' || location_text || '. Todos os tipos sanguíneos são bem-vindos. Venha fazer parte!'
    END;

    FOR donor_record IN 
      SELECT d.user_id, d.blood_type, d.city
      FROM donors d
      WHERE d.is_eligible = true 
        AND d.user_id IS NOT NULL
        AND (
          NEW.blood_type IS NULL
          OR d.blood_type = NEW.blood_type
          OR (NEW.blood_type = 'AB+' AND d.blood_type IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'))
          OR (NEW.blood_type = 'AB-' AND d.blood_type IN ('A-', 'B-', 'AB-', 'O-'))
          OR (NEW.blood_type = 'A+' AND d.blood_type IN ('A+', 'A-', 'O+', 'O-'))
          OR (NEW.blood_type = 'A-' AND d.blood_type IN ('A-', 'O-'))
          OR (NEW.blood_type = 'B+' AND d.blood_type IN ('B+', 'B-', 'O+', 'O-'))
          OR (NEW.blood_type = 'B-' AND d.blood_type IN ('B-', 'O-'))
          OR (NEW.blood_type = 'O+' AND d.blood_type IN ('O+', 'O-'))
          OR (NEW.blood_type = 'O-' AND d.blood_type = 'O-')
        )
        AND (
          NEW.location IS NULL
          OR d.city IS NULL
          OR d.city ILIKE '%' || NEW.location || '%'
          OR NEW.location ILIKE '%' || d.city || '%'
        )
    LOOP
      INSERT INTO notifications (user_id, title, message, type)
      VALUES (
        donor_record.user_id,
        '📢 Nova campanha: ' || NEW.title,
        campaign_message,
        'info'
      );
    END LOOP;

    RAISE LOG 'Campaign notification sent for campaign: %', NEW.id;
  END IF;

  RETURN NEW;
END;
$$;


--
-- Name: notify_campaign_participation(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notify_campaign_participation() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  campaign_record RECORD;
  participant_name TEXT;
  participant_blood_type TEXT;
BEGIN
  -- Get campaign info
  SELECT id, title, location, created_by INTO campaign_record
  FROM campaigns
  WHERE id = NEW.campaign_id;

  -- Get participant info
  SELECT p.full_name INTO participant_name
  FROM profiles p
  WHERE p.id = NEW.user_id;

  SELECT d.blood_type INTO participant_blood_type
  FROM donors d
  WHERE d.user_id = NEW.user_id;

  IF FOUND THEN
    -- Send notification to the user who just participated
    INSERT INTO notifications (user_id, title, message, type)
    VALUES (
      NEW.user_id,
      '✅ Participação Confirmada!',
      'Você se inscreveu na campanha "' || campaign_record.title || '"' ||
      CASE WHEN campaign_record.location IS NOT NULL 
        THEN ' em ' || campaign_record.location 
        ELSE '' 
      END ||
      '. Entraremos em contato para agendar sua doação. Obrigado por fazer a diferença!',
      'success'
    );

    -- Notify campaign creator
    IF campaign_record.created_by IS NOT NULL AND campaign_record.created_by != NEW.user_id THEN
      INSERT INTO notifications (user_id, title, message, type)
      VALUES (
        campaign_record.created_by,
        '👤 Novo Participante na Campanha',
        COALESCE(participant_name, 'Um doador') || 
        CASE WHEN participant_blood_type IS NOT NULL 
          THEN ' (tipo ' || participant_blood_type || ')' 
          ELSE '' 
        END ||
        ' se inscreveu na campanha "' || campaign_record.title || '".',
        'info'
      );
    END IF;
    
    RAISE LOG 'Campaign participation notifications sent for user: % in campaign: %', NEW.user_id, NEW.campaign_id;
  END IF;

  RETURN NEW;
END;
$$;


--
-- Name: notify_campaign_status_change(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notify_campaign_status_change() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  -- Only trigger if status changed to 'active' from another status
  IF NEW.status = 'active' AND (OLD.status IS NULL OR OLD.status != 'active') THEN
    -- Call the main notification function by simulating an insert
    PERFORM public.notify_campaign_donors();
  END IF;
  
  RETURN NEW;
END;
$$;


--
-- Name: notify_donor_validated(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notify_donor_validated() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  donor_name TEXT;
BEGIN
  -- Only trigger when blood_type_verified changes from false to true
  IF NEW.blood_type_verified = true AND (OLD.blood_type_verified IS NULL OR OLD.blood_type_verified = false) THEN
    -- Get donor name
    SELECT full_name INTO donor_name
    FROM profiles
    WHERE id = NEW.user_id;
    
    -- Send notification to the donor
    INSERT INTO notifications (user_id, title, message, type)
    VALUES (
      NEW.user_id,
      '✅ Cadastro Validado!',
      'Parabéns, ' || COALESCE(donor_name, 'doador') || '! Seu cadastro foi verificado pelo hospital. ' ||
      'Seu tipo sanguíneo confirmado é ' || NEW.blood_type || '. ' ||
      CASE 
        WHEN NEW.is_eligible = true THEN 'Você está apto(a) para doar sangue. Obrigado por fazer parte da nossa comunidade de doadores!'
        ELSE 'No momento você está temporariamente inapto para doação. Consulte o hospital para mais informações.'
      END,
      'success'
    );
    
    RAISE LOG 'Donor validation notification sent for donor_id: %', NEW.id;
  END IF;
  
  RETURN NEW;
END;
$$;


--
-- Name: notify_eligible_donors(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notify_eligible_donors() RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  donor_record RECORD;
  days_since_last INTEGER;
  required_days INTEGER;
  is_now_eligible BOOLEAN;
BEGIN
  FOR donor_record IN
    SELECT d.id, d.user_id, d.gender, d.last_donation_date, d.is_eligible, d.eligibility_notified
    FROM donors d
    WHERE d.last_donation_date IS NOT NULL
      AND d.user_id IS NOT NULL
  LOOP
    days_since_last := EXTRACT(DAY FROM NOW() - donor_record.last_donation_date);
    
    IF donor_record.gender = 'male' THEN
      required_days := 90;
    ELSE
      required_days := 120;
    END IF;
    
    is_now_eligible := days_since_last >= required_days;
    
    IF is_now_eligible AND NOT COALESCE(donor_record.eligibility_notified, false) THEN
      UPDATE donors
      SET is_eligible = true,
          eligibility_notified = true,
          updated_at = NOW()
      WHERE id = donor_record.id;
      
      INSERT INTO notifications (user_id, title, message, type)
      VALUES (
        donor_record.user_id,
        '🎉 Boas notícias! Você já pode doar novamente',
        'Seu período de recuperação terminou e você está apto(a) para uma nova doação. Que tal agendar agora e continuar fazendo a diferença na vida de quem precisa?',
        'success'
      );
      
      RAISE LOG 'Eligibility notification sent for donor_id: %', donor_record.id;
    END IF;
    
    IF is_now_eligible != donor_record.is_eligible THEN
      UPDATE donors
      SET is_eligible = is_now_eligible,
          updated_at = NOW()
      WHERE id = donor_record.id;
    END IF;
  END LOOP;
END;
$$;


--
-- Name: notify_urgent_request(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notify_urgent_request() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  manager_id UUID;
  donor_record RECORD;
  urgency_text TEXT;
  urgency_emoji TEXT;
  distance_text TEXT;
  donor_pref RECORD;
BEGIN
  IF NEW.urgency = 'critical' OR NEW.urgency = 'high' THEN
    -- Set urgency text
    urgency_emoji := CASE WHEN NEW.urgency = 'critical' THEN '🚨' ELSE '⚠️' END;
    urgency_text := CASE WHEN NEW.urgency = 'critical' THEN 'CRÍTICO' ELSE 'URGENTE' END;

    -- Notificar todos os managers e admins
    FOR manager_id IN 
      SELECT DISTINCT user_id FROM user_roles WHERE role IN ('admin', 'manager')
    LOOP
      INSERT INTO notifications (user_id, title, message, type)
      VALUES (
        manager_id,
        urgency_emoji || ' Pedido ' || urgency_text || ' - Ação Necessária',
        NEW.hospital_name || ' precisa urgentemente de ' || NEW.quantity_needed || 'ml de sangue tipo ' || NEW.blood_type || '. Por favor, verifique e aprove o pedido o mais rápido possível.',
        'urgent'
      );
    END LOOP;

    -- Notificar doadores compatíveis e elegíveis, ordenados por distância se disponível
    FOR donor_record IN 
      SELECT d.user_id, d.blood_type, d.latitude, d.longitude,
             CASE 
               WHEN NEW.latitude IS NOT NULL AND NEW.longitude IS NOT NULL 
                    AND d.latitude IS NOT NULL AND d.longitude IS NOT NULL 
               THEN calculate_distance_km(NEW.latitude, NEW.longitude, d.latitude, d.longitude)
               ELSE NULL
             END as distance
      FROM donors d
      WHERE d.is_eligible = true 
        AND d.user_id IS NOT NULL
        AND (
          NEW.blood_type IS NULL 
          OR d.blood_type = NEW.blood_type
          OR (NEW.blood_type = 'AB+' AND d.blood_type IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'))
          OR (NEW.blood_type = 'AB-' AND d.blood_type IN ('A-', 'B-', 'AB-', 'O-'))
          OR (NEW.blood_type = 'A+' AND d.blood_type IN ('A+', 'A-', 'O+', 'O-'))
          OR (NEW.blood_type = 'A-' AND d.blood_type IN ('A-', 'O-'))
          OR (NEW.blood_type = 'B+' AND d.blood_type IN ('B+', 'B-', 'O+', 'O-'))
          OR (NEW.blood_type = 'B-' AND d.blood_type IN ('B-', 'O-'))
          OR (NEW.blood_type = 'O+' AND d.blood_type IN ('O+', 'O-'))
          OR (NEW.blood_type = 'O-' AND d.blood_type = 'O-')
        )
      ORDER BY distance NULLS LAST
    LOOP
      -- Get donor notification preferences
      SELECT * INTO donor_pref 
      FROM notification_preferences 
      WHERE user_id = donor_record.user_id;
      
      -- Check if push is disabled
      IF donor_pref IS NOT NULL AND donor_pref.push_enabled = false THEN
        CONTINUE;
      END IF;
      
      -- Check max_distance_km preference
      IF donor_pref IS NOT NULL 
         AND donor_pref.max_distance_km IS NOT NULL 
         AND donor_record.distance IS NOT NULL 
         AND donor_record.distance > donor_pref.max_distance_km THEN
        CONTINUE; -- Skip this donor, too far away
      END IF;
      
      -- Check urgency filter
      IF donor_pref IS NOT NULL THEN
        IF donor_pref.urgency_filter = 'critical' AND NEW.urgency != 'critical' THEN
          CONTINUE;
        END IF;
        IF donor_pref.urgency_filter = 'high' AND NEW.urgency NOT IN ('critical', 'high') THEN
          CONTINUE;
        END IF;
      END IF;

      -- Build distance text if available
      distance_text := '';
      IF donor_record.distance IS NOT NULL THEN
        IF donor_record.distance < 1 THEN
          distance_text := ' Você está a menos de 1km!';
        ELSE
          distance_text := ' Você está a aproximadamente ' || ROUND(donor_record.distance) || 'km.';
        END IF;
      END IF;

      INSERT INTO notifications (user_id, title, message, type)
      VALUES (
        donor_record.user_id,
        '❤️ Sua doação pode salvar uma vida hoje',
        'O ' || NEW.hospital_name || ' precisa urgentemente de sangue tipo ' || NEW.blood_type || '.' || distance_text || ' Como doador compatível, você pode fazer toda a diferença. Que tal ajudar?',
        'urgent'
      );
    END LOOP;
  END IF;
  
  RETURN NEW;
END;
$$;


--
-- Name: notify_volunteer_status_change(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notify_volunteer_status_change() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  donor_user_id UUID;
  donor_name TEXT;
  request_record RECORD;
  notification_title TEXT;
  notification_message TEXT;
  notification_type TEXT;
BEGIN
  -- Get donor's user_id
  SELECT d.user_id INTO donor_user_id
  FROM donors d
  WHERE d.id = NEW.donor_id;

  -- Get request info
  SELECT hr.hospital_name, hr.blood_type, hr.city INTO request_record
  FROM hospital_requests hr
  WHERE hr.id = NEW.request_id;

  IF donor_user_id IS NOT NULL AND OLD.status IS DISTINCT FROM NEW.status THEN
    CASE NEW.status
      WHEN 'contacted' THEN
        notification_title := '📞 Hospital a analisar sua disponibilidade';
        notification_message := 'O ' || request_record.hospital_name || ' está a analisar a sua manifestação de interesse para doar sangue tipo ' || request_record.blood_type || '. Aguarde mais informações.';
        notification_type := 'info';
        NEW.contacted_at := NOW();
      
      WHEN 'confirmed' THEN
        notification_title := '✅ Doação Confirmada!';
        notification_message := 'Parabéns! A sua doação foi confirmada no ' || request_record.hospital_name || 
          CASE WHEN NEW.scheduled_date IS NOT NULL 
            THEN ' para ' || TO_CHAR(NEW.scheduled_date, 'DD/MM/YYYY às HH24:MI') || '.'
            ELSE '. Entraremos em contacto para agendar.'
          END;
        notification_type := 'success';
        NEW.confirmed_at := NOW();
      
      WHEN 'on_hold' THEN
        notification_title := '⏸️ Disponibilidade em Espera';
        notification_message := 'A sua manifestação de interesse no ' || request_record.hospital_name || ' está em espera. Entraremos em contacto quando houver necessidade.';
        notification_type := 'info';
      
      WHEN 'rejected' THEN
        notification_title := '❌ Não foi possível confirmar';
        notification_message := 'Infelizmente, não foi possível confirmar a sua doação no ' || request_record.hospital_name || 
          CASE WHEN NEW.rejection_reason IS NOT NULL 
            THEN ': ' || NEW.rejection_reason
            ELSE '. Obrigado pelo interesse!'
          END;
        notification_type := 'info';
      
      WHEN 'completed' THEN
        IF NEW.outcome = 'donated' THEN
          notification_title := '🎉 Obrigado pela sua doação!';
          notification_message := 'A sua doação no ' || request_record.hospital_name || ' foi registada com sucesso. Obrigado por salvar vidas!';
          notification_type := 'success';
        ELSIF NEW.outcome = 'no_show' THEN
          notification_title := '📋 Ausência Registada';
          notification_message := 'Registámos que não compareceu à doação agendada no ' || request_record.hospital_name || '. Esperamos vê-lo numa próxima oportunidade!';
          notification_type := 'info';
        ELSIF NEW.outcome = 'deferred' THEN
          notification_title := '📋 Doação Adiada';
          notification_message := 'A sua doação no ' || request_record.hospital_name || ' foi adiada.' || 
            CASE WHEN NEW.hospital_notes IS NOT NULL 
              THEN ' Motivo: ' || NEW.hospital_notes
              ELSE ''
            END;
          notification_type := 'info';
        END IF;
      
      ELSE
        RETURN NEW;
    END CASE;

    IF notification_title IS NOT NULL THEN
      INSERT INTO notifications (user_id, title, message, type)
      VALUES (donor_user_id, notification_title, notification_message, notification_type);
    END IF;
  END IF;

  RETURN NEW;
END;
$$;


--
-- Name: redeem_reward(uuid, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.redeem_reward(p_donor_id uuid, p_reward_id uuid) RETURNS json
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_reward RECORD;
  v_donor RECORD;
  v_redemption_count INTEGER;
  v_code TEXT;
  v_redemption_id UUID;
  v_donor_level TEXT;
BEGIN
  -- Get reward details
  SELECT * INTO v_reward FROM rewards WHERE id = p_reward_id AND is_active = true;
  IF NOT FOUND THEN
    RETURN json_build_object('success', false, 'error', 'Recompensa não encontrada ou inactiva');
  END IF;

  -- Check validity dates
  IF v_reward.valid_until IS NOT NULL AND v_reward.valid_until < CURRENT_DATE THEN
    RETURN json_build_object('success', false, 'error', 'Recompensa expirada');
  END IF;

  -- Get donor details
  SELECT * INTO v_donor FROM donors WHERE id = p_donor_id;
  IF NOT FOUND THEN
    RETURN json_build_object('success', false, 'error', 'Doador não encontrado');
  END IF;

  -- Check donor level
  v_donor_level := get_donor_level(v_donor.points);
  IF v_reward.min_donor_level IS NOT NULL THEN
    IF v_reward.min_donor_level = 'Diamante' AND v_donor_level NOT IN ('Diamante') THEN
      RETURN json_build_object('success', false, 'error', 'Nível mínimo requerido: Diamante');
    ELSIF v_reward.min_donor_level = 'Ouro' AND v_donor_level NOT IN ('Diamante', 'Ouro') THEN
      RETURN json_build_object('success', false, 'error', 'Nível mínimo requerido: Ouro');
    ELSIF v_reward.min_donor_level = 'Prata' AND v_donor_level NOT IN ('Diamante', 'Ouro', 'Prata') THEN
      RETURN json_build_object('success', false, 'error', 'Nível mínimo requerido: Prata');
    END IF;
  END IF;

  -- Check points
  IF v_donor.points < v_reward.points_cost THEN
    RETURN json_build_object('success', false, 'error', 'Pontos insuficientes. Necessário: ' || v_reward.points_cost || ', Disponível: ' || v_donor.points);
  END IF;

  -- Check quantity available
  IF v_reward.quantity_available IS NOT NULL AND v_reward.quantity_redeemed >= v_reward.quantity_available THEN
    RETURN json_build_object('success', false, 'error', 'Recompensa esgotada');
  END IF;

  -- Check max per donor
  SELECT COUNT(*) INTO v_redemption_count 
  FROM reward_redemptions 
  WHERE donor_id = p_donor_id 
  AND reward_id = p_reward_id 
  AND status != 'cancelled';
  
  IF v_redemption_count >= v_reward.max_per_donor THEN
    RETURN json_build_object('success', false, 'error', 'Limite de resgates atingido para esta recompensa');
  END IF;

  -- Generate unique code
  v_code := generate_redemption_code();

  -- Deduct points from donor
  UPDATE donors SET points = points - v_reward.points_cost, updated_at = now() WHERE id = p_donor_id;

  -- Increment quantity redeemed
  UPDATE rewards SET quantity_redeemed = COALESCE(quantity_redeemed, 0) + 1, updated_at = now() WHERE id = p_reward_id;

  -- Create redemption record
  INSERT INTO reward_redemptions (donor_id, reward_id, redemption_code, points_spent, expires_at)
  VALUES (p_donor_id, p_reward_id, v_code, v_reward.points_cost, now() + interval '30 days')
  RETURNING id INTO v_redemption_id;

  RETURN json_build_object(
    'success', true, 
    'code', v_code, 
    'redemption_id', v_redemption_id,
    'points_spent', v_reward.points_cost,
    'new_balance', v_donor.points - v_reward.points_cost
  );
END;
$$;


--
-- Name: send_appointment_reminders(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.send_appointment_reminders() RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  donation_record RECORD;
  donor_record RECORD;
  formatted_time TEXT;
BEGIN
  FOR donation_record IN
    SELECT d.id, d.donor_id, d.scheduled_date, d.location
    FROM donations d
    WHERE d.status = 'scheduled'
      AND d.reminder_sent = false
      AND d.scheduled_date BETWEEN NOW() AND NOW() + INTERVAL '24 hours'
  LOOP
    SELECT user_id INTO donor_record FROM donors WHERE id = donation_record.donor_id;
    
    IF FOUND THEN
      formatted_time := TO_CHAR(donation_record.scheduled_date, 'HH24:MI');
      
      INSERT INTO notifications (user_id, title, message, type)
      VALUES (
        donor_record.user_id,
        '⏰ Lembrete: Sua doação é amanhã!',
        'Não se esqueça! Você tem uma doação agendada para amanhã às ' || formatted_time || ' em ' || donation_record.location || '. Lembre-se de se alimentar bem e beber bastante água. Você é incrível por doar!',
        'info'
      );
      
      UPDATE donations
      SET reminder_sent = true, reminder_sent_at = NOW()
      WHERE id = donation_record.id;
    END IF;
  END LOOP;
END;
$$;


--
-- Name: send_donor_email_notification(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.send_donor_email_notification() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  -- Only log for critical or high urgency requests
  -- The actual email sending is handled by the frontend calling the edge function
  IF NEW.urgency IN ('critical', 'high') THEN
    RAISE LOG 'Urgent request created: % - will be handled by edge function call from frontend', NEW.id;
  END IF;

  RETURN NEW;
END;
$$;


--
-- Name: set_card_issued_at(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.set_card_issued_at() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  IF NEW.blood_type_verified = true AND (OLD.blood_type_verified IS NULL OR OLD.blood_type_verified = false) THEN
    NEW.card_issued_at := NOW();
  END IF;
  RETURN NEW;
END;
$$;


--
-- Name: set_tracking_code(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.set_tracking_code() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  IF NEW.source = 'family' AND NEW.tracking_code IS NULL THEN
    NEW.tracking_code := generate_tracking_code();
  END IF;
  RETURN NEW;
END;
$$;


--
-- Name: update_campaign_progress(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_campaign_progress() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  campaign_record RECORD;
BEGIN
  -- Get campaign info
  SELECT * INTO campaign_record FROM campaigns WHERE id = NEW.campaign_id;
  
  -- Update campaign quantity (assuming 450ml per donation)
  UPDATE campaigns
  SET current_quantity = current_quantity + 450
  WHERE id = NEW.campaign_id;

  -- Check if goal is reached and send notification
  IF (campaign_record.current_quantity + 450) >= campaign_record.goal_quantity THEN
    INSERT INTO notifications (user_id, title, message, type)
    SELECT 
      campaign_record.created_by,
      'Meta da Campanha Alcançada!',
      'A campanha "' || campaign_record.title || '" atingiu sua meta!',
      'success';
  END IF;

  RETURN NEW;
END;
$$;


--
-- Name: update_donor_after_volunteer_donation(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_donor_after_volunteer_donation() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  IF NEW.outcome = 'donated' AND (OLD.outcome IS NULL OR OLD.outcome != 'donated') THEN
    UPDATE donors
    SET 
      total_donations = total_donations + 1,
      last_donation_date = CURRENT_DATE,
      is_eligible = false,
      eligibility_notified = false,
      updated_at = NOW()
    WHERE id = NEW.donor_id;
  END IF;
  
  RETURN NEW;
END;
$$;


--
-- Name: update_expired_stock(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_expired_stock() RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  UPDATE blood_stock
  SET status = 'expired'
  WHERE expiry_date < CURRENT_DATE
  AND status = 'available';
END;
$$;


--
-- Name: update_updated_at_column(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_updated_at_column() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;


--
-- Name: use_redemption_code(text, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.use_redemption_code(p_code text, p_partner_id uuid DEFAULT NULL::uuid) RETURNS json
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_redemption RECORD;
BEGIN
  -- Find redemption
  SELECT r.*, rw.title as reward_title, rw.partner_id as reward_partner_id, p.name as partner_name, d.id as donor_id, pr.full_name as donor_name
  INTO v_redemption
  FROM reward_redemptions r
  JOIN rewards rw ON rw.id = r.reward_id
  JOIN partners p ON p.id = rw.partner_id
  JOIN donors d ON d.id = r.donor_id
  JOIN profiles pr ON pr.id = d.user_id
  WHERE r.redemption_code = p_code;

  IF NOT FOUND THEN
    RETURN json_build_object('success', false, 'error', 'Código não encontrado');
  END IF;

  -- Check status
  IF v_redemption.status = 'used' THEN
    RETURN json_build_object('success', false, 'error', 'Código já utilizado');
  END IF;

  IF v_redemption.status = 'expired' OR v_redemption.expires_at < now() THEN
    RETURN json_build_object('success', false, 'error', 'Código expirado');
  END IF;

  IF v_redemption.status = 'cancelled' THEN
    RETURN json_build_object('success', false, 'error', 'Código cancelado');
  END IF;

  -- Mark as used
  UPDATE reward_redemptions 
  SET status = 'used', used_at = now(), used_by_partner = p_partner_id
  WHERE id = v_redemption.id;

  RETURN json_build_object(
    'success', true,
    'redemption_id', v_redemption.id,
    'reward_title', v_redemption.reward_title,
    'partner_name', v_redemption.partner_name,
    'donor_name', v_redemption.donor_name,
    'points_spent', v_redemption.points_spent
  );
END;
$$;


SET default_table_access_method = heap;

--
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.audit_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid,
    action text NOT NULL,
    table_name text NOT NULL,
    record_id uuid,
    old_data jsonb,
    new_data jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: badges; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.badges (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    donor_id uuid NOT NULL,
    achievement_type public.achievement_type NOT NULL,
    earned_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: blood_stock; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.blood_stock (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    blood_type public.blood_type NOT NULL,
    quantity_ml integer NOT NULL,
    location text NOT NULL,
    expiry_date date NOT NULL,
    status public.stock_status DEFAULT 'available'::public.stock_status NOT NULL,
    donor_id uuid,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT blood_stock_quantity_ml_check CHECK ((quantity_ml >= 0))
);


--
-- Name: campaign_donations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.campaign_donations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    campaign_id uuid NOT NULL,
    donation_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: campaign_participants; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.campaign_participants (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    campaign_id uuid NOT NULL,
    user_id uuid NOT NULL,
    status text DEFAULT 'interested'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: campaigns; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.campaigns (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title text NOT NULL,
    description text NOT NULL,
    blood_type public.blood_type,
    goal_quantity integer NOT NULL,
    current_quantity integer DEFAULT 0 NOT NULL,
    start_date timestamp with time zone NOT NULL,
    end_date timestamp with time zone NOT NULL,
    status public.campaign_status DEFAULT 'draft'::public.campaign_status NOT NULL,
    location text,
    image_url text,
    created_by uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT campaigns_check CHECK ((end_date > start_date)),
    CONSTRAINT campaigns_current_quantity_check CHECK ((current_quantity >= 0)),
    CONSTRAINT campaigns_goal_quantity_check CHECK ((goal_quantity > 0))
);


--
-- Name: donation_tracking; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.donation_tracking (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    donation_id uuid NOT NULL,
    status public.tracking_status DEFAULT 'scheduled'::public.tracking_status NOT NULL,
    current_location text,
    notes text,
    updated_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: donations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.donations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    donor_id uuid NOT NULL,
    request_id uuid,
    scheduled_date timestamp with time zone NOT NULL,
    status public.donation_status DEFAULT 'scheduled'::public.donation_status NOT NULL,
    location text NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    campaign_id uuid,
    reminder_sent boolean DEFAULT false,
    reminder_sent_at timestamp with time zone,
    quantity_ml integer DEFAULT 450
);


--
-- Name: donors; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.donors (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    blood_type public.blood_type NOT NULL,
    gender text NOT NULL,
    date_of_birth date NOT NULL,
    address text,
    city text NOT NULL,
    last_donation_date date,
    total_donations integer DEFAULT 0 NOT NULL,
    is_eligible boolean DEFAULT true NOT NULL,
    registration_number text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    eligibility_notified boolean DEFAULT false,
    latitude double precision,
    longitude double precision,
    points integer DEFAULT 0 NOT NULL,
    weight_kg numeric(5,2),
    has_chronic_conditions boolean DEFAULT false,
    chronic_conditions_notes text,
    current_medications text,
    emergency_contact_name text,
    emergency_contact_phone text,
    terms_accepted_at timestamp with time zone,
    notification_consent boolean DEFAULT true,
    blood_type_verified boolean DEFAULT false,
    verified_at timestamp with time zone,
    verified_by uuid,
    triage_notes text,
    profession text,
    card_issued_at timestamp with time zone,
    card_issued_location text DEFAULT 'Luanda'::text,
    CONSTRAINT donors_gender_check CHECK ((gender = ANY (ARRAY['male'::text, 'female'::text])))
);


--
-- Name: donors_registration_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.donors_registration_seq
    START WITH 1000
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: hospital_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.hospital_requests (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_by uuid,
    hospital_name text NOT NULL,
    blood_type public.blood_type NOT NULL,
    quantity_needed integer NOT NULL,
    urgency public.urgency_level DEFAULT 'medium'::public.urgency_level NOT NULL,
    status public.request_status DEFAULT 'pending'::public.request_status NOT NULL,
    reason text,
    required_by timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    reserved_stock_id uuid,
    delivered_at timestamp with time zone,
    delivered_by uuid,
    source public.request_source DEFAULT 'hospital'::public.request_source NOT NULL,
    patient_name text,
    contact_info text,
    terms_accepted boolean DEFAULT false,
    validation_notes text,
    submitted_by uuid,
    contact_phone text,
    contact_email text,
    tracking_code text,
    latitude double precision,
    longitude double precision,
    city text,
    CONSTRAINT hospital_requests_quantity_needed_check CHECK ((quantity_needed > 0))
);


--
-- Name: notification_history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notification_history (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    channel text NOT NULL,
    title text NOT NULL,
    message text NOT NULL,
    recipients_count integer DEFAULT 0 NOT NULL,
    successful_count integer DEFAULT 0 NOT NULL,
    failed_count integer DEFAULT 0 NOT NULL,
    filters jsonb DEFAULT '{}'::jsonb,
    sent_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT notification_history_channel_check CHECK ((channel = ANY (ARRAY['in-app'::text, 'sms'::text, 'whatsapp'::text])))
);


--
-- Name: notification_preferences; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notification_preferences (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    email_enabled boolean DEFAULT true NOT NULL,
    push_enabled boolean DEFAULT true NOT NULL,
    urgency_filter text DEFAULT 'all'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    max_distance_km integer,
    CONSTRAINT notification_preferences_urgency_filter_check CHECK ((urgency_filter = ANY (ARRAY['all'::text, 'high'::text, 'critical'::text])))
);


--
-- Name: notification_preferences_audit; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notification_preferences_audit (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    action text NOT NULL,
    old_values jsonb,
    new_values jsonb,
    changed_fields text[],
    ip_address text,
    user_agent text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: notification_reach_stats; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notification_reach_stats (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    request_id uuid,
    hospital_name text NOT NULL,
    blood_type text NOT NULL,
    urgency text NOT NULL,
    total_eligible_donors integer DEFAULT 0 NOT NULL,
    donors_notified integer DEFAULT 0 NOT NULL,
    donors_too_far integer DEFAULT 0 NOT NULL,
    donors_email_disabled integer DEFAULT 0 NOT NULL,
    donors_urgency_filtered integer DEFAULT 0 NOT NULL,
    avg_distance_km numeric(10,2),
    min_distance_km numeric(10,2),
    max_distance_km numeric(10,2),
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notifications (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    title text NOT NULL,
    message text NOT NULL,
    type text NOT NULL,
    is_read boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: partners; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.partners (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    logo_url text,
    category public.partner_category DEFAULT 'other'::public.partner_category NOT NULL,
    description text,
    address text,
    city text NOT NULL,
    contact_email text,
    contact_phone text,
    website_url text,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


--
-- Name: profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.profiles (
    id uuid NOT NULL,
    email text NOT NULL,
    full_name text NOT NULL,
    role public.user_role DEFAULT 'donor'::public.user_role NOT NULL,
    phone text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone
);


--
-- Name: push_subscriptions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.push_subscriptions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    endpoint text NOT NULL,
    p256dh text NOT NULL,
    auth text NOT NULL,
    user_agent text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


--
-- Name: request_volunteers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.request_volunteers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    request_id uuid NOT NULL,
    donor_id uuid NOT NULL,
    status text DEFAULT 'available'::text NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    rejection_reason text,
    scheduled_date timestamp with time zone,
    hospital_notes text,
    outcome text,
    contacted_at timestamp with time zone,
    confirmed_at timestamp with time zone,
    CONSTRAINT request_volunteers_outcome_check CHECK (((outcome IS NULL) OR (outcome = ANY (ARRAY['donated'::text, 'no_show'::text, 'cancelled'::text, 'deferred'::text])))),
    CONSTRAINT request_volunteers_status_check CHECK ((status = ANY (ARRAY['available'::text, 'contacted'::text, 'confirmed'::text, 'donated'::text, 'cancelled'::text])))
);


--
-- Name: reward_redemptions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reward_redemptions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    donor_id uuid NOT NULL,
    reward_id uuid NOT NULL,
    redemption_code text NOT NULL,
    status public.redemption_status DEFAULT 'pending'::public.redemption_status,
    points_spent integer NOT NULL,
    redeemed_at timestamp with time zone DEFAULT now(),
    expires_at timestamp with time zone NOT NULL,
    used_at timestamp with time zone,
    used_by_partner uuid,
    notes text
);


--
-- Name: rewards; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rewards (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    partner_id uuid NOT NULL,
    title text NOT NULL,
    description text NOT NULL,
    image_url text,
    points_cost integer NOT NULL,
    reward_type public.reward_type DEFAULT 'discount'::public.reward_type NOT NULL,
    discount_percentage integer,
    quantity_available integer,
    quantity_redeemed integer DEFAULT 0,
    max_per_donor integer DEFAULT 1,
    min_donor_level text DEFAULT 'Bronze'::text,
    valid_from date DEFAULT CURRENT_DATE,
    valid_until date,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT rewards_discount_percentage_check CHECK (((discount_percentage > 0) AND (discount_percentage <= 100))),
    CONSTRAINT rewards_points_cost_check CHECK ((points_cost > 0))
);


--
-- Name: user_roles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_roles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    role public.app_role NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);


--
-- Name: badges badges_donor_id_achievement_type_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.badges
    ADD CONSTRAINT badges_donor_id_achievement_type_key UNIQUE (donor_id, achievement_type);


--
-- Name: badges badges_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.badges
    ADD CONSTRAINT badges_pkey PRIMARY KEY (id);


--
-- Name: blood_stock blood_stock_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.blood_stock
    ADD CONSTRAINT blood_stock_pkey PRIMARY KEY (id);


--
-- Name: campaign_donations campaign_donations_campaign_id_donation_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.campaign_donations
    ADD CONSTRAINT campaign_donations_campaign_id_donation_id_key UNIQUE (campaign_id, donation_id);


--
-- Name: campaign_donations campaign_donations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.campaign_donations
    ADD CONSTRAINT campaign_donations_pkey PRIMARY KEY (id);


--
-- Name: campaign_participants campaign_participants_campaign_id_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.campaign_participants
    ADD CONSTRAINT campaign_participants_campaign_id_user_id_key UNIQUE (campaign_id, user_id);


--
-- Name: campaign_participants campaign_participants_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.campaign_participants
    ADD CONSTRAINT campaign_participants_pkey PRIMARY KEY (id);


--
-- Name: campaigns campaigns_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.campaigns
    ADD CONSTRAINT campaigns_pkey PRIMARY KEY (id);


--
-- Name: donation_tracking donation_tracking_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.donation_tracking
    ADD CONSTRAINT donation_tracking_pkey PRIMARY KEY (id);


--
-- Name: donations donations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.donations
    ADD CONSTRAINT donations_pkey PRIMARY KEY (id);


--
-- Name: donors donors_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.donors
    ADD CONSTRAINT donors_pkey PRIMARY KEY (id);


--
-- Name: donors donors_registration_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.donors
    ADD CONSTRAINT donors_registration_number_key UNIQUE (registration_number);


--
-- Name: donors donors_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.donors
    ADD CONSTRAINT donors_user_id_key UNIQUE (user_id);


--
-- Name: hospital_requests hospital_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hospital_requests
    ADD CONSTRAINT hospital_requests_pkey PRIMARY KEY (id);


--
-- Name: hospital_requests hospital_requests_tracking_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hospital_requests
    ADD CONSTRAINT hospital_requests_tracking_code_key UNIQUE (tracking_code);


--
-- Name: notification_history notification_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_history
    ADD CONSTRAINT notification_history_pkey PRIMARY KEY (id);


--
-- Name: notification_preferences_audit notification_preferences_audit_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_preferences_audit
    ADD CONSTRAINT notification_preferences_audit_pkey PRIMARY KEY (id);


--
-- Name: notification_preferences notification_preferences_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_preferences
    ADD CONSTRAINT notification_preferences_pkey PRIMARY KEY (id);


--
-- Name: notification_preferences notification_preferences_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_preferences
    ADD CONSTRAINT notification_preferences_user_id_key UNIQUE (user_id);


--
-- Name: notification_reach_stats notification_reach_stats_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_reach_stats
    ADD CONSTRAINT notification_reach_stats_pkey PRIMARY KEY (id);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: partners partners_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partners
    ADD CONSTRAINT partners_pkey PRIMARY KEY (id);


--
-- Name: profiles profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_pkey PRIMARY KEY (id);


--
-- Name: push_subscriptions push_subscriptions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.push_subscriptions
    ADD CONSTRAINT push_subscriptions_pkey PRIMARY KEY (id);


--
-- Name: push_subscriptions push_subscriptions_user_id_endpoint_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.push_subscriptions
    ADD CONSTRAINT push_subscriptions_user_id_endpoint_key UNIQUE (user_id, endpoint);


--
-- Name: request_volunteers request_volunteers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.request_volunteers
    ADD CONSTRAINT request_volunteers_pkey PRIMARY KEY (id);


--
-- Name: request_volunteers request_volunteers_request_id_donor_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.request_volunteers
    ADD CONSTRAINT request_volunteers_request_id_donor_id_key UNIQUE (request_id, donor_id);


--
-- Name: reward_redemptions reward_redemptions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reward_redemptions
    ADD CONSTRAINT reward_redemptions_pkey PRIMARY KEY (id);


--
-- Name: reward_redemptions reward_redemptions_redemption_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reward_redemptions
    ADD CONSTRAINT reward_redemptions_redemption_code_key UNIQUE (redemption_code);


--
-- Name: rewards rewards_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rewards
    ADD CONSTRAINT rewards_pkey PRIMARY KEY (id);


--
-- Name: user_roles user_roles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_roles
    ADD CONSTRAINT user_roles_pkey PRIMARY KEY (id);


--
-- Name: user_roles user_roles_user_id_role_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_roles
    ADD CONSTRAINT user_roles_user_id_role_key UNIQUE (user_id, role);


--
-- Name: idx_donors_location; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_donors_location ON public.donors USING btree (latitude, longitude) WHERE ((latitude IS NOT NULL) AND (longitude IS NOT NULL));


--
-- Name: idx_donors_points_ranking; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_donors_points_ranking ON public.donors USING btree (points DESC) WHERE (user_id IS NOT NULL);


--
-- Name: idx_hospital_requests_location; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_hospital_requests_location ON public.hospital_requests USING btree (latitude, longitude) WHERE ((latitude IS NOT NULL) AND (longitude IS NOT NULL));


--
-- Name: idx_hospital_requests_source; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_hospital_requests_source ON public.hospital_requests USING btree (source);


--
-- Name: idx_hospital_requests_submitted_by; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_hospital_requests_submitted_by ON public.hospital_requests USING btree (submitted_by);


--
-- Name: idx_notification_history_channel; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notification_history_channel ON public.notification_history USING btree (channel);


--
-- Name: idx_notification_history_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notification_history_created_at ON public.notification_history USING btree (created_at DESC);


--
-- Name: idx_notification_preferences_audit_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notification_preferences_audit_created_at ON public.notification_preferences_audit USING btree (created_at DESC);


--
-- Name: idx_notification_preferences_audit_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notification_preferences_audit_user_id ON public.notification_preferences_audit USING btree (user_id);


--
-- Name: idx_notification_reach_stats_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notification_reach_stats_created_at ON public.notification_reach_stats USING btree (created_at DESC);


--
-- Name: idx_notification_reach_stats_request_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notification_reach_stats_request_id ON public.notification_reach_stats USING btree (request_id);


--
-- Name: idx_profiles_deleted_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_profiles_deleted_at ON public.profiles USING btree (deleted_at);


--
-- Name: idx_push_subscriptions_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_push_subscriptions_user_id ON public.push_subscriptions USING btree (user_id);


--
-- Name: idx_redemptions_code; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_redemptions_code ON public.reward_redemptions USING btree (redemption_code);


--
-- Name: idx_redemptions_donor_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_redemptions_donor_id ON public.reward_redemptions USING btree (donor_id);


--
-- Name: idx_redemptions_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_redemptions_status ON public.reward_redemptions USING btree (status);


--
-- Name: idx_rewards_is_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_rewards_is_active ON public.rewards USING btree (is_active) WHERE (is_active = true);


--
-- Name: idx_rewards_partner_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_rewards_partner_id ON public.rewards USING btree (partner_id);


--
-- Name: idx_user_roles_lookup; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_user_roles_lookup ON public.user_roles USING btree (user_id, role);


--
-- Name: idx_user_roles_role; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_user_roles_role ON public.user_roles USING btree (role);


--
-- Name: idx_user_roles_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_user_roles_user_id ON public.user_roles USING btree (user_id);


--
-- Name: donations award_badges_on_donation; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER award_badges_on_donation AFTER UPDATE OF status ON public.donations FOR EACH ROW EXECUTE FUNCTION public.check_and_award_badges();


--
-- Name: campaign_participants award_points_on_campaign_participation; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER award_points_on_campaign_participation AFTER INSERT ON public.campaign_participants FOR EACH ROW EXECUTE FUNCTION public.award_campaign_participation_points();


--
-- Name: donations award_points_on_donation; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER award_points_on_donation AFTER UPDATE ON public.donations FOR EACH ROW EXECUTE FUNCTION public.award_donation_points();


--
-- Name: request_volunteers award_points_on_volunteer; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER award_points_on_volunteer AFTER UPDATE ON public.request_volunteers FOR EACH ROW EXECUTE FUNCTION public.award_volunteer_points();


--
-- Name: blood_stock blood_stock_low_alert; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER blood_stock_low_alert AFTER INSERT OR UPDATE ON public.blood_stock FOR EACH ROW EXECUTE FUNCTION public.check_low_stock();


--
-- Name: donors check_eligibility_on_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER check_eligibility_on_update BEFORE INSERT OR UPDATE OF last_donation_date, gender ON public.donors FOR EACH ROW EXECUTE FUNCTION public.check_donor_eligibility();


--
-- Name: donors generate_registration_number_trigger; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER generate_registration_number_trigger BEFORE INSERT ON public.donors FOR EACH ROW EXECUTE FUNCTION public.generate_registration_number();


--
-- Name: notification_preferences notification_preferences_audit_trigger; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notification_preferences_audit_trigger AFTER INSERT OR DELETE OR UPDATE ON public.notification_preferences FOR EACH ROW EXECUTE FUNCTION public.log_notification_preferences_changes();


--
-- Name: badges notify_on_badge_earned; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notify_on_badge_earned AFTER INSERT ON public.badges FOR EACH ROW EXECUTE FUNCTION public.notify_badge_earned();


--
-- Name: hospital_requests notify_on_urgent_request; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notify_on_urgent_request AFTER INSERT ON public.hospital_requests FOR EACH ROW EXECUTE FUNCTION public.notify_urgent_request();


--
-- Name: campaign_participants on_campaign_participation; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER on_campaign_participation AFTER INSERT ON public.campaign_participants FOR EACH ROW EXECUTE FUNCTION public.notify_campaign_participation();


--
-- Name: donors on_donor_validated; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER on_donor_validated AFTER UPDATE ON public.donors FOR EACH ROW EXECUTE FUNCTION public.notify_donor_validated();


--
-- Name: hospital_requests on_urgent_request; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER on_urgent_request AFTER INSERT ON public.hospital_requests FOR EACH ROW EXECUTE FUNCTION public.notify_urgent_request();


--
-- Name: request_volunteers on_volunteer_donation_completed; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER on_volunteer_donation_completed AFTER UPDATE ON public.request_volunteers FOR EACH ROW EXECUTE FUNCTION public.update_donor_after_volunteer_donation();


--
-- Name: request_volunteers on_volunteer_donation_create_stock; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER on_volunteer_donation_create_stock AFTER UPDATE ON public.request_volunteers FOR EACH ROW EXECUTE FUNCTION public.create_stock_from_volunteer_donation();


--
-- Name: request_volunteers on_volunteer_status_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER on_volunteer_status_change BEFORE UPDATE ON public.request_volunteers FOR EACH ROW EXECUTE FUNCTION public.notify_volunteer_status_change();


--
-- Name: donors set_card_issued_at_trigger; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_card_issued_at_trigger BEFORE UPDATE ON public.donors FOR EACH ROW EXECUTE FUNCTION public.set_card_issued_at();


--
-- Name: campaigns trigger_notify_campaign_donors; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trigger_notify_campaign_donors AFTER INSERT ON public.campaigns FOR EACH ROW EXECUTE FUNCTION public.notify_campaign_donors();


--
-- Name: campaigns trigger_notify_campaign_status_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trigger_notify_campaign_status_change AFTER UPDATE OF status ON public.campaigns FOR EACH ROW WHEN (((new.status = 'active'::public.campaign_status) AND (old.status <> 'active'::public.campaign_status))) EXECUTE FUNCTION public.notify_campaign_donors();


--
-- Name: hospital_requests trigger_send_donor_email_notification; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trigger_send_donor_email_notification AFTER INSERT ON public.hospital_requests FOR EACH ROW EXECUTE FUNCTION public.send_donor_email_notification();


--
-- Name: hospital_requests trigger_set_tracking_code; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trigger_set_tracking_code BEFORE INSERT ON public.hospital_requests FOR EACH ROW EXECUTE FUNCTION public.set_tracking_code();


--
-- Name: blood_stock update_blood_stock_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_blood_stock_updated_at BEFORE UPDATE ON public.blood_stock FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: campaign_donations update_campaign_on_donation; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_campaign_on_donation AFTER INSERT ON public.campaign_donations FOR EACH ROW EXECUTE FUNCTION public.update_campaign_progress();


--
-- Name: campaigns update_campaigns_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_campaigns_updated_at BEFORE UPDATE ON public.campaigns FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: donation_tracking update_donation_tracking_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_donation_tracking_updated_at BEFORE UPDATE ON public.donation_tracking FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: donations update_donations_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_donations_updated_at BEFORE UPDATE ON public.donations FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: donors update_donors_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_donors_updated_at BEFORE UPDATE ON public.donors FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: hospital_requests update_hospital_requests_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_hospital_requests_updated_at BEFORE UPDATE ON public.hospital_requests FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: notification_preferences update_notification_preferences_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_notification_preferences_updated_at BEFORE UPDATE ON public.notification_preferences FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: partners update_partners_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_partners_updated_at BEFORE UPDATE ON public.partners FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: profiles update_profiles_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: push_subscriptions update_push_subscriptions_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_push_subscriptions_updated_at BEFORE UPDATE ON public.push_subscriptions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: request_volunteers update_request_volunteers_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_request_volunteers_updated_at BEFORE UPDATE ON public.request_volunteers FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: rewards update_rewards_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_rewards_updated_at BEFORE UPDATE ON public.rewards FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: audit_logs audit_logs_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id);


--
-- Name: badges badges_donor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.badges
    ADD CONSTRAINT badges_donor_id_fkey FOREIGN KEY (donor_id) REFERENCES public.donors(id) ON DELETE CASCADE;


--
-- Name: blood_stock blood_stock_donor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.blood_stock
    ADD CONSTRAINT blood_stock_donor_id_fkey FOREIGN KEY (donor_id) REFERENCES public.donors(id);


--
-- Name: campaign_donations campaign_donations_campaign_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.campaign_donations
    ADD CONSTRAINT campaign_donations_campaign_id_fkey FOREIGN KEY (campaign_id) REFERENCES public.campaigns(id) ON DELETE CASCADE;


--
-- Name: campaign_donations campaign_donations_donation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.campaign_donations
    ADD CONSTRAINT campaign_donations_donation_id_fkey FOREIGN KEY (donation_id) REFERENCES public.donations(id) ON DELETE CASCADE;


--
-- Name: campaign_participants campaign_participants_campaign_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.campaign_participants
    ADD CONSTRAINT campaign_participants_campaign_id_fkey FOREIGN KEY (campaign_id) REFERENCES public.campaigns(id) ON DELETE CASCADE;


--
-- Name: campaigns campaigns_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.campaigns
    ADD CONSTRAINT campaigns_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.profiles(id);


--
-- Name: donation_tracking donation_tracking_donation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.donation_tracking
    ADD CONSTRAINT donation_tracking_donation_id_fkey FOREIGN KEY (donation_id) REFERENCES public.donations(id) ON DELETE CASCADE;


--
-- Name: donation_tracking donation_tracking_updated_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.donation_tracking
    ADD CONSTRAINT donation_tracking_updated_by_fkey FOREIGN KEY (updated_by) REFERENCES public.profiles(id);


--
-- Name: donations donations_campaign_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.donations
    ADD CONSTRAINT donations_campaign_id_fkey FOREIGN KEY (campaign_id) REFERENCES public.campaigns(id);


--
-- Name: donations donations_donor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.donations
    ADD CONSTRAINT donations_donor_id_fkey FOREIGN KEY (donor_id) REFERENCES public.donors(id) ON DELETE CASCADE;


--
-- Name: donations donations_request_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.donations
    ADD CONSTRAINT donations_request_id_fkey FOREIGN KEY (request_id) REFERENCES public.hospital_requests(id) ON DELETE SET NULL;


--
-- Name: donors donors_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.donors
    ADD CONSTRAINT donors_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: donors donors_verified_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.donors
    ADD CONSTRAINT donors_verified_by_fkey FOREIGN KEY (verified_by) REFERENCES auth.users(id);


--
-- Name: hospital_requests hospital_requests_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hospital_requests
    ADD CONSTRAINT hospital_requests_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.profiles(id);


--
-- Name: hospital_requests hospital_requests_delivered_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hospital_requests
    ADD CONSTRAINT hospital_requests_delivered_by_fkey FOREIGN KEY (delivered_by) REFERENCES public.profiles(id);


--
-- Name: hospital_requests hospital_requests_reserved_stock_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hospital_requests
    ADD CONSTRAINT hospital_requests_reserved_stock_id_fkey FOREIGN KEY (reserved_stock_id) REFERENCES public.blood_stock(id);


--
-- Name: hospital_requests hospital_requests_submitted_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hospital_requests
    ADD CONSTRAINT hospital_requests_submitted_by_fkey FOREIGN KEY (submitted_by) REFERENCES auth.users(id);


--
-- Name: notification_history notification_history_sent_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_history
    ADD CONSTRAINT notification_history_sent_by_fkey FOREIGN KEY (sent_by) REFERENCES public.profiles(id);


--
-- Name: notification_preferences notification_preferences_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_preferences
    ADD CONSTRAINT notification_preferences_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: notification_reach_stats notification_reach_stats_request_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_reach_stats
    ADD CONSTRAINT notification_reach_stats_request_id_fkey FOREIGN KEY (request_id) REFERENCES public.hospital_requests(id) ON DELETE CASCADE;


--
-- Name: notifications notifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: profiles profiles_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: push_subscriptions push_subscriptions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.push_subscriptions
    ADD CONSTRAINT push_subscriptions_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: request_volunteers request_volunteers_donor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.request_volunteers
    ADD CONSTRAINT request_volunteers_donor_id_fkey FOREIGN KEY (donor_id) REFERENCES public.donors(id) ON DELETE CASCADE;


--
-- Name: request_volunteers request_volunteers_request_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.request_volunteers
    ADD CONSTRAINT request_volunteers_request_id_fkey FOREIGN KEY (request_id) REFERENCES public.hospital_requests(id) ON DELETE CASCADE;


--
-- Name: reward_redemptions reward_redemptions_donor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reward_redemptions
    ADD CONSTRAINT reward_redemptions_donor_id_fkey FOREIGN KEY (donor_id) REFERENCES public.donors(id) ON DELETE CASCADE;


--
-- Name: reward_redemptions reward_redemptions_reward_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reward_redemptions
    ADD CONSTRAINT reward_redemptions_reward_id_fkey FOREIGN KEY (reward_id) REFERENCES public.rewards(id) ON DELETE CASCADE;


--
-- Name: reward_redemptions reward_redemptions_used_by_partner_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reward_redemptions
    ADD CONSTRAINT reward_redemptions_used_by_partner_fkey FOREIGN KEY (used_by_partner) REFERENCES public.partners(id);


--
-- Name: rewards rewards_partner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rewards
    ADD CONSTRAINT rewards_partner_id_fkey FOREIGN KEY (partner_id) REFERENCES public.partners(id) ON DELETE CASCADE;


--
-- Name: user_roles user_roles_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_roles
    ADD CONSTRAINT user_roles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: profiles Admins and managers can view all profiles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins and managers can view all profiles" ON public.profiles FOR SELECT USING ((public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'manager'::public.app_role)));


--
-- Name: blood_stock Admins can delete blood stock; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete blood stock" ON public.blood_stock FOR DELETE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: user_roles Admins can manage roles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can manage roles" ON public.user_roles USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: profiles Admins can update any profile; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update any profile" ON public.profiles FOR UPDATE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: audit_logs Admins can view all audit logs; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can view all audit logs" ON public.audit_logs FOR SELECT USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: notification_preferences_audit Admins can view all preferences audit; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can view all preferences audit" ON public.notification_preferences_audit FOR SELECT USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: user_roles Admins can view all roles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can view all roles" ON public.user_roles FOR SELECT USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: hospital_requests Anonymous users can create family requests; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anonymous users can create family requests" ON public.hospital_requests FOR INSERT TO anon WITH CHECK (((source = 'family'::public.request_source) AND (terms_accepted = true) AND (submitted_by IS NULL) AND (created_by IS NULL)));


--
-- Name: hospital_requests Anyone can create family requests; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can create family requests" ON public.hospital_requests FOR INSERT WITH CHECK ((source = 'family'::public.request_source));


--
-- Name: donors Anyone can insert donor data; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can insert donor data" ON public.donors FOR INSERT WITH CHECK ((user_id = auth.uid()));


--
-- Name: hospital_requests Anyone can view request by tracking code; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can view request by tracking code" ON public.hospital_requests FOR SELECT TO anon USING ((tracking_code IS NOT NULL));


--
-- Name: hospital_requests Anyone can view requests by tracking code; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can view requests by tracking code" ON public.hospital_requests FOR SELECT USING ((tracking_code IS NOT NULL));


--
-- Name: hospital_requests Authenticated users can create family requests; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Authenticated users can create family requests" ON public.hospital_requests FOR INSERT TO authenticated WITH CHECK (((source = 'family'::public.request_source) AND (terms_accepted = true) AND (submitted_by = auth.uid())));


--
-- Name: donors Authenticated users can view all donors for ranking; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Authenticated users can view all donors for ranking" ON public.donors FOR SELECT TO authenticated USING (true);


--
-- Name: reward_redemptions Donors can create their own redemptions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Donors can create their own redemptions" ON public.reward_redemptions FOR INSERT WITH CHECK ((EXISTS ( SELECT 1
   FROM public.donors
  WHERE ((donors.id = reward_redemptions.donor_id) AND (donors.user_id = auth.uid())))));


--
-- Name: donations Donors can insert their own donations; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Donors can insert their own donations" ON public.donations FOR INSERT TO authenticated WITH CHECK ((EXISTS ( SELECT 1
   FROM public.donors
  WHERE ((donors.id = donations.donor_id) AND (donors.user_id = auth.uid())))));


--
-- Name: request_volunteers Donors can insert their own volunteers; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Donors can insert their own volunteers" ON public.request_volunteers FOR INSERT WITH CHECK ((EXISTS ( SELECT 1
   FROM public.donors
  WHERE ((donors.id = request_volunteers.donor_id) AND (donors.user_id = auth.uid())))));


--
-- Name: hospital_requests Donors can only see approved hospital requests; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Donors can only see approved hospital requests" ON public.hospital_requests FOR SELECT TO authenticated USING ((public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'manager'::public.app_role) OR ((source = 'hospital'::public.request_source) OR (status = ANY (ARRAY['approved'::public.request_status, 'delivered'::public.request_status]))) OR (submitted_by = auth.uid())));


--
-- Name: donors Donors can update their own data; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Donors can update their own data" ON public.donors FOR UPDATE USING ((user_id = auth.uid()));


--
-- Name: donations Donors can update their own donations; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Donors can update their own donations" ON public.donations FOR UPDATE USING ((EXISTS ( SELECT 1
   FROM public.donors
  WHERE ((donors.id = donations.donor_id) AND (donors.user_id = auth.uid())))));


--
-- Name: request_volunteers Donors can update their own volunteers; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Donors can update their own volunteers" ON public.request_volunteers FOR UPDATE USING ((EXISTS ( SELECT 1
   FROM public.donors
  WHERE ((donors.id = request_volunteers.donor_id) AND (donors.user_id = auth.uid())))));


--
-- Name: donors Donors can view their own data; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Donors can view their own data" ON public.donors FOR SELECT USING ((user_id = auth.uid()));


--
-- Name: donations Donors can view their own donations; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Donors can view their own donations" ON public.donations FOR SELECT USING ((EXISTS ( SELECT 1
   FROM public.donors
  WHERE ((donors.id = donations.donor_id) AND (donors.user_id = auth.uid())))));


--
-- Name: reward_redemptions Donors can view their own redemptions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Donors can view their own redemptions" ON public.reward_redemptions FOR SELECT USING ((EXISTS ( SELECT 1
   FROM public.donors
  WHERE ((donors.id = reward_redemptions.donor_id) AND (donors.user_id = auth.uid())))));


--
-- Name: request_volunteers Donors can view their own volunteers; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Donors can view their own volunteers" ON public.request_volunteers FOR SELECT USING ((EXISTS ( SELECT 1
   FROM public.donors
  WHERE ((donors.id = request_volunteers.donor_id) AND (donors.user_id = auth.uid())))));


--
-- Name: partners Everyone can view active partners; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Everyone can view active partners" ON public.partners FOR SELECT USING ((is_active = true));


--
-- Name: rewards Everyone can view active rewards; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Everyone can view active rewards" ON public.rewards FOR SELECT USING (((is_active = true) AND ((valid_until IS NULL) OR (valid_until >= CURRENT_DATE))));


--
-- Name: badges Everyone can view badges; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Everyone can view badges" ON public.badges FOR SELECT USING (true);


--
-- Name: blood_stock Everyone can view blood stock; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Everyone can view blood stock" ON public.blood_stock FOR SELECT USING (true);


--
-- Name: campaign_donations Everyone can view campaign donations; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Everyone can view campaign donations" ON public.campaign_donations FOR SELECT USING (true);


--
-- Name: campaign_participants Everyone can view campaign participants for counting; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Everyone can view campaign participants for counting" ON public.campaign_participants FOR SELECT USING (true);


--
-- Name: campaigns Everyone can view campaigns; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Everyone can view campaigns" ON public.campaigns FOR SELECT USING (true);


--
-- Name: donation_tracking Everyone can view donation tracking; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Everyone can view donation tracking" ON public.donation_tracking FOR SELECT USING (true);


--
-- Name: hospital_requests Everyone can view requests; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Everyone can view requests" ON public.hospital_requests FOR SELECT TO authenticated USING (true);


--
-- Name: donations Managers and admins can create donations; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Managers and admins can create donations" ON public.donations FOR INSERT TO authenticated WITH CHECK ((public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'manager'::public.app_role)));


--
-- Name: hospital_requests Managers and admins can create requests; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Managers and admins can create requests" ON public.hospital_requests FOR INSERT WITH CHECK ((public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'manager'::public.app_role)));


--
-- Name: blood_stock Managers and admins can insert blood stock; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Managers and admins can insert blood stock" ON public.blood_stock FOR INSERT WITH CHECK ((public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'manager'::public.app_role)));


--
-- Name: notification_history Managers and admins can insert notification history; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Managers and admins can insert notification history" ON public.notification_history FOR INSERT WITH CHECK ((public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'manager'::public.app_role)));


--
-- Name: donation_tracking Managers and admins can insert tracking; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Managers and admins can insert tracking" ON public.donation_tracking FOR INSERT WITH CHECK ((public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'manager'::public.app_role)));


--
-- Name: campaign_donations Managers and admins can manage campaign donations; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Managers and admins can manage campaign donations" ON public.campaign_donations USING ((public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'manager'::public.app_role)));


--
-- Name: campaigns Managers and admins can manage campaigns; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Managers and admins can manage campaigns" ON public.campaigns USING ((public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'manager'::public.app_role)));


--
-- Name: partners Managers and admins can manage partners; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Managers and admins can manage partners" ON public.partners USING ((public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'manager'::public.app_role)));


--
-- Name: rewards Managers and admins can manage rewards; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Managers and admins can manage rewards" ON public.rewards USING ((public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'manager'::public.app_role)));


--
-- Name: request_volunteers Managers and admins can update all volunteers; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Managers and admins can update all volunteers" ON public.request_volunteers FOR UPDATE USING ((public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'manager'::public.app_role)));


--
-- Name: blood_stock Managers and admins can update blood stock; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Managers and admins can update blood stock" ON public.blood_stock FOR UPDATE USING ((public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'manager'::public.app_role)));


--
-- Name: donations Managers and admins can update donations; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Managers and admins can update donations" ON public.donations FOR UPDATE USING ((public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'manager'::public.app_role)));


--
-- Name: donors Managers and admins can update donors; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Managers and admins can update donors" ON public.donors FOR UPDATE USING ((public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'manager'::public.app_role)));


--
-- Name: reward_redemptions Managers and admins can update redemptions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Managers and admins can update redemptions" ON public.reward_redemptions FOR UPDATE USING ((public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'manager'::public.app_role)));


--
-- Name: hospital_requests Managers and admins can update requests; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Managers and admins can update requests" ON public.hospital_requests FOR UPDATE USING ((public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'manager'::public.app_role)));


--
-- Name: donation_tracking Managers and admins can update tracking; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Managers and admins can update tracking" ON public.donation_tracking FOR UPDATE USING ((public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'manager'::public.app_role)));


--
-- Name: donations Managers and admins can view all donations; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Managers and admins can view all donations" ON public.donations FOR SELECT USING ((public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'manager'::public.app_role)));


--
-- Name: donors Managers and admins can view all donors; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Managers and admins can view all donors" ON public.donors FOR SELECT USING ((public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'manager'::public.app_role)));


--
-- Name: campaign_participants Managers and admins can view all participations; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Managers and admins can view all participations" ON public.campaign_participants FOR SELECT USING ((public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'manager'::public.app_role)));


--
-- Name: reward_redemptions Managers and admins can view all redemptions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Managers and admins can view all redemptions" ON public.reward_redemptions FOR SELECT USING ((public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'manager'::public.app_role)));


--
-- Name: request_volunteers Managers and admins can view all volunteers; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Managers and admins can view all volunteers" ON public.request_volunteers FOR SELECT USING ((public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'manager'::public.app_role)));


--
-- Name: notification_history Managers and admins can view notification history; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Managers and admins can view notification history" ON public.notification_history FOR SELECT USING ((public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'manager'::public.app_role)));


--
-- Name: notification_reach_stats Managers and admins can view notification stats; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Managers and admins can view notification stats" ON public.notification_reach_stats FOR SELECT USING ((public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'manager'::public.app_role)));


--
-- Name: notifications Managers can create notifications for any user; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Managers can create notifications for any user" ON public.notifications FOR INSERT WITH CHECK ((public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'manager'::public.app_role)));


--
-- Name: audit_logs Only managers and admins can insert audit logs; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Only managers and admins can insert audit logs" ON public.audit_logs FOR INSERT WITH CHECK ((public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'manager'::public.app_role)));


--
-- Name: badges Only triggers can insert badges; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Only triggers can insert badges" ON public.badges FOR INSERT WITH CHECK (((EXISTS ( SELECT 1
   FROM public.donors d
  WHERE ((d.id = badges.donor_id) AND (d.user_id IS NOT NULL)))) AND (EXISTS ( SELECT 1
   FROM public.donations don
  WHERE ((don.donor_id = badges.donor_id) AND (don.status = 'completed'::public.donation_status))))));


--
-- Name: notification_preferences_audit System can insert audit records; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "System can insert audit records" ON public.notification_preferences_audit FOR INSERT WITH CHECK (true);


--
-- Name: notification_reach_stats System can insert notification stats; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "System can insert notification stats" ON public.notification_reach_stats FOR INSERT WITH CHECK (true);


--
-- Name: push_subscriptions Users can create own push subscriptions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can create own push subscriptions" ON public.push_subscriptions FOR INSERT WITH CHECK ((auth.uid() = user_id));


--
-- Name: notifications Users can create their own notifications; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can create their own notifications" ON public.notifications FOR INSERT WITH CHECK ((auth.uid() = user_id));


--
-- Name: push_subscriptions Users can delete own push subscriptions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can delete own push subscriptions" ON public.push_subscriptions FOR DELETE USING ((auth.uid() = user_id));


--
-- Name: notifications Users can delete their own notifications; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can delete their own notifications" ON public.notifications FOR DELETE USING ((user_id = auth.uid()));


--
-- Name: notification_preferences Users can insert their own notification preferences; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can insert their own notification preferences" ON public.notification_preferences FOR INSERT WITH CHECK ((auth.uid() = user_id));


--
-- Name: campaign_participants Users can insert their own participation; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can insert their own participation" ON public.campaign_participants FOR INSERT WITH CHECK ((auth.uid() = user_id));


--
-- Name: profiles Users can insert their own profile; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can insert their own profile" ON public.profiles FOR INSERT WITH CHECK ((auth.uid() = id));


--
-- Name: user_roles Users can insert their own role; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can insert their own role" ON public.user_roles FOR INSERT WITH CHECK ((auth.uid() = user_id));


--
-- Name: push_subscriptions Users can update own push subscriptions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can update own push subscriptions" ON public.push_subscriptions FOR UPDATE USING ((auth.uid() = user_id));


--
-- Name: notification_preferences Users can update their own notification preferences; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can update their own notification preferences" ON public.notification_preferences FOR UPDATE USING ((auth.uid() = user_id));


--
-- Name: notifications Users can update their own notifications; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can update their own notifications" ON public.notifications FOR UPDATE USING ((user_id = auth.uid()));


--
-- Name: campaign_participants Users can update their own participation; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can update their own participation" ON public.campaign_participants FOR UPDATE USING ((auth.uid() = user_id));


--
-- Name: profiles Users can update their own profile; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE USING ((auth.uid() = id));


--
-- Name: push_subscriptions Users can view own push subscriptions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view own push subscriptions" ON public.push_subscriptions FOR SELECT USING ((auth.uid() = user_id));


--
-- Name: hospital_requests Users can view their own family requests; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view their own family requests" ON public.hospital_requests FOR SELECT TO authenticated USING ((submitted_by = auth.uid()));


--
-- Name: notification_preferences Users can view their own notification preferences; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view their own notification preferences" ON public.notification_preferences FOR SELECT USING ((auth.uid() = user_id));


--
-- Name: notifications Users can view their own notifications; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view their own notifications" ON public.notifications FOR SELECT USING ((user_id = auth.uid()));


--
-- Name: campaign_participants Users can view their own participations; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view their own participations" ON public.campaign_participants FOR SELECT USING ((auth.uid() = user_id));


--
-- Name: notification_preferences_audit Users can view their own preferences audit; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view their own preferences audit" ON public.notification_preferences_audit FOR SELECT USING ((auth.uid() = user_id));


--
-- Name: profiles Users can view their own profile; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view their own profile" ON public.profiles FOR SELECT USING (((auth.uid() = id) AND (deleted_at IS NULL)));


--
-- Name: user_roles Users can view their own roles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view their own roles" ON public.user_roles FOR SELECT USING ((auth.uid() = user_id));


--
-- Name: audit_logs; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

--
-- Name: badges; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.badges ENABLE ROW LEVEL SECURITY;

--
-- Name: blood_stock; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.blood_stock ENABLE ROW LEVEL SECURITY;

--
-- Name: campaign_donations; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.campaign_donations ENABLE ROW LEVEL SECURITY;

--
-- Name: campaign_participants; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.campaign_participants ENABLE ROW LEVEL SECURITY;

--
-- Name: campaigns; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;

--
-- Name: donation_tracking; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.donation_tracking ENABLE ROW LEVEL SECURITY;

--
-- Name: donations; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.donations ENABLE ROW LEVEL SECURITY;

--
-- Name: donors; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.donors ENABLE ROW LEVEL SECURITY;

--
-- Name: hospital_requests; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.hospital_requests ENABLE ROW LEVEL SECURITY;

--
-- Name: notification_history; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.notification_history ENABLE ROW LEVEL SECURITY;

--
-- Name: notification_preferences; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;

--
-- Name: notification_preferences_audit; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.notification_preferences_audit ENABLE ROW LEVEL SECURITY;

--
-- Name: notification_reach_stats; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.notification_reach_stats ENABLE ROW LEVEL SECURITY;

--
-- Name: notifications; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

--
-- Name: partners; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.partners ENABLE ROW LEVEL SECURITY;

--
-- Name: profiles; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

--
-- Name: push_subscriptions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

--
-- Name: request_volunteers; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.request_volunteers ENABLE ROW LEVEL SECURITY;

--
-- Name: reward_redemptions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.reward_redemptions ENABLE ROW LEVEL SECURITY;

--
-- Name: rewards; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.rewards ENABLE ROW LEVEL SECURITY;

--
-- Name: user_roles; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

--
-- PostgreSQL database dump complete
--




COMMIT;