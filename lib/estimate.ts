/**
 * Price estimate shown on the booking form. The same function runs on the
 * server when a request is saved, so the stored figure cannot be tampered with.
 * It is only an estimate: the team confirms the final price.
 */
export type RentalType = "hourly" | "daily" | "weekly" | "monthly" | "30min" | "60min" | "one-way" | "return";

export type PricedItem = {
  pricePerDay?: number | null;
  pricePerHour?: number | null;
  price30Min?: number | null;
  price60Min?: number | null;
  price?: number | null;
  priceUnit?: string | null;
};

export type EstimateInput = {
  kind: "car" | "buggy" | "package" | "transfer";
  rentalType?: RentalType | string | null;
  startDate?: string | null;
  endDate?: string | null;
  pickupTime?: string | null;
  returnTime?: string | null;
  guests?: number | null;
};

export type Estimate = { total: number; days?: number; hours?: number } | null;

function dayDiff(a?: string | null, b?: string | null): number {
  if (!a || !b) return 1;
  const ms = Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`);
  return Number.isFinite(ms) ? Math.max(1, Math.round(ms / 86_400_000)) : 1;
}

function hourDiff(a?: string | null, b?: string | null): number {
  const parse = (t?: string | null) => {
    const m = /^(\d{1,2}):(\d{2})$/.exec(t || "");
    return m ? Number(m[1]) * 60 + Number(m[2]) : null;
  };
  const from = parse(a);
  const to = parse(b);
  if (from == null || to == null) return 1;
  let mins = to - from;
  if (mins <= 0) mins += 24 * 60;
  return Math.max(1, Math.ceil(mins / 60));
}

export function estimate(item: PricedItem | null | undefined, input: EstimateInput): Estimate {
  if (!item) return null;
  switch (input.kind) {
    case "car": {
      if (input.rentalType === "hourly") {
        if (!item.pricePerHour) return null;
        const hours = hourDiff(input.pickupTime, input.returnTime);
        return { total: hours * item.pricePerHour, hours };
      }
      if (!item.pricePerDay) return null;
      let days = dayDiff(input.startDate, input.endDate);
      if (input.rentalType === "weekly") days = Math.max(7, days);
      if (input.rentalType === "monthly") days = Math.max(30, days);
      return { total: days * item.pricePerDay, days };
    }
    case "buggy": {
      const price = input.rentalType === "60min" ? item.price60Min : item.price30Min;
      return price ? { total: price } : null;
    }
    case "package": {
      if (!item.price) return null;
      const perPerson = /person|شخص/i.test(item.priceUnit || "");
      return { total: item.price * (perPerson ? Math.max(1, input.guests || 1) : 1) };
    }
    case "transfer": {
      if (!item.price) return null;
      return { total: item.price * (input.rentalType === "return" ? 2 : 1) };
    }
  }
}
