import { readFileSync } from "fs";
import { join } from "path";
import { siteSettingsSchema } from "./schemas";

// The site owner provisions this file at runtime, including for the Next.js proxy.
export const SETTINGS_FILE = join(/* turbopackIgnore: true */ process.cwd(), "site-settings.json");

export interface SiteSettings {
  allowedOrigins: string[];
}

export function getSiteSettings(): SiteSettings {
  try {
    const data = JSON.parse(readFileSync(/* turbopackIgnore: true */ SETTINGS_FILE, "utf-8"));
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Invalid site settings");
    const { allowedOrigins = [] } = siteSettingsSchema.parse(data);
    return { ...data, allowedOrigins };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      const list = process.env.ALLOWED_ORIGINS?.split(",").map(s => s.trim()).filter(Boolean) ?? [];
      const { allowedOrigins = [] } = siteSettingsSchema.parse({ allowedOrigins: list });
      return { allowedOrigins };
    }
    throw error;
  }
}
