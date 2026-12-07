import "server-only";

import { randomBytes } from "crypto";
import { readFile } from "fs/promises";
import path from "path";

import { mergeJson, readCloud } from "@/lib/cloud-state";
import { quotePhotoName, type QuotePhoto } from "@/lib/quote-photos";
import { isServiceId, type ServiceId } from "@/lib/services";
import type { QuoteValues } from "@/lib/validations/quote";

export type InquiryStatus = "nowe" | "poczta" | "wyslane" | "zalatwione";

export type Inquiry = {
  id: string;
  createdAt: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  service: ServiceId;
  message: string;
  status: InquiryStatus;
  photos: QuotePhoto[];
};

export type SentMail = {
  id: string;
  at: string;
  to: string;
  subject: string;
  body: string;
  via: "serwer" | "poczta";
  inquiryId?: string;
};

type MailFile = {
  inquiries: Inquiry[];
  sent: SentMail[];
};

const filePath = path.join(process.cwd(), "data", "poczta.json");

function empty(): MailFile {
  return { inquiries: [], sent: [] };
}

function inquiry(value: unknown): Inquiry | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Partial<Inquiry>;
  if (typeof row.id !== "string" || typeof row.email !== "string" || typeof row.name !== "string") return null;
  if (typeof row.service !== "string" || !isServiceId(row.service)) return null;
  const status: InquiryStatus =
    row.status === "wyslane" || row.status === "poczta" || row.status === "zalatwione" ? row.status : "nowe";
  return {
    id: row.id,
    createdAt: typeof row.createdAt === "string" ? row.createdAt : new Date().toISOString(),
    name: row.name,
    phone: typeof row.phone === "string" ? row.phone : "",
    email: row.email,
    city: typeof row.city === "string" ? row.city : "",
    service: row.service,
    message: typeof row.message === "string" ? row.message : "",
    status,
    photos: Array.isArray(row.photos) ? row.photos.map(quotePhotoName).filter((item): item is QuotePhoto => item !== null) : [],
  };
}

function pack(data: MailFile): MailFile {
  return { inquiries: data.inquiries.slice(0, 200), sent: data.sent.slice(0, 100) };
}

async function readFileSafe(): Promise<MailFile> {
  const cloud = await readCloud<Partial<MailFile>>("poczta");
  if (cloud) {
    return pack({
      inquiries: Array.isArray(cloud.inquiries)
        ? cloud.inquiries.map(inquiry).filter((item): item is Inquiry => item !== null)
        : [],
      sent: Array.isArray(cloud.sent) ? cloud.sent.filter((item) => item && typeof item === "object") : [],
    });
  }
  try {
    const raw = await readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as Partial<MailFile>;
    return pack({
      inquiries: Array.isArray(parsed.inquiries)
        ? parsed.inquiries.map(inquiry).filter((item): item is Inquiry => item !== null)
        : [],
      sent: Array.isArray(parsed.sent) ? parsed.sent.filter((item) => item && typeof item === "object") : [],
    });
  } catch {
    return empty();
  }
}

async function updateMail(mutate: (data: MailFile) => MailFile, done: (data: MailFile) => boolean) {
  return mergeJson<MailFile>({
    name: "poczta",
    filePath,
    fallback: empty(),
    mutate: (current) => pack(mutate(normalizeMail(current))),
    done: (current) => done(normalizeMail(current)),
  });
}

function normalizeMail(data: Partial<MailFile> | null): MailFile {
  return pack({
    inquiries: Array.isArray(data?.inquiries)
      ? data.inquiries.map(inquiry).filter((item): item is Inquiry => item !== null)
      : [],
    sent: Array.isArray(data?.sent) ? data.sent.filter((item) => item && typeof item === "object") : [],
  });
}

export async function readMail() {
  return readFileSafe();
}

export async function countNewInquiries() {
  const data = await readFileSafe();
  return data.inquiries.filter((item) => item.status === "nowe").length;
}

export async function recentInquiry(email: string) {
  const data = await readFileSafe();
  const cutoff = Date.now() - 10 * 60 * 1000;
  return data.inquiries.some(
    (item) => item.email.toLowerCase() === email.toLowerCase() && Date.parse(item.createdAt) > cutoff,
  );
}

export async function addInquiry(values: QuoteValues, photos: QuotePhoto[] = []) {
  const next: Inquiry = {
    id: randomBytes(6).toString("hex"),
    createdAt: new Date().toISOString(),
    name: values.name,
    phone: values.phone,
    email: values.email,
    city: values.city,
    service: values.service,
    message: values.message,
    status: "nowe",
    photos,
  };
  const saved = await updateMail(
    (data) => {
      if (data.inquiries.some((item) => item.id === next.id)) return data;
      return { ...data, inquiries: [next, ...data.inquiries] };
    },
    (data) => data.inquiries.some((item) => item.id === next.id),
  );
  if (!saved) throw new Error("zapis");
  return next;
}

export async function setInquiryStatus(id: string, status: InquiryStatus) {
  return updateMail(
    (data) => ({
      ...data,
      inquiries: data.inquiries.map((item) => (item.id === id ? { ...item, status } : item)),
    }),
    (data) => data.inquiries.some((item) => item.id === id && item.status === status),
  );
}

export async function deleteInquiry(id: string) {
  return updateMail(
    (data) => ({ ...data, inquiries: data.inquiries.filter((item) => item.id !== id) }),
    (data) => !data.inquiries.some((item) => item.id === id),
  );
}

export async function recordSentMail(entry: Omit<SentMail, "id" | "at"> & { inquiryId?: string }) {
  const sent: SentMail = {
    id: randomBytes(6).toString("hex"),
    at: new Date().toISOString(),
    to: entry.to,
    subject: entry.subject,
    body: entry.body,
    via: entry.via,
    inquiryId: entry.inquiryId,
  };
  const saved = await updateMail(
    (data) => {
      if (data.sent.some((item) => item.id === sent.id)) return data;
      return {
        ...data,
        sent: [sent, ...data.sent],
        inquiries: entry.inquiryId
          ? data.inquiries.map((item) =>
              item.id === entry.inquiryId ? { ...item, status: entry.via === "serwer" ? "wyslane" : "poczta" } : item,
            )
          : data.inquiries,
      };
    },
    (data) => data.sent.some((item) => item.id === sent.id),
  );
  if (!saved) throw new Error("zapis");
  return sent;
}
