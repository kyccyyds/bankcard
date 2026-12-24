"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { usePreference } from "@/lib/preferences";
import { useCardStore } from "@/store/card-store";
import { loadCatalog } from "@/lib/catalog";
import { CardSummary } from "./card-summary";
import { CardFilters } from "./card-filters";
import { CardCatalog } from "./card-catalog";
import { CardLightbox } from "./card-lightbox";
import { CardToolbar } from "./card-toolbar";
import { CardTimeline } from "./card-timeline";
import { Skeleton } from "@/components/ui/skeleton";

export function CardPageClient() {
  const { setCatalog, setIsLoading, isLoading, viewMode } = useCardStore();
  const enableTimeline = usePreference("enable_timeline_view") === "true";
  const { t } = useI18n();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let disposed = false;
    const timeout = setTimeout(() => controller.abort(), 20_000);
    async function fetchData() {
      try {
        const { cards, banks } = await loadCatalog(controller.signal);
        if (disposed) return;
        setCatalog(cards, banks);
      } catch {
        if (!disposed) setFailed(true);
      } finally {
        clearTimeout(timeout);
        if (!disposed) setIsLoading(false);
      }
    }

    fetchData();
    return () => {
      disposed = true;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [setCatalog, setIsLoading, attempt]);

  if (failed) {
    return (
      <div role="alert" className="space-y-4 py-12 text-center">
        <p>{t("catalog.failed")}</p>
        <Button variant="outline" onClick={() => {
          setFailed(false);
          setIsLoading(true);
          setAttempt(n => n + 1);
        }}>{t("catalog.retry")}</Button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-lg" />
          ))}
        </div>
        <Skeleton className="h-10 w-full" />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <Skeleton key={i} className="h-48 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <CardSummary />
      <hr />
      <CardFilters />
      <hr />
      {enableTimeline && <CardToolbar />}
      {enableTimeline && viewMode === "timeline" ? (
        <CardTimeline />
      ) : (
        <CardCatalog />
      )}
      <CardLightbox />
    </div>
  );
}
