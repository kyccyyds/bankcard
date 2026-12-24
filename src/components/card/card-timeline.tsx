"use client";

import { useCardStore } from "@/store/card-store";
import { useI18n } from "@/lib/i18n";
import { CardItem } from "./card-item";
import { Clock, AlertCircle } from "lucide-react";

export function CardTimeline() {
  const { filteredCards } = useCardStore();
  const { t } = useI18n();

  if (filteredCards.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <AlertCircle className="mb-4 h-12 w-12 text-muted-foreground" />
        <p className="text-lg font-medium">{t("catalog.empty")}</p>
        <p className="text-sm text-muted-foreground">{t("catalog.empty.desc")}</p>
      </div>
    );
  }

  // Group cards by date (YYYY-MM)
  const groups = new Map<string, typeof filteredCards>();
  const noDate: typeof filteredCards = [];

  for (const card of filteredCards) {
    if (card.date) {
      const key = card.date.slice(0, 7);
      const existing = groups.get(key) || [];
      existing.push(card);
      groups.set(key, existing);
    } else {
      noDate.push(card);
    }
  }

  // Sort groups by date descending
  const sorted = [...groups.entries()].sort((a, b) => b[0].localeCompare(a[0]));

  return (
    <div className="space-y-8">
      {sorted.map(([date, cards]) => (
        <div key={date} className="relative pl-8">
          <div className="absolute left-3 top-0 bottom-0 w-px bg-border" />
          <div className="absolute left-1.5 top-1.5 h-3 w-3 rounded-full border-2 border-primary bg-background" />
          <div className="mb-3 flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-semibold text-foreground">{date}</span>
            <span className="text-xs text-muted-foreground">
              {cards.length} {t("timeline.cards")}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {cards.map((card) => <CardItem key={card.id} card={card} />)}
          </div>
        </div>
      ))}

      {noDate.length > 0 && (
        <div className="relative pl-8">
          <div className="absolute left-3 top-0 bottom-0 w-px bg-border" />
          <div className="absolute left-1.5 top-1.5 h-3 w-3 rounded-full border-2 border-muted-foreground bg-background" />
          <div className="mb-3 flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-semibold text-muted-foreground">
              {t("timeline.no.date")}
            </span>
            <span className="text-xs text-muted-foreground">
              {noDate.length} {t("timeline.cards")}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {noDate.map((card) => <CardItem key={card.id} card={card} />)}
          </div>
        </div>
      )}
    </div>
  );
}
