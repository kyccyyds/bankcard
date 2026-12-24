"use client";

import { useCardStore } from "@/store/card-store";
import { useI18n } from "@/lib/i18n";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Search, LayoutGrid, Clock } from "lucide-react";

export function CardToolbar() {
  const { searchQuery, setSearchQuery, sortMode, setSortMode, viewMode, setViewMode } =
    useCardStore();
  const { t } = useI18n();

  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="relative flex-1 min-w-[200px]">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder={t("toolbar.search")}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-9"
        />
      </div>

      <Select value={sortMode} onValueChange={(value) => setSortMode(value as "default" | "newest" | "oldest" | "name" | "type")}>
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder={t("toolbar.sort")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="default">{t("toolbar.sort.default")}</SelectItem>
          <SelectItem value="newest">{t("toolbar.sort.newest")}</SelectItem>
          <SelectItem value="oldest">{t("toolbar.sort.oldest")}</SelectItem>
          <SelectItem value="name">{t("toolbar.sort.name")}</SelectItem>
          <SelectItem value="type">{t("toolbar.sort.type")}</SelectItem>
        </SelectContent>
      </Select>

      <div className="flex items-center gap-1 rounded-lg border p-1">
        <Button
          variant={viewMode === "banks" ? "default" : "ghost"}
          size="sm"
          onClick={() => setViewMode("banks")}
          className="gap-1"
        >
          <LayoutGrid className="h-4 w-4" />
          {t("toolbar.view.banks")}
        </Button>
        <Button
          variant={viewMode === "timeline" ? "default" : "ghost"}
          size="sm"
          onClick={() => setViewMode("timeline")}
          className="gap-1"
        >
          <Clock className="h-4 w-4" />
          {t("toolbar.view.timeline")}
        </Button>
      </div>
    </div>
  );
}
