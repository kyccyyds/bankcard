/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import Link from "next/link";
import { checkSession, mutationResult, postAuth, retrySeconds, sessionDuration as validDuration } from "@/lib/admin-session";
import { versionHeaders } from "@/lib/record-version";
import { loadCatalog } from "@/lib/catalog";
import { readPreference } from "@/lib/preferences";
import { Card, Bank } from "@/types/card";
import { useI18n } from "@/lib/i18n";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LoginForm } from "@/components/admin/login-form";
import { SettingsTab } from "@/components/admin/settings-tab";
import { CardFormDialog, type CardFormState } from "@/components/admin/card-form-dialog";
import { BankFormDialog, type BankFormState } from "@/components/admin/bank-form-dialog";
import {
  Pencil, Trash2, Plus, Building2, Globe, Settings,
} from "lucide-react";

// Drop indicator styles
const dropIndicatorCSS = `
.bank-drop-target {
  border-color: hsl(var(--primary)) !important;
  box-shadow: 0 0 0 2px hsl(var(--primary) / 0.15), 0 4px 12px hsl(var(--primary) / 0.1);
  transform: scale(1.005);
}
.dragging-source {
  opacity: 0.35;
  transform: scale(0.98);
  box-shadow: none !important;
}
`;

const DURATION_KEY = "admin_session_duration";

export default function AdminPage() {
  const { t } = useI18n();
  const [status, setStatus] = useState<"checking" | "retry" | "signedOut" | "signedIn">("checking");
  const isAuthenticated = status === "signedIn";
  const signedOut = status === "signedOut";
  const sessionVersion = useRef(0);
  const verifyingLogin = useRef(false);
  const channel = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    if (!isAuthenticated || typeof BroadcastChannel === "undefined") return;
    const messages = new BroadcastChannel("bankcard-admin");
    channel.current = messages;
    messages.onmessage = (event) => {
      if (event.data !== "signed-out") return;
      sessionVersion.current++;
      setStatus("checking");
    };
    return () => {
      channel.current = null;
      messages.close();
    };
  }, [isAuthenticated]);

  const signOut = (message?: string, notifyOthers = false) => {
    sessionVersion.current++;
    verifyingLogin.current = false;
    setStatus("signedOut");
    if (notifyOthers) channel.current?.postMessage("signed-out");
    if (message) alert(message);
  };

  const expire = useEffectEvent(() => {
    signOut(isAuthenticated ? t("admin.login.expired") : verifyingLogin.current ? t("admin.login.cookie") : undefined);
  });

  useEffect(() => {
    if (signedOut) return;
    const version = sessionVersion.current;
    let disposed = false;
    let timer: ReturnType<typeof setTimeout>;
    let request: AbortController | undefined;
    const check = async () => {
      request = new AbortController();
      const timeout = setTimeout(() => request?.abort(), 15_000);
      const result = await checkSession(!isAuthenticated, request.signal);
      clearTimeout(timeout);
      if (disposed || version !== sessionVersion.current) return;
      if (result.state === "expired") {
        expire();
        return;
      }
      if (!isAuthenticated && result.state === "valid") {
        verifyingLogin.current = false;
        setStatus("signedIn");
        return;
      }
      if (!isAuthenticated) setStatus("retry");
      timer = setTimeout(check, result.delay * 1000);
    };
    timer = setTimeout(check, 0);
    return () => {
      disposed = true;
      request?.abort();
      clearTimeout(timer);
    };
  }, [isAuthenticated, signedOut]);

  const handleLogin = async (password: string) => {
    const duration = validDuration(readPreference(DURATION_KEY));
    const response = await postAuth({ action: "login", password, duration });
    if (response.ok) {
      if ((await response.json()).ok !== true) throw new Error("Unexpected login response");
      // Verify that the browser actually accepted the HttpOnly cookie.
      verifyingLogin.current = true;
      setStatus("checking");
    }
    return response;
  };

  if (status === "checking" || status === "retry") {
    return (
      <div role="status" className="flex min-h-screen items-center justify-center">
        {t(status === "checking" ? "admin.login.checking" : "admin.login.retry")}
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginForm onLogin={handleLogin} />;
  }

  return <AdminDashboard signOut={signOut} />;
}

