"use client";

import { useCardStore } from "@/store/card-store";
import { useI18n } from "@/lib/i18n";
import { BankSection } from "./bank-section";
import { AlertCircle } from "lucide-react";

export function CardCatalog() {
  const { filteredCards, banks } = useCardStore();
  const { t } = useI18n();

  if (filteredCards.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <AlertCircle className="mb-4 h-12 w-12 text-muted-foreground" />
        <p className="text-lg font-medium">{t("catalog.empty")}</p>
        <p className="text-sm text-muted-foreground">
          {t("catalog.empty.desc")}
        </p>
      </div>
    );
  }

  const bankGroups = new Map<string, typeof filteredCards>();
  for (const card of filteredCards) {
    const existing = bankGroups.get(card.bankId) || [];
    existing.push(card);
    bankGroups.set(card.bankId, existing);
  }

  return (
    <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
      {banks.map((bank) => {
        const cards = bankGroups.get(bank.bankId);
        if (!cards || cards.length === 0) return null;
        return (
          <BankSection key={bank.bankId} bank={bank} cards={cards} />
        );
      })}
    </div>
  );
}
