/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";
import type { Bank, Card } from "@/types/card";
import { useI18n } from "@/lib/i18n";
import { CardItem } from "./card-item";

export function BankSection({ bank, cards }: { bank: Bank; cards: Card[] }) {
  const { lang } = useI18n();
  const [failedLogo, setFailedLogo] = useState("");
  const name = (lang === "en" ? bank.name : bank.localName) || bank.shortName || bank.bankId;
  // The entire bank is one grid item. A large bank owns even its partial final row.
  const span = cards.length >= 3 ? "col-span-full" : cards.length === 2 ? "sm:col-span-2" : "col-span-1";

  return (
    <section
      aria-label={name}
      className={`grid min-w-0 grid-cols-subgrid grid-rows-[auto_1fr] gap-y-4 ${span}`}
    >
      <h2 className="col-span-full flex h-14 min-w-0 items-center">
        {bank.logo && bank.logo !== failedLogo ? (
          <img
            src={bank.logo}
            alt={name}
            className="max-h-full w-auto max-w-full object-contain object-left"
            style={{ height: bank.logoHeight || "100%" }}
            onError={() => setFailedLogo(bank.logo)}
          />
        ) : (
          <>
            <span
              aria-hidden="true"
              className="mr-3 flex size-10 shrink-0 items-center justify-center rounded-full font-bold text-white"
              style={{ backgroundColor: bank.color }}
            >
              {bank.bankId.charAt(0).toUpperCase()}
            </span>
            <span className="truncate font-semibold" title={name}>{name}</span>
          </>
        )}
      </h2>
      {cards.map((card) => <CardItem key={card.id} card={card} />)}
    </section>
  );
}
