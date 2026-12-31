// ============================================================
// MenuJet — Shared TypeScript Interfaces
// ============================================================

export interface MenuItem {
  id: number | string;
  user_id: string;
  name: string;
  price: number;
  old_price?: number | null;
  category: string;
  image?: string | null;
  available?: boolean;
  sort_order?: number | null;
  created_at?: string;
  prices?: Record<string, number> | null;
  original_prices?: Record<string, number> | null;
  discount_percent?: number | null;
  discount_label?: string | null;
}

export interface MenuDiscountRule {
  id: string;
  label?: string;
  percent: number;
  enabled: boolean;
  starts_at?: string | null;
  ends_at?: string | null;
  daily_start_time?: string | null;
  daily_end_time?: string | null;
  timezone?: string | null;
  excluded_categories?: string[];
  exclusive_categories?: string[];
  exclusive_requires_other_item?: boolean;
}

export interface OrderItem {
  id: number | string;
  name: string;
  price: number;
  quantity: number;
}

export type OrderStatus = "pending" | "completed" | "archived" | "cancelled";

export interface Order {
  id: number | string;
  user_id: string;
  items: OrderItem[];
  total_price: number;
  status: OrderStatus;
  session_id?: string | null;
  payment_method?: string;
  created_at: string;
}

export interface RestaurantShift {
  id: string;
  restaurant_id: string;
  shift_name: string;
  start_time: string;
  end_time: string;
  is_active: boolean;
  created_at?: string;
}

export interface CashierSession {
  id: string;
  restaurant_id: string;
  user_id?: string | null;
  shift_id?: string | null;
  shift_name?: string | null;
  status: "open" | "closed";
  opening_balance: number;
  closing_balance?: number | null;
  expected_cash?: number;
  cash_sales?: number;
  card_sales?: number;
  total_sales?: number;
  orders_count?: number;
  difference?: number;
  opened_at: string;
  closed_at?: string | null;
  notes?: string | null;
}

export interface Plan {
  id: "free" | "basic" | "pro" | string;
  name_ar: string;
  name_en: string;
  max_items: number;
  max_categories: number;
  allow_analytics: boolean;
  allow_branches: boolean;
  allow_tables: boolean;
  allow_whatsapp_orders: boolean;
  allow_custom_hours: boolean;
  allow_shifts: boolean;
  allow_extras: boolean;
  allow_cashier: boolean;
  allow_multi_languages: boolean;
  allow_users: boolean;
  allow_bio_hub?: boolean;
}

export interface AdditionalPhone {
  label: string;
  number: string;
  has_whatsapp: boolean;
}

export interface Profile {
  user_id: string;
  business_type?: "products" | "services" | string;
  business_name?: string;
  business_name_en?: string;
  slug?: string;
  logo?: string | null;
  whatsapp_number?: string;
  additional_phones?: AdditionalPhone[];
  categories?: string[];
  is_active?: boolean;
  plan_type?: "free" | "basic" | "pro" | "unlimited" | string;
  plan_id?: string;
  plans?: Plan;
  plan?: Plan;
  max_items?: number;
  max_categories?: number;
  subscription_status?: "active" | "expired" | "trial" | string;
  subscription_end_date?: string;
  bio_hub_enabled?: boolean;
  bio_hub_show_payment?: boolean;
  bio_hub_cover?: string | null;
  social_instagram?: string;
  social_facebook?: string;
  social_tiktok?: string;
  social_location?: string;
  social_phone?: string;
  allow_order_editing?: boolean;
  order_edit_window_minutes?: number;
  announcement_enabled?: boolean;
  announcement_text?: string;
  announcement_starts_at?: string | null;
  announcement_ends_at?: string | null;
  menu_discounts?: MenuDiscountRule[] | null;
  cashier_ordering_enabled?: boolean;
}

