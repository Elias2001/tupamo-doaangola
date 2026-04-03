import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { format } from "date-fns";
import { pt } from "date-fns/locale";
import { supabase } from "@/integrations/supabase/client";

// ── Helpers ──────────────────────────────────────────────────────────────
function formatDate(d: string | null) {
  if (!d) return "-";
  return format(new Date(d), "dd/MM/yyyy", { locale: pt });
}

function formatDateTime(d: string | null) {
  if (!d) return "-";
  return format(new Date(d), "dd/MM/yyyy HH:mm", { locale: pt });
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function createPDF(title: string): jsPDF {
  const doc = new jsPDF({ orientation: "landscape" });
  doc.setFontSize(18);
  doc.text(title, 14, 20);
  doc.setFontSize(10);
  doc.text(`Gerado em: ${formatDateTime(new Date().toISOString())}`, 14, 28);
  return doc;
}

function exportXLS(data: Record<string, string | number>[], sheetName: string, filename: string) {
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  const buf = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  downloadBlob(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), filename);
}

// ── Filters ──────────────────────────────────────────────────────────────
export interface ReportFilters {
  startDate?: string;
  endDate?: string;
  organizationId?: string;
}

// ── DOAÇÕES ──────────────────────────────────────────────────────────────
export async function fetchDonationsReport(filters: ReportFilters) {
  let query = supabase
    .from("donations")
    .select(`
      id, scheduled_date, status, location, quantity_ml, organization_id,
      donors!inner ( blood_type, profiles:user_id ( full_name ) )
    `)
    .order("scheduled_date", { ascending: false });

  if (filters.startDate) query = query.gte("scheduled_date", filters.startDate);
  if (filters.endDate) query = query.lte("scheduled_date", filters.endDate);
  if (filters.organizationId) query = query.eq("organization_id", filters.organizationId);

  const { data, error } = await query;
  if (error) throw error;
  return (data || []).map((d: any) => ({
    Doador: d.donors?.profiles?.full_name || "-",
    "Tipo Sanguíneo": d.donors?.blood_type || "-",
    Data: formatDateTime(d.scheduled_date),
    Local: d.location,
    "Qtd (ml)": d.quantity_ml ?? 450,
    Status: d.status,
  }));
}

export async function exportDonationsPDF(filters: ReportFilters) {
  const rows = await fetchDonationsReport(filters);
  const doc = createPDF("Relatório de Doações");
  const cols = Object.keys(rows[0] || {});
  autoTable(doc, {
    head: [cols],
    body: rows.map((r) => cols.map((c) => String((r as any)[c]))),
    startY: 34,
    styles: { fontSize: 8 },
  });
  doc.save(`relatorio_doacoes_${format(new Date(), "yyyy-MM-dd")}.pdf`);
}

export async function exportDonationsXLS(filters: ReportFilters) {
  const rows = await fetchDonationsReport(filters);
  exportXLS(rows, "Doações", `relatorio_doacoes_${format(new Date(), "yyyy-MM-dd")}.xlsx`);
}

// ── ESTOQUE ──────────────────────────────────────────────────────────────
export async function fetchStockReport(filters: ReportFilters) {
  let query = supabase
    .from("blood_stock")
    .select("id, blood_type, quantity_ml, location, expiry_date, status, notes")
    .order("blood_type");

  if (filters.organizationId) query = query.eq("organization_id", filters.organizationId);

  const { data, error } = await query;
  if (error) throw error;
  return (data || []).map((s: any) => ({
    "Tipo Sanguíneo": s.blood_type,
    "Qtd (ml)": s.quantity_ml,
    Local: s.location,
    "Data Expiração": formatDate(s.expiry_date),
    Status: s.status,
    Notas: s.notes || "-",
  }));
}

export async function exportStockPDF(filters: ReportFilters) {
  const rows = await fetchStockReport(filters);
  const doc = createPDF("Relatório de Estoque de Sangue");
  const cols = Object.keys(rows[0] || {});
  autoTable(doc, {
    head: [cols],
    body: rows.map((r) => cols.map((c) => String((r as any)[c]))),
    startY: 34,
    styles: { fontSize: 8 },
  });
  doc.save(`relatorio_estoque_${format(new Date(), "yyyy-MM-dd")}.pdf`);
}

