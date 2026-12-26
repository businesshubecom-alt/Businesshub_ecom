export type AppRole = "super_admin" | "seller" | "customer";

export type Profile = {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
};

export type SellerProfile = {
  id: string;
  user_id: string;
  seller_code: string;
  store_name: string;
  store_description: string;
  logo_url: string | null;
  contact_email: string;
  contact_phone: string;
  address: string;
  status: string;
  created_at: string;
  updated_at: string;
};

export type SellerEnquiry = {
  id: string;
  user_id: string;
  full_name: string;
  business_name: string;
  email: string;
  phone: string;
  business_address: string;
  product_category: string;
  description: string;
  document_paths: string[];
  status: string;
  rejection_reason: string | null;
  admin_note: string | null;
  can_resubmit: boolean;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type SellerEnquiryEvent = {
  id: string;
  enquiry_id: string;
  status: string;
  note: string | null;
  actor_id: string | null;
  created_at: string;
};

export type MembershipPlan = {
  id: string;
  name: string;
  description: string;
  price_paise: number;
  duration_days: number;
  product_limit: number | null;
  features: string[];
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type SellerMembership = {
  id: string;
  seller_id: string;
  user_id: string;
  plan_id: string;
  plan_name: string;
  product_limit: number | null;
  starts_at: string;
  expires_at: string;
  status: string;
  payment_id: string | null;
  reminder_sent_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Payment = {
  id: string;
  user_id: string;
  purpose: string;
  amount_paise: number;
  method: string;
  status: string;
  receipt_number: string | null;
  provider_payment_id: string | null;
  notes: string | null;
  paid_at: string | null;
  created_at: string;
};

export type OrderItem = {
  id: string;
  order_id: string;
  user_id: string;
  product_id: string | null;
  seller_id: string;
  product_name: string;
  product_image: string | null;
  unit_price_paise: number;
  quantity: number;
  line_total_paise: number;
  status: string;
  carrier: string | null;
  tracking_number: string | null;
  created_at: string;
  updated_at: string;
};

export type Order = {
  id: string;
  order_number: string;
  user_id: string;
  status: string;
  payment_method: string;
  payment_status: string;
  subtotal_paise: number;
  total_paise: number;
  ship_name: string;
  ship_phone: string;
  ship_line1: string;
  ship_line2: string;
  ship_city: string;
  ship_state: string;
  ship_pincode: string;
  created_at: string;
  updated_at: string;
};

export type Address = {
  id: string;
  user_id: string;
  full_name: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
};

export type ProductReview = {
  id: string;
  product_id: string;
  user_id: string;
  reviewer_name: string;
  rating: number;
  comment: string;
  created_at: string;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
};
