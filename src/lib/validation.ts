// Shared validation / sanitization helpers for API routes

// Validate URL - whitelist: only allow https://, http://, and relative paths
export function sanitizeUrl(url: unknown): string {
  if (typeof url !== "string" || !url) return "";
  const trimmed = url.trim();
  if (trimmed.includes("\\") || /\p{Cc}/u.test(trimmed)) return "";
  if (trimmed.startsWith("/")) {
    if (trimmed.startsWith("//") || trimmed.includes("..") || /%2e/i.test(trimmed.split(/[?#]/)[0])) return "";
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (/^https?:\/\//i.test(trimmed) && !parsed.username && !parsed.password) return trimmed;
  } catch { /* invalid URL */ }
  return "";
}

// Sanitize string input - strip HTML tags, dangerous protocols, and expressions
export function sanitizeString(value: unknown, maxLength: number = 500): string {
  if (typeof value !== "string") return "";
  let clean = value
    .replace(/<[^>]*>?/g, "")
    .replace(/javascript\s*:/gi, "")
    .replace(/vbscript\s*:/gi, "");
  clean = clean
    .replace(/expression\s*\([^)]*\)?/gi, "")
    .replace(/url\s*\([^)]*\)/gi, "");
  clean = clean.replace(/data\s*:\s*text\/html/gi, "");
  return clean.trim().substring(0, maxLength);
}

// Validate hex color
export function sanitizeColor(color: unknown): string {
  if (typeof color !== "string" || !color) return "#666666";
  const trimmed = color.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed;
  return "#666666";
}

// Validate CSS size value (e.g. "3.2rem", "100px", "50%")
export function sanitizeCssSize(value: unknown, fallback: string = "3.2rem"): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  if (/^\d+(\.\d+)?(rem|px|em|%)$/.test(trimmed)) return trimmed;
  return fallback;
}

// Parse and validate ID parameter
export function parseId(idStr: string): number | null {
  const id = parseInt(idStr, 10);
  if (!Number.isSafeInteger(id) || id <= 0 || id > 2147483647 || idStr !== String(id)) return null;
  return id;
}
