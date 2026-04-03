import { format, formatDistanceToNow, isValid, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

/**
 * Safely parse a date from string or Date object
 */
export function parseDate(date: Date | string | null | undefined): Date | null {
  if (!date) return null;
  
  if (date instanceof Date) {
    return isValid(date) ? date : null;
  }
  
  const parsed = parseISO(date);
  return isValid(parsed) ? parsed : null;
}

/**
 * Format date as dd/MM/yyyy (e.g., "22/01/2024")
 */
export function formatDate(date: Date | string | null | undefined): string {
  const parsed = parseDate(date);
  if (!parsed) return "";
  return format(parsed, "dd/MM/yyyy", { locale: ptBR });
}

/**
 * Format date and time as dd/MM/yyyy às HH:mm (e.g., "22/01/2024 às 14:30")
 */
export function formatDateTime(date: Date | string | null | undefined): string {
  const parsed = parseDate(date);
  if (!parsed) return "";
  return format(parsed, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
}

/**
 * Format date in long format (e.g., "segunda-feira, 22 de janeiro de 2024")
 */
export function formatDateLong(date: Date | string | null | undefined): string {
  const parsed = parseDate(date);
  if (!parsed) return "";
  return format(parsed, "EEEE, d 'de' MMMM 'de' yyyy", { locale: ptBR });
}

/**
 * Format date in short format (e.g., "22 jan 2024")
 */
export function formatDateShort(date: Date | string | null | undefined): string {
  const parsed = parseDate(date);
  if (!parsed) return "";
  return format(parsed, "d MMM yyyy", { locale: ptBR });
}

/**
 * Format time only (e.g., "14:30")
 */
export function formatTime(date: Date | string | null | undefined): string {
  const parsed = parseDate(date);
  if (!parsed) return "";
  return format(parsed, "HH:mm", { locale: ptBR });
}

/**
 * Format relative time (e.g., "há 2 dias", "em 3 horas")
 */
export function formatRelative(date: Date | string | null | undefined): string {
  const parsed = parseDate(date);
  if (!parsed) return "";
  return formatDistanceToNow(parsed, { addSuffix: true, locale: ptBR });
}

/**
 * Format date for ISO string (for form inputs)
 */
export function toISODateString(date: Date | null | undefined): string {
  if (!date || !isValid(date)) return "";
  return format(date, "yyyy-MM-dd");
}

/**
 * Format datetime for ISO string (for form inputs)
 */
export function toISODateTimeString(date: Date | null | undefined): string {
  if (!date || !isValid(date)) return "";
  return format(date, "yyyy-MM-dd'T'HH:mm");
}

/**
 * Get array of years for dropdown
 */
export function getYearOptions(fromYear: number, toYear: number): number[] {
  const years: number[] = [];
  for (let year = toYear; year >= fromYear; year--) {
    years.push(year);
  }
  return years;
}

/**
 * Get array of months for dropdown
 */
export function getMonthOptions(): { value: number; label: string }[] {
  return [
    { value: 0, label: "Janeiro" },
    { value: 1, label: "Fevereiro" },
    { value: 2, label: "Março" },
    { value: 3, label: "Abril" },
    { value: 4, label: "Maio" },
    { value: 5, label: "Junho" },
    { value: 6, label: "Julho" },
    { value: 7, label: "Agosto" },
    { value: 8, label: "Setembro" },
    { value: 9, label: "Outubro" },
    { value: 10, label: "Novembro" },
    { value: 11, label: "Dezembro" },
  ];
}

/**
 * Get hours options for time picker
 */
export function getHourOptions(): { value: string; label: string }[] {
  return Array.from({ length: 24 }, (_, i) => ({
    value: i.toString().padStart(2, "0"),
    label: i.toString().padStart(2, "0"),
  }));
}

/**
 * Get minutes options for time picker (in 5-minute intervals)
 */
export function getMinuteOptions(interval: number = 5): { value: string; label: string }[] {
  const options: { value: string; label: string }[] = [];
  for (let i = 0; i < 60; i += interval) {
    const value = i.toString().padStart(2, "0");
    options.push({ value, label: value });
  }
  return options;
}
