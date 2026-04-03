import * as React from "react";
import { format, setMonth, setYear, setHours, setMinutes } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Calendar as CalendarIcon, Clock, ChevronLeft, ChevronRight } from "lucide-react";
import { DayPicker, CaptionProps, useNavigation } from "react-day-picker";

import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getMonthOptions, getYearOptions, getHourOptions, getMinuteOptions } from "@/lib/dateUtils";

interface DateTimePickerProps {
  value?: Date;
  onChange: (date: Date | undefined) => void;
  placeholder?: string;
  disabled?: boolean;
  minDate?: Date;
  maxDate?: Date;
  minuteInterval?: number;
  className?: string;
}

function DateTimeCaption({ displayMonth }: CaptionProps) {
  const { goToMonth, currentMonth } = useNavigation();
  const currentYear = new Date().getFullYear();
  const years = getYearOptions(currentYear - 10, currentYear + 5);
  const months = getMonthOptions();

  const handleMonthChange = (monthValue: string) => {
    const newDate = setMonth(currentMonth, parseInt(monthValue));
    goToMonth(newDate);
  };

  const handleYearChange = (yearValue: string) => {
    const newDate = setYear(currentMonth, parseInt(yearValue));
    goToMonth(newDate);
  };

  const handlePrevMonth = () => {
    const newDate = new Date(currentMonth);
    newDate.setMonth(newDate.getMonth() - 1);
    goToMonth(newDate);
  };

  const handleNextMonth = () => {
    const newDate = new Date(currentMonth);
    newDate.setMonth(newDate.getMonth() + 1);
    goToMonth(newDate);
  };

  return (
    <div className="flex items-center justify-between gap-1 px-1 pb-2">
      <Button
        variant="outline"
        size="icon"
        className="h-7 w-7"
        onClick={handlePrevMonth}
        type="button"
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>

      <div className="flex gap-1 flex-1 justify-center">
        <Select
          value={displayMonth.getMonth().toString()}
          onValueChange={handleMonthChange}
        >
          <SelectTrigger className="h-7 w-[100px] text-xs font-medium">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-popover max-h-60">
            {months.map((month) => (
              <SelectItem key={month.value} value={month.value.toString()}>
                {month.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={displayMonth.getFullYear().toString()}
          onValueChange={handleYearChange}
        >
          <SelectTrigger className="h-7 w-[70px] text-xs font-medium">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-popover max-h-60">
            {years.map((year) => (
              <SelectItem key={year} value={year.toString()}>
                {year}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Button
        variant="outline"
        size="icon"
        className="h-7 w-7"
        onClick={handleNextMonth}
        type="button"
      >
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
}

export function DateTimePicker({
  value,
  onChange,
  placeholder = "Selecionar data e hora",
  disabled = false,
  minDate,
  maxDate,
  minuteInterval = 5,
  className,
}: DateTimePickerProps) {
  const [open, setOpen] = React.useState(false);
  const hours = getHourOptions();
  const minutes = getMinuteOptions(minuteInterval);

  const selectedHour = value ? format(value, "HH") : "";
  const selectedMinute = value ? format(value, "mm") : "";

  const handleDateSelect = (date: Date | undefined) => {
    if (!date) {
      onChange(undefined);
      return;
    }
    
    // Preserve existing time if we have a value
    if (value) {
      date = setHours(date, value.getHours());
      date = setMinutes(date, value.getMinutes());
    } else {
      // Default to current time rounded to interval
      const now = new Date();
      const roundedMinutes = Math.round(now.getMinutes() / minuteInterval) * minuteInterval;
      date = setHours(date, now.getHours());
      date = setMinutes(date, roundedMinutes);
    }
    
    onChange(date);
  };

  const handleHourChange = (hour: string) => {
    if (!value) {
      const newDate = setHours(new Date(), parseInt(hour));
      onChange(setMinutes(newDate, 0));
    } else {
      onChange(setHours(value, parseInt(hour)));
    }
  };

  const handleMinuteChange = (minute: string) => {
    if (!value) {
      const newDate = setMinutes(new Date(), parseInt(minute));
      onChange(setHours(newDate, 0));
    } else {
      onChange(setMinutes(value, parseInt(minute)));
    }
  };

  const handleConfirm = () => {
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          disabled={disabled}
          className={cn(
            "w-full justify-start text-left font-normal",
            !value && "text-muted-foreground",
            className
          )}
        >
          <CalendarIcon className="mr-2 h-4 w-4" />
          {value ? format(value, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR }) : placeholder}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <DayPicker
          mode="single"
          selected={value}
          onSelect={handleDateSelect}
          locale={ptBR}
          showOutsideDays={false}
          disabled={(date) => {
            if (minDate && date < minDate) return true;
            if (maxDate && date > maxDate) return true;
            return false;
          }}
          defaultMonth={value || new Date()}
          components={{
            Caption: DateTimeCaption,
          }}
          className="p-3 pointer-events-auto"
          classNames={{
            months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
            month: "space-y-4",
            caption: "flex justify-center pt-1 relative items-center",
            caption_label: "hidden",
            nav: "hidden",
            table: "w-full border-collapse space-y-1",
            head_row: "flex",
            head_cell: "text-muted-foreground rounded-md w-9 font-normal text-[0.8rem]",
            row: "flex w-full mt-2",
            cell: "h-9 w-9 text-center text-sm p-0 relative [&:has([aria-selected].day-range-end)]:rounded-r-md [&:has([aria-selected].day-outside)]:bg-accent/50 [&:has([aria-selected])]:bg-accent first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20",
            day: cn(buttonVariants({ variant: "ghost" }), "h-9 w-9 p-0 font-normal aria-selected:opacity-100"),
            day_range_end: "day-range-end",
            day_selected: "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground",
            day_today: "bg-accent text-accent-foreground",
            day_outside: "day-outside text-muted-foreground opacity-50 aria-selected:bg-accent/50 aria-selected:text-muted-foreground aria-selected:opacity-30",
            day_disabled: "text-muted-foreground opacity-50",
            day_range_middle: "aria-selected:bg-accent aria-selected:text-accent-foreground",
            day_hidden: "invisible",
          }}
        />
        
        {/* Time Picker Section */}
        <div className="border-t p-3">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">Hora:</span>
            <div className="flex items-center gap-1">
              <Select value={selectedHour} onValueChange={handleHourChange}>
                <SelectTrigger className="w-[70px] h-8">
                  <SelectValue placeholder="HH" />
                </SelectTrigger>
                <SelectContent className="bg-popover max-h-48">
                  {hours.map((hour) => (
                    <SelectItem key={hour.value} value={hour.value}>
                      {hour.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <span className="text-lg font-medium">:</span>
              <Select value={selectedMinute} onValueChange={handleMinuteChange}>
                <SelectTrigger className="w-[70px] h-8">
                  <SelectValue placeholder="MM" />
                </SelectTrigger>
                <SelectContent className="bg-popover max-h-48">
                  {minutes.map((minute) => (
                    <SelectItem key={minute.value} value={minute.value}>
                      {minute.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        
        {/* Confirm Button */}
        <div className="border-t p-3">
          <Button onClick={handleConfirm} className="w-full" size="sm">
            Confirmar
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
