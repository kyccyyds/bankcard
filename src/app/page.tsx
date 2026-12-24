/* eslint-disable @next/next/no-img-element */
"use client";

import { usePreference } from "@/lib/preferences";
import Link from "next/link";
import { CardPageClient } from "@/components/card/card-page-client";
import { Button, buttonVariants } from "@/components/ui/button";
import { Settings, Globe } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export default function Home() {
  const { lang, setLang, t } = useI18n();
  const siteTitle = usePreference("site_title");
  const siteTitleEn = usePreference("site_title_en");
  const siteDesc = usePreference("site_desc");
  const siteDescEn = usePreference("site_desc_en");
  const siteFooter = usePreference("site_footer");
  const siteFooterEn = usePreference("site_footer_en");
  const siteLogo = usePreference("site_logo");

  const title = lang === "en"
    ? (siteTitleEn || siteTitle || t("site.title"))
    : (siteTitle || t("site.title"));
  const desc = lang === "en"
    ? (siteDescEn || siteDesc || t("site.desc"))
    : (siteDesc || t("site.desc"));
  const footer = lang === "en"
    ? (siteFooterEn || siteFooter || t("site.desc"))
    : (siteFooter || t("site.desc"));

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto flex flex-wrap items-center justify-between gap-4 px-4 py-6">
          <div className="flex min-w-0 items-center gap-3 wrap-anywhere">
            {siteLogo && (
              <img src={siteLogo} alt={title} className="h-10 w-10 object-contain" />
            )}
            <div>
              <h1 className="text-3xl font-bold">{title}</h1>
              <p className="mt-2 text-muted-foreground">{desc}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="gap-2"
              onClick={() => setLang(lang === "zh" ? "en" : "zh")}
            >
              <Globe className="h-4 w-4" />
              {lang === "zh" ? "EN" : "中"}
            </Button>
            <Link href="/admin" className={buttonVariants({ variant: "outline", size: "sm", className: "gap-2" })}>
              <Settings className="h-4 w-4" />
              {t("admin")}
            </Link>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <CardPageClient />
      </main>

      <footer className="border-t bg-card">
        <div className="container mx-auto flex flex-wrap items-center justify-between gap-2 px-4 py-4 text-sm wrap-anywhere text-muted-foreground">
          <span>&copy; {new Date().getFullYear()} {title}</span>
          {/^https?:\/\/\S+$/i.test(footer) ? <a href={footer} target="_blank" rel="noopener noreferrer" className="break-all hover:underline">{footer}</a> : <span>{footer}</span>}
        </div>
      </footer>
    </div>
  );
}
