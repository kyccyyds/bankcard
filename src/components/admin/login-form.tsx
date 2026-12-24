import { useEffect, useState } from "react";
import { retrySeconds } from "@/lib/admin-session";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Lock } from "lucide-react";

interface LoginFormProps {
  onLogin: (password: string) => Promise<Response>;
}

export function LoginForm({ onLogin }: LoginFormProps) {
  const { t } = useI18n();
  const [password, setPassword] = useState("");

  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [deadline, setDeadline] = useState(0);
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    if (!deadline) return;
    const timer = setInterval(() => {
      const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemaining(seconds);
      if (!seconds) setDeadline(0);
    }, 1000);
    return () => clearInterval(timer);
  }, [deadline]);

  const handleLogin = async () => {
    if (!password || pending || deadline) return;
    setPending(true);
    setError("");
    try {
      const response = await onLogin(password);
      if (response.status === 429) {
        const seconds = retrySeconds(response);
        setRemaining(seconds);
        setDeadline(Date.now() + seconds * 1000);
      } else if (!response.ok) {
        setError(response.status === 401 ? "admin.login.error" : "admin.login.unavailable");
      }
    } catch {
      setError("admin.login.unavailable");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="w-full max-w-sm space-y-4 rounded-lg border bg-card p-8 shadow-sm">
        <div className="flex flex-col items-center gap-2">
          <Lock className="h-8 w-8 text-muted-foreground" />
          <h1 className="text-xl font-bold">{t("admin.login.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("admin.login.desc")}</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">{t("admin.login.password")}</Label>
          <Input id="password" type="password" maxLength={128} value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !e.repeat && !e.nativeEvent.isComposing && handleLogin()}
            placeholder={t("admin.login.placeholder")}
            autoComplete="off" />
        </div>
        {(remaining > 0 || error) && (
          <p role="status" className="text-sm text-destructive">
            {remaining ? t("admin.login.locked", { seconds: remaining }) : t(error)}
          </p>
        )}
        <Button onClick={handleLogin} disabled={pending || remaining > 0 || !password} className="w-full">
          {t("admin.login.submit")}
        </Button>
      </div>
    </div>
  );
}
