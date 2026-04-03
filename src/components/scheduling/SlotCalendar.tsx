import { useState, useMemo } from "react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, isBefore, startOfToday, addMonths, subMonths } from "date-fns";
import { pt } from "date-fns/locale";
import { ChevronLeft, ChevronRight, Clock, Users, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { AppointmentSlot } from "@/hooks/useAppointmentSlots";

interface SlotCalendarProps {
  slots: AppointmentSlot[];
  onSelectSlot: (slot: AppointmentSlot) => void;
  selectedSlot?: AppointmentSlot | null;
  mode?: "view" | "book";
}

export function SlotCalendar({ slots, onSelectSlot, selectedSlot, mode = "book" }: SlotCalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

  // Get first day of month to calculate offset
  const firstDayOfMonth = monthStart.getDay();
  
  // Group slots by date
  const slotsByDate = useMemo(() => {
    const grouped: Record<string, AppointmentSlot[]> = {};
    slots.forEach(slot => {
      const dateKey = slot.date;
      if (!grouped[dateKey]) {
        grouped[dateKey] = [];
      }
      grouped[dateKey].push(slot);
    });
    return grouped;
  }, [slots]);

  // Get slots for selected date
  const slotsForSelectedDate = useMemo(() => {
    if (!selectedDate) return [];
    const dateKey = format(selectedDate, "yyyy-MM-dd");
    return slotsByDate[dateKey] || [];
  }, [selectedDate, slotsByDate]);

  const handlePrevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));
  const handleNextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));

  const hasAvailableSlots = (day: Date) => {
    const dateKey = format(day, "yyyy-MM-dd");
    const daySlots = slotsByDate[dateKey] || [];
    return daySlots.some(slot => slot.current_bookings < slot.max_capacity);
  };

  const hasSlotsOnDay = (day: Date) => {
    const dateKey = format(day, "yyyy-MM-dd");
    return (slotsByDate[dateKey] || []).length > 0;
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Calendar */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <CardTitle className="text-lg font-semibold">
            {format(currentMonth, "MMMM yyyy", { locale: pt })}
          </CardTitle>
          <div className="flex gap-1">
            <Button variant="outline" size="icon" onClick={handlePrevMonth} className="h-10 w-10 min-w-[44px] min-h-[44px]">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" onClick={handleNextMonth} className="h-10 w-10 min-w-[44px] min-h-[44px]">
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {/* Weekday headers */}
          <div className="grid grid-cols-7 gap-1 mb-2">
            {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map(day => (
              <div key={day} className="text-center text-xs font-medium text-muted-foreground py-2">
                {day}
              </div>
            ))}
          </div>
          
          {/* Calendar grid */}
          <div className="grid grid-cols-7 gap-1">
            {/* Empty cells for days before month start */}
            {Array.from({ length: firstDayOfMonth }).map((_, i) => (
              <div key={`empty-${i}`} className="aspect-square" />
            ))}
            
            {/* Days of month */}
            {daysInMonth.map(day => {
              const isPast = isBefore(day, startOfToday());
              const hasSlots = hasSlotsOnDay(day);
              const hasAvailable = hasAvailableSlots(day);
              const isSelected = selectedDate && isSameDay(day, selectedDate);

              return (
                <Button
                  key={day.toISOString()}
                  variant="ghost"
                  disabled={isPast || !hasSlots}
                  onClick={() => setSelectedDate(day)}
                  className={cn(
                    "aspect-square p-0 font-normal relative min-h-[44px]",
                    isToday(day) && "ring-1 ring-primary",
                    isSelected && "bg-primary text-primary-foreground hover:bg-primary/90",
                    hasSlots && !isPast && !isSelected && "bg-primary/10",
                    hasSlots && hasAvailable && !isPast && !isSelected && "bg-green-500/20 hover:bg-green-500/30",
                    isPast && "text-muted-foreground/50"
                  )}
                >
                  <span className="text-sm sm:text-base">{format(day, "d")}</span>
                  {hasSlots && !isPast && (
                    <span className={cn(
                      "absolute bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full",
                      hasAvailable ? "bg-green-500" : "bg-orange-500"
                    )} />
                  )}
                </Button>
              );
            })}
          </div>
          
          {/* Legend */}
          <div className="flex items-center gap-4 mt-4 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-green-500" />
              <span>Disponível</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-orange-500" />
              <span>Esgotado</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Slots for selected date */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold">
            {selectedDate
              ? format(selectedDate, "EEEE, d 'de' MMMM", { locale: pt })
              : "Selecione uma data"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!selectedDate ? (
            <p className="text-muted-foreground text-center py-8">
              Clique em um dia no calendário para ver os horários disponíveis
            </p>
          ) : slotsForSelectedDate.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">
              Nenhum horário disponível neste dia
            </p>
          ) : (
            <ScrollArea className="h-[300px] pr-4">
              <div className="space-y-3">
                {slotsForSelectedDate.map(slot => {
                  const available = slot.max_capacity - slot.current_bookings;
                  const isAvailable = available > 0;
                  const isSelectedSlot = selectedSlot?.id === slot.id;

                  return (
                    <div
                      key={slot.id}
                      onClick={() => isAvailable && onSelectSlot(slot)}
                      className={cn(
                        "p-4 rounded-lg border transition-all",
                        isAvailable
                          ? "cursor-pointer hover:border-primary hover:shadow-sm"
                          : "opacity-60 cursor-not-allowed",
                        isSelectedSlot && "border-primary bg-primary/5 shadow-sm"
                      )}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium">
                            {slot.start_time.slice(0, 5)} - {slot.end_time.slice(0, 5)}
                          </span>
                        </div>
                        <Badge variant={isAvailable ? "default" : "secondary"}>
                          {isAvailable ? `${available} vagas` : "Esgotado"}
                        </Badge>
                      </div>
                      
                      {slot.organization && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                          <MapPin className="h-3 w-3" />
                          <span>{slot.organization.name}</span>
                        </div>
                      )}
                      
                      {slot.location && (
                        <p className="text-sm text-muted-foreground pl-5">
                          {slot.location}
                        </p>
                      )}
                      
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mt-2">
                        <Users className="h-3 w-3" />
                        <span>{slot.current_bookings}/{slot.max_capacity} agendados</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
