import { EnvironmentInjector, Service, inject, runInInjectionContext } from '@angular/core';
import {
  FieldValue,
  Firestore,
  addDoc,
  collection,
  collectionData,
  deleteDoc,
  doc,
  docData,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from '@angular/fire/firestore';
import { Observable, from, map, of, switchMap, take, throwError } from 'rxjs';
import { Recipe, RecipeInput } from '../models/recipe';
import { AuthService } from './auth';

@Service()
export class RecipeService {
  private readonly firestore = inject(Firestore);
  private readonly authService = inject(AuthService);
  private readonly injector = inject(EnvironmentInjector);

  /** Streams all recipes ordered from newest to oldest. */
  getAll(): Observable<Recipe[]> {
    return runInInjectionContext(this.injector, () => {
      const recipesRef = collection(this.firestore, 'recipes');
      const recipesQuery = query(recipesRef, orderBy('createdAt', 'desc'));
      return collectionData(recipesQuery, { idField: 'id' }) as Observable<Recipe[]>;
    });
  }

  /** Streams recipes authored by a specific user. */
  getByAuthor(authorId: string): Observable<Recipe[]> {
    if (!authorId) {
      return of([]);
    }

    return runInInjectionContext(this.injector, () => {
      const recipesRef = collection(this.firestore, 'recipes');
      const authorQuery = query(recipesRef, where('authorId', '==', authorId));
      return collectionData(authorQuery, { idField: 'id' }) as Observable<Recipe[]>;
    });
  }

  /** Streams a single recipe document by id (or undefined if missing). */
  getById(id: string): Observable<Recipe | undefined> {
    return runInInjectionContext(this.injector, () => {
      const recipeRef = doc(this.firestore, 'recipes', id);
      return docData(recipeRef, { idField: 'id' }) as Observable<Recipe | undefined>;
    });
  }

  /** Watches a single recipe document live by id (with its id) so counters update in real time. */
  watchById(id: string): Observable<Recipe | undefined> {
    return this.getById(id);
  }

  /** Creates a new recipe attributed to the currently signed-in user. */
  create(data: RecipeInput): Observable<string> {
    return this.authService.currentUser$.pipe(
      take(1),
      switchMap((user) => {
        if (!user) {
          return throwError(() => new Error('You must be logged in to create a recipe.'));
        }

        const payload: Omit<Recipe, 'id' | 'createdAt'> & { createdAt: FieldValue } = {
          ...data,
          authorId: user.uid,
          authorName: user.displayName || user.email,
          authorPhotoURL: null,
          likesCount: 0,
          ratingAvg: 0,
          ratingCount: 0,
          createdAt: serverTimestamp(),
        };

        return from(
          runInInjectionContext(this.injector, () =>
            addDoc(collection(this.firestore, 'recipes'), payload)
          )
        ).pipe(map((ref) => ref.id));
      })
    );
  }

  /** Updates editable fields of an existing recipe document. */
  update(id: string, data: RecipeInput): Observable<void> {
    const payload: RecipeInput = {
      title: data.title,
      description: data.description,
      cuisine: data.cuisine,
      cookingTime: data.cookingTime,
      imageUrl: data.imageUrl,
      ingredients: data.ingredients,
      steps: data.steps,
      nutrition: data.nutrition,
    };

    return from(
      runInInjectionContext(this.injector, () => {
        const recipeRef = doc(this.firestore, 'recipes', id);
        return updateDoc(recipeRef, { ...payload });
      })
    );
  }

  /** Deletes a recipe document by id. */
  delete(id: string): Observable<void> {
    return from(
      runInInjectionContext(this.injector, () => {
        const recipeRef = doc(this.firestore, 'recipes', id);
        return deleteDoc(recipeRef);
      })
    );
  }
}
