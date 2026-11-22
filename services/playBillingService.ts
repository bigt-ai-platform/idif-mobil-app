/**
 * services/playBillingService.ts
 * Stub interface for Google Play Billing integration.
 * In the Play release build, PLAN_PURCHASE_MODE is set to 'none' so purchases are disabled.
 * When enabled in a future release, this service connects to Google Play In-App Billing.
 */

export interface PlayProduct {
  productId: string;
  planId: string;
  type: 'subs' | 'inapp';
  title: string;
  description: string;
}

/** Product IDs configured in Google Play Console */
export const PLAY_PRODUCT_IDS: Record<string, string> = {
  StudentMonthly: 'idif_sub_student_monthly',
  StudentYearly: 'idif_sub_student_yearly',
  CreatorMonthly: 'idif_sub_creator_monthly',
  CreatorYearly: 'idif_sub_creator_yearly',
  ProMonthly: 'idif_sub_pro_monthly',
  ProYearly: 'idif_sub_pro_yearly',
  StudioMonthly: 'idif_sub_studio_monthly',
  StudioYearly: 'idif_sub_studio_yearly',
};

export interface PurchaseResult {
  success: boolean;
  purchaseToken?: string;
  orderId?: string;
  productId?: string;
  error?: string;
}

export const playBillingService = {
  /**
   * Initializes the Play Billing connection. Stub only.
   */
  async init(): Promise<boolean> {
    // Stub: not enabled for release with PLAN_PURCHASE_MODE = 'none'
    return false;
  },

  /**
   * Fetches available subscription products from Play Console.
   */
  async getProducts(): Promise<PlayProduct[]> {
    return [];
  },

  /**
   * Requests a subscription purchase via Google Play Billing sheet.
   * TODO (Phase 10): Map purchaseToken to backend verification & anchor subscription record.
   */
  async requestSubscription(_productId: string): Promise<PurchaseResult> {
    return {
      success: false,
      error: 'In-app billing is not enabled in this build',
    };
  },

  /**
   * Ends connection.
   */
  async endConnection(): Promise<void> {
    // Stub
  },
};
