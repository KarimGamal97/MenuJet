import {
  PLAN_MONTHLY_EGP,
  RENEWAL_PAYMENT_PHONE,
  formatExactRemainingText,
  getExactSubscriptionRemaining,
} from '~/utils/helpers';

export interface RenewalMessageInput {
  name: string;
  planId: string;
  expired?: boolean;
  subscriptionEndDate?: string | null;
  daysRemaining?: number | null;
}

/**
 * Builds a personalized renewal reminder message containing business name, exact
 * remaining time (or expired notice), plan fee, and payment instructions.
 */
export const useRenewalMessage = () => {
  const { t, locale } = useI18n();

  const getPlanName = (planId: string): string => {
    if (planId === 'pro') return t('plans.pro_name');
    if (planId === 'basic') return t('plans.basic_name');
    return t('plans.free_name');
  };

  const formatRemainingDaysFallback = (days: number): string => {
    if (days === 1) return t('platform.renewal_days_one');
    if (days === 2) return t('platform.renewal_days_two');
    const mod100 = days % 100;
    if (mod100 >= 3 && mod100 <= 10) {
      return t('platform.renewal_days_few', { days });
    }
    return t('platform.renewal_days_many', { days });
  };

  const getRenewalPaymentDetails = (planId: string): string => {
    const normalizedPlan = String(planId || 'free').toLowerCase();
    const price = PLAN_MONTHLY_EGP[normalizedPlan] ?? 0;
    const currency = t('admin.currency');

    if (price > 0) {
      return t('platform.renewal_payment_paid', {
        plan: getPlanName(normalizedPlan),
        price,
        currency,
        phone: RENEWAL_PAYMENT_PHONE,
      });
    }

    return t('platform.renewal_payment_free', {
      basicPrice: PLAN_MONTHLY_EGP.basic,
      proPrice: PLAN_MONTHLY_EGP.pro,
      currency,
      phone: RENEWAL_PAYMENT_PHONE,
    });
  };

  const buildRenewalMessage = (input: RenewalMessageInput, nowMs = Date.now()): string => {
    const exact = getExactSubscriptionRemaining(input.subscriptionEndDate, nowMs);
    let intro: string;

    if (input.expired || exact?.expired) {
      intro = t('platform.renewal_whatsapp_msg_expired', { name: input.name });
    } else if (exact) {
      const exactText = formatExactRemainingText(exact, locale.value, false);
      intro = t('platform.renewal_whatsapp_msg_days', {
        name: input.name,
        daysText: exactText,
      });
    } else if (typeof input.daysRemaining === 'number') {
      intro =
        input.daysRemaining <= 0
          ? t('platform.renewal_whatsapp_msg_today', { name: input.name })
          : t('platform.renewal_whatsapp_msg_days', {
              name: input.name,
              daysText: formatRemainingDaysFallback(input.daysRemaining),
            });
    } else {
      intro = t('platform.renewal_whatsapp_msg', { name: input.name });
    }

    return `${intro}\n\n${getRenewalPaymentDetails(input.planId)}`;
  };

  return {
    buildRenewalMessage,
  };
};
