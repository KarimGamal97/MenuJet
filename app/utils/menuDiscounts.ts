import type { MenuDiscountRule } from "~/types";

export type DiscountRuleStatus = "disabled" | "expired" | "scheduled" | "active";

const DEFAULT_TIMEZONE = "Africa/Cairo";
const HHMM_REGEX = /^\d{2}:\d{2}$/;

/**
 * Formats a UTC timestamp into `HH:mm` in the rule's configured timezone so SSR
 * (which often runs in UTC) and client browsers evaluate Happy Hour identically.
 */
export function formatTimeInTimezone(nowMs: number, timeZone?: string | null): string {
  const tz = timeZone && timeZone.trim() ? timeZone.trim() : DEFAULT_TIMEZONE;
  const formatWithZone = (zone: string) => {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: zone,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(new Date(nowMs));
    const rawHour = parts.find((p) => p.type === "hour")?.value || "00";
    const minute = parts.find((p) => p.type === "minute")?.value || "00";
    const normalizedHour = rawHour === "24" ? "00" : rawHour.padStart(2, "0");
    return `${normalizedHour}:${minute.padStart(2, "0")}`;
  };

  try {
    return formatWithZone(tz);
  } catch {
    return formatWithZone(DEFAULT_TIMEZONE);
  }
}

export function isDiscountRuleActive(rule: MenuDiscountRule | null | undefined, nowMs: number): boolean {
  if (!rule || rule.enabled === false) return false;
  const pct = Number(rule.percent || 0);
  if (!Number.isFinite(pct) || pct <= 0 || pct >= 100) return false;

  if (rule.starts_at) {
    const startMs = Date.parse(rule.starts_at);
    if (!Number.isNaN(startMs) && nowMs < startMs) return false;
  }
  if (rule.ends_at) {
    const endMs = Date.parse(rule.ends_at);
    if (!Number.isNaN(endMs) && nowMs > endMs) return false;
  }

  const dailyStart = typeof rule.daily_start_time === "string" ? rule.daily_start_time.trim() : "";
  const dailyEnd = typeof rule.daily_end_time === "string" ? rule.daily_end_time.trim() : "";
  if (HHMM_REGEX.test(dailyStart) && HHMM_REGEX.test(dailyEnd)) {
    const nowTime = formatTimeInTimezone(nowMs, rule.timezone);
    if (dailyStart <= dailyEnd) {
      if (!(nowTime >= dailyStart && nowTime < dailyEnd)) return false;
    } else {
      // Overnight daily window (e.g. 22:00 -> 02:00)
      if (!(nowTime >= dailyStart || nowTime < dailyEnd)) return false;
    }
  }

  return true;
}

export function getDiscountRuleStatus(
  rule: MenuDiscountRule | null | undefined,
  nowMs: number,
): DiscountRuleStatus {
  if (!rule || rule.enabled === false) return "disabled";
  if (rule.ends_at) {
    const endMs = Date.parse(rule.ends_at);
    if (!Number.isNaN(endMs) && nowMs > endMs) return "expired";
  }
  return isDiscountRuleActive(rule, nowMs) ? "active" : "scheduled";
}

export function getActiveDiscountRules(
  rules: MenuDiscountRule[] | null | undefined,
  nowMs: number,
): MenuDiscountRule[] {
  if (!Array.isArray(rules) || rules.length === 0) return [];
  return rules.filter((rule) => isDiscountRuleActive(rule, nowMs));
}

export function getExclusiveRuleForCategory(
  rules: MenuDiscountRule[] | null | undefined,
  category: string | null | undefined,
): MenuDiscountRule | null {
  if (!Array.isArray(rules) || rules.length === 0 || !category) return null;
  let bestRule: MenuDiscountRule | null = null;
  let bestPercent = 0;

  for (const rule of rules) {
    if (
      Array.isArray(rule.exclusive_categories) &&
      rule.exclusive_categories.includes(category)
    ) {
      const pct = Number(rule.percent || 0);
      if (pct >= bestPercent) {
        bestPercent = pct;
        bestRule = rule;
      }
    }
  }

  return bestRule;
}

export function getActiveDiscountForCategory(
  rules: MenuDiscountRule[] | null | undefined,
  category: string | null | undefined,
  nowMs: number,
): MenuDiscountRule | null {
  if (!Array.isArray(rules) || rules.length === 0) return null;
  const cat = category || "";
  let bestRule: MenuDiscountRule | null = null;
  let bestPercent = 0;

  for (const rule of rules) {
    if (!isDiscountRuleActive(rule, nowMs)) continue;
    if (
      (Array.isArray(rule.excluded_categories) && rule.excluded_categories.includes(cat)) ||
      (Array.isArray(rule.exclusive_categories) && rule.exclusive_categories.includes(cat))
    ) {
      continue;
    }
    const pct = Number(rule.percent || 0);
    if (pct > bestPercent) {
      bestPercent = pct;
      bestRule = rule;
    }
  }

  return bestRule;
}

export function applyGlobalDiscountToItem<T extends Record<string, unknown>>(
  item: T,
  rules: MenuDiscountRule[] | null | undefined,
  nowMs: number,
): T {
  const rule = getActiveDiscountForCategory(rules, String(item.category || ""), nowMs);
  if (!rule) return item;

  const pct = Number(rule.percent || 0);
  const existingOld = Number(item.old_price || 0);
  const existingCur = Number(item.price || 0);

  if (existingOld > existingCur && existingCur > 0) {
    const existingPct = ((existingOld - existingCur) / existingOld) * 100;
    if (existingPct >= pct) return item;
  }

  const basePrice = existingOld > existingCur && existingCur > 0 ? existingOld : existingCur;
  const factor = 1 - pct / 100;
  const roundDiscount = (val: number) => (val > 0 ? Math.max(1, Math.round(val * factor)) : val);

  let originalPrices: Record<string, number> | null = null;
  let discountedPrices: Record<string, number> | null = null;
  let preGlobalPrices: Record<string, number> | null = null;
  let cardOldPrice = basePrice;
  let cardNewPrice = roundDiscount(basePrice);

  const rawPrices = item.prices;
  if (rawPrices && typeof rawPrices === "object" && !Array.isArray(rawPrices)) {
    const origMap: Record<string, number> = {};
    const discMap: Record<string, number> = {};
    const preGlobalMap: Record<string, number> = {};
    const origNums: number[] = [];
    const discNums: number[] = [];

    for (const [key, rawVal] of Object.entries(rawPrices as Record<string, unknown>)) {
      const num = Number(rawVal);
      if (Number.isFinite(num) && num > 0) {
        origMap[key] = num;
        preGlobalMap[key] = num;
        const dNum = roundDiscount(num);
        discMap[key] = dNum;
        origNums.push(num);
        discNums.push(dNum);
      }
    }

    if (origNums.length > 0) {
      originalPrices = origMap;
      discountedPrices = discMap;
      preGlobalPrices = preGlobalMap;
      cardOldPrice = Math.min(...origNums);
      cardNewPrice = Math.min(...discNums);
    }
  }

  return {
    ...item,
    price: cardNewPrice,
    old_price: cardOldPrice > cardNewPrice ? cardOldPrice : null,
    prices: discountedPrices ?? item.prices,
    original_prices: originalPrices,
    discount_percent: Math.round(pct),
    discount_label: rule.label?.trim() || null,
    global_discount_applied: true,
    global_discount_rule_id: rule.id,
    pre_global_price: existingCur,
    pre_global_prices: preGlobalPrices,
  };
}
