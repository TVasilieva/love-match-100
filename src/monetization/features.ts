/**
 * Feature flags for ads / IAP. Enable only in production builds with dev client.
 * See docs/PRODUCT_NOTION.md §9–10.
 */
export const monetization = {
  adsEnabled: false,
  showBannerOnHome: false,
  interstitialAfterResult: false,
  removeAdsProductId: 'lovematch.remove_ads',
  premiumMonthlyProductId: 'lovematch.premium_monthly',
} as const;
