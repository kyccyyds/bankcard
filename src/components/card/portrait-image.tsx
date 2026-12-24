/* eslint-disable @next/next/no-img-element */
import type { CardLayout } from "@/types/card";

export function PortraitImage({ src, alt, layout }: { src: string; alt: string; layout: CardLayout }) {
  return (
    <span className="portrait-image">
      <img src={src} alt={alt} className={layout === "portrait90" ? "portrait-turn" : undefined} />
    </span>
  );
}
