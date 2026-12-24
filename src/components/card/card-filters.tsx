"use client";

import { useCardStore } from "@/store/card-store";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { RotateCcw } from "lucide-react";

export function CardFilters() {
  const {
    filterBank,
    setFilterBank,
    filterType,
    setFilterType,
    filterNetwork,
    setFilterNetwork,
    resetFilters,
    searchQuery,
    sortMode,
    filteredCards,
    cards,
    banks,
  } = useCardStore();
  const { t } = useI18n();

  const TYPES = [
    { value: "all", label: t("filter.all") },
    { value: "debit", label: t("filter.debit") },
    { value: "credit", label: t("filter.credit") },
  ];

  const NETWORKS = [
    { value: "all", label: t("filter.all") },
    { value: "unionpay", label: t("network.unionpay") },
    { value: "mastercard", label: t("network.mastercard") },
    { value: "visa", label: t("network.visa") },
    { value: "amex", label: t("network.amex") },
  ];

  const hasActiveFilters =
    filterBank !== null || filterType !== "all" || filterNetwork !== "all" ||
    !!searchQuery.trim() || sortMode !== "default";

  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-muted-foreground">
          {t("filter.bank")}
        </legend>
        <div className="flex flex-wrap gap-2">
          <Button
            variant={filterBank === null ? "default" : "outline"}
            size="sm"
            onClick={() => setFilterBank(null)}
          >
            {t("filter.all")}
          </Button>
          {banks.map((bank) => (
            <Button
              key={bank.bankId}
              variant={filterBank === bank.bankId ? "default" : "outline"}
              size="sm"
              onClick={() => setFilterBank(bank.bankId)}
            >
              {bank.shortName}
            </Button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-medium text-muted-foreground">
          {t("filter.type")}
        </legend>
        <div className="flex flex-wrap gap-2">
          {TYPES.map((type) => (
            <Button
              key={type.value}
              variant={filterType === type.value ? "default" : "outline"}
              size="sm"
              onClick={() => setFilterType(type.value)}
            >
              {type.label}
            </Button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-medium text-muted-foreground">
          {t("filter.network")}
        </legend>
        <div className="flex flex-wrap gap-2">
          {NETWORKS.map((network) => (
            <Button
              key={network.value}
              variant={filterNetwork === network.value ? "default" : "outline"}
              size="sm"
              onClick={() => setFilterNetwork(network.value)}
            >
              {network.label}
            </Button>
          ))}
        </div>
      </fieldset>

      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {t("filter.showing").replace("{filtered}", String(filteredCards.length)).replace("{total}", String(cards.length))}
        </p>
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={resetFilters}
            className="gap-1"
          >
            <RotateCcw className="h-3 w-3" />
            {t("filter.reset")}
          </Button>
        )}
      </div>
    </div>
  );
}
