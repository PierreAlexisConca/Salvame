import { useState } from 'react';
import { EMPTY_ANALYTICS_FILTERS, type AnalyticsFilters } from '../types';
import { validateFilters } from '../utils/params';

/**
 * Manages the draft/applied filter state for the analytics dashboard.
 * - `draft` holds the user's in-progress filter edits.
 * - `applied` holds the last committed filters that drive API calls.
 * - `apply` commits draft → applied only when validation passes.
 * - `reset` clears both draft and applied to their defaults.
 */
export const useAnalyticsFilters = () => {
  const [draft, setDraft] = useState<AnalyticsFilters>(EMPTY_ANALYTICS_FILTERS);
  const [applied, setApplied] = useState<AnalyticsFilters>(EMPTY_ANALYTICS_FILTERS);

  const validationError = validateFilters(draft);

  const apply = () => {
    if (!validationError) setApplied(draft);
  };

  const reset = () => {
    setDraft(EMPTY_ANALYTICS_FILTERS);
    setApplied(EMPTY_ANALYTICS_FILTERS);
  };

  return { draft, setDraft, applied, validationError, apply, reset };
};
