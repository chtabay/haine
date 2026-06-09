import type { Indicator } from '../types';
import { indicators as defaultIndicators } from '../data/indicators';

const STORAGE_KEY = 'indicators';

/** Charge les indicateurs depuis localStorage, ou les données par défaut. */
export function loadIndicators(): Indicator[] {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      return JSON.parse(saved) as Indicator[];
    } catch {
      console.warn('Erreur localStorage, utilisation des données par défaut');
    }
  }
  return defaultIndicators;
}

/** Persiste la liste complète des indicateurs. */
export function saveIndicators(indicators: Indicator[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(indicators));
}