// Unmount all drafts, dialogs and pending requests when this session ends.
function AdminDashboard({ signOut }: { signOut: (message?: string, notifyOthers?: boolean) => void }) {
  const { lang, setLang, t } = useI18n();
  const [activeTab, setActiveTab] = useState("collection");
  const [uploading, setUploading] = useState(false);

  // Session
  const [sessionDuration, setSessionDuration] = useState(60);

  const lifetime = useRef<AbortController | null>(null);
  const upload = useRef<AbortController | null>(null);
  const saving = useRef(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    lifetime.current = controller;
    return () => controller.abort();
  }, []);

  const submit = async (action: () => Promise<void>) => {
    if (saving.current || upload.current) return;
    saving.current = true;
    setSubmitting(true);
    try {
      await action();
    } finally {
      saving.current = false;
      setSubmitting(false);
    }
  };

  // Site settings
  const [siteTitle, setSiteTitle] = useState("");
  const [siteTitleEn, setSiteTitleEn] = useState("");
  const [siteDesc, setSiteDesc] = useState("");
  const [siteDescEn, setSiteDescEn] = useState("");
  const [siteFooter, setSiteFooter] = useState("");
  const [siteFooterEn, setSiteFooterEn] = useState("");
  const [siteLogo, setSiteLogo] = useState("");
  const [enableTimeline, setEnableTimeline] = useState(false);
  const [allowedOrigins, setAllowedOrigins] = useState<string | null>(null);
  const previousOrigins = useRef<string[] | null>(null);

  // Cards & Banks
  const [cards, setCards] = useState<Card[]>([]);
  const [banks, setBanks] = useState<Bank[]>([]);
  const [catalogStatus, setCatalogStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [attempt, setAttempt] = useState(0);

  // Card form
  const [cardDialogOpen, setCardDialogOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<Card | null>(null);
  const [cardForm, setCardForm] = useState<CardFormState>({
    name: "", nameEn: "", bankId: "", type: "debit", network: "unionpay", status: "active",
    date: "", bin: "", code: "", note: "", imageUrl: "", imageUrlBack: "", alt: "",
    cardLayout: "landscape",
    showDateOnBack: false, showBinOnBack: false, showNoteOnBack: false,
  });

  // Bank form
  const [bankDialogOpen, setBankDialogOpen] = useState(false);
  const [editingBank, setEditingBank] = useState<Bank | null>(null);
  const [bankForm, setBankForm] = useState<BankFormState>({
    bankId: "", shortName: "", name: "", localName: "", logo: "", logoHeight: "3.2rem", color: "#666666",
  });

  // Collapsible & drag state
  const [expandedBanks, setExpandedBanks] = useState<Set<string>>(new Set());
  const [dragType, setDragType] = useState<"bank" | "card" | null>(null);
  const [dragBankId, setDragBankId] = useState<string | null>(null);
  const [dragCardId, setDragCardId] = useState<number | null>(null);
  const [dropTargetBankId, setDropTargetBankId] = useState<string | null>(null);
  const [dropTargetCardId, setDropTargetCardId] = useState<number | null>(null);

  const reloadCatalog = () => {
    setCatalogStatus("loading");
    setAttempt(n => n + 1);
  };

  useEffect(() => {
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(20_000)]);
    loadCatalog(signal).then(({ cards, banks }) => {
      if (controller.signal.aborted) return;
      setCards(cards);
      setBanks(banks);
      setCatalogStatus("ready");
    }).catch(() => {
      if (!controller.signal.aborted) setCatalogStatus("failed");
    });
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => {
    if (banks.length > 0 && expandedBanks.size === 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setExpandedBanks(new Set(banks.map((b) => b.bankId)));
    }
  }, [banks]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleBank = (bankId: string) => {
    setExpandedBanks((prev) => {
      const next = new Set(prev);
      if (next.has(bankId)) next.delete(bankId);
      else next.add(bankId);
      return next;
    });
  };

  const cardsByBank = (bankId: string) =>
    cards.filter((c) => c.bankId === bankId).sort((a, b) => a.order - b.order);

  // Drag handlers
  const handleBankDragStart = (e: React.DragEvent, bankId: string) => {
    setDragType("bank");
    setDragBankId(bankId);
    e.dataTransfer.effectAllowed = "move";
    const el = e.currentTarget as HTMLElement;
    requestAnimationFrame(() => el.classList.add("dragging-source"));
  };

  const handleCardDragStart = (e: React.DragEvent, cardId: number, bankId: string) => {
    e.stopPropagation();
    setDragType("card");
    setDragCardId(cardId);
    setDragBankId(bankId);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  // Ignore stale replies after logout. Only an explicit 401 ends a session.
  const save = async (url: string, options: RequestInit, errorKey = "admin.login.unavailable") => {
    const session = lifetime.current;
    if (!session || session.signal.aborted) return null;
    const signals = [session.signal, AbortSignal.timeout(url === "/api/upload" ? 90_000 : 30_000)];
    if (options.signal) signals.push(options.signal);
    const signal = AbortSignal.any(signals);
    const res = await fetch(url, { ...options, signal, redirect: "error" }).catch(() => null);
    if (session.signal.aborted || options.signal?.aborted) return null;
    if (res && (res.ok || (url === "/api/site-settings" && res.status === 409))) {
      const data = await mutationResult(res, url, options.method);
      if (session.signal.aborted || options.signal?.aborted) return null;
      if (!data) {
        alert(t(errorKey));
        return null;
      }
      if (url === "/api/site-settings") {
        previousOrigins.current = data.allowedOrigins;
        setAllowedOrigins(data.allowedOrigins.join(", "));
        if (res.status === 409) {
          alert(t("admin.error.originsConflict"));
          return null;
        }
      }
      return data;
    }
    if (res?.status === 401) signOut(t("admin.login.expired"));
    else if ((res?.status === 409 || res?.status === 404) && /^\/api\/(cards|banks)\//.test(url)) {
      reloadCatalog();
      alert(t(options.method === "PUT" ? "admin.error.editConflict" : "admin.error.listConflict"));
    } else if (res?.status === 429) alert(t("admin.login.locked", { seconds: retrySeconds(res) }));
    else if (res?.status === 400 && url === "/api/site-settings") alert(t("admin.error.origins"));
    else {
      const data = await res?.json().catch(() => null);
      if (!session.signal.aborted && !options.signal?.aborted) alert(data?.error || t(errorKey));
    }
    return null;
  };

  const handleBankDrop = async (targetBankId: string) => {
    if (dragType !== "bank" || !dragBankId || dragBankId === targetBankId) return;
    const orderedIds = banks.map((b) => b.id);
    const fromIdx = banks.findIndex((b) => b.bankId === dragBankId);
    const toIdx = banks.findIndex((b) => b.bankId === targetBankId);
    if (fromIdx < 0 || toIdx < 0) return;
    const previousIds = [...orderedIds];
    orderedIds.splice(fromIdx, 1);
    orderedIds.splice(toIdx, 0, banks[fromIdx].id);
    const saved = await save("/api/banks/reorder", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ orderedIds, previousIds }),
    });
    if (saved) reloadCatalog();
    setDragType(null);
    setDragBankId(null);
  };

  const handleCardDrop = async (targetCardId: number, targetBankId: string) => {
    if (dragType !== "card" || !dragCardId || dragBankId !== targetBankId) return;
    const bankCards = cardsByBank(targetBankId);
    const previousIds = bankCards.map((c) => c.id);
    const orderedIds = [...previousIds];
    const fromIdx = orderedIds.indexOf(dragCardId);
    const toIdx = orderedIds.indexOf(targetCardId);
    if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return;
    orderedIds.splice(fromIdx, 1);
    orderedIds.splice(toIdx, 0, dragCardId);
    const saved = await save("/api/cards/reorder", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ orderedIds, previousIds, bankId: targetBankId }),
    });
    if (saved) reloadCatalog();
    setDragType(null);
    setDragCardId(null);
  };

  const handleDragEnd = (e: React.DragEvent) => {
    const el = e.currentTarget as HTMLElement;
    el.classList.remove("dragging-source");
    setDragType(null);
    setDragBankId(null);
    setDragCardId(null);
    setDropTargetBankId(null);
    setDropTargetCardId(null);
  };

  // Session & settings init
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSessionDuration(validDuration(readPreference(DURATION_KEY)));
    setSiteTitle(readPreference("site_title") || "");
    setSiteTitleEn(readPreference("site_title_en") || "");
    setSiteDesc(readPreference("site_desc") || "");
    setSiteDescEn(readPreference("site_desc_en") || "");
    setSiteFooter(readPreference("site_footer") || "");
    setSiteFooterEn(readPreference("site_footer_en") || "");
    setSiteLogo(readPreference("site_logo") || "");
    setEnableTimeline(readPreference("enable_timeline_view") === "true");

    const controller = new AbortController();
    fetch("/api/site-settings", { signal: controller.signal, redirect: "error" })
      .then((res) => res.ok ? mutationResult(res, "/api/site-settings") : null)
      .then((data) => {
        if (!data || controller.signal.aborted) return;
        previousOrigins.current = data.allowedOrigins;
        setAllowedOrigins(data.allowedOrigins.join(", "));
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const handleLogout = async () => {
    const response = await fetch("/api/auth", {
      method: "DELETE", credentials: "include", redirect: "error", signal: AbortSignal.timeout(15_000),
    }).catch(() => null);
    const loggedOut = response?.ok && await mutationResult(response, "/api/auth", "logout");
    if (lifetime.current?.signal.aborted) return;
    if (loggedOut || response?.status === 401) signOut(undefined, true);
    else alert(t("admin.login.unavailable"));
  };

  const handleChangePassword = async (currentPassword: string, newPassword: string) => {
    const response = await postAuth({ action: "change-password", currentPassword, newPassword })
      .catch(() => null);
    const changed = response?.ok && await mutationResult(response, "/api/auth", "change-password");
    if (lifetime.current?.signal.aborted) return;
    if (changed || response?.status === 401) {
      signOut(t(changed ? "admin.settings.password.success" : "admin.login.expired"), !!changed);
    } else if (response?.status === 429) {
      alert(t("admin.login.locked", { seconds: retrySeconds(response) }));
    } else {
      alert(t(response?.status === 400 ? "admin.settings.password.wrong" : "admin.login.unavailable"));
    }
  };

  const handleSaveSessionDuration = () => {
    if (validDuration(sessionDuration) !== sessionDuration) {
      alert(t("admin.settings.session.invalid"));
      return;
    }
    try {
      localStorage.setItem(DURATION_KEY, String(sessionDuration));
      alert(t("admin.settings.session.saved"));
    } catch {
      alert(t("admin.error.storage"));
    }
  };

  const handleSiteSettingsChange = (field: string, value: string | boolean) => {
    switch (field) {
      case "siteTitle": setSiteTitle(value as string); break;
      case "siteTitleEn": setSiteTitleEn(value as string); break;
      case "siteDesc": setSiteDesc(value as string); break;
      case "siteDescEn": setSiteDescEn(value as string); break;
      case "siteFooter": setSiteFooter(value as string); break;
      case "siteFooterEn": setSiteFooterEn(value as string); break;
      case "siteLogo": setSiteLogo(value as string); break;
      case "enableTimeline": setEnableTimeline(value as boolean); break;
      case "allowedOrigins": setAllowedOrigins(value as string); break;
    }
  };

  const handleSaveSiteSettings = async () => {
    if (allowedOrigins === null || !previousOrigins.current) {
      alert(t("admin.error.settingsLoad"));
      return;
    }
    const origins = allowedOrigins.split(",").map((s) => s.trim()).filter(Boolean);
    const response = await save("/api/site-settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ allowedOrigins: origins, previousOrigins: previousOrigins.current }),
    });
    if (!response) return;
    try {
      localStorage.setItem("site_title", siteTitle);
      localStorage.setItem("site_title_en", siteTitleEn);
      localStorage.setItem("site_desc", siteDesc);
      localStorage.setItem("site_desc_en", siteDescEn);
      localStorage.setItem("site_footer", siteFooter);
      localStorage.setItem("site_footer_en", siteFooterEn);
      localStorage.setItem("site_logo", siteLogo);
      localStorage.setItem("enable_timeline_view", String(enableTimeline));
      alert(t("admin.settings.site.saved"));
    } catch {
      alert(t("admin.error.storage"));
    }
  };

  const cancelUpload = () => {
    upload.current?.abort();
    upload.current = null;
    setUploading(false);
  };

  const uploadImage = async (
    event: React.ChangeEvent<HTMLInputElement>,
    type: "logo" | "card",
    apply: (url: string) => void,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = ""; // Allow retrying the same file after a failure.
    if (!file || upload.current || saving.current) return;
    const controller = new AbortController();
    upload.current = controller;
    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      body.append("type", type);
      const data = await save("/api/upload", {
        method: "POST", body, signal: controller.signal,
      }, "admin.error.upload");
      if (!data) return;
      if (upload.current !== controller || lifetime.current?.signal.aborted) return;
      if (!data.url.startsWith("/img/" + type + "/")) {
        alert(t("admin.error.upload"));
        return;
      }
      apply(data.url);
    } catch {
      if (upload.current === controller && !lifetime.current?.signal.aborted) alert(t("admin.error.upload"));
    } finally {
      if (upload.current === controller) {
        upload.current = null;
        setUploading(false);
      }
    }
  };

  // Card handlers
  const handleCardInputChange = (field: string, value: string) => {
    setCardForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleCardCheckboxChange = (field: string, value: boolean) => {
    setCardForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleCardSubmit = async () => {
    try {
      const url = editingCard ? `/api/cards/${editingCard.id}` : "/api/cards";
      const res = await save(url, {
        method: editingCard ? "PUT" : "POST",
        headers: { "Content-Type": "application/json", ...versionHeaders(editingCard) },
        credentials: "include",
        body: JSON.stringify(cardForm),
      }, "admin.error.save.card");
      if (res) { setCardDialogOpen(false); setEditingCard(null); resetCardForm(); reloadCatalog(); }
    } catch (e) { console.error(e); alert(t("admin.error.save.card")); }
  };

  const handleCardEdit = (card: Card) => {
    setEditingCard(card);
    setCardForm({
      name: card.name, nameEn: card.nameEn || "", bankId: card.bankId, type: card.type, network: card.network,
      status: card.status, date: card.date, bin: card.bin || "", code: card.code,
      note: card.note, imageUrl: card.imageUrl, imageUrlBack: card.imageUrlBack || "",
      cardLayout: card.cardLayout ?? "landscape",
      alt: card.alt, showDateOnBack: card.showDateOnBack ?? false,
      showBinOnBack: card.showBinOnBack ?? false, showNoteOnBack: card.showNoteOnBack ?? false,
    });
    setCardDialogOpen(true);
  };

  const handleCardDelete = async (card: Card) => {
    if (!confirm(t("admin.cards.delete.confirm"))) return;
    const res = await save(`/api/cards/${card.id}`, {
      method: "DELETE", credentials: "include", headers: versionHeaders(card),
    });
    if (res) reloadCatalog();
  };

  const resetCardForm = () => {
    setCardForm({
      name: "", nameEn: "", bankId: banks.length > 0 ? banks[0].bankId : "", type: "debit",
      network: "unionpay", status: "active", date: "", bin: "", code: "", note: "",
      cardLayout: "landscape",
      imageUrl: "", imageUrlBack: "", alt: "", showDateOnBack: false, showBinOnBack: false, showNoteOnBack: false,
    });
  };

  // Bank handlers
  const handleBankInputChange = (field: string, value: string) => {
    setBankForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleBankSubmit = async () => {
    try {
      const url = editingBank ? `/api/banks/${editingBank.id}` : "/api/banks";
      const res = await save(url, {
        method: editingBank ? "PUT" : "POST",
        headers: { "Content-Type": "application/json", ...versionHeaders(editingBank) },
        credentials: "include",
        body: JSON.stringify(bankForm),
      }, "admin.error.save.bank");
      if (res) { setBankDialogOpen(false); setEditingBank(null); resetBankForm(); reloadCatalog(); }
    } catch { alert(t("admin.error.save.bank")); }
  };

  const handleBankEdit = (bank: Bank) => {
    setEditingBank(bank);
    setBankForm({
      bankId: bank.bankId, shortName: bank.shortName, name: bank.name,
      localName: bank.localName, logo: bank.logo, logoHeight: bank.logoHeight, color: bank.color,
    });
    setBankDialogOpen(true);
  };

  const handleBankDelete = async (bank: Bank) => {
    if (!confirm(t("admin.banks.delete.confirm"))) return;
    const res = await save(`/api/banks/${bank.id}`, {
      method: "DELETE", credentials: "include", headers: versionHeaders(bank),
    });
    if (res) reloadCatalog();
  };

  const resetBankForm = () => {
    setBankForm({ bankId: "", shortName: "", name: "", localName: "", logo: "", logoHeight: "3.2rem", color: "#666666" });
  };

  const openAddBankDialog = () => { setEditingBank(null); resetBankForm(); setBankDialogOpen(true); };

  return (
    <div className="min-h-screen bg-background">
      <style>{dropIndicatorCSS}</style>
      <header className="border-b bg-card">
        <div className="container mx-auto flex items-center justify-between px-4 py-4">
          <h1 className="text-2xl font-bold">{t("admin.dashboard")}</h1>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" className="gap-2"
              onClick={() => setLang(lang === "zh" ? "en" : "zh")}>
              <Globe className="h-4 w-4" />
              {lang === "zh" ? "EN" : "中"}
            </Button>
            <Link href="/" className={buttonVariants({ variant: "outline" })}>
              {t("admin.view.site")}
            </Link>
            <Button variant="ghost" disabled={submitting} onClick={() => {
              cancelUpload();
              void submit(handleLogout);
            }}>{t("admin.logout")}</Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <Tabs value={activeTab} onValueChange={(tab) => {
          if (saving.current || tab === activeTab) return;
          cancelUpload();
          setActiveTab(tab);
        }}>
          <TabsList className="mb-6">
            <TabsTrigger value="collection" className="gap-2">
              <Building2 className="h-4 w-4" />
              {t("admin.banks")} & {t("admin.cards")}
            </TabsTrigger>
            <TabsTrigger value="settings" className="gap-2">
              <Settings className="h-4 w-4" />
              {t("admin.settings")}
            </TabsTrigger>
          </TabsList>

          {/* ===== Collection Tab ===== */}
          <TabsContent value="collection">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-lg font-semibold">{t("admin.banks.all")} {catalogStatus === "ready" && `(${banks.length})`}</h2>
              <div className="flex gap-2" inert={catalogStatus !== "ready" || submitting}>
                <BankFormDialog
                  open={bankDialogOpen}
                  onOpenChange={(open) => {
                    if (saving.current) return;
                    if (!open) cancelUpload();
                    setBankDialogOpen(open);
                  }}
                  submitting={submitting}
                  editing={!!editingBank}
                  form={bankForm}
                  uploading={uploading}
                  onInputChange={handleBankInputChange}
                  onSubmit={() => submit(handleBankSubmit)}
                  onLogoUpload={e => uploadImage(e, "logo", url => handleBankInputChange("logo", url))}
                  onOpenAdd={openAddBankDialog}
                />
              </div>
            </div>

            <CardFormDialog
              open={cardDialogOpen}
              onOpenChange={(open) => {
                if (saving.current) return;
                if (!open) cancelUpload();
                setCardDialogOpen(open);
              }}
              submitting={submitting}
              editing={!!editingCard}
              form={cardForm}
              banks={banks}
              uploading={uploading}
              onInputChange={handleCardInputChange}
              onCheckboxChange={handleCardCheckboxChange}
              onSubmit={() => submit(handleCardSubmit)}
              onImageUpload={(e, side) => uploadImage(e, "card", url =>
                handleCardInputChange(side === "front" ? "imageUrl" : "imageUrlBack", url)
              )}
            />

            {/* Bank sections */}
            {catalogStatus === "failed" ? (
              <div role="alert" className="space-y-4 py-12 text-center">
                <p>{t("catalog.failed")}</p>
                <Button variant="outline" onClick={reloadCatalog}>{t("catalog.retry")}</Button>
              </div>
            ) : catalogStatus === "loading" ? (
              <div className="text-center py-12 text-muted-foreground">{t("admin.banks.loading")}</div>
            ) : banks.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">{t("admin.banks.empty")}</div>
            ) : (
              <div className="space-y-3" inert={submitting}>
                {banks.map((bank) => {
                  const bankCards = cardsByBank(bank.bankId);
                  const isExpanded = expandedBanks.has(bank.bankId);
                  const isBankDropTarget = dragType === "bank" && dropTargetBankId === bank.bankId && dragBankId !== bank.bankId;

                  return (
                    <div key={bank.bankId} className="relative">
                      {isBankDropTarget && (
                        <div className="absolute -top-1.5 left-0 right-0 z-10">
                          <div className="h-0.5 bg-primary rounded-full" style={{ boxShadow: "0 0 8px hsl(var(--primary) / 0.4)" }} />
                          <div className="absolute -top-1.5 -left-1 h-3 w-3 rounded-full bg-primary" style={{ boxShadow: "0 0 6px hsl(var(--primary) / 0.5)" }} />
                        </div>
                      )}
                      <div
                        className={`rounded-lg border bg-card transition-all duration-200 ${isBankDropTarget ? "bank-drop-target" : "hover:border-border/60"}`}
                        draggable
                        onDragStart={(e) => handleBankDragStart(e, bank.bankId)}
                        onDragOver={(e) => { handleDragOver(e); if (dragType === "bank") setDropTargetBankId(bank.bankId); }}
                        onDragLeave={() => { if (dragType === "bank") setDropTargetBankId(null); }}
                        onDrop={() => { void submit(() => handleBankDrop(bank.bankId)); setDropTargetBankId(null); }}
                        onDragEnd={handleDragEnd}
                      >
                      <div className="flex items-center gap-3 px-4 py-3 cursor-grab active:cursor-grabbing select-none">
                        <div className="text-muted-foreground opacity-30 hover:opacity-80 transition-opacity" title={t("admin.drag.sort")}>
                          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                            <circle cx="5" cy="3" r="1.5" /><circle cx="11" cy="3" r="1.5" />
                            <circle cx="5" cy="8" r="1.5" /><circle cx="11" cy="8" r="1.5" />
                            <circle cx="5" cy="13" r="1.5" /><circle cx="11" cy="13" r="1.5" />
                          </svg>
                        </div>
                        {bank.logo ? (
                          <img src={bank.logo} alt={bank.name} className="h-8 w-16 object-contain" />
                        ) : (
                          <div className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white"
                            style={{ backgroundColor: bank.color }}>{bank.shortName.charAt(0)}</div>
                        )}
                        <span className="font-semibold" style={{ color: bank.color }}>
                          {bank.localName}
                        </span>
                        <span className="text-sm text-muted-foreground">{bank.shortName}</span>
                        <Badge variant="secondary" className="text-xs">{bankCards.length} {t("admin.cards")}</Badge>
                        <div className="flex-1" />
                        <Button variant="ghost" size="sm" className="gap-1" onClick={() => {
                          resetCardForm();
                          setCardForm((prev) => ({ ...prev, bankId: bank.bankId }));
                          setEditingCard(null);
                          setCardDialogOpen(true);
                        }}>
                          <Plus className="h-3.5 w-3.5" />{t("admin.cards.add")}
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleBankEdit(bank)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => submit(() => handleBankDelete(bank))}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                        <button
                          className="p-1 hover:bg-muted rounded transition-transform"
                          onClick={() => toggleBank(bank.bankId)}
                          aria-label={isExpanded ? t("admin.collapse") : t("admin.expand")}
                        >
                          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2"
                            className={`transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`}>
                            <path d="M4 6l4 4 4-4" />
                          </svg>
                        </button>
                      </div>

                      {isExpanded && bankCards.length > 0 && (
                        <div className="border-t">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead className="w-10" />
                                <TableHead>{t("admin.table.name")}</TableHead>
                                <TableHead>{t("admin.table.type")}</TableHead>
                                <TableHead>{t("admin.table.network")}</TableHead>
                                <TableHead>{t("admin.table.date")}</TableHead>
                                <TableHead>{t("admin.table.status")}</TableHead>
                                <TableHead className="w-24">{t("admin.table.actions")}</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {bankCards.map((card) => {
                                const isCardDropTarget = dragType === "card" && dropTargetCardId === card.id && dragCardId !== card.id;
                                return (
                                  <TableRow
                                    key={card.id}
                                    className={`transition-all duration-150 ${isCardDropTarget ? "bg-primary/5 border-l-2 border-l-primary" : "border-l-2 border-l-transparent"} ${dragCardId === card.id ? "dragging-source" : ""}`}
                                    draggable
                                    onDragStart={(e) => handleCardDragStart(e, card.id, bank.bankId)}
                                    onDragOver={(e) => { e.stopPropagation(); handleDragOver(e); if (dragType === "card") setDropTargetCardId(card.id); }}
                                    onDragLeave={() => { if (dragType === "card") setDropTargetCardId(null); }}
                                    onDrop={(e) => { e.stopPropagation(); void submit(() => handleCardDrop(card.id, bank.bankId)); setDropTargetCardId(null); }}
                                    onDragEnd={handleDragEnd}
                                  >
                                    <TableCell>
                                      <div className="text-muted-foreground opacity-40 hover:opacity-80 cursor-grab active:cursor-grabbing transition-opacity">
                                        <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
                                          <circle cx="5" cy="3" r="1.5" /><circle cx="11" cy="3" r="1.5" />
                                          <circle cx="5" cy="8" r="1.5" /><circle cx="11" cy="8" r="1.5" />
                                          <circle cx="5" cy="13" r="1.5" /><circle cx="11" cy="13" r="1.5" />
                                        </svg>
                                      </div>
                                    </TableCell>
                                    <TableCell className="font-medium">
                                      {lang === "en" && card.nameEn ? card.nameEn : card.name}
                                      {(card.cardLayout === "portrait" || card.cardLayout === "portrait90") && (
                                        <Badge variant="outline" className="ml-2">
                                          {t("admin.cards.portrait")} · {card.cardLayout === "portrait90" ? "↶ 90°" : "0°"}
                                        </Badge>
                                      )}
                                    </TableCell>
                                    <TableCell>
                                      <Badge variant="secondary" className={card.type === "credit" ? "bg-purple-100 text-purple-700" : "bg-green-100 text-green-700"}>
                                        {card.type === "credit" ? t("filter.credit") : t("filter.debit")}
                                      </Badge>
                                    </TableCell>
                                    <TableCell>
                                      <div className="flex flex-wrap gap-1">
                                        {card.network.split(" ").map((n) => <Badge key={n} variant="outline" className="text-xs">{t(`network.${n}`) || n}</Badge>)}
                                      </div>
                                    </TableCell>
                                    <TableCell>{card.date.slice(5, 7)}/{card.date.slice(2, 4)}</TableCell>
                                    <TableCell>
                                      <Badge variant="secondary" className={card.status === "active" ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-700"}>
                                        {card.status === "active" ? t("lightbox.active") : t("lightbox.inactive")}
                                      </Badge>
                                    </TableCell>
                                    <TableCell>
                                      <div className="flex gap-2">
                                        <Button variant="ghost" size="icon" onClick={() => handleCardEdit(card)}><Pencil className="h-4 w-4" /></Button>
                                        <Button variant="ghost" size="icon" onClick={() => submit(() => handleCardDelete(card))}><Trash2 className="h-4 w-4" /></Button>
                                      </div>
                                    </TableCell>
                                  </TableRow>
                                );
                              })}
                            </TableBody>
                          </Table>
                        </div>
                      )}

                      {isExpanded && bankCards.length === 0 && (
                        <div className="border-t px-4 py-6 text-center text-sm text-muted-foreground">
                          {t("admin.cards.empty")}
                        </div>
                      )}
                    </div>
                    </div>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* ===== Settings Tab ===== */}
          <TabsContent value="settings">
            <SettingsTab
              onChangePassword={(current, next) => submit(() => handleChangePassword(current, next))}
              sessionDuration={sessionDuration}
              onSessionDurationChange={setSessionDuration}
              onSaveSessionDuration={handleSaveSessionDuration}
              siteTitle={siteTitle}
              siteTitleEn={siteTitleEn}
              siteDesc={siteDesc}
              siteDescEn={siteDescEn}
              siteFooter={siteFooter}
              siteFooterEn={siteFooterEn}
              siteLogo={siteLogo}
              enableTimeline={enableTimeline}
              allowedOrigins={allowedOrigins}
              uploading={uploading}
              submitting={submitting}
              onSiteLogoUpload={e => uploadImage(e, "logo", setSiteLogo)}
              onSiteSettingsChange={handleSiteSettingsChange}
              onSaveSiteSettings={() => submit(handleSaveSiteSettings)}
            />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
