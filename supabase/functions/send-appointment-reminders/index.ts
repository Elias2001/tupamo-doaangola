import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ReminderResult {
  donationsReminders: number;
  bookingsReminders: number;
  pushNotificationsSent: number;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    console.log("Starting appointment reminder process...");

    const result: ReminderResult = {
      donationsReminders: 0,
      bookingsReminders: 0,
      pushNotificationsSent: 0,
    };

    // Calculate time window: 20-28 hours from now (to catch 24h window with hourly runs)
    const now = new Date();
    const minTime = new Date(now.getTime() + 20 * 60 * 60 * 1000); // 20 hours from now
    const maxTime = new Date(now.getTime() + 28 * 60 * 60 * 1000); // 28 hours from now

    // ============ PART 1: Process donations table (legacy) ============
    const { data: donations, error: donationsError } = await supabaseClient
      .from('donations')
      .select(`
        id,
        scheduled_date,
        location,
        donor_id,
        donors!inner (
          user_id
        )
      `)
      .eq('status', 'scheduled')
      .eq('reminder_sent', false)
      .gte('scheduled_date', minTime.toISOString())
      .lte('scheduled_date', maxTime.toISOString());

    if (donationsError) {
      console.error("Error fetching donations:", donationsError);
    } else {
      console.log(`Found ${donations?.length || 0} donations needing reminders`);

      for (const donation of donations || []) {
        try {
          const donorUserId = (donation.donors as any)?.user_id;
          
          if (!donorUserId) {
            console.log(`Skipping donation ${donation.id}: no user_id found`);
            continue;
          }

          const scheduledDate = new Date(donation.scheduled_date);
          const dateString = scheduledDate.toLocaleDateString('pt-AO', {
            weekday: 'long',
            day: '2-digit',
            month: '2-digit'
          });
          const timeString = scheduledDate.toLocaleTimeString('pt-AO', {
            hour: '2-digit',
            minute: '2-digit'
          });

          // Create in-app notification
          await supabaseClient
            .from('notifications')
            .insert({
              user_id: donorUserId,
              title: '⏰ Lembrete: Doação Amanhã!',
              message: `Não se esqueça! Você tem uma doação agendada para ${dateString} às ${timeString} em ${donation.location}. Lembre-se de se alimentar bem e beber bastante água.`,
              type: 'info'
            });

          // Send push notification
          const pushResult = await sendPushNotification(supabaseClient, donorUserId, {
            title: '⏰ Lembrete: Doação Amanhã!',
            body: `Sua doação está agendada para amanhã às ${timeString} em ${donation.location}`,
            url: '/my-donations',
            tag: `donation-reminder-${donation.id}`,
          });
          if (pushResult) result.pushNotificationsSent++;

          // Mark reminder as sent
          await supabaseClient
            .from('donations')
            .update({
              reminder_sent: true,
              reminder_sent_at: now.toISOString()
            })
            .eq('id', donation.id);

          result.donationsReminders++;
          console.log(`Reminder sent for donation ${donation.id}`);
        } catch (error) {
          console.error(`Error processing donation ${donation.id}:`, error);
        }
      }
    }

    // ============ PART 2: Process appointment_bookings table (new system) ============
    const { data: bookings, error: bookingsError } = await supabaseClient
      .from('appointment_bookings')
      .select(`
        id,
        donor_id,
        notes,
        appointment_slots!inner (
          date,
          start_time,
          end_time,
          location,
          organization_id,
          organizations!inner (
            name
          )
        ),
        donors!inner (
          user_id
        )
      `)
      .eq('status', 'confirmed')
      .eq('reminder_sent', false);

    if (bookingsError) {
      console.error("Error fetching bookings:", bookingsError);
    } else {
      console.log(`Found ${bookings?.length || 0} bookings to check for reminders`);

      for (const booking of bookings || []) {
        try {
          const slot = booking.appointment_slots as any;
          const donorUserId = (booking.donors as any)?.user_id;
          const organizationName = slot?.organizations?.name || 'o hospital';
          
          if (!donorUserId || !slot) {
            console.log(`Skipping booking ${booking.id}: missing data`);
            continue;
          }

          // Combine date and start_time to get full datetime
          const slotDateTime = new Date(`${slot.date}T${slot.start_time}`);
          
          // Check if within reminder window (20-28 hours from now)
          if (slotDateTime < minTime || slotDateTime > maxTime) {
            continue; // Not yet time to send reminder
          }

          const dateString = slotDateTime.toLocaleDateString('pt-AO', {
            weekday: 'long',
            day: '2-digit',
            month: '2-digit'
          });
          const timeString = `${slot.start_time.substring(0, 5)} - ${slot.end_time.substring(0, 5)}`;
          const locationText = slot.location || organizationName;

          // Create in-app notification
          await supabaseClient
            .from('notifications')
            .insert({
              user_id: donorUserId,
              title: '⏰ Lembrete: Agendamento Amanhã!',
              message: `Não se esqueça! Você tem um agendamento de doação para ${dateString} das ${timeString} em ${locationText}. Prepare-se bem: descanse, alimente-se e hidrate-se!`,
              type: 'info'
            });

          // Send push notification
          const pushResult = await sendPushNotification(supabaseClient, donorUserId, {
            title: '⏰ Lembrete: Agendamento Amanhã!',
            body: `Sua doação em ${organizationName} está agendada para amanhã das ${timeString}`,
            url: '/scheduling',
            tag: `booking-reminder-${booking.id}`,
          });
          if (pushResult) result.pushNotificationsSent++;

          // Mark reminder as sent
          await supabaseClient
            .from('appointment_bookings')
            .update({
              reminder_sent: true,
              reminder_sent_at: now.toISOString()
            })
            .eq('id', booking.id);

          result.bookingsReminders++;
          console.log(`Reminder sent for booking ${booking.id}`);
        } catch (error) {
          console.error(`Error processing booking ${booking.id}:`, error);
        }
      }
    }

    console.log(`Successfully sent ${result.donationsReminders + result.bookingsReminders} reminders (${result.pushNotificationsSent} push)`);

    return new Response(
      JSON.stringify({
        success: true,
        donations_reminders: result.donationsReminders,
        bookings_reminders: result.bookingsReminders,
        push_notifications_sent: result.pushNotificationsSent,
        total_reminders: result.donationsReminders + result.bookingsReminders
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    );
  } catch (error: any) {
    console.error('Error in send-appointment-reminders:', error);
    return new Response(
      JSON.stringify({ error: error?.message || 'Unknown error' }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      },
    );
  }
});

