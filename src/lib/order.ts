export const STATUSES = ["received", "preparing", "oven", "onway", "done"] as const;
export type Status = (typeof STATUSES)[number];
export type OrderLine = { id: string; name: string; qty: number; unit: number; labels: string[]; note?: string };
export type PublicOrder = { id: string; number: string; createdAt: number; mode: "delivery" | "pickup"; when: string; lines: OrderLine[]; subtotal: number; fee: number; total: number; status: Status; history: { s: Status; at: number }[]; firstName: string; mailed: boolean };
export const STATUS_LABEL: Record<Status, { nl: string; en: string; pickupNl?: string; pickupEn?: string }> = {
  received: { nl: "Bestelling ontvangen", en: "Order received" },
  preparing: { nl: "We maken het klaar", en: "Being prepared" },
  oven: { nl: "In de oven", en: "In the oven" },
  onway: { nl: "Onderweg naar jou", en: "On its way", pickupNl: "Klaar om af te halen", pickupEn: "Ready for pickup" },
  done: { nl: "Bezorgd, eet smakelijk!", en: "Delivered, enjoy!", pickupNl: "Afgehaald, eet smakelijk!", pickupEn: "Picked up, enjoy!" },
};
