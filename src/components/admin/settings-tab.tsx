/* eslint-disable @next/next/no-img-element */
import { useRef, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Lock, Globe, Upload } from "lucide-react";

interface SettingsTabProps {
  // Password
  onChangePassword: (currentPw: string, newPw: string) => Promise<void>;
  // Session
  sessionDuration: number;
  onSessionDurationChange: (duration: number) => void;
  onSaveSessionDuration: () => void;
  // Site settings
  siteTitle: string;
  siteTitleEn: string;
  siteDesc: string;
  siteDescEn: string;
  siteFooter: string;
  siteFooterEn: string;
  siteLogo: string;
  enableTimeline: boolean;
  allowedOrigins: string | null;
  uploading: boolean;
  submitting: boolean;
  onSiteLogoUpload: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
  onSiteSettingsChange: (field: string, value: string | boolean) => void;
  onSaveSiteSettings: () => Promise<void>;
}

export function SettingsTab({
  onChangePassword,
  sessionDuration,
  onSessionDurationChange,
  onSaveSessionDuration,
  siteTitle,
  siteTitleEn,
  siteDesc,
  siteDescEn,
  siteFooter,
  siteFooterEn,
  siteLogo,
  enableTimeline,
  allowedOrigins,
  uploading,
  submitting,
  onSiteLogoUpload,
  onSiteSettingsChange,
  onSaveSiteSettings,
}: SettingsTabProps) {
  const { t } = useI18n();
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const siteLogoInputRef = useRef<HTMLInputElement>(null);

  const handleChangePassword = async () => {
    if (newPw.length < 8) {
      alert(t("admin.settings.password.short"));
      return;
    }
    if (newPw !== confirmPw) {
      alert(t("admin.settings.password.mismatch"));
      return;
    }
    await onChangePassword(currentPw, newPw);
    setCurrentPw("");
    setNewPw("");
    setConfirmPw("");
  };

  return (
    <div inert={submitting} className="grid gap-6 md:grid-cols-2">
      {/* Left: Security */}
      <div className="space-y-6">
        {/* Password */}
        <div className="rounded-lg border bg-card shadow-sm">
          <div className="border-b px-6 py-4 flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
              <Lock className="h-4.5 w-4.5 text-primary" />
            </div>
            <div>
              <h2 className="text-base font-semibold">{t("admin.settings.password")}</h2>
              <p className="text-xs text-muted-foreground">{t("admin.settings.password.desc")}</p>
            </div>
          </div>
          <div className="space-y-4 p-6">
            <div className="space-y-2">
              <Label htmlFor="current-pw">{t("admin.settings.password.current")}</Label>
              <Input id="current-pw" type="password" maxLength={128} value={currentPw}
                onChange={(e) => setCurrentPw(e.target.value)} placeholder="••••••••" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="new-pw">{t("admin.settings.password.new")}</Label>
                <Input id="new-pw" type="password" maxLength={128} value={newPw}
                  onChange={(e) => setNewPw(e.target.value)} placeholder="••••••••" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-pw">{t("admin.settings.password.confirm")}</Label>
                <Input id="confirm-pw" type="password" maxLength={128} value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)} placeholder="••••••••" />
              </div>
            </div>
            <Button disabled={uploading || submitting} onClick={handleChangePassword}>{t("admin.settings.password.submit")}</Button>
          </div>
        </div>

        {/* Session */}
        <div className="rounded-lg border bg-card shadow-sm">
          <div className="border-b px-6 py-4 flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/10">
              <svg className="h-4.5 w-4.5 text-amber-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
              </svg>
            </div>
            <div>
              <h2 className="text-base font-semibold">{t("admin.settings.session")}</h2>
              <p className="text-xs text-muted-foreground">{t("admin.settings.session.duration.hint")}</p>
            </div>
          </div>
          <div className="p-6">
            <div className="flex items-end gap-4">
              <div className="space-y-2 flex-1">
                <Label htmlFor="session-duration">{t("admin.settings.session.duration")}</Label>
                <Input id="session-duration" type="number" min={1} max={1440}
                  value={Number.isFinite(sessionDuration) ? sessionDuration : ""}
                  onChange={(e) => onSessionDurationChange(e.target.valueAsNumber)} />
              </div>
              <Button onClick={onSaveSessionDuration}>{t("admin.settings.session.saved")}</Button>
            </div>
          </div>
        </div>
      </div>

      {/* Right: Site */}
      <div className="rounded-lg border bg-card shadow-sm">
        <div className="border-b px-6 py-4 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/10">
            <Globe className="h-4.5 w-4.5 text-emerald-600" />
          </div>
          <div>
            <h2 className="text-base font-semibold">{t("admin.settings.site")}</h2>
            <p className="text-xs text-muted-foreground">{t("admin.settings.site.subtitle")}</p>
          </div>
        </div>
        <div className="space-y-5 p-6">
          <div className="space-y-2">
            <Label>{t("admin.settings.site.logo")}</Label>
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-lg border-2 border-dashed bg-muted overflow-hidden">
                {siteLogo ? (
                  <img src={siteLogo} alt="Site Logo" className="h-full w-full object-contain" />
                ) : (
                  <svg className="h-6 w-6 text-muted-foreground" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>
                  </svg>
                )}
              </div>
              <div className="flex-1 space-y-2">
                <Input disabled={uploading} value={siteLogo} onChange={(e) => onSiteSettingsChange("siteLogo", e.target.value)}
                  placeholder="/img/logo/site-logo.png" />
                <input ref={siteLogoInputRef} type="file" accept="image/*" onChange={onSiteLogoUpload} className="hidden" />
                <Button variant="outline" size="sm" onClick={() => siteLogoInputRef.current?.click()}
                  disabled={uploading} className="gap-2">
                  <Upload className="h-3.5 w-3.5" />
                  {uploading ? t("admin.banks.logo.uploading") : t("admin.settings.site.logo.upload")}
                </Button>
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="site-title">{t("admin.settings.site.title")}</Label>
            <Input id="site-title" value={siteTitle} onChange={(e) => onSiteSettingsChange("siteTitle", e.target.value)}
              placeholder={t("admin.settings.site.title.placeholder")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="site-title-en">{t("admin.settings.site.title.en")}</Label>
            <Input id="site-title-en" value={siteTitleEn} onChange={(e) => onSiteSettingsChange("siteTitleEn", e.target.value)}
              placeholder="My Card Collection" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="site-desc">{t("admin.settings.site.desc")}</Label>
            <Input id="site-desc" value={siteDesc} onChange={(e) => onSiteSettingsChange("siteDesc", e.target.value)}
              placeholder={t("admin.settings.site.desc.placeholder")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="site-desc-en">{t("admin.settings.site.desc.en")}</Label>
            <Input id="site-desc-en" value={siteDescEn} onChange={(e) => onSiteSettingsChange("siteDescEn", e.target.value)}
              placeholder="Personal bank card collection, filterable by bank, card type, and payment network." />
          </div>
          <div className="space-y-2">
            <Label htmlFor="site-footer">{t("admin.settings.site.footer")}</Label>
            <Input id="site-footer" value={siteFooter} onChange={(e) => onSiteSettingsChange("siteFooter", e.target.value)}
              placeholder={t("admin.settings.site.footer.placeholder")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="site-footer-en">{t("admin.settings.site.footer.en")}</Label>
            <Input id="site-footer-en" value={siteFooterEn} onChange={(e) => onSiteSettingsChange("siteFooterEn", e.target.value)}
              placeholder="Personal bank card collection display and management system" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="allowed-origins">{t("admin.settings.origins")}</Label>
            <Input id="allowed-origins" disabled={allowedOrigins === null} value={allowedOrigins ?? ""} onChange={(e) => onSiteSettingsChange("allowedOrigins", e.target.value)}
              placeholder="https://example.com, https://www.example.com" />
            <p className="text-xs text-muted-foreground">{t("admin.settings.origins.desc")}</p>
          </div>
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <p className="text-sm font-medium">{t("admin.settings.timeline")}</p>
              <p className="text-xs text-muted-foreground">{t("admin.settings.timeline.desc")}</p>
            </div>
            <Button variant={enableTimeline ? "default" : "outline"} size="sm"
              onClick={() => onSiteSettingsChange("enableTimeline", !enableTimeline)}>
              {enableTimeline ? t("admin.settings.timeline.on") : t("admin.settings.timeline.off")}
            </Button>
          </div>
          <div className="pt-2">
            <Button disabled={uploading || submitting} onClick={onSaveSiteSettings} className="w-full">{t("admin.settings.site.save")}</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