// Helper function to send push notifications
async function sendPushNotification(
  supabase: any,
  userId: string,
  payload: { title: string; body: string; url: string; tag: string }
): Promise<boolean> {
  try {
    // Get user's push subscriptions
    const { data: subscriptions, error: subError } = await supabase
      .from('push_subscriptions')
      .select('*')
      .eq('user_id', userId);

    if (subError || !subscriptions?.length) {
      return false;
    }

    const pushPayload = JSON.stringify({
      title: payload.title,
      body: payload.body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: payload.tag,
      url: payload.url,
    });

    let sentAny = false;
    const failedEndpoints: string[] = [];

    for (const sub of subscriptions) {
      try {
        const response = await fetch(sub.endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'TTL': '86400',
          },
          body: pushPayload,
        });

        if (response.ok || response.status === 201) {
          sentAny = true;
        } else if (response.status === 410) {
          // Subscription expired, mark for cleanup
          failedEndpoints.push(sub.endpoint);
        }
      } catch (e) {
        console.error(`Push to endpoint failed:`, e);
      }
    }

    // Clean up expired subscriptions
    if (failedEndpoints.length > 0) {
      await supabase
        .from('push_subscriptions')
        .delete()
        .in('endpoint', failedEndpoints);
    }

    return sentAny;
  } catch (error) {
    console.error('Error sending push notification:', error);
    return false;
  }
}