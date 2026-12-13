import Papa from "papaparse";

export type OrderCsvRow = {
  externalId: string;
  orderDate: Date;
  customerName: string;
  totalCents: number;
  refundCents: number;
  status: string;
  couponCode: string | null;
};

export type CsvParseResult = {
  rows: OrderCsvRow[];
  errors: string[];
  totalRows: number;
};

const HEADER_ALIASES: Record<string, string[]> = {
  externalId: ["external_id", "order_id", "order", "id", "order_number", "invoice", "invoice_no"],
  orderDate: ["order_date", "date", "created_at", "purchase_date", "ordered_at"],
  customerName: ["customer", "customer_name", "name", "buyer", "full_name"],
  total: ["total", "total_etb", "amount", "order_total", "grand_total", "total_amount"],
  refund: ["refund", "refund_amount", "refunded", "refund_etb"],
  status: ["status", "order_status", "state"],
  coupon: ["coupon", "coupon_code", "promo", "promo_code", "discount_code"],
};

const STATUS_MAP: Record<string, string> = {
  completed: "COMPLETED",
  complete: "COMPLETED",
  paid: "COMPLETED",
  delivered: "COMPLETED",
  cancelled: "CANCELLED",
  canceled: "CANCELLED",
  refunded: "REFUNDED",
  partial_refund: "PARTIAL_REFUND",
  "partially refunded": "PARTIAL_REFUND",
  partial: "PARTIAL_REFUND",
};

function findHeader(headers: string[], key: string) {
  const aliases = HEADER_ALIASES[key] ?? [];
  return headers.find((h) => aliases.includes(h.trim().toLowerCase()));
}

function parseDate(value: string): Date | null {
  const raw = value.trim();
  if (!raw) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) {
    const d = new Date(raw);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const dmy = raw.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/);
  if (dmy) {
    // Ethiopian brands commonly export DD/MM/YYYY.
    const d = new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]), 12);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function parseMoney(value: string): number | null {
  const cleaned = value.replace(/[^0-9.\-]/g, "");
  if (!cleaned) return null;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.round(num * 100);
}

export function parseOrdersCsv(text: string): CsvParseResult {
  const result: CsvParseResult = { rows: [], errors: [], totalRows: 0 };
  if (!text.trim()) {
    result.errors.push("The file is empty.");
    return result;
  }

  const parsed = Papa.parse<Record<string, string>>(text.trim(), {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim(),
  });

  const headers = parsed.meta.fields ?? [];
  const map = {
    externalId: findHeader(headers, "externalId"),
    orderDate: findHeader(headers, "orderDate"),
    customerName: findHeader(headers, "customerName"),
    total: findHeader(headers, "total"),
    refund: findHeader(headers, "refund"),
    status: findHeader(headers, "status"),
    coupon: findHeader(headers, "coupon"),
  };

  if (!map.externalId || !map.orderDate || !map.total) {
    result.errors.push(
      "Missing required columns. The file needs at least: external_id (or order_id), order_date, and total.",
    );
    return result;
  }

  result.totalRows = parsed.data.length;

  parsed.data.forEach((row, index) => {
    const line = index + 2;
    const externalId = (row[map.externalId!] ?? "").trim();
    const orderDate = parseDate(row[map.orderDate!] ?? "");
    const totalCents = parseMoney(row[map.total!] ?? "");
    const refundCents = map.refund ? (parseMoney(row[map.refund] ?? "") ?? 0) : 0;
    const rawStatus = (map.status ? row[map.status] : "completed")?.trim().toLowerCase() ?? "completed";
    const status = STATUS_MAP[rawStatus] ?? "COMPLETED";

    if (!externalId) {
      result.errors.push(`Row ${line}: missing order id.`);
      return;
    }
    if (!orderDate) {
      result.errors.push(`Row ${line}: invalid order date.`);
      return;
    }
    if (totalCents === null) {
      result.errors.push(`Row ${line}: invalid total amount.`);
      return;
    }

    const customerName = (map.customerName ? row[map.customerName] : "")?.trim() || "Guest customer";
    const couponCode = (map.coupon ? row[map.coupon] : "")?.trim() || null;

    result.rows.push({
      externalId,
      orderDate,
      customerName,
      totalCents,
      refundCents: status === "REFUNDED" ? totalCents : refundCents,
      status,
      couponCode,
    });
  });

  return result;
}

export const SAMPLE_ORDER_CSV = `external_id,order_date,customer_name,total,status,coupon_code,refund_amount
WEB-1042,2026-11-02,Sara Bekele,2450,completed,BEZA15,0
WEB-1043,2026-11-03,Michael Alemu,1890,completed,,0
WEB-1044,2026-11-04,Hanna Girma,3200,refunded,DAWIT10,3200
WEB-1045,2026-11-05,Samuel Tadesse,2150,completed,HANA10,0`;