export async function exportStockXLS(filters: ReportFilters) {
  const rows = await fetchStockReport(filters);
  exportXLS(rows, "Estoque", `relatorio_estoque_${format(new Date(), "yyyy-MM-dd")}.xlsx`);
}

// ── PEDIDOS HOSPITALARES ─────────────────────────────────────────────────
export async function fetchRequestsReport(filters: ReportFilters) {
  let query = supabase
    .from("hospital_requests")
    .select("id, hospital_name, blood_type, quantity_needed, urgency, status, created_at, city, patient_name")
    .order("created_at", { ascending: false });

  if (filters.startDate) query = query.gte("created_at", filters.startDate);
  if (filters.endDate) query = query.lte("created_at", filters.endDate);
  if (filters.organizationId) query = query.eq("organization_id", filters.organizationId);

  const { data, error } = await query;
  if (error) throw error;
  return (data || []).map((r: any) => ({
    Hospital: r.hospital_name,
    "Tipo Sanguíneo": r.blood_type,
    "Qtd (ml)": r.quantity_needed,
    Urgência: r.urgency,
    Status: r.status,
    Cidade: r.city || "-",
    Paciente: r.patient_name || "-",
    "Data Criação": formatDateTime(r.created_at),
  }));
}

export async function exportRequestsPDF(filters: ReportFilters) {
  const rows = await fetchRequestsReport(filters);
  const doc = createPDF("Relatório de Pedidos Hospitalares");
  const cols = Object.keys(rows[0] || {});
  autoTable(doc, {
    head: [cols],
    body: rows.map((r) => cols.map((c) => String((r as any)[c]))),
    startY: 34,
    styles: { fontSize: 8 },
  });
  doc.save(`relatorio_pedidos_${format(new Date(), "yyyy-MM-dd")}.pdf`);
}

export async function exportRequestsXLS(filters: ReportFilters) {
  const rows = await fetchRequestsReport(filters);
  exportXLS(rows, "Pedidos", `relatorio_pedidos_${format(new Date(), "yyyy-MM-dd")}.xlsx`);
}

// ── DOADORES ─────────────────────────────────────────────────────────────
export async function fetchDonorsReport(filters: ReportFilters) {
  let query = supabase
    .from("donors")
    .select("id, blood_type, gender, city, date_of_birth, is_eligible, total_donations, points, last_donation_date, created_at, profiles:user_id ( full_name, email, phone )")
    .order("created_at", { ascending: false });

  if (filters.organizationId) query = query.eq("registered_by_organization_id", filters.organizationId);

  const { data, error } = await query;
  if (error) throw error;
  return (data || []).map((d: any) => ({
    Nome: d.profiles?.full_name || "-",
    Email: d.profiles?.email || "-",
    Telefone: d.profiles?.phone || "-",
    "Tipo Sanguíneo": d.blood_type,
    Género: d.gender === "male" ? "Masculino" : "Feminino",
    Cidade: d.city,
    "Data Nascimento": formatDate(d.date_of_birth),
    Elegível: d.is_eligible ? "Sim" : "Não",
    "Total Doações": d.total_donations,
    Pontos: d.points,
    "Última Doação": formatDate(d.last_donation_date),
    "Data Registo": formatDate(d.created_at),
  }));
}

export async function exportDonorsPDF(filters: ReportFilters) {
  const rows = await fetchDonorsReport(filters);
  const doc = createPDF("Relatório de Doadores");
  const cols = Object.keys(rows[0] || {});
  autoTable(doc, {
    head: [cols],
    body: rows.map((r) => cols.map((c) => String((r as any)[c]))),
    startY: 34,
    styles: { fontSize: 7 },
  });
  doc.save(`relatorio_doadores_${format(new Date(), "yyyy-MM-dd")}.pdf`);
}

export async function exportDonorsXLS(filters: ReportFilters) {
  const rows = await fetchDonorsReport(filters);
  exportXLS(rows, "Doadores", `relatorio_doadores_${format(new Date(), "yyyy-MM-dd")}.xlsx`);
}
