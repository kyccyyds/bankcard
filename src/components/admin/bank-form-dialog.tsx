/* eslint-disable @next/next/no-img-element */
import { useRef } from "react";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Upload } from "lucide-react";

export interface BankFormState {
  bankId: string;
  shortName: string;
  name: string;
  localName: string;
  logo: string;
  logoHeight: string;
  color: string;
}

interface BankFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: boolean;
  form: BankFormState;
  uploading: boolean;
  submitting: boolean;
  onInputChange: (field: string, value: string) => void;
  onSubmit: () => void;
  onLogoUpload: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
  onOpenAdd: () => void;
}

export function BankFormDialog({
  open,
  onOpenChange,
  editing,
  form,
  uploading,
  submitting,
  onInputChange,
  onSubmit,
  onLogoUpload,
  onOpenAdd,
}: BankFormDialogProps) {
  const { t } = useI18n();
  const logoInputRef = useRef<HTMLInputElement>(null);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger
        className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90"
        onClick={onOpenAdd}>
        <Plus className="h-4 w-4" />{t("admin.banks.add")}
      </DialogTrigger>
      <DialogContent showCloseButton={!submitting} className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{editing ? t("admin.banks.edit") : t("admin.banks.create")}</DialogTitle>
        </DialogHeader>
        <div inert={submitting} className="grid min-w-0 gap-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>{t("admin.banks.id")}</Label>
              <Input value={form.bankId} onChange={(e) => onInputChange("bankId", e.target.value)}
                placeholder={t("admin.banks.id.placeholder")} disabled={editing} />
              <p className="text-xs text-muted-foreground">{t("admin.banks.id.hint")}</p>
            </div>
            <div className="space-y-2">
              <Label>{t("admin.banks.shortName")}</Label>
              <Input value={form.shortName} onChange={(e) => onInputChange("shortName", e.target.value)}
                placeholder="e.g. BOCOM" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>{t("admin.banks.name.en")}</Label>
              <Input value={form.name} onChange={(e) => onInputChange("name", e.target.value)}
                placeholder="e.g. Bank of Communications" />
            </div>
            <div className="space-y-2">
              <Label>{t("admin.banks.name.zh")}</Label>
              <Input value={form.localName} onChange={(e) => onInputChange("localName", e.target.value)}
                placeholder="e.g. 交通银行" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>{t("admin.banks.color")}</Label>
              <div className="flex gap-2">
                <Input type="color" value={form.color}
                  onChange={(e) => onInputChange("color", e.target.value)} className="w-16 h-10 p-1" />
                <Input value={form.color} onChange={(e) => onInputChange("color", e.target.value)}
                  placeholder="#000000" className="flex-1" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>{t("admin.banks.logo.height")}</Label>
              <Input value={form.logoHeight} onChange={(e) => onInputChange("logoHeight", e.target.value)}
                placeholder="e.g. 3.2rem" />
            </div>
          </div>
          <div className="space-y-2">
            <Label>{t("admin.banks.logo")}</Label>
            <div className="flex items-center gap-4">
              {form.logo && (
                <div className="relative h-16 w-32 overflow-hidden rounded border bg-muted">
                  <img src={form.logo} alt={t("admin.banks.logo.alt")} className="h-full w-full object-contain" />
                </div>
              )}
              <div className="flex-1">
                <Input disabled={uploading} value={form.logo} onChange={(e) => onInputChange("logo", e.target.value)}
                  placeholder={t("admin.banks.logo.placeholder")} />
                <div className="mt-2">
                  <input ref={logoInputRef} type="file" accept="image/*" onChange={onLogoUpload} className="hidden" />
                  <Button variant="outline" size="sm" onClick={() => logoInputRef.current?.click()}
                    disabled={uploading} className="gap-2">
                    <Upload className="h-4 w-4" />
                    {uploading ? t("admin.banks.logo.uploading") : t("admin.banks.logo.upload")}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button disabled={submitting} variant="outline" onClick={() => onOpenChange(false)}>{t("admin.banks.cancel")}</Button>
          <Button disabled={uploading || submitting} onClick={onSubmit}>{editing ? t("admin.banks.update") : t("admin.banks.create.btn")}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
