import { EnvironmentInjector, Injectable, runInInjectionContext } from '@angular/core';
import {
  Firestore,
  addDoc,
  collection,
  collectionData,
  deleteDoc,
  doc,
  docData,
  getDoc,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from '@angular/fire/firestore';
import { Observable, catchError, firstValueFrom, from, map, of, switchMap } from 'rxjs';
import { Comment } from '../models/comment';
import { Review } from '../models/review';
import { AuthService } from './auth';

@Injectable({ providedIn: 'root' })
export class InteractionService {
  constructor(
    private firestore: Firestore,
    private authService: AuthService,
    private injector: EnvironmentInjector
  ) {}

  /** Watches whether the currently signed-in user has liked the given recipe. */
  isLiked(recipeId: string): Observable<boolean> {
    return this.authService.firebaseUser$.pipe(
      switchMap((fbUser) => {
        if (!fbUser) {
          return of(false);
        }

        return this.runInContext(() => {
          const likeRef = doc(this.firestore, 'recipes', recipeId, 'likes', fbUser.uid);
          return docData(likeRef).pipe(map((data) => data !== undefined));
        });
      })
    );
  }

  /** Toggles the current user's like and updates the recipe likesCount. */
  toggleLike(recipeId: string): Observable<void> {
    return from(this.updateLike(recipeId));
  }

  /** Streams all reviews for a recipe ordered by most recently updated first. */
  watchReviews(recipeId: string): Observable<Review[]> {
    return this.runInContext(() => {
      const reviewsRef = collection(this.firestore, 'recipes', recipeId, 'reviews');
      const reviewsQuery = query(reviewsRef, orderBy('updatedAt', 'desc'));
      return collectionData(reviewsQuery) as Observable<Review[]>;
    });
  }

  /** Streams the current user's review for a recipe (or undefined when absent/logged out). */
  getMyReview(recipeId: string): Observable<Review | undefined> {
    return this.authService.firebaseUser$.pipe(
      switchMap((fbUser) => {
        if (!fbUser) {
          return of(undefined);
        }

        return this.runInContext(() => {
          const reviewRef = doc(this.firestore, 'recipes', recipeId, 'reviews', fbUser.uid);
          return docData(reviewRef) as Observable<Review | undefined>;
        });
      })
    );
  }

  /** Creates or updates the current user's review and updates recipe rating stats. */
  saveReview(recipeId: string, rating: number, text: string): Observable<void> {
    return from(this.upsertReview(recipeId, rating, text));
  }

  /** Streams all comments for a recipe ordered oldest first. */
  watchComments(recipeId: string): Observable<Comment[]> {
    return this.runInContext(() => {
      const commentsRef = collection(this.firestore, 'recipes', recipeId, 'comments');
      const commentsQuery = query(commentsRef, orderBy('createdAt', 'asc'));
      return collectionData(commentsQuery, { idField: 'id' }) as Observable<Comment[]>;
    });
  }

  /** Adds a new comment attributed to the current user. */
  addComment(recipeId: string, text: string): Observable<string> {
    return from(this.createComment(recipeId, text));
  }

  /** Edits an existing comment's text and records editedAt. */
  editComment(recipeId: string, commentId: string, text: string): Observable<void> {
    return from(
      this.runInContext(() => {
        const commentRef = doc(this.firestore, 'recipes', recipeId, 'comments', commentId);
        return updateDoc(commentRef, {
          text: text.trim(),
          editedAt: serverTimestamp(),
        });
      })
    );
  }

  /** Deletes an existing comment document. */
  deleteComment(recipeId: string, commentId: string): Observable<void> {
    return from(
      this.runInContext(() => {
        const commentRef = doc(this.firestore, 'recipes', recipeId, 'comments', commentId);
        return deleteDoc(commentRef);
      })
    );
  }

  /** Watches whether the currently signed-in user has saved the given recipe. */
  isSaved(recipeId: string): Observable<boolean> {
    return this.authService.firebaseUser$.pipe(
      switchMap((fbUser) => {
        if (!fbUser) {
          return of(false);
        }

        return this.runInContext(() => {
          const savedRef = doc(this.firestore, 'users', fbUser.uid, 'saved', recipeId);
          return docData(savedRef).pipe(
            map((data) => data !== undefined),
            catchError((error) => {
              console.error('isSaved failed', error);
              return of(false);
            })
          );
        });
      })
    );
  }

  /** Toggles saving the given recipe in the current user's saved subcollection. */
  toggleSave(recipeId: string): Observable<void> {
    return from(this.updateSaved(recipeId));
  }

  /** Streams the currently signed-in user's saved recipe ids ordered newest saved first. */
  watchSavedIds(): Observable<string[]> {
    return this.authService.firebaseUser$.pipe(
      switchMap((fbUser) => {
        if (!fbUser) {
          return of([]);
        }

        return this.runInContext(() => {
          const savedRef = collection(this.firestore, 'users', fbUser.uid, 'saved');
          const savedQuery = query(savedRef, orderBy('savedAt', 'desc'));
          return collectionData(savedQuery, { idField: 'id' }).pipe(
            map((docs) =>
              docs
                .map((item) => {
                  const record = item as { id?: string; recipeId?: string };
                  return record.recipeId ?? record.id ?? '';
                })
                .filter((id) => id.length > 0)
            )
          );
        });
      })
    );
  }

  private async updateLike(recipeId: string): Promise<void> {
    const user = await firstValueFrom(this.authService.currentUser$);
    if (!user) {
      throw new Error('You must be logged in to like a recipe.');
    }

    await this.runInContext(async () => {
      const recipeRef = doc(this.firestore, 'recipes', recipeId);
      const likeRef = doc(this.firestore, 'recipes', recipeId, 'likes', user.uid);

      const recipeSnap = await getDoc(recipeRef);
      if (!recipeSnap.exists()) {
        throw new Error('Recipe not found.');
      }

      const likeSnap = await getDoc(likeRef);
      const currentLikes = Number(recipeSnap.data()['likesCount'] ?? 0);

      if (likeSnap.exists()) {
        await deleteDoc(likeRef);
        await updateDoc(recipeRef, { likesCount: Math.max(0, currentLikes - 1) });
      } else {
        await setDoc(likeRef, { createdAt: serverTimestamp() });
        await updateDoc(recipeRef, { likesCount: currentLikes + 1 });
      }
    });
  }

  private async upsertReview(recipeId: string, rating: number, text: string): Promise<void> {
    const user = await firstValueFrom(this.authService.currentUser$);
    if (!user) {
      throw new Error('You must be logged in to post a review.');
    }

    const clampedRating = Math.min(5, Math.max(1, Math.round(rating)));
    const trimmedText = text.trim();

    await this.runInContext(async () => {
      const recipeRef = doc(this.firestore, 'recipes', recipeId);
      const reviewRef = doc(this.firestore, 'recipes', recipeId, 'reviews', user.uid);

      const recipeSnap = await getDoc(recipeRef);
      if (!recipeSnap.exists()) {
        throw new Error('Recipe not found.');
      }

      const reviewSnap = await getDoc(reviewRef);
      const recipeData = recipeSnap.data();
      const prevCount = Number(recipeData['ratingCount'] ?? 0);
      const prevAvg = Number(recipeData['ratingAvg'] ?? 0);
      const prevSum = prevAvg * prevCount;

      let newCount: number;
      let newSum: number;
      let createdAtValue: unknown = serverTimestamp();

      if (reviewSnap.exists()) {
        const existing = reviewSnap.data();
        const oldRating = Number(existing['rating'] ?? 0);
        newCount = Math.max(1, prevCount);
        newSum = prevSum - oldRating + clampedRating;
        if (existing['createdAt']) {
          createdAtValue = existing['createdAt'];
        }
      } else {
        newCount = prevCount + 1;
        newSum = prevSum + clampedRating;
      }

      const newAvg =
        newCount > 0 ? Math.max(0, Math.round((newSum / newCount) * 100) / 100) : 0;

      await setDoc(reviewRef, {
        userId: user.uid,
        userName: user.displayName || user.email,
        userPhotoURL: user.photoURL ?? null,
        rating: clampedRating,
        text: trimmedText,
        createdAt: createdAtValue,
        updatedAt: serverTimestamp(),
      });

      await updateDoc(recipeRef, {
        ratingAvg: newAvg,
        ratingCount: newCount,
      });
    });
  }

  private async createComment(recipeId: string, text: string): Promise<string> {
    const user = await firstValueFrom(this.authService.currentUser$);
    if (!user) {
      throw new Error('You must be logged in to post a comment.');
    }

    const payload = {
      userId: user.uid,
      userName: user.displayName || user.email,
      userPhotoURL: user.photoURL ?? null,
      text: text.trim(),
      createdAt: serverTimestamp(),
    };

    const ref = await this.runInContext(() =>
      addDoc(collection(this.firestore, 'recipes', recipeId, 'comments'), payload)
    );
    return ref.id;
  }

  private async updateSaved(recipeId: string): Promise<void> {
    const user = await firstValueFrom(this.authService.currentUser$);
    if (!user) {
      throw new Error('You must be logged in to save a recipe.');
    }

    await this.runInContext(async () => {
      const savedRef = doc(this.firestore, 'users', user.uid, 'saved', recipeId);
      const savedSnap = await getDoc(savedRef);

      if (savedSnap.exists()) {
        await deleteDoc(savedRef);
      } else {
        await setDoc(savedRef, {
          recipeId,
          savedAt: serverTimestamp(),
        });
      }
    });
  }

  private runInContext<T>(fn: () => T): T {
    return runInInjectionContext(this.injector, fn);
  }
}
