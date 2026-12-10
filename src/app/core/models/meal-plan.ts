import { Timestamp } from '@angular/fire/firestore';

export type MealDay = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snacks';

export interface MealDayOption {
  value: MealDay;
  label: string;
  shortLabel: string;
}

export interface MealTypeOption {
  value: MealType;
  label: string;
}

export const MEAL_DAYS: readonly MealDayOption[] = [
  { value: 'mon', label: 'Monday', shortLabel: 'Mon' },
  { value: 'tue', label: 'Tuesday', shortLabel: 'Tue' },
  { value: 'wed', label: 'Wednesday', shortLabel: 'Wed' },
  { value: 'thu', label: 'Thursday', shortLabel: 'Thu' },
  { value: 'fri', label: 'Friday', shortLabel: 'Fri' },
  { value: 'sat', label: 'Saturday', shortLabel: 'Sat' },
  { value: 'sun', label: 'Sunday', shortLabel: 'Sun' },
] as const;

export const MEAL_TYPES: readonly MealTypeOption[] = [
  { value: 'breakfast', label: 'Breakfast' },
  { value: 'lunch', label: 'Lunch' },
  { value: 'dinner', label: 'Dinner' },
  { value: 'snacks', label: 'Snacks' },
] as const;

export interface MealPlanEntry {
  id?: string;
  day: MealDay;
  meal: MealType;
  recipeId: string;
  weekStart: string;
  addedAt: Timestamp;
}
