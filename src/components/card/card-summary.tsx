"use client";

import { useCardStore } from "@/store/card-store";
import { useI18n } from "@/lib/i18n";
import { CreditCard, Building2, Wallet, Banknote } from "lucide-react";

export function CardSummary() {
  const { cards } = useCardStore();
  const { t } = useI18n();

  const totalCards = cards.length;
  const banks = new Set(cards.map((c) => c.bankId));
  const creditCount = cards.filter((c) => c.type === "credit").length;
  const debitCount = cards.filter((c) => c.type === "debit").length;

  const stats = [
    { label: t("summary.cards"), value: totalCards, icon: CreditCard },
    { label: t("summary.banks"), value: banks.size, icon: Building2 },
    { label: t("summary.credit"), value: creditCount, icon: Wallet },
    { label: t("summary.debit"), value: debitCount, icon: Banknote },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="flex flex-col items-center justify-center rounded-lg border bg-card p-4 shadow-sm"
        >
          <stat.icon className="mb-2 h-5 w-5 text-muted-foreground" />
          <span className="text-2xl font-bold">{stat.value}</span>
          <span className="text-sm text-muted-foreground">{stat.label}</span>
        </div>
      ))}
    </div>
  );
}
