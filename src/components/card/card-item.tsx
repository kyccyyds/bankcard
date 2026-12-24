/* eslint-disable @next/next/no-img-element */
"use client";

import { Card, NETWORK_COLORS } from "@/types/card";
import { useCardStore } from "@/store/card-store";
import { useI18n } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { PortraitImage } from "./portrait-image";

interface CardItemProps {
  card: Card;
}

export function CardItem({ card }: CardItemProps) {
  const { openLightbox, getBankById } = useCardStore();
  const { lang, t } = useI18n();
  const bank = getBankById(card.bankId);
  const portrait = card.cardLayout === "portrait" || card.cardLayout === "portrait90";

  const networks = card.network.split(" ");
  const dateLabel = card.date.slice(5, 7) + "/" + card.date.slice(2, 4);

  return (
    <article
      className={cn("group min-w-0 cursor-pointer", portrait && "portrait-card")}
      onClick={() => openLightbox(card)}
    >
      <button
        className="flex h-full w-full text-left"
        aria-label={t("card.view").replace("{name}", card.name)}
      >
        <span className="flex w-full flex-col overflow-hidden rounded-xl border bg-card shadow-sm transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-xl">
          {portrait ? (
            <span className="portrait-slot">
              <PortraitImage src={card.imageUrl} layout={card.cardLayout} alt={card.alt || card.name} />
            </span>
          ) : (
            <div className="relative aspect-[16/10] overflow-hidden bg-muted">
              <img
                src={card.imageUrl}
                alt={card.alt || card.name}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                loading="lazy"
              />
              <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100">
                <div className="absolute inset-0 bg-gradient-to-br from-white/0 via-white/30 to-white/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 ease-in-out" />
              </div>
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/10 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
            </div>
          )}
          <div className="card-info flex min-w-0 flex-1 flex-col p-4">
            <h3 className="line-clamp-1 text-base font-semibold">{lang === "en" && card.nameEn ? card.nameEn : card.name}</h3>
            <p className="mt-1 text-sm wrap-anywhere text-muted-foreground">
              {lang === "en" ? (bank?.name || bank?.localName || card.bankId) : (bank?.localName || bank?.name || card.bankId)}
            </p>

            <div className="card-tags mt-2.5 flex flex-wrap gap-1.5">
              <Badge
                variant="secondary"
                className={cn(
                  "text-xs",
                  card.type === "credit"
                    ? "bg-purple-100 text-purple-700"
                    : "bg-green-100 text-green-700"
                )}
              >
                {card.type === "credit" ? t("filter.credit") : t("filter.debit")}
              </Badge>

              {networks.map((network) => (
                <Badge
                  key={network}
                  variant="secondary"
                  className={cn("text-xs text-white", NETWORK_COLORS[network] || "bg-gray-500")}
                >
                  {t(`network.${network}`) || network}
                </Badge>
              ))}

              {card.note && (
                <Badge variant="outline" className="max-w-full text-xs">
                  <span className="truncate" title={card.note}>{card.note}</span>
                </Badge>
              )}

              {card.status === "active" && (
                <Badge variant="secondary" className="bg-emerald-100 text-emerald-700 text-xs">
                  {t("card.active")}
                </Badge>
              )}
            </div>

            <p className="mt-auto pt-2.5 text-sm text-muted-foreground">
              <time dateTime={card.date}>{dateLabel}</time>
            </p>
          </div>
        </span>
      </button>
    </article>
  );
}
