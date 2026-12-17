export type BillingType = 'monthly' | 'quarterly' | 'yearly' | 'one-time' | 'trial';

export type PriceTier = 'under10' | '10to20' | '20to40' | 'over40';

export interface AirportPackage {
  id: string;
  name: string;
  priceCny: number;
  priceLabel: string;
  trafficGb: number | null;
  trafficLabel: string;
  billingType: BillingType;
  trafficPeriod: string;
  multiplier: number | null;
  deviceLimit: string;
  validity: string;
  featured?: boolean;
  notes?: string;
}

export interface AirportBrand {
  slug: string;
  name: string;
  logo: string;
  description: string;
  official_url: string;
  register_url: string;
  promo_code?: string;
  pricing: string;
  packages: AirportPackage[];
  traffic: string;
  traffic_period: string;
  billing_type: BillingType[];
  route_type: string;
  protocols: string[];
  clients: string[];
  ip_type: string;
  refund_policy: string;
  has_free_trial: boolean;
  free_trial_policy: string;
  advantages: string[];
  limitations: string[];
  target_audience: string[];
  source: string;
  verification_status: '已核验' | '部分核验' | '待核验';
  last_verified: string;
  updated_at: string;
  display_order: number;
  objective_rank: number;
  objective_rationale: string;
  promotion_status: 'active' | 'paused' | 'archived';
  cta_enabled: boolean;
}

export interface PackageMetrics {
  brandSlug: string;
  brandName: string;
  promoCode?: string;
  registerUrl: string;
  routeType: string;
  ipType: string;
  refundPolicy: string;
  verificationStatus: string;
  pkg: AirportPackage;
  monthlyEquivalent: number | null;
  pricePerGb: number | null;
  tier: PriceTier;
}
