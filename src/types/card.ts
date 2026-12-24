export interface Bank {
  id: number;
  updatedAt: string;
  bankId: string;
  shortName: string;
  name: string;
  localName: string;
  logo: string;
  logoHeight: string;
  color: string;
  order: number;
  _count?: { cards: number };
}

export const CARD_LAYOUTS = ["landscape", "portrait", "portrait90"] as const;
export type CardLayout = typeof CARD_LAYOUTS[number];

export interface Card {
  id: number;
  updatedAt: string;
  name: string;
  nameEn: string;
  bankId: string;
  bank?: Bank;
  type: "debit" | "credit";
  network: string;
  status: "active" | "inactive";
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
  order: number;
}

export type ViewMode = "banks" | "timeline";
export type SortMode = "default" | "newest" | "oldest" | "name" | "type";

export const NETWORK_COLORS: Record<string, string> = {
  unionpay: "bg-red-600",
  mastercard: "bg-orange-500",
  visa: "bg-blue-700",
  amex: "bg-blue-500",
};
