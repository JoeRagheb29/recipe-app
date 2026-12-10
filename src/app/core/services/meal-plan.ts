import { EnvironmentInjector, Service, inject, runInInjectionContext } from '@angular/core';
import {
  FieldValue,
  Firestore,
  collection,
  collectionData,
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
} from '@angular/fire/firestore';
import { Observable, from, map, of, switchMap, take, throwError } from 'rxjs';
import { MealDay, MealPlanEntry, MealType } from '../models/meal-plan';
import { AuthService } from './auth';

@Service()
export class MealPlanService {
  private readonly firestore = inject(Firestore);
  private readonly authService = inject(AuthService);
  private readonly injector = inject(EnvironmentInjector);

  /** Returns the ISO date (YYYY-MM-DD) of Monday of the current week in local time. */
  getCurrentWeekStart(): string {
    const monday = this.getCurrentWeekMonday();
    const year = monday.getFullYear();
    const month = String(monday.getMonth() + 1).padStart(2, '0');
    const day = String(monday.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  /** Returns a formatted Monday-Sunday label for the current week, e.g. "Dec 7 - Dec 13". */
  getWeekRangeLabel(): string {
    const monday = this.getCurrentWeekMonday();
    const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
    const formatter = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
    return `${formatter.format(monday)} - ${formatter.format(sunday)}`;
  }

  /** Streams the current user's meal plan entries belonging to the current week. */
  watchCurrentWeek(): Observable<MealPlanEntry[]> {
    return this.authService.currentUser$.pipe(
      switchMap((user) => {
        if (!user) {
          return of([]);
        }

        return runInInjectionContext(this.injector, () => {
          const mealPlanRef = collection(this.firestore, 'users', user.uid, 'mealPlan');
          return (collectionData(mealPlanRef, { idField: 'id' }) as Observable<MealPlanEntry[]>).pipe(
            map((entries) => {
              const currentWeek = this.getCurrentWeekStart();
              return entries.filter((entry) => entry.weekStart === currentWeek);
            })
          );
        });
      })
    );
  }

  /** Assigns a recipe to the given day/meal slot for the current week, overwriting any prior entry. */
  setSlot(day: MealDay, meal: MealType, recipeId: string): Observable<void> {
    return this.authService.currentUser$.pipe(
      take(1),
      switchMap((user) => {
        if (!user) {
          return throwError(() => new Error('You must be logged in to update your meal plan.'));
        }

        const slotId = `${day}_${meal}`;
        const payload: Omit<MealPlanEntry, 'id' | 'addedAt'> & { addedAt: FieldValue } = {
          day,
          meal,
          recipeId,
          weekStart: this.getCurrentWeekStart(),
          addedAt: serverTimestamp(),
        };

        return from(
          runInInjectionContext(this.injector, () => {
            const slotRef = doc(this.firestore, 'users', user.uid, 'mealPlan', slotId);
            return setDoc(slotRef, payload);
          })
        );
      })
    );
  }

  /** Removes the meal plan entry for the given day and meal slot. */
  removeSlot(day: MealDay, meal: MealType): Observable<void> {
    return this.authService.currentUser$.pipe(
      take(1),
      switchMap((user) => {
        if (!user) {
          return throwError(() => new Error('You must be logged in to update your meal plan.'));
        }

        const slotId = `${day}_${meal}`;
        return from(
          runInInjectionContext(this.injector, () => {
            const slotRef = doc(this.firestore, 'users', user.uid, 'mealPlan', slotId);
            return deleteDoc(slotRef);
          })
        );
      })
    );
  }

  private getCurrentWeekMonday(): Date {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday);
  }
}
