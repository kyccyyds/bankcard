import { z } from "zod";
import { CARD_LAYOUTS } from "@/types/card";

import { sanitizeString, sanitizeUrl } from "./validation";

function requiredText(max: number) {
  return z.string().trim().min(1).max(max).refine(text => sanitizeString(text, max).length > 0);
}

const bankId = z.string().min(1).max(50).regex(/^[a-zA-Z0-9_-]+$/, "Invalid bankId format");
const imageUrl = z.string().trim().max(500).refine(value => !!sanitizeUrl(value), "Invalid image URL");
const optionalImage = z.union([z.literal(""), imageUrl]);
const cardDate = z.union([z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/), z.iso.date()]);
const network = requiredText(50).transform(value => [...new Set(value.split(/\s+/))].join(" "));

// Bank schemas
export const createBankSchema = z.object({
  bankId,
  shortName: requiredText(20),
  name: requiredText(100),
  localName: z.string().max(100).optional().default(""),
  logo: optionalImage.optional().default(""),
  logoHeight: z.string().max(20).optional().default("3.2rem"),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Invalid hex color").optional().default("#666666"),
});

export const updateBankSchema = z.object({
  shortName: requiredText(20).optional(),
  name: requiredText(100).optional(),
  localName: z.string().max(100).optional(),
  logo: optionalImage.optional(),
  logoHeight: z.string().max(20).optional(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Invalid hex color").optional(),
});

// Card schemas
export const createCardSchema = z.object({
  name: requiredText(100),
  nameEn: z.string().max(100).optional().default(""),
  bankId,
  type: z.enum(["credit", "debit"]).default("debit"),
  network,
  status: z.enum(["active", "inactive"]).default("active"),
  date: cardDate,
  bin: z.string().max(20).optional().default(""),
  code: z.string().max(50).optional().default(""),
  note: z.string().max(200).optional().default(""),
  imageUrl,
  imageUrlBack: optionalImage.optional().default(""),
  cardLayout: z.enum(CARD_LAYOUTS).default("landscape"),
  alt: z.string().max(200).optional().default(""),
  showDateOnBack: z.boolean().optional().default(false),
  showBinOnBack: z.boolean().optional().default(false),
  showNoteOnBack: z.boolean().optional().default(false),
});

export const updateCardSchema = z.object({
  name: requiredText(100).optional(),
  nameEn: z.string().max(100).optional(),
  bankId: bankId.optional(),
  type: z.enum(["credit", "debit"]).optional(),
  network: network.optional(),
  status: z.enum(["active", "inactive"]).optional(),
  date: cardDate.optional(),
  bin: z.string().max(20).optional(),
  code: z.string().max(50).optional(),
  note: z.string().max(200).optional(),
  imageUrl: imageUrl.optional(),
  imageUrlBack: optionalImage.optional(),
  cardLayout: z.enum(CARD_LAYOUTS).optional(),
  alt: z.string().max(200).optional(),
  showDateOnBack: z.boolean().optional(),
  showBinOnBack: z.boolean().optional(),
  showNoteOnBack: z.boolean().optional(),
});

// Pagination schema for query params
export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).max(2147483647).default(1),
  limit: z.coerce.number().int().min(1).max(5000).default(20),
}).refine(({ page, limit }) => (page - 1) * limit <= 2147483647, "Page offset too large");

// Card filter schema for query params
export const cardFilterSchema = z.object({
  bank: z.string().optional(),
  type: z.string().optional(),
  network: z.string().optional(),
  search: z.string().optional(),
  sort: z.enum(["newest", "oldest", "name", "type"]).optional(),
});

// Auth schemas
const durationSchema = z.union([z.number(), z.string().regex(/^\d+$/)])
  .transform(Number).pipe(z.number().int().min(1).max(1440)).optional();

// Reject unpaired surrogates before encoding a password as UTF-8.
const passwordSchema = z.string().min(1).max(128).refine(value => !/[\0\uD800-\uDFFF]/u.test(value));

export const loginSchema = z.object({
  action: z.literal("login"),
  password: passwordSchema,
  duration: durationSchema,
});

export const logoutSchema = z.object({
  action: z.literal("logout"),
});

export const changePasswordSchema = z.object({
  action: z.literal("change-password"),
  currentPassword: passwordSchema,
  newPassword: passwordSchema.min(8),
});

export const refreshSchema = z.object({
  action: z.literal("refresh"),
  duration: durationSchema,
});

export const authSchema = z.discriminatedUnion("action", [
  loginSchema,
  logoutSchema,
  changePasswordSchema,
  refreshSchema,
]);

// Site settings schema
export const originSchema = z.string().trim().max(512).refine(value => {
  if (!/^https?:\/\/[^\s/?#@*,\\]+\/?$/i.test(value)) return false;
  try {
    const url = new URL(value);
    // The canonical origin must round-trip through the comma-separated editor.
    return !url.username && !url.password && !!url.hostname &&
      !/[,*]/.test(url.hostname) && url.origin.length <= 512;
  } catch {
    return false;
  }
}, "Invalid origin format").transform(value => new URL(value).origin);

export const siteSettingsSchema = z.object({
  allowedOrigins: z.array(originSchema).max(100).transform(origins => [...new Set(origins)]).optional(),
});

export const siteSettingsUpdateSchema = siteSettingsSchema.required().extend({
  previousOrigins: siteSettingsSchema.shape.allowedOrigins,
});

// Reorder schema
const orderedIds = z.array(z.number().int().positive().max(2147483647)).min(1)
  .refine(ids => new Set(ids).size === ids.length, "Duplicate IDs");

export const reorderSchema = z.object({
  orderedIds,
  previousIds: orderedIds.optional(),
  bankId: bankId.optional(),
});

export const cardReorderSchema = reorderSchema.extend({ bankId });
