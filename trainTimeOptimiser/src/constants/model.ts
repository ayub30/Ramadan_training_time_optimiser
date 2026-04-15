/**
 * Model selection constants for training time prediction.
 * Supports switching between Logistic Regression, XGBoost, Neural Net, and Ensemble.
 */
export type ModelKey = 'lr' | 'xgb' | 'nn' | 'ensemble';

export const ACTIVE_MODEL: ModelKey = 'xgb';

export const MODEL_LABELS: Record<ModelKey, string> = {
  lr:       'Logistic',
  xgb:      'XGBoost',
  nn:       'Neural',
  ensemble: 'Ensemble',
};
