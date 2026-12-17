import { EnvironmentInjector, Injectable, runInInjectionContext } from '@angular/core';
import {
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
import { Observable, firstValueFrom, from, of } from 'rxjs';
import { Recipe, RecipeInput } from '../models/recipe';
import { AuthService } from './auth';

@Injectable({ providedIn: 'root' })
export class RecipeService {
  constructor(
    private firestore: Firestore,
    private authService: AuthService,
    private injector: EnvironmentInjector
  ) {}

  /** Streams all recipes ordered from newest to oldest. */
  getAll(): Observable<Recipe[]> {
    return this.runInContext(() => {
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

    return this.runInContext(() => {
      const recipesRef = collection(this.firestore, 'recipes');
      const authorQuery = query(recipesRef, where('authorId', '==', authorId));
      return collectionData(authorQuery, { idField: 'id' }) as Observable<Recipe[]>;
    });
  }

  /** Streams a single recipe document by id (or undefined if missing). */
  getById(id: string): Observable<Recipe | undefined> {
    return this.runInContext(() => {
      const recipeRef = doc(this.firestore, 'recipes', id);
      return docData(recipeRef, { idField: 'id' }) as Observable<Recipe | undefined>;
    });
  }

  /** Watches a single recipe document live by id so counters update in real time. */
  watchById(id: string): Observable<Recipe | undefined> {
    return this.getById(id);
  }

  /** Creates a new recipe attributed to the currently signed-in user. */
  create(data: RecipeInput): Observable<string> {
    return from(this.createRecipe(data));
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
      this.runInContext(() => {
        const recipeRef = doc(this.firestore, 'recipes', id);
        return updateDoc(recipeRef, { ...payload });
      })
    );
  }

  /** Deletes a recipe document by id. */
  delete(id: string): Observable<void> {
    return from(
      this.runInContext(() => {
        const recipeRef = doc(this.firestore, 'recipes', id);
        return deleteDoc(recipeRef);
      })
    );
  }

  private async createRecipe(data: RecipeInput): Promise<string> {
    const user = await firstValueFrom(this.authService.currentUser$);
    if (!user) {
      throw new Error('You must be logged in to create a recipe.');
    }

    const payload = {
      ...data,
      authorId: user.uid,
      authorName: user.displayName || user.email,
      authorPhotoURL: null,
      likesCount: 0,
      ratingAvg: 0,
      ratingCount: 0,
      createdAt: serverTimestamp(),
    };

    const ref = await this.runInContext(() =>
      addDoc(collection(this.firestore, 'recipes'), payload)
    );
    return ref.id;
  }

  private runInContext<T>(fn: () => T): T {
    return runInInjectionContext(this.injector, fn);
  }
}
