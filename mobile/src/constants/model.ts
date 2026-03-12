/**
 * Active model selection constant.
 * Accepts 'xgb' | 'lr' | 'average'. Defaults to 'xgb'.
 */
export type ModelKey = 'xgb' | 'lr' | 'average';

export const ACTIVE_MODEL: ModelKey = 'xgb';
