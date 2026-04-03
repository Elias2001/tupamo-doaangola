export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      appointment_bookings: {
        Row: {
          cancelled_at: string | null
          cancelled_reason: string | null
          created_at: string
          donor_id: string
          id: string
          notes: string | null
          reminder_sent: boolean | null
          reminder_sent_at: string | null
          slot_id: string
          status: string
          updated_at: string
        }
        Insert: {
          cancelled_at?: string | null
          cancelled_reason?: string | null
          created_at?: string
          donor_id: string
          id?: string
          notes?: string | null
          reminder_sent?: boolean | null
          reminder_sent_at?: string | null
          slot_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          cancelled_at?: string | null
          cancelled_reason?: string | null
          created_at?: string
          donor_id?: string
          id?: string
          notes?: string | null
          reminder_sent?: boolean | null
          reminder_sent_at?: string | null
          slot_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointment_bookings_donor_id_fkey"
            columns: ["donor_id"]
            isOneToOne: false
            referencedRelation: "donor_ranking_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_bookings_donor_id_fkey"
            columns: ["donor_id"]
            isOneToOne: false
            referencedRelation: "donors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_bookings_slot_id_fkey"
            columns: ["slot_id"]
            isOneToOne: false
            referencedRelation: "appointment_slots"
            referencedColumns: ["id"]
          },
        ]
      }
      appointment_slots: {
        Row: {
          created_at: string
          created_by: string | null
          current_bookings: number
          date: string
          end_time: string
          id: string
          is_active: boolean
          location: string | null
          max_capacity: number
          notes: string | null
          organization_id: string
          start_time: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          current_bookings?: number
          date: string
          end_time: string
          id?: string
          is_active?: boolean
          location?: string | null
          max_capacity?: number
          notes?: string | null
          organization_id: string
          start_time: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          current_bookings?: number
          date?: string
          end_time?: string
          id?: string
          is_active?: boolean
          location?: string | null
          max_capacity?: number
          notes?: string | null
          organization_id?: string
          start_time?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointment_slots_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_slots_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          created_at: string
          id: string
          new_data: Json | null
          old_data: Json | null
          record_id: string | null
          table_name: string
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          record_id?: string | null
          table_name: string
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          record_id?: string | null
          table_name?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      badges: {
        Row: {
          achievement_type: Database["public"]["Enums"]["achievement_type"]
          donor_id: string
          earned_at: string
          id: string
        }
        Insert: {
          achievement_type: Database["public"]["Enums"]["achievement_type"]
          donor_id: string
          earned_at?: string
          id?: string
        }
        Update: {
          achievement_type?: Database["public"]["Enums"]["achievement_type"]
          donor_id?: string
          earned_at?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "badges_donor_id_fkey"
            columns: ["donor_id"]
            isOneToOne: false
            referencedRelation: "donor_ranking_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "badges_donor_id_fkey"
            columns: ["donor_id"]
            isOneToOne: false
            referencedRelation: "donors"
            referencedColumns: ["id"]
          },
        ]
      }
      blood_stock: {
        Row: {
          blood_type: Database["public"]["Enums"]["blood_type"]
          created_at: string
          donor_id: string | null
          expiry_date: string
          id: string
          location: string
          notes: string | null
          organization_id: string | null
          quantity_ml: number
          status: Database["public"]["Enums"]["stock_status"]
          updated_at: string
        }
        Insert: {
          blood_type: Database["public"]["Enums"]["blood_type"]
          created_at?: string
          donor_id?: string | null
          expiry_date: string
          id?: string
          location: string
          notes?: string | null
          organization_id?: string | null
          quantity_ml: number
          status?: Database["public"]["Enums"]["stock_status"]
          updated_at?: string
        }
        Update: {
          blood_type?: Database["public"]["Enums"]["blood_type"]
          created_at?: string
          donor_id?: string | null
          expiry_date?: string
          id?: string
          location?: string
          notes?: string | null
          organization_id?: string | null
          quantity_ml?: number
          status?: Database["public"]["Enums"]["stock_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "blood_stock_donor_id_fkey"
            columns: ["donor_id"]
            isOneToOne: false
            referencedRelation: "donor_ranking_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blood_stock_donor_id_fkey"
            columns: ["donor_id"]
            isOneToOne: false
            referencedRelation: "donors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blood_stock_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_donations: {
        Row: {
          campaign_id: string
          created_at: string
          donation_id: string
          id: string
        }
        Insert: {
          campaign_id: string
          created_at?: string
          donation_id: string
          id?: string
        }
        Update: {
          campaign_id?: string
          created_at?: string
          donation_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_donations_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_donations_donation_id_fkey"
            columns: ["donation_id"]
            isOneToOne: false
            referencedRelation: "donations"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_participants: {
        Row: {
          campaign_id: string
          created_at: string
          id: string
          status: string
          user_id: string
        }
        Insert: {
          campaign_id: string
          created_at?: string
          id?: string
          status?: string
          user_id: string
        }
        Update: {
          campaign_id?: string
          created_at?: string
          id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_participants_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      campaigns: {
        Row: {
          blood_type: Database["public"]["Enums"]["blood_type"] | null
          created_at: string
          created_by: string
          current_quantity: number
          description: string
          end_date: string
          goal_quantity: number
          id: string
          image_url: string | null
          location: string | null
          organization_id: string | null
          start_date: string
          status: Database["public"]["Enums"]["campaign_status"]
          title: string
          updated_at: string
        }
        Insert: {
          blood_type?: Database["public"]["Enums"]["blood_type"] | null
          created_at?: string
          created_by: string
          current_quantity?: number
          description: string
          end_date: string
          goal_quantity: number
          id?: string
          image_url?: string | null
          location?: string | null
          organization_id?: string | null
          start_date: string
          status?: Database["public"]["Enums"]["campaign_status"]
          title: string
          updated_at?: string
        }
        Update: {
          blood_type?: Database["public"]["Enums"]["blood_type"] | null
          created_at?: string
          created_by?: string
          current_quantity?: number
          description?: string
          end_date?: string
          goal_quantity?: number
          id?: string
          image_url?: string | null
          location?: string | null
          organization_id?: string | null
          start_date?: string
          status?: Database["public"]["Enums"]["campaign_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaigns_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaigns_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      donation_tracking: {
        Row: {
          created_at: string
          current_location: string | null
          donation_id: string
          id: string
          notes: string | null
          status: Database["public"]["Enums"]["tracking_status"]
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          created_at?: string
          current_location?: string | null
          donation_id: string
          id?: string
          notes?: string | null
          status?: Database["public"]["Enums"]["tracking_status"]
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          current_location?: string | null
          donation_id?: string
          id?: string
          notes?: string | null
          status?: Database["public"]["Enums"]["tracking_status"]
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "donation_tracking_donation_id_fkey"
            columns: ["donation_id"]
            isOneToOne: false
            referencedRelation: "donations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "donation_tracking_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      donations: {
        Row: {
          campaign_id: string | null
          created_at: string
          donor_id: string
          id: string
          location: string
          notes: string | null
          organization_id: string | null
          quantity_ml: number | null
          reminder_sent: boolean | null
          reminder_sent_at: string | null
          request_id: string | null
          scheduled_date: string
          status: Database["public"]["Enums"]["donation_status"]
          updated_at: string
        }
        Insert: {
          campaign_id?: string | null
          created_at?: string
          donor_id: string
          id?: string
          location: string
          notes?: string | null
          organization_id?: string | null
          quantity_ml?: number | null
          reminder_sent?: boolean | null
          reminder_sent_at?: string | null
          request_id?: string | null
          scheduled_date: string
          status?: Database["public"]["Enums"]["donation_status"]
          updated_at?: string
        }
        Update: {
          campaign_id?: string | null
          created_at?: string
          donor_id?: string
          id?: string
          location?: string
          notes?: string | null
          organization_id?: string | null
          quantity_ml?: number | null
          reminder_sent?: boolean | null
          reminder_sent_at?: string | null
          request_id?: string | null
          scheduled_date?: string
          status?: Database["public"]["Enums"]["donation_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "donations_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "donations_donor_id_fkey"
            columns: ["donor_id"]
            isOneToOne: false
            referencedRelation: "donor_ranking_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "donations_donor_id_fkey"
            columns: ["donor_id"]
            isOneToOne: false
            referencedRelation: "donors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "donations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "donations_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "hospital_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      donor_organization_visits: {
        Row: {
          created_at: string
          donor_id: string
          first_visit_at: string
          id: string
          last_visit_at: string
          notes: string | null
          organization_id: string
          registered_here: boolean
          updated_at: string
          visit_count: number
        }
        Insert: {
          created_at?: string
          donor_id: string
          first_visit_at?: string
          id?: string
          last_visit_at?: string
          notes?: string | null
          organization_id: string
          registered_here?: boolean
          updated_at?: string
          visit_count?: number
        }
        Update: {
          created_at?: string
          donor_id?: string
          first_visit_at?: string
          id?: string
          last_visit_at?: string
          notes?: string | null
          organization_id?: string
          registered_here?: boolean
          updated_at?: string
          visit_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "donor_organization_visits_donor_id_fkey"
            columns: ["donor_id"]
            isOneToOne: false
            referencedRelation: "donor_ranking_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "donor_organization_visits_donor_id_fkey"
            columns: ["donor_id"]
            isOneToOne: false
            referencedRelation: "donors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "donor_organization_visits_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      donor_validations: {
        Row: {
          blood_type_result: string
          created_at: string
          donor_id: string
          id: string
          ineligibility_reason: string | null
          is_eligible: boolean
          reassessment_date: string | null
          triage_notes: string | null
          validated_at: string
          validated_by: string | null
        }
        Insert: {
          blood_type_result: string
          created_at?: string
          donor_id: string
          id?: string
          ineligibility_reason?: string | null
          is_eligible: boolean
          reassessment_date?: string | null
          triage_notes?: string | null
          validated_at?: string
          validated_by?: string | null
        }
        Update: {
          blood_type_result?: string
          created_at?: string
          donor_id?: string
          id?: string
          ineligibility_reason?: string | null
          is_eligible?: boolean
          reassessment_date?: string | null
          triage_notes?: string | null
          validated_at?: string
          validated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "donor_validations_donor_id_fkey"
            columns: ["donor_id"]
            isOneToOne: false
            referencedRelation: "donor_ranking_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "donor_validations_donor_id_fkey"
            columns: ["donor_id"]
            isOneToOne: false
            referencedRelation: "donors"
            referencedColumns: ["id"]
          },
        ]
      }
      donors: {
        Row: {
          address: string | null
          blood_type: Database["public"]["Enums"]["blood_type"]
          blood_type_verified: boolean | null
          card_issued_at: string | null
          card_issued_location: string | null
          chronic_conditions_notes: string | null
          city: string
          created_at: string
          current_medications: string | null
          date_of_birth: string
          eligibility_notified: boolean | null
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          gender: string
          has_chronic_conditions: boolean | null
          id: string
          ineligibility_reason: string | null
          is_eligible: boolean
          last_donation_date: string | null
          last_reactivation_email_at: string | null
          latitude: number | null
          longitude: number | null
          notification_consent: boolean | null
          points: number
          profession: string | null
          reactivation_emails_sent: number | null
          reactivation_status: string | null
          reassessment_date: string | null
          registered_by_organization_id: string | null
          registration_number: string | null
          terms_accepted_at: string | null
          total_donations: number
          triage_notes: string | null
          updated_at: string
          user_id: string
          verified_at: string | null
          verified_by: string | null
          weight_kg: number | null
        }
        Insert: {
          address?: string | null
          blood_type: Database["public"]["Enums"]["blood_type"]
          blood_type_verified?: boolean | null
          card_issued_at?: string | null
          card_issued_location?: string | null
          chronic_conditions_notes?: string | null
          city: string
          created_at?: string
          current_medications?: string | null
          date_of_birth: string
          eligibility_notified?: boolean | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          gender: string
          has_chronic_conditions?: boolean | null
          id?: string
          ineligibility_reason?: string | null
          is_eligible?: boolean
          last_donation_date?: string | null
          last_reactivation_email_at?: string | null
          latitude?: number | null
          longitude?: number | null
          notification_consent?: boolean | null
          points?: number
          profession?: string | null
          reactivation_emails_sent?: number | null
          reactivation_status?: string | null
          reassessment_date?: string | null
          registered_by_organization_id?: string | null
          registration_number?: string | null
          terms_accepted_at?: string | null
          total_donations?: number
          triage_notes?: string | null
          updated_at?: string
          user_id: string
          verified_at?: string | null
          verified_by?: string | null
          weight_kg?: number | null
        }
        Update: {
          address?: string | null
          blood_type?: Database["public"]["Enums"]["blood_type"]
          blood_type_verified?: boolean | null
          card_issued_at?: string | null
          card_issued_location?: string | null
          chronic_conditions_notes?: string | null
          city?: string
          created_at?: string
          current_medications?: string | null
          date_of_birth?: string
          eligibility_notified?: boolean | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          gender?: string
          has_chronic_conditions?: boolean | null
          id?: string
          ineligibility_reason?: string | null
          is_eligible?: boolean
          last_donation_date?: string | null
          last_reactivation_email_at?: string | null
          latitude?: number | null
          longitude?: number | null
          notification_consent?: boolean | null
          points?: number
          profession?: string | null
          reactivation_emails_sent?: number | null
          reactivation_status?: string | null
          reassessment_date?: string | null
          registered_by_organization_id?: string | null
          registration_number?: string | null
          terms_accepted_at?: string | null
          total_donations?: number
          triage_notes?: string | null
          updated_at?: string
          user_id?: string
          verified_at?: string | null
          verified_by?: string | null
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "donors_registered_by_organization_id_fkey"
            columns: ["registered_by_organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "donors_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      hospital_requests: {
        Row: {
          blood_type: Database["public"]["Enums"]["blood_type"]
          city: string | null
          contact_email: string | null
          contact_info: string | null
          contact_phone: string | null
          created_at: string
          created_by: string | null
          delivered_at: string | null
          delivered_by: string | null
          hospital_name: string
          id: string
          latitude: number | null
          longitude: number | null
          organization_id: string | null
          patient_name: string | null
          quantity_needed: number
          reason: string | null
          required_by: string | null
          reserved_stock_id: string | null
          source: Database["public"]["Enums"]["request_source"]
          status: Database["public"]["Enums"]["request_status"]
          submitted_by: string | null
          terms_accepted: boolean | null
          tracking_code: string | null
          updated_at: string
          urgency: Database["public"]["Enums"]["urgency_level"]
          validation_notes: string | null
        }
        Insert: {
          blood_type: Database["public"]["Enums"]["blood_type"]
          city?: string | null
          contact_email?: string | null
          contact_info?: string | null
          contact_phone?: string | null
          created_at?: string
          created_by?: string | null
          delivered_at?: string | null
          delivered_by?: string | null
          hospital_name: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          organization_id?: string | null
          patient_name?: string | null
          quantity_needed: number
          reason?: string | null
          required_by?: string | null
          reserved_stock_id?: string | null
          source?: Database["public"]["Enums"]["request_source"]
          status?: Database["public"]["Enums"]["request_status"]
          submitted_by?: string | null
          terms_accepted?: boolean | null
          tracking_code?: string | null
          updated_at?: string
          urgency?: Database["public"]["Enums"]["urgency_level"]
          validation_notes?: string | null
        }
        Update: {
          blood_type?: Database["public"]["Enums"]["blood_type"]
          city?: string | null
          contact_email?: string | null
          contact_info?: string | null
          contact_phone?: string | null
          created_at?: string
          created_by?: string | null
          delivered_at?: string | null
          delivered_by?: string | null
          hospital_name?: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          organization_id?: string | null
          patient_name?: string | null
          quantity_needed?: number
          reason?: string | null
          required_by?: string | null
          reserved_stock_id?: string | null
          source?: Database["public"]["Enums"]["request_source"]
          status?: Database["public"]["Enums"]["request_status"]
          submitted_by?: string | null
          terms_accepted?: boolean | null
          tracking_code?: string | null
          updated_at?: string
          urgency?: Database["public"]["Enums"]["urgency_level"]
          validation_notes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hospital_requests_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hospital_requests_delivered_by_fkey"
            columns: ["delivered_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hospital_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hospital_requests_reserved_stock_id_fkey"
            columns: ["reserved_stock_id"]
            isOneToOne: false
            referencedRelation: "blood_stock"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_history: {
        Row: {
          channel: string
          created_at: string
          failed_count: number
          filters: Json | null
          id: string
          message: string
          organization_id: string | null
          recipients_count: number
          sent_by: string | null
          successful_count: number
          title: string
        }
        Insert: {
          channel: string
          created_at?: string
          failed_count?: number
          filters?: Json | null
          id?: string
          message: string
          organization_id?: string | null
          recipients_count?: number
          sent_by?: string | null
          successful_count?: number
          title: string
        }
        Update: {
          channel?: string
          created_at?: string
          failed_count?: number
          filters?: Json | null
          id?: string
          message?: string
          organization_id?: string | null
          recipients_count?: number
          sent_by?: string | null
          successful_count?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_history_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_history_sent_by_fkey"
            columns: ["sent_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          created_at: string
          email_enabled: boolean
          id: string
          max_distance_km: number | null
          notify_all_critical: boolean
          push_enabled: boolean
          updated_at: string
          urgency_filter: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email_enabled?: boolean
          id?: string
          max_distance_km?: number | null
          notify_all_critical?: boolean
          push_enabled?: boolean
          updated_at?: string
          urgency_filter?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email_enabled?: boolean
          id?: string
          max_distance_km?: number | null
          notify_all_critical?: boolean
          push_enabled?: boolean
          updated_at?: string
          urgency_filter?: string
          user_id?: string
        }
        Relationships: []
      }
      notification_preferences_audit: {
        Row: {
          action: string
          changed_fields: string[] | null
          created_at: string
          id: string
          ip_address: string | null
          new_values: Json | null
          old_values: Json | null
          user_agent: string | null
          user_id: string
        }
        Insert: {
          action: string
          changed_fields?: string[] | null
          created_at?: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          user_agent?: string | null
          user_id: string
        }
        Update: {
          action?: string
          changed_fields?: string[] | null
          created_at?: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      notification_reach_stats: {
        Row: {
          avg_distance_km: number | null
          blood_type: string
          created_at: string
          donors_email_disabled: number
          donors_notified: number
          donors_too_far: number
          donors_urgency_filtered: number
          hospital_name: string
          id: string
          max_distance_km: number | null
          min_distance_km: number | null
          request_id: string | null
          total_eligible_donors: number
          urgency: string
        }
        Insert: {
          avg_distance_km?: number | null
          blood_type: string
          created_at?: string
          donors_email_disabled?: number
          donors_notified?: number
          donors_too_far?: number
          donors_urgency_filtered?: number
          hospital_name: string
          id?: string
          max_distance_km?: number | null
          min_distance_km?: number | null
          request_id?: string | null
          total_eligible_donors?: number
          urgency: string
        }
        Update: {
          avg_distance_km?: number | null
          blood_type?: string
          created_at?: string
          donors_email_disabled?: number
          donors_notified?: number
          donors_too_far?: number
          donors_urgency_filtered?: number
          hospital_name?: string
          id?: string
          max_distance_km?: number | null
          min_distance_km?: number | null
          request_id?: string | null
          total_eligible_donors?: number
          urgency?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_reach_stats_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "hospital_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_responses: {
        Row: {
          blood_type: string
          created_at: string
          donor_id: string
          id: string
          notification_sent_at: string | null
          request_id: string | null
          response_time_minutes: number | null
          volunteered_at: string
          was_notified: boolean
        }
        Insert: {
          blood_type: string
          created_at?: string
          donor_id: string
          id?: string
          notification_sent_at?: string | null
          request_id?: string | null
          response_time_minutes?: number | null
          volunteered_at?: string
          was_notified?: boolean
        }
        Update: {
          blood_type?: string
          created_at?: string
          donor_id?: string
          id?: string
          notification_sent_at?: string | null
          request_id?: string | null
          response_time_minutes?: number | null
          volunteered_at?: string
          was_notified?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "notification_responses_donor_id_fkey"
            columns: ["donor_id"]
            isOneToOne: false
            referencedRelation: "donor_ranking_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_responses_donor_id_fkey"
            columns: ["donor_id"]
            isOneToOne: false
            referencedRelation: "donors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_responses_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "hospital_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          message: string
          title: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          message: string
          title: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_members: {
        Row: {
          created_at: string | null
          id: string
          organization_id: string
          role: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          organization_id: string
          role: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          organization_id?: string
          role?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          address: string | null
          city: string
          contact_email: string | null
          contact_phone: string | null
          created_at: string | null
          id: string
          is_active: boolean | null
          latitude: number | null
          logo_url: string | null
          longitude: number | null
          name: string
          type: string
          updated_at: string | null
        }
        Insert: {
          address?: string | null
          city: string
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          latitude?: number | null
          logo_url?: string | null
          longitude?: number | null
          name: string
          type: string
          updated_at?: string | null
        }
        Update: {
          address?: string | null
          city?: string
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          latitude?: number | null
          logo_url?: string | null
          longitude?: number | null
          name?: string
          type?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      partners: {
        Row: {
          address: string | null
          category: Database["public"]["Enums"]["partner_category"]
          city: string
          contact_email: string | null
          contact_phone: string | null
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          logo_url: string | null
          name: string
          updated_at: string | null
          website_url: string | null
        }
        Insert: {
          address?: string | null
          category?: Database["public"]["Enums"]["partner_category"]
          city: string
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          logo_url?: string | null
          name: string
          updated_at?: string | null
          website_url?: string | null
        }
        Update: {
          address?: string | null
          category?: Database["public"]["Enums"]["partner_category"]
          city?: string
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          logo_url?: string | null
          name?: string
          updated_at?: string | null
          website_url?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          account_type: string | null
          created_at: string
          deleted_at: string | null
          email: string
          full_name: string
          id: string
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
          username: string | null
        }
        Insert: {
          account_type?: string | null
          created_at?: string
          deleted_at?: string | null
          email: string
          full_name: string
          id: string
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
          username?: string | null
        }
        Update: {
          account_type?: string | null
          created_at?: string
          deleted_at?: string | null
          email?: string
          full_name?: string
          id?: string
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
          username?: string | null
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string | null
          endpoint: string
          id: string
          p256dh: string
          updated_at: string | null
          user_agent: string | null
          user_id: string
        }
        Insert: {
          auth: string
          created_at?: string | null
          endpoint: string
          id?: string
          p256dh: string
          updated_at?: string | null
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string | null
          endpoint?: string
          id?: string
          p256dh?: string
          updated_at?: string | null
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      request_volunteers: {
        Row: {
          confirmed_at: string | null
          contacted_at: string | null
          created_at: string
          donor_id: string
          hospital_notes: string | null
          id: string
          notes: string | null
          outcome: string | null
          rejection_reason: string | null
          request_id: string
          scheduled_date: string | null
          status: string
          updated_at: string
        }
        Insert: {
          confirmed_at?: string | null
          contacted_at?: string | null
          created_at?: string
          donor_id: string
          hospital_notes?: string | null
          id?: string
          notes?: string | null
          outcome?: string | null
          rejection_reason?: string | null
          request_id: string
          scheduled_date?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          confirmed_at?: string | null
          contacted_at?: string | null
          created_at?: string
          donor_id?: string
          hospital_notes?: string | null
          id?: string
          notes?: string | null
          outcome?: string | null
          rejection_reason?: string | null
          request_id?: string
          scheduled_date?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "request_volunteers_donor_id_fkey"
            columns: ["donor_id"]
            isOneToOne: false
            referencedRelation: "donor_ranking_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "request_volunteers_donor_id_fkey"
            columns: ["donor_id"]
            isOneToOne: false
            referencedRelation: "donors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "request_volunteers_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "hospital_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      reward_redemptions: {
        Row: {
          donor_id: string
          expires_at: string
          id: string
          notes: string | null
          points_spent: number
          redeemed_at: string | null
          redemption_code: string
          reward_id: string
          status: Database["public"]["Enums"]["redemption_status"] | null
          used_at: string | null
          used_by_partner: string | null
        }
        Insert: {
          donor_id: string
          expires_at: string
          id?: string
          notes?: string | null
          points_spent: number
          redeemed_at?: string | null
          redemption_code: string
          reward_id: string
          status?: Database["public"]["Enums"]["redemption_status"] | null
          used_at?: string | null
          used_by_partner?: string | null
        }
        Update: {
          donor_id?: string
          expires_at?: string
          id?: string
          notes?: string | null
          points_spent?: number
          redeemed_at?: string | null
          redemption_code?: string
          reward_id?: string
          status?: Database["public"]["Enums"]["redemption_status"] | null
          used_at?: string | null
          used_by_partner?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reward_redemptions_donor_id_fkey"
            columns: ["donor_id"]
            isOneToOne: false
            referencedRelation: "donor_ranking_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reward_redemptions_donor_id_fkey"
            columns: ["donor_id"]
            isOneToOne: false
            referencedRelation: "donors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reward_redemptions_reward_id_fkey"
            columns: ["reward_id"]
            isOneToOne: false
            referencedRelation: "rewards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reward_redemptions_used_by_partner_fkey"
            columns: ["used_by_partner"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
        ]
      }
      rewards: {
        Row: {
          created_at: string | null
          description: string
          discount_percentage: number | null
          id: string
          image_url: string | null
          is_active: boolean | null
          max_per_donor: number | null
          min_donor_level: string | null
          partner_id: string
          points_cost: number
          quantity_available: number | null
          quantity_redeemed: number | null
          reward_type: Database["public"]["Enums"]["reward_type"]
          title: string
          updated_at: string | null
          valid_from: string | null
          valid_until: string | null
        }
        Insert: {
          created_at?: string | null
          description: string
          discount_percentage?: number | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          max_per_donor?: number | null
          min_donor_level?: string | null
          partner_id: string
          points_cost: number
          quantity_available?: number | null
          quantity_redeemed?: number | null
          reward_type?: Database["public"]["Enums"]["reward_type"]
          title: string
          updated_at?: string | null
          valid_from?: string | null
          valid_until?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string
          discount_percentage?: number | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          max_per_donor?: number | null
          min_donor_level?: string | null
          partner_id?: string
          points_cost?: number
          quantity_available?: number | null
          quantity_redeemed?: number | null
          reward_type?: Database["public"]["Enums"]["reward_type"]
          title?: string
          updated_at?: string | null
          valid_from?: string | null
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rewards_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_alert_thresholds: {
        Row: {
          blood_type: string
          created_at: string
          id: string
          min_quantity_ml: number
          organization_id: string
          updated_at: string
        }
        Insert: {
          blood_type: string
          created_at?: string
          id?: string
          min_quantity_ml?: number
          organization_id: string
          updated_at?: string
        }
        Update: {
          blood_type?: string
          created_at?: string
          id?: string
          min_quantity_ml?: number
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_alert_thresholds_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_movements: {
        Row: {
          blood_type: string
          created_at: string
          donor_id: string | null
          id: string
          location: string | null
          movement_type: string
          new_status: string | null
          notes: string | null
          organization_id: string | null
          performed_by: string | null
          previous_status: string | null
          quantity_ml: number
          stock_id: string | null
        }
        Insert: {
          blood_type: string
          created_at?: string
          donor_id?: string | null
          id?: string
          location?: string | null
          movement_type: string
          new_status?: string | null
          notes?: string | null
          organization_id?: string | null
          performed_by?: string | null
          previous_status?: string | null
          quantity_ml: number
          stock_id?: string | null
        }
        Update: {
          blood_type?: string
          created_at?: string
          donor_id?: string | null
          id?: string
          location?: string | null
          movement_type?: string
          new_status?: string | null
          notes?: string | null
          organization_id?: string | null
          performed_by?: string | null
          previous_status?: string | null
          quantity_ml?: number
          stock_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_donor_id_fkey"
            columns: ["donor_id"]
            isOneToOne: false
            referencedRelation: "donor_ranking_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_donor_id_fkey"
            columns: ["donor_id"]
            isOneToOne: false
            referencedRelation: "donors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_performed_by_fkey"
            columns: ["performed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_stock_id_fkey"
            columns: ["stock_id"]
            isOneToOne: false
            referencedRelation: "blood_stock"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      blood_type_conversion_stats: {
        Row: {
          avg_response_minutes: number | null
          blood_type: string | null
          max_response_minutes: number | null
          min_response_minutes: number | null
          notified_volunteers: number | null
          organic_volunteers: number | null
          total_volunteers: number | null
        }
        Relationships: []
      }
      donor_ranking_public: {
        Row: {
          city: string | null
          full_name: string | null
          id: string | null
          level: string | null
          points: number | null
          total_donations: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      auto_expire_stock: { Args: never; Returns: number }
      calculate_distance_km: {
        Args: { lat1: number; lat2: number; lon1: number; lon2: number }
        Returns: number
      }
      check_org_membership_role: {
        Args: { _organization_id: string; _roles: string[]; _user_id: string }
        Returns: boolean
      }
      check_universal_donor_shortage: { Args: never; Returns: undefined }
      donor_has_visited_user_org: {
        Args: { _donor_id: string }
        Returns: boolean
      }
      generate_redemption_code: { Args: never; Returns: string }
      generate_tracking_code: { Args: never; Returns: string }
      get_donor_level: { Args: { donor_points: number }; Returns: string }
      get_donor_ranking: {
        Args: { limit_count?: number }
        Returns: {
          city: string
          full_name: string
          id: string
          level: string
          points: number
          rank: number
          total_donations: number
        }[]
      }
      get_email_by_username: { Args: { p_username: string }; Returns: string }
      get_user_org_ids: { Args: { _user_id: string }; Returns: string[] }
      get_user_organization_id: { Args: never; Returns: string }
      get_user_organization_ids: {
        Args: { _user_id: string }
        Returns: string[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_org_admin: {
        Args: { _organization_id: string; _user_id: string }
        Returns: boolean
      }
      is_org_admin_or_manager: {
        Args: { _organization_id: string; _user_id: string }
        Returns: boolean
      }
      is_org_manager: {
        Args: { _organization_id: string; _user_id: string }
        Returns: boolean
      }
      is_org_staff: {
        Args: { _organization_id: string; _user_id: string }
        Returns: boolean
      }
      is_org_technician: {
        Args: { _organization_id: string; _user_id: string }
        Returns: boolean
      }
      notify_eligible_donors: { Args: never; Returns: undefined }
      redeem_reward: {
        Args: { p_donor_id: string; p_reward_id: string }
        Returns: Json
      }
      search_donor_by_contact: {
        Args: { search_email?: string; search_phone?: string }
        Returns: {
          blood_type: Database["public"]["Enums"]["blood_type"]
          donor_id: string
          email: string
          full_name: string
          is_eligible: boolean
          last_donation_date: string
          phone: string
          registered_org_id: string
          registered_org_name: string
          total_donations: number
          user_id: string
        }[]
      }
      send_appointment_reminders: { Args: never; Returns: undefined }
      update_expired_stock: { Args: never; Returns: undefined }
      use_redemption_code: {
        Args: { p_code: string; p_partner_id?: string }
        Returns: Json
      }
    }
    Enums: {
      achievement_type:
        | "first_donation"
        | "donations_5"
        | "donations_10"
        | "donations_25"
        | "donations_50"
        | "hero"
        | "ambassador"
        | "lifesaver"
      app_role: "admin" | "manager" | "donor"
      blood_type: "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-"
      campaign_status: "draft" | "active" | "completed" | "cancelled"
      donation_status: "scheduled" | "completed" | "cancelled" | "no_show"
      partner_category:
        | "pharmacy"
        | "restaurant"
        | "gym"
        | "store"
        | "entertainment"
        | "health"
        | "other"
      redemption_status: "pending" | "used" | "expired" | "cancelled"
      request_source: "hospital" | "family"
      request_status:
        | "pending"
        | "in_progress"
        | "completed"
        | "cancelled"
        | "approved"
        | "delivered"
      reward_type: "discount" | "free_item" | "voucher" | "experience"
      stock_status: "available" | "reserved" | "expired" | "used"
      tracking_status:
        | "scheduled"
        | "in_progress"
        | "collection_complete"
        | "processing"
        | "stored"
        | "used"
        | "cancelled"
      urgency_level: "low" | "medium" | "high" | "critical"
      user_role: "donor" | "manager" | "admin"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      achievement_type: [
        "first_donation",
        "donations_5",
        "donations_10",
        "donations_25",
        "donations_50",
        "hero",
        "ambassador",
        "lifesaver",
      ],
      app_role: ["admin", "manager", "donor"],
      blood_type: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
      campaign_status: ["draft", "active", "completed", "cancelled"],
      donation_status: ["scheduled", "completed", "cancelled", "no_show"],
      partner_category: [
        "pharmacy",
        "restaurant",
        "gym",
        "store",
        "entertainment",
        "health",
        "other",
      ],
      redemption_status: ["pending", "used", "expired", "cancelled"],
      request_source: ["hospital", "family"],
      request_status: [
        "pending",
        "in_progress",
        "completed",
        "cancelled",
        "approved",
        "delivered",
      ],
      reward_type: ["discount", "free_item", "voucher", "experience"],
      stock_status: ["available", "reserved", "expired", "used"],
      tracking_status: [
        "scheduled",
        "in_progress",
        "collection_complete",
        "processing",
        "stored",
        "used",
        "cancelled",
      ],
      urgency_level: ["low", "medium", "high", "critical"],
      user_role: ["donor", "manager", "admin"],
    },
  },
} as const
