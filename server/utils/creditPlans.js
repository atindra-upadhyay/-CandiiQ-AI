// Credit purchase plans - single source of truth
export const CREDIT_PLANS = {
  free: { credits: 100, amount: 0, description: "Free Plan" },
  basic: { credits: 150, amount: 100, description: "Starter Pack" },
  pro: { credits: 650, amount: 500, description: "Pro Pack" },
};

export const validatePlan = (planId) => {
  return CREDIT_PLANS[planId] || null;
};

export const getPlanDetails = (planId) => {
  return CREDIT_PLANS[planId];
};
