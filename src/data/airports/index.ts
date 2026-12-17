import type { AirportBrand, AirportPackage, PackageMetrics, PriceTier } from './schema';

const modules = import.meta.glob<{ default: AirportBrand }>('./entries/*.json', { eager: true });

export const ALL_AIRPORTS: AirportBrand[] = Object.values(modules)
  .map((m) => m.default)
  .filter((b) => b && b.slug && b.promotion_status !== 'archived')
  .sort((a, b) => a.display_order - b.display_order);

export const AIRPORTS_BY_OBJECTIVE: AirportBrand[] = [...ALL_AIRPORTS].sort(
  (a, b) => a.objective_rank - b.objective_rank
);

export function getAirportBySlug(slug: string): AirportBrand | undefined {
  return ALL_AIRPORTS.find((a) => a.slug === slug);
}

export function getMonthlyEquivalent(pkg: AirportPackage): number | null {
  if (pkg.billingType === 'monthly') return pkg.priceCny;
  if (pkg.billingType === 'quarterly') return Number((pkg.priceCny / 3).toFixed(2));
  if (pkg.billingType === 'yearly') return Number((pkg.priceCny / 12).toFixed(2));
  return null; // one-time does not force monthly amortization
}

export function getPricePerGb(pkg: AirportPackage): number | null {
  if (!pkg.trafficGb || pkg.trafficGb <= 0) return null;
  const totalGb = pkg.billingType === 'yearly' ? pkg.trafficGb * 12 : pkg.trafficGb;
  return Number((pkg.priceCny / totalGb).toFixed(3));
}

export function getPackageTier(pkg: AirportPackage): PriceTier {
  const monthly = getMonthlyEquivalent(pkg);
  const basis = monthly ?? pkg.priceCny;
  if (basis < 10) return 'under10';
  if (basis <= 20) return '10to20';
  if (basis <= 40) return '20to40';
  return 'over40';
}

export function getEntryPackage(brand: AirportBrand): AirportPackage {
  const monthlyPkgs = brand.packages.filter((p) => p.billingType === 'monthly');
  if (monthlyPkgs.length > 0) {
    return [...monthlyPkgs].sort((a, b) => a.priceCny - b.priceCny)[0];
  }
  return [...brand.packages].sort((a, b) => a.priceCny - b.priceCny)[0];
}

export function getLowestMonthlyEquivalent(brand: AirportBrand): { amount: number; pkg: AirportPackage } {
  const candidates = brand.packages
    .map((pkg) => ({ pkg, eq: getMonthlyEquivalent(pkg) }))
    .filter((x): x is { pkg: AirportPackage; eq: number } => x.eq !== null)
    .sort((a, b) => a.eq - b.eq);
  if (candidates.length > 0) {
    return { amount: candidates[0].eq, pkg: candidates[0].pkg };
  }
  const cheapest = [...brand.packages].sort((a, b) => a.priceCny - b.priceCny)[0];
  return { amount: cheapest.priceCny, pkg: cheapest };
}

export function getAllPackageMetrics(): PackageMetrics[] {
  const rows: PackageMetrics[] = [];
  for (const brand of ALL_AIRPORTS) {
    for (const pkg of brand.packages) {
      rows.push({
        brandSlug: brand.slug,
        brandName: brand.name,
        promoCode: brand.promo_code,
        registerUrl: brand.register_url,
        routeType: brand.route_type,
        ipType: brand.ip_type,
        refundPolicy: brand.refund_policy,
        verificationStatus: brand.verification_status,
        pkg,
        monthlyEquivalent: getMonthlyEquivalent(pkg),
        pricePerGb: getPricePerGb(pkg),
        tier: getPackageTier(pkg),
      });
    }
  }
  return rows;
}

export function getPackagesByTier(tier: PriceTier): PackageMetrics[] {
  const rankMap = new Map(ALL_AIRPORTS.map((a) => [a.slug, a.display_order]));
  return getAllPackageMetrics()
    .filter((m) => m.tier === tier)
    .sort((a, b) => {
      const aRank = rankMap.get(a.brandSlug) ?? 99;
      const bRank = rankMap.get(b.brandSlug) ?? 99;
      if (aRank !== bRank) return aRank - bRank;
      const aVal = a.monthlyEquivalent ?? a.pkg.priceCny;
      const bVal = b.monthlyEquivalent ?? b.pkg.priceCny;
      return aVal - bVal;
    });
}

export function getFreeTrialBrands(): AirportBrand[] {
  return ALL_AIRPORTS.filter((b) => b.has_free_trial);
}

export function getBillingLabel(type: string): string {
  switch (type) {
    case 'monthly': return '月付';
    case 'quarterly': return '季付';
    case 'yearly': return '年付';
    case 'one-time': return '不限时';
    case 'trial': return '免费试用';
    default: return type;
  }
}

export const TIER_META: Record<PriceTier, { label: string; range: string; subtitle: string; badge: string }> = {
  under10: {
    label: '10元以内',
    range: '月均 < ¥10',
    subtitle: '以年付折算小包为主，适合轻度常驻与低成本留底',
    badge: 'TIER 01',
  },
  '10to20': {
    label: '10–20元',
    range: '月付 ¥10–¥20',
    subtitle: '入门月付主力带，试错成本低，适合先月付验收',
    badge: 'TIER 02',
  },
  '20to40': {
    label: '20–40元',
    range: '月付 ¥20–¥40',
    subtitle: '100G–250G 日常主力档，兼顾办公、AI 与流媒体',
    badge: 'TIER 03',
  },
  over40: {
    label: '40元以上',
    range: '¥40+ / 大流量与不限时',
    subtitle: '300G–1.2T 重度大流量月付，以及大容量不限时流量包',
    badge: 'TIER 04',
  },
};
