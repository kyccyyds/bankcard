import { useRef } from "react";
import type { Bank, CardLayout } from "@/types/card";
import { PortraitImage } from "@/components/card/portrait-image";
import { sanitizeUrl } from "@/lib/validation";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Upload } from "lucide-react";

export interface CardFormState {
  name: string;
  nameEn: string;
  bankId: string;
  type: string;
  network: string;
  status: string;
  date: string;
  bin: string;
  code: string;
  note: string;
  imageUrl: string;
  imageUrlBack: string;
  cardLayout: CardLayout;
  alt: string;
  showDateOnBack: boolean;
  showBinOnBack: boolean;
  showNoteOnBack: boolean;
}

interface CardFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: boolean;
  form: CardFormState;
  banks: Bank[];
  uploading: boolean;
  submitting: boolean;
  onInputChange: (field: string, value: string) => void;
  onCheckboxChange: (field: string, value: boolean) => void;
  onSubmit: () => void;
  onImageUpload: (e: React.ChangeEvent<HTMLInputElement>, side: "front" | "back") => Promise<void>;
}

export function CardFormDialog({
  open,
  onOpenChange,
  editing,
  form,
  banks,
  uploading,
  submitting,
  onInputChange,
  onCheckboxChange,
  onSubmit,
  onImageUpload,
}: CardFormDialogProps) {
  const { t } = useI18n();
  const cardFrontInputRef = useRef<HTMLInputElement>(null);
  const cardBackInputRef = useRef<HTMLInputElement>(null);
  const portrait = form.cardLayout !== "landscape";
  const preview = sanitizeUrl(form.imageUrl);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={!submitting} className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{editing ? t("admin.cards.edit") : t("admin.cards.create")}</DialogTitle>
        </DialogHeader>
        <div inert={submitting} className="grid min-w-0 gap-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="card-name">{t("admin.cards.name")}</Label>
              <Input id="card-name" value={form.name}
                onChange={(e) => onInputChange("name", e.target.value)}
                placeholder="e.g. 太平洋卡" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="card-name-en">{t("admin.cards.nameEn")}</Label>
              <Input id="card-name-en" value={form.nameEn}
                onChange={(e) => onInputChange("nameEn", e.target.value)}
                placeholder="e.g. Pacific Card" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="card-bank">{t("admin.cards.bank")}</Label>
              <Select value={form.bankId} onValueChange={(v) => v && onInputChange("bankId", v)}>
                <SelectTrigger><SelectValue placeholder={t("admin.cards.bank.placeholder")} /></SelectTrigger>
                <SelectContent>
                  {banks.map((b) => <SelectItem key={b.bankId} value={b.bankId}>{b.shortName} ({b.localName})</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>{t("admin.cards.type")}</Label>
              <Select value={form.type} onValueChange={(v) => v && onInputChange("type", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="debit">{t("filter.debit")}</SelectItem>
                  <SelectItem value="credit">{t("filter.credit")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t("admin.cards.network")}</Label>
              <Input value={form.network}
                onChange={(e) => onInputChange("network", e.target.value)}
                placeholder="e.g. unionpay mastercard" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>{t("admin.cards.date")}</Label>
              <Input type="month" value={form.date.slice(0, 7)}
                onChange={(e) => onInputChange("date", e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>{t("admin.cards.status")}</Label>
              <Select value={form.status} onValueChange={(v) => v && onInputChange("status", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">{t("admin.cards.active")}</SelectItem>
                  <SelectItem value="inactive">{t("admin.cards.inactive")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>{t("admin.cards.bin")}</Label>
              <Input value={form.bin} onChange={(e) => onInputChange("bin", e.target.value)}
                placeholder={t("admin.cards.bin.placeholder")} />
            </div>
            <div className="space-y-2">
              <Label>{t("admin.cards.code")}</Label>
              <Input value={form.code} onChange={(e) => onInputChange("code", e.target.value)}
                placeholder={t("admin.cards.code.placeholder")} />
            </div>
            <div className="space-y-2">
              <Label>{t("admin.cards.note")}</Label>
              <Input value={form.note} onChange={(e) => onInputChange("note", e.target.value)}
                placeholder={t("admin.cards.note.placeholder")} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>{t("admin.cards.image.front")}</Label>
              <div className="flex gap-2">
                <Input disabled={uploading} value={form.imageUrl}
                  onChange={(e) => onInputChange("imageUrl", e.target.value)}
                  placeholder="https://example.com/card-front.webp" className="flex-1" />
                <input ref={cardFrontInputRef} type="file" accept="image/*" onChange={(e) => onImageUpload(e, "front")} className="hidden" />
                <Button variant="outline" size="sm" onClick={() => cardFrontInputRef.current?.click()} disabled={uploading} className="gap-1.5 shrink-0">
                  <Upload className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label>{t("admin.cards.image.back")}</Label>
              <div className="flex gap-2">
                <Input disabled={uploading} value={form.imageUrlBack}
                  onChange={(e) => onInputChange("imageUrlBack", e.target.value)}
                  placeholder="https://example.com/card-back.webp" className="flex-1" />
                <input ref={cardBackInputRef} type="file" accept="image/*" onChange={(e) => onImageUpload(e, "back")} className="hidden" />
                <Button variant="outline" size="sm" onClick={() => cardBackInputRef.current?.click()} disabled={uploading} className="gap-1.5 shrink-0">
                  <Upload className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-lg border p-3">
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">{t("admin.cards.layout")}</legend>
              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-1.5 text-sm">
                  <input type="radio" name="orientation" checked={!portrait}
                    onChange={() => onInputChange("cardLayout", "landscape")} />
                  {t("admin.cards.landscape")}
                </label>
                <label className="flex items-center gap-1.5 text-sm">
                  <input type="radio" name="orientation" checked={portrait}
                    onChange={() => onInputChange("cardLayout", "portrait")} />
                  {t("admin.cards.portrait")}
                </label>
              </div>
            </fieldset>
            {portrait && (
              <>
                <fieldset className="space-y-2">
                  <legend className="text-sm font-medium">{t("admin.cards.angle")}</legend>
                  <div className="flex flex-wrap gap-3">
                    <label className="flex items-center gap-1.5 text-sm">
                      <input type="radio" name="rotation" checked={form.cardLayout === "portrait"}
                        onChange={() => onInputChange("cardLayout", "portrait")} />
                      {t("admin.cards.noRotation")}
                    </label>
                    <label className="flex items-center gap-1.5 text-sm">
                      <input type="radio" name="rotation" checked={form.cardLayout === "portrait90"}
                        onChange={() => onInputChange("cardLayout", "portrait90")} />
                      {t("admin.cards.rotateLeft")}
                    </label>
                  </div>
                  <p className="text-xs text-muted-foreground">{t("admin.cards.rotationHelp")}</p>
                </fieldset>
                {preview.startsWith("/img/card/") && (
                  <div className="w-16 shrink-0 sm:ml-auto">
                    <PortraitImage layout={form.cardLayout} src={preview} alt={form.alt || form.name} />
                  </div>
                )}
              </>
            )}
          </div>
          <div className="space-y-2">
            <Label>{t("admin.cards.alt")}</Label>
            <Input value={form.alt} onChange={(e) => onInputChange("alt", e.target.value)}
              placeholder={t("admin.cards.alt.placeholder")} />
          </div>
          <div className="grid grid-cols-3 gap-4 rounded-lg border p-4">
            {[
              { id: "showDateOnBack", key: "show.date", checked: form.showDateOnBack },
              { id: "showBinOnBack", key: "show.bin", checked: form.showBinOnBack },
              { id: "showNoteOnBack", key: "show.note", checked: form.showNoteOnBack },
            ].map((item) => (
              <div key={item.id} className="flex items-center gap-3">
                <input type="checkbox" id={item.id} checked={item.checked}
                  onChange={(e) => onCheckboxChange(item.id, e.target.checked)}
                  className="h-4 w-4" />
                <div>
                  <Label htmlFor={item.id} className="cursor-pointer">{t(`admin.cards.${item.key}`)}</Label>
                  <p className="text-xs text-muted-foreground">{t("admin.cards.show.hint")}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button disabled={submitting} variant="outline" onClick={() => onOpenChange(false)}>{t("admin.cards.cancel")}</Button>
          <Button disabled={uploading || submitting} onClick={onSubmit}>{editing ? t("admin.cards.update") : t("admin.cards.create.btn")}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
