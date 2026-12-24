/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";
import { useCardStore } from "@/store/card-store";
import { useI18n } from "@/lib/i18n";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RotateCw } from "lucide-react";
import { PortraitImage } from "./portrait-image";

export function CardLightbox() {
  const { selectedCard, isLightboxOpen, closeLightbox, getBankById } =
    useCardStore();
  const { lang, t } = useI18n();
  const [showBack, setShowBack] = useState(false);

  if (!selectedCard) return null;

  const bank = getBankById(selectedCard.bankId);
  const networks = selectedCard.network.split(" ");

  const formatDate = (dateStr: string) => dateStr.slice(5, 7) + "/" + dateStr.slice(2, 4);

  const handleClose = () => {
    closeLightbox();
    setShowBack(false);
  };

  const currentImage = showBack && selectedCard.imageUrlBack
    ? selectedCard.imageUrlBack
    : selectedCard.imageUrl;

  const dateOnBack = selectedCard.showDateOnBack ?? false;
  const binOnBack = selectedCard.showBinOnBack ?? false;
  const noteOnBack = selectedCard.showNoteOnBack ?? false;

  return (
    <Dialog
      open={isLightboxOpen}
      onOpenChange={(open) => !open && handleClose()}
    >
      <DialogContent className="lightbox-panel" showCloseButton={false}>
        <button
          onClick={handleClose}
          className="lightbox-close"
          aria-label={t("lightbox.close")}
        >
          &times;
        </button>

        <div className="lightbox-image-wrap">
          {selectedCard.cardLayout === "portrait" || selectedCard.cardLayout === "portrait90" ? (
            <PortraitImage src={currentImage} layout={selectedCard.cardLayout} alt={selectedCard.alt || selectedCard.name} />
          ) : (
            <img src={currentImage} alt={selectedCard.alt || selectedCard.name} />
          )}
        </div>

        <div className="lightbox-details">
          <div className="lightbox-bank">
            {bank?.logo && (
              <img
                src={bank.logo}
                alt={bank.name}
                className="inline-block h-5 w-auto align-middle mr-2"
              />
            )}
            <span style={{ color: bank?.color }}>
              {lang === "en" ? bank?.name : bank?.localName}
            </span>
            {bank?.name && lang !== "en" && (
              <span className="text-muted-foreground"> · {bank.name}</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <h2 className="lightbox-title">{lang === "en" && selectedCard.nameEn ? selectedCard.nameEn : selectedCard.name}</h2>
            <span className="lightbox-pill">
              {showBack ? t("lightbox.back") : t("lightbox.front")}
            </span>
          </div>

          <dl className="lightbox-fields">
            {showBack ? (
              <>
                {selectedCard.code && (
                  <div className="lightbox-field">
                    <dt>{t("lightbox.code")}</dt>
                    <dd className="font-mono">{selectedCard.code}</dd>
                  </div>
                )}
                {binOnBack && selectedCard.bin && (
                  <div className="lightbox-field">
                    <dt>{t("lightbox.bin")}</dt>
                    <dd className="font-mono">{selectedCard.bin}</dd>
                  </div>
                )}
                {dateOnBack && selectedCard.date && (
                  <div className="lightbox-field">
                    <dt>{t("lightbox.date")}</dt>
                    <dd>{formatDate(selectedCard.date)}</dd>
                  </div>
                )}
                {noteOnBack && selectedCard.note && (
                  <div className="lightbox-field">
                    <dt>{t("lightbox.note")}</dt>
                    <dd>{selectedCard.note}</dd>
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="lightbox-field">
                  <dt>{t("lightbox.type")}</dt>
                  <dd>
                    <Badge
                      variant="secondary"
                      className={
                        selectedCard.type === "credit"
                          ? "bg-purple-100 text-purple-700"
                          : "bg-green-100 text-green-700"
                      }
                    >
                      {selectedCard.type === "credit" ? t("filter.credit") : t("filter.debit")}
                    </Badge>
                  </dd>
                </div>
                <div className="lightbox-field">
                  <dt>{t("lightbox.network")}</dt>
                  <dd className="flex flex-wrap gap-1">
                    {networks.map((network) => (
                      <Badge key={network} variant="secondary">
                        {t(`network.${network}`) || network}
                      </Badge>
                    ))}
                  </dd>
                </div>
                <div className="lightbox-field">
                  <dt>{t("lightbox.status")}</dt>
                  <dd>
                    <Badge
                      variant="secondary"
                      className={
                        selectedCard.status === "active"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-gray-100 text-gray-700"
                      }
                    >
                      {selectedCard.status === "active" ? t("lightbox.active") : t("lightbox.inactive")}
                    </Badge>
                  </dd>
                </div>
                {!binOnBack && selectedCard.bin && (
                  <div className="lightbox-field">
                    <dt>{t("lightbox.bin")}</dt>
                    <dd className="font-mono">{selectedCard.bin}</dd>
                  </div>
                )}
                {!dateOnBack && selectedCard.date && (
                  <div className="lightbox-field">
                    <dt>{t("lightbox.date")}</dt>
                    <dd>{formatDate(selectedCard.date)}</dd>
                  </div>
                )}
                {!noteOnBack && selectedCard.note && (
                  <div className="lightbox-field">
                    <dt>{t("lightbox.note")}</dt>
                    <dd>{selectedCard.note}</dd>
                  </div>
                )}
              </>
            )}
          </dl>

          {selectedCard.imageUrlBack && (
            <Button
              variant="secondary"
              size="sm"
              className="self-end gap-2 bg-white/60 backdrop-blur-sm hover:bg-white/80 shadow-sm mt-auto"
              onClick={() => setShowBack(!showBack)}
            >
              <RotateCw className="h-4 w-4" />
              {showBack ? t("lightbox.front") : t("lightbox.back")}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
