"use client";

import { createContext, useContext, useState, ReactNode } from "react";
import { usePreference } from "./preferences";

type Lang = "zh" | "en";

interface I18nContextType {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
}

const translations: Record<Lang, Record<string, string>> = {
  zh: {
    // Header & Footer
    "site.title": "我的银行卡收藏",
    "catalog.failed": "暂时无法加载银行和卡片，请稍后重试。",
    "catalog.retry": "重新加载",
    "site.desc": "个人银行卡收藏展示，可按银行、卡类型、支付网络筛选",
    "admin": "管理",

    // Summary
    "summary.cards": "卡片",
    "summary.banks": "银行",
    "summary.credit": "信用卡",
    "summary.debit": "借记卡",

    // Toolbar
    "toolbar.search": "卡片、银行、编码",
    "toolbar.sort": "排序",
    "toolbar.sort.default": "收藏顺序",
    "toolbar.sort.newest": "最新优先",
    "toolbar.sort.oldest": "最早优先",
    "toolbar.sort.name": "名称",
    "toolbar.sort.type": "类型",
    "toolbar.view.banks": "银行",
    "toolbar.view.timeline": "时间线",

    // Filters
    "filter.all": "全部",
    "filter.debit": "借记卡",
    "filter.credit": "信用卡",
    "filter.bank": "银行",
    "filter.type": "类型",
    "filter.network": "网络",
    "filter.showing": "显示 {filtered} / {total} 张卡片",
    "filter.reset": "重置",

    // Card Item
    "card.view": "查看 {name}",
    "card.active": "有效",

    // Lightbox
    "lightbox.close": "关闭",
    "lightbox.front": "正面",
    "lightbox.back": "背面",
    "lightbox.type": "类型",
    "lightbox.network": "网络",
    "lightbox.status": "状态",
    "lightbox.date": "有效期",
    "lightbox.code": "编码",
    "lightbox.bin": "BIN",
    "lightbox.note": "备注",
    "lightbox.active": "有效",
    "lightbox.inactive": "已失效",

    // Catalog
    "catalog.empty": "没有匹配的卡片",
    "catalog.empty.desc": "请调整搜索或筛选条件",

    // Timeline
    "timeline.no.date": "无有效期",
    "timeline.cards": "张卡片",

    // Network labels
    "network.unionpay": "银联",
    "network.mastercard": "万事达",
    "network.visa": "Visa",
    "network.amex": "美国运通",

    // Admin - Login
    "admin.login.title": "管理员登录",
    "admin.login.desc": "请输入密码以访问管理面板",
    "admin.login.password": "密码",
    "admin.login.placeholder": "请输入管理员密码",
    "admin.login.submit": "登录",
    "admin.login.error": "密码错误",

    // Admin - Dashboard
    "admin.dashboard": "管理面板",
    "admin.view.site": "查看网站",
    "admin.logout": "退出",

    // Admin - Cards
    "admin.cards": "卡片",
    "admin.cards.add": "添加卡片",
    "admin.cards.edit": "编辑卡片",
    "admin.cards.create": "新增卡片",
    "admin.cards.name": "卡片名称",
    "admin.cards.nameEn": "英文名称",
    "admin.cards.bank": "银行",
    "admin.cards.bank.placeholder": "选择银行",
    "admin.cards.type": "类型",
    "admin.cards.network": "网络",
    "admin.cards.date": "有效期",
    "admin.cards.status": "状态",
    "admin.cards.active": "有效",
    "admin.cards.inactive": "已失效",
    "admin.cards.bin": "BIN",
    "admin.cards.bin.placeholder": "BIN 号码",
    "admin.cards.code": "编码",
    "admin.cards.code.placeholder": "卡片编码",
    "admin.cards.note": "备注",
    "admin.cards.note.placeholder": "如 Scan、Portrait",
    "admin.cards.image.front": "正面图片 URL",
    "admin.cards.layout": "卡面方向",
    "admin.cards.landscape": "横版",
    "admin.cards.portrait": "竖版",
    "admin.cards.angle": "旋转角度",
    "admin.cards.noRotation": "0°（默认）",
    "admin.cards.rotateLeft": "逆时针 90°",
    "admin.cards.rotationHelp": "正反面按同一角度展示，原图保持不变。",
    "admin.cards.image.back": "背面图片 URL",
    "admin.cards.alt": "替代文本",
    "admin.cards.alt.placeholder": "图片描述",
    "admin.cards.show.date": "有效期显示在背面",
    "admin.cards.show.bin": "BIN 显示在背面",
    "admin.cards.show.note": "备注显示在背面",
    "admin.cards.show.hint": "未勾选 = 显示在正面",
    "admin.cards.cancel": "取消",
    "admin.cards.update": "更新",
    "admin.cards.create.btn": "创建",
    "admin.cards.empty": "暂无卡片",
    "admin.cards.delete.confirm": "确定要删除这张卡片吗？",

    // Admin - Banks
    "admin.banks": "银行",
    "admin.banks.all": "所有银行",
    "admin.banks.add": "添加银行",
    "admin.banks.edit": "编辑银行",
    "admin.banks.create": "新增银行",
    "admin.banks.id": "银行 ID",
    "admin.banks.id.placeholder": "如 bocom",
    "admin.banks.id.hint": "唯一标识，创建后不可修改",
    "admin.banks.shortName": "简称",
    "admin.banks.name.en": "英文名称",
    "admin.banks.name.zh": "中文名称",
    "admin.banks.color": "品牌色",
    "admin.banks.logo.height": "Logo 高度",
    "admin.banks.logo": "银行 Logo",
    "admin.banks.logo.alt": "银行 Logo 预览",
    "admin.banks.logo.placeholder": "Logo URL 或下方上传",
    "admin.banks.logo.upload": "上传 Logo",
    "admin.banks.logo.uploading": "上传中...",
    "admin.banks.cancel": "取消",
    "admin.banks.update": "更新",
    "admin.banks.create.btn": "创建",
    "admin.banks.loading": "加载中...",
    "admin.banks.empty": "暂无银行",
    "admin.banks.delete.confirm": "确定要删除这家银行吗？",

    // Admin - Table headers
    "admin.table.name": "名称",
    "admin.table.type": "类型",
    "admin.table.network": "网络",
    "admin.table.date": "有效期",
    "admin.table.status": "状态",
    "admin.table.actions": "操作",

    // Admin - Settings
    "admin.settings": "设置",
    "admin.settings.password": "修改密码",
    "admin.settings.password.current": "当前密码",
    "admin.settings.password.new": "新密码",
    "admin.settings.password.confirm": "确认新密码",
    "admin.settings.password.submit": "修改密码",
    "admin.settings.password.mismatch": "两次输入的新密码不一致",
    "admin.settings.password.wrong": "当前密码错误",
    "admin.settings.password.success": "密码修改成功，请重新登录",
    "admin.settings.password.short": "密码长度不能少于 8 位",
    "admin.settings.session": "会话设置",
    "admin.settings.session.duration": "登录有效时长（分钟）",
    "admin.settings.session.duration.hint": "默认 60 分钟，设置后下次登录生效",
    "admin.settings.session.saved": "设置已保存",
    "admin.settings.site": "网站设置",
    "admin.settings.site.logo": "网站 Logo",
    "admin.settings.site.logo.upload": "上传 Logo",
    "admin.settings.site.title": "网站标题（中文）",
    "admin.settings.site.title.placeholder": "我的银行卡收藏",
    "admin.settings.site.title.en": "网站标题（英文）",
    "admin.settings.site.desc": "网站描述（中文）",
    "admin.settings.site.desc.placeholder": "个人银行卡收藏展示，可按银行、卡类型、支付网络筛选",
    "admin.settings.site.desc.en": "网站描述（英文）",
    "admin.settings.site.footer": "页脚文字（中文）",
    "admin.settings.site.footer.placeholder": "个人银行卡收藏展示与管理系统",
    "admin.settings.site.footer.en": "页脚文字（英文）",
    "admin.settings.site.save": "保存网站设置",
    "admin.settings.site.saved": "网站设置已保存",
    "admin.settings.origins": "CORS 允许域名",
    "admin.settings.origins.desc": "填写完整来源（含协议），多个来源用逗号分隔，留空仅允许同源请求",
    "admin.settings.timeline": "时间线视图",
    "admin.settings.timeline.desc": "启用卡片时间线浏览模式（默认关闭）",
    "admin.settings.timeline.on": "已启用",
    "admin.settings.timeline.off": "已关闭",
    "admin.login.expired": "登录已过期，请重新登录",
    "admin.login.locked": "请求过于频繁，请在 {seconds} 秒后重试",
    "admin.login.checking": "正在验证登录状态…",
    "admin.login.retry": "暂时无法验证登录状态，正在自动重试…",
    "admin.login.unavailable": "请求未完成，请稍后重试",
    "admin.login.cookie": "登录后未能确认会话，请检查浏览器的 Cookie 设置和 HTTPS 连接。",
    "admin.settings.session.invalid": "请输入 1 到 1440 之间的整数分钟数",
    "admin.settings.password.desc": "修改管理员登录密码",
    "admin.settings.site.subtitle": "自定义网站外观和信息",
    "admin.drag.sort": "拖拽排序",
    "admin.collapse": "折叠",
    "admin.expand": "展开",

    // Admin - Errors
    "admin.error.save.bank": "保存银行失败",
    "admin.error.editConflict": "记录已被修改或删除，本次未保存。请复制需要保留的内容，关闭编辑框后重新打开最新记录。",
    "admin.error.listConflict": "列表已变化，操作未执行。请核对刷新后的列表再试。",
    "admin.error.save.card": "保存卡片失败",
    "admin.error.delete.bank": "删除银行失败",
    "admin.error.upload": "上传失败",
    "admin.error.storage": "无法保存浏览器设置，请检查本地存储权限",
    "admin.error.origins": "允许的来源格式不正确，请检查后重试",
    "admin.error.originsConflict": "允许的来源已在其他页面更改，本次未保存。已载入最新白名单，请核对后再保存。",
    "admin.error.settingsLoad": "未能读取原有设置，请刷新页面后再保存",
  },
  en: {
    // Header & Footer
    "site.title": "My Cards",
    "site.desc": "Personal bank card collection, filterable by bank, card type, and payment network.",
    "admin": "Admin",

    // Summary
    "summary.cards": "Cards",
    "summary.banks": "Banks",
    "summary.credit": "Credit",
    "summary.debit": "Debit",

    // Toolbar
    "toolbar.search": "Card, bank, code",
    "toolbar.sort": "Sort",
    "toolbar.sort.default": "Collection order",
    "toolbar.sort.newest": "Newest first",
    "toolbar.sort.oldest": "Oldest first",
    "toolbar.sort.name": "Name",
    "toolbar.sort.type": "Type",
    "toolbar.view.banks": "Banks",
    "toolbar.view.timeline": "Timeline",

    // Filters
    "filter.all": "All",
    "filter.debit": "Debit",
    "filter.credit": "Credit",
    "filter.bank": "Bank",
    "filter.type": "Type",
    "filter.network": "Network",
    "filter.showing": "Showing {filtered} of {total} cards",
    "filter.reset": "Reset",

    // Card Item
    "card.view": "View {name}",
    "card.active": "Active",

    // Lightbox
    "lightbox.close": "Close",
    "lightbox.front": "Front Side",
    "lightbox.back": "Back Side",
    "lightbox.type": "Type",
    "lightbox.network": "Network",
    "lightbox.status": "Status",
    "lightbox.date": "Expiry Date",
    "lightbox.code": "Code",
    "lightbox.bin": "BIN",
    "lightbox.note": "Note",
    "lightbox.active": "Active",
    "lightbox.inactive": "Inactive",

    // Catalog
    "catalog.empty": "No cards match the selected filters.",
    "catalog.empty.desc": "Try adjusting your search or filter criteria.",

    // Timeline
    "timeline.no.date": "No Expiry Date",
    "timeline.cards": "cards",

    // Network labels
    "network.unionpay": "UnionPay",
    "network.mastercard": "MasterCard",
    "network.visa": "Visa",
    "network.amex": "AMEX",

    // Admin - Login
    "admin.login.title": "Admin Login",
    "admin.login.desc": "Enter password to access admin panel",
    "admin.login.password": "Password",
    "admin.login.placeholder": "Enter admin password",
    "admin.login.submit": "Login",
    "admin.login.error": "Incorrect password",

    // Admin - Dashboard
    "admin.dashboard": "Admin Dashboard",
    "admin.view.site": "View Site",
    "admin.logout": "Logout",
    "catalog.failed": "Could not load banks and cards. Please try again later.",
    "catalog.retry": "Retry",

    // Admin - Cards
    "admin.cards": "Cards",
    "admin.cards.add": "Add Card",
    "admin.cards.edit": "Edit Card",
    "admin.cards.create": "Add New Card",
    "admin.cards.name": "Card Name",
    "admin.cards.nameEn": "English Name",
    "admin.cards.bank": "Bank",
    "admin.cards.bank.placeholder": "Select bank",
    "admin.cards.type": "Type",
    "admin.cards.network": "Network",
    "admin.cards.date": "Expiry Date",
    "admin.cards.status": "Status",
    "admin.cards.active": "Active",
    "admin.cards.inactive": "Inactive",
    "admin.cards.bin": "BIN",
    "admin.cards.bin.placeholder": "BIN number",
    "admin.cards.code": "Code",
    "admin.cards.code.placeholder": "Card code",
    "admin.cards.note": "Note",
    "admin.cards.note.placeholder": "e.g. Scan, Portrait",
    "admin.cards.image.front": "Front Image URL",
    "admin.cards.layout": "Card orientation",
    "admin.cards.landscape": "Landscape",
    "admin.cards.portrait": "Portrait",
    "admin.cards.angle": "Rotation",
    "admin.cards.noRotation": "0° (default)",
    "admin.cards.rotateLeft": "90° counterclockwise",
    "admin.cards.rotationHelp": "Both sides use the same rotation. Original images are unchanged.",
    "admin.cards.image.back": "Back Image URL",
    "admin.cards.alt": "Alt Text",
    "admin.cards.alt.placeholder": "Image description",
    "admin.cards.show.date": "Expiry Date shows on back side",
    "admin.cards.show.bin": "BIN shows on back side",
    "admin.cards.show.note": "Note shows on back side",
    "admin.cards.show.hint": "Unchecked = front side",
    "admin.cards.cancel": "Cancel",
    "admin.cards.update": "Update",
    "admin.cards.create.btn": "Create",
    "admin.cards.empty": "No cards found",
    "admin.cards.delete.confirm": "Are you sure you want to delete this card?",

    // Admin - Banks
    "admin.banks": "Banks",
    "admin.banks.all": "All Banks",
    "admin.banks.add": "Add Bank",
    "admin.banks.edit": "Edit Bank",
    "admin.banks.create": "Add New Bank",
    "admin.banks.id": "Bank ID",
    "admin.banks.id.placeholder": "e.g. bocom",
    "admin.banks.id.hint": "Unique identifier, cannot be changed after creation",
    "admin.banks.shortName": "Short Name",
    "admin.banks.name.en": "English Name",
    "admin.banks.name.zh": "Chinese Name",
    "admin.banks.color": "Brand Color",
    "admin.banks.logo.height": "Logo Height",
    "admin.banks.logo": "Bank Logo",
    "admin.banks.logo.alt": "Bank logo preview",
    "admin.banks.logo.placeholder": "Logo URL or upload below",
    "admin.banks.logo.upload": "Upload Logo",
    "admin.banks.logo.uploading": "Uploading...",
    "admin.banks.cancel": "Cancel",
    "admin.banks.update": "Update",
    "admin.banks.create.btn": "Create",
    "admin.banks.loading": "Loading...",
    "admin.banks.empty": "No banks found",
    "admin.banks.delete.confirm": "Are you sure you want to delete this bank?",

    // Admin - Table headers
    "admin.table.name": "Name",
    "admin.table.type": "Type",
    "admin.table.network": "Network",
    "admin.table.date": "Expiry Date",
    "admin.table.status": "Status",
    "admin.table.actions": "Actions",

    // Admin - Settings
    "admin.settings": "Settings",
    "admin.settings.password": "Change Password",
    "admin.settings.password.current": "Current Password",
    "admin.settings.password.new": "New Password",
    "admin.settings.password.confirm": "Confirm New Password",
    "admin.settings.password.submit": "Change Password",
    "admin.settings.password.mismatch": "New passwords do not match",
    "admin.settings.password.wrong": "Current password is incorrect",
    "admin.settings.password.success": "Password changed. Please sign in again.",
    "admin.settings.password.short": "Password must be at least 8 characters",
    "admin.settings.session": "Session Settings",
    "admin.settings.session.duration": "Session Duration (minutes)",
    "admin.settings.session.duration.hint": "Default 60 minutes, takes effect on next login",
    "admin.settings.session.saved": "Settings saved",
    "admin.settings.site": "Site Settings",
    "admin.settings.site.logo": "Site Logo",
    "admin.settings.site.logo.upload": "Upload Logo",
    "admin.settings.site.title": "Site Title (Chinese)",
    "admin.settings.site.title.placeholder": "My Card Collection",
    "admin.settings.site.title.en": "Site Title (English)",
    "admin.settings.site.desc": "Site Description (Chinese)",
    "admin.settings.site.desc.placeholder": "Personal bank card collection, filterable by bank, card type, and payment network.",
    "admin.settings.site.desc.en": "Site Description (English)",
    "admin.settings.site.footer": "Footer Text (Chinese)",
    "admin.settings.site.footer.placeholder": "Personal bank card collection display and management system",
    "admin.settings.site.footer.en": "Footer Text (English)",
    "admin.settings.site.save": "Save Site Settings",
    "admin.settings.site.saved": "Site settings saved",
    "admin.settings.origins": "CORS Allowed Origins",
    "admin.settings.origins.desc": "Enter comma-separated origins including the scheme. Leave empty for same-origin only.",
    "admin.settings.timeline": "Timeline View",
    "admin.settings.timeline.desc": "Enable card timeline browsing mode (off by default)",
    "admin.settings.timeline.on": "Enabled",
    "admin.settings.timeline.off": "Disabled",
    "admin.login.expired": "Session expired, please log in again",
    "admin.login.locked": "Too many requests. Try again in {seconds} seconds.",
    "admin.login.checking": "Checking your session…",
    "admin.login.retry": "Unable to check your session. Retrying…",
    "admin.login.unavailable": "Request failed. Please try again later.",
    "admin.login.cookie": "Could not confirm the session. Check browser cookie settings and HTTPS.",
    "admin.settings.session.invalid": "Enter a whole number of minutes from 1 to 1440.",
    "admin.settings.password.desc": "Change admin login password",
    "admin.settings.site.subtitle": "Customize site appearance and information",
    "admin.drag.sort": "Drag to sort",
    "admin.collapse": "Collapse",
    "admin.expand": "Expand",

    // Admin - Errors
    "admin.error.save.bank": "Failed to save bank",
    "admin.error.editConflict": "The record changed or was deleted. Nothing was saved. Copy any edits you need, close the form and reopen the latest record.",
    "admin.error.listConflict": "The list changed. No changes were made. Review the refreshed list and try again.",
    "admin.error.save.card": "Failed to save card",
    "admin.error.delete.bank": "Failed to delete bank",
    "admin.error.upload": "Upload failed",
    "admin.error.storage": "Unable to save browser settings. Check local storage permissions.",
    "admin.error.origins": "Check the format of the allowed origins and try again.",
    "admin.error.originsConflict": "Allowed origins changed elsewhere. Nothing was saved. Review the refreshed list before saving again.",
    "admin.error.settingsLoad": "Could not load the current settings. Refresh before saving.",
  },
};

const I18nContext = createContext<I18nContextType | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const saved = usePreference("lang", typeof navigator !== "undefined" && !navigator.language.startsWith("zh") ? "en" : "zh");
  const [override, setOverride] = useState<Lang>();
  const lang = override ?? (saved === "en" ? "en" : "zh");

  const setLang = (newLang: Lang) => {
    setOverride(newLang);
    try {
      localStorage.setItem("lang", newLang);
    } catch { /* Keep the selection in memory if browser storage is disabled. */ }
  };

  const t = (key: string, vars?: Record<string, string | number>): string => {
    let text = translations[lang][key] || key;
    if (vars) {
      Object.entries(vars).forEach(([k, v]) => {
        text = text.replace(`{${k}}`, String(v));
      });
    }
    return text;
  };

  return (
    <I18nContext.Provider value={{ lang, setLang, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}
