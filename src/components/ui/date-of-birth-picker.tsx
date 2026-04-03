import * as React from "react";
import { format, setMonth, setYear, subYears } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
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
import { getMonthOptions, getYearOptions } from "@/lib/dateUtils";

interface DateOfBirthPickerProps {
  value?: Date;
  onChange: (date: Date | undefined) => void;
  placeholder?: string;
  disabled?: boolean;
  minAge?: number;
  maxAge?: number;
  className?: string;
}

function DOBCaption({ displayMonth, minAge, maxAge }: CaptionProps & { minAge: number; maxAge: number }) {
  const { goToMonth, currentMonth } = useNavigation();
  const currentYear = new Date().getFullYear();
  const fromYear = currentYear - maxAge;
  const toYear = currentYear - minAge;
  const years = getYearOptions(fromYear, toYear);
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
          <SelectTrigger className="h-7 w-[110px] text-xs font-medium">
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
          <SelectTrigger className="h-7 w-[80px] text-xs font-medium">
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

export function DateOfBirthPicker({
  value,
  onChange,
  placeholder = "Selecionar data de nascimento",
  disabled = false,
  minAge = 18,
  maxAge = 100,
  className,
}: DateOfBirthPickerProps) {
  const [open, setOpen] = React.useState(false);
  const currentYear = new Date().getFullYear();
  
  // Calculate date bounds based on age restrictions
  const minDate = new Date(currentYear - maxAge, 0, 1);
  const maxDate = subYears(new Date(), minAge);
  
  // Default month for the calendar (middle of valid range)
  const defaultMonth = value || subYears(new Date(), Math.floor((minAge + maxAge) / 2));

  const handleSelect = (date: Date | undefined) => {
    onChange(date);
    if (date) {
      setOpen(false);
    }
  };

  // Create a wrapper component that passes the age props
  const CaptionWithAge = React.useCallback(
    (props: CaptionProps) => (
      <DOBCaption {...props} minAge={minAge} maxAge={maxAge} />
    ),
    [minAge, maxAge]
  );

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
          {value ? format(value, "dd/MM/yyyy", { locale: ptBR }) : placeholder}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <DayPicker
          mode="single"
          selected={value}
          onSelect={handleSelect}
          locale={ptBR}
          showOutsideDays={false}
          disabled={(date) => date > maxDate || date < minDate}
          defaultMonth={defaultMonth}
          components={{
            Caption: CaptionWithAge,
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
        <div className="px-3 pb-3 pt-0">
          <p className="text-xs text-muted-foreground text-center">
            Idade entre {minAge} e {maxAge} anos
          </p>
        </div>
      </PopoverContent>
    </Popover>
  );
}
