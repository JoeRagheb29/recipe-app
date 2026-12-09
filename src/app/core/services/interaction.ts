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
  runTransaction,
  serverTimestamp,
  updateDoc,
} from '@angular/fire/firestore';
import { Observable, catchError, from, map, of, switchMap, take, throwError } from 'rxjs';
import { Comment } from '../models/comment';
import { Review } from '../models/review';
import { AuthService } from './auth';

@Service()
export class InteractionService {
  private readonly firestore = inject(Firestore);
  private readonly authService = inject(AuthService);
  private readonly injector = inject(EnvironmentInjector);

  /** Watches whether the currently signed-in user has liked the given recipe. */
  isLiked(recipeId: string): Observable<boolean> {
    return this.authService.firebaseUser$.pipe(
      switchMap((fbUser) => {
        if (!fbUser) {
          return of(false);
        }

        return runInInjectionContext(this.injector, () => {
          const likeRef = doc(this.firestore, 'recipes', recipeId, 'likes', fbUser.uid);
          return docData(likeRef).pipe(map((data) => data !== undefined));
        });
      })
    );
  }

  /** Atomically toggles the current user's like and updates the recipe likesCount. */
  toggleLike(recipeId: string): Observable<void> {
    return this.authService.currentUser$.pipe(
      take(1),
      switchMap((user) => {
        if (!user) {
          return throwError(() => new Error('You must be logged in to like a recipe.'));
        }

        return from(
          runInInjectionContext(this.injector, () =>
            runTransaction(this.firestore, async (transaction) => {
              const recipeRef = doc(this.firestore, 'recipes', recipeId);
              const likeRef = doc(this.firestore, 'recipes', recipeId, 'likes', user.uid);

              const [likeSnap, recipeSnap] = await Promise.all([
                transaction.get(likeRef),
                transaction.get(recipeRef),
              ]);

              if (!recipeSnap.exists()) {
                throw new Error('Recipe not found.');
              }

              const currentLikes = Number(recipeSnap.data()['likesCount'] ?? 0);

              if (likeSnap.exists()) {
                transaction.delete(likeRef);
                transaction.update(recipeRef, {
                  likesCount: Math.max(0, currentLikes - 1),
                });
              } else {
                transaction.set(likeRef, { createdAt: serverTimestamp() });
                transaction.update(recipeRef, {
                  likesCount: currentLikes + 1,
                });
              }
            })
          )
        );
      })
    );
  }

  /** Streams all reviews for a recipe ordered by most recently updated first. */
  watchReviews(recipeId: string): Observable<Review[]> {
    return runInInjectionContext(this.injector, () => {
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

        return runInInjectionContext(this.injector, () => {
          const reviewRef = doc(this.firestore, 'recipes', recipeId, 'reviews', fbUser.uid);
          return docData(reviewRef) as Observable<Review | undefined>;
        });
      })
    );
  }

  /** Atomically creates or updates the current user's review and recomputes recipe rating stats. */
  saveReview(recipeId: string, rating: number, text: string): Observable<void> {
    const clampedRating = Math.min(5, Math.max(1, Math.round(rating)));
    const trimmedText = text.trim();

    return this.authService.currentUser$.pipe(
      take(1),
      switchMap((user) => {
        if (!user) {
          return throwError(() => new Error('You must be logged in to post a review.'));
        }

        return from(
          runInInjectionContext(this.injector, () =>
            runTransaction(this.firestore, async (transaction) => {
              const recipeRef = doc(this.firestore, 'recipes', recipeId);
              const reviewRef = doc(this.firestore, 'recipes', recipeId, 'reviews', user.uid);

              const [reviewSnap, recipeSnap] = await Promise.all([
                transaction.get(reviewRef),
                transaction.get(recipeRef),
              ]);

              if (!recipeSnap.exists()) {
                throw new Error('Recipe not found.');
              }

              const recipeData = recipeSnap.data();
              const prevCount = Number(recipeData['ratingCount'] ?? 0);
              const prevAvg = Number(recipeData['ratingAvg'] ?? 0);
              const prevSum = prevAvg * prevCount;

              let newCount: number;
              let newSum: number;
              let createdAtValue: FieldValue | unknown = serverTimestamp();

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

              transaction.set(reviewRef, {
                userId: user.uid,
                userName: user.displayName || user.email,
                userPhotoURL: user.photoURL ?? null,
                rating: clampedRating,
                text: trimmedText,
                createdAt: createdAtValue,
                updatedAt: serverTimestamp(),
              });

              transaction.update(recipeRef, {
                ratingAvg: newAvg,
                ratingCount: newCount,
              });
            })
          )
        );
      })
    );
  }

  /** Streams all comments for a recipe ordered oldest first. */
  watchComments(recipeId: string): Observable<Comment[]> {
    return runInInjectionContext(this.injector, () => {
      const commentsRef = collection(this.firestore, 'recipes', recipeId, 'comments');
      const commentsQuery = query(commentsRef, orderBy('createdAt', 'asc'));
      return collectionData(commentsQuery, { idField: 'id' }) as Observable<Comment[]>;
    });
  }

  /** Adds a new comment attributed to the current user. */
  addComment(recipeId: string, text: string): Observable<string> {
    const trimmedText = text.trim();

    return this.authService.currentUser$.pipe(
      take(1),
      switchMap((user) => {
        if (!user) {
          return throwError(() => new Error('You must be logged in to post a comment.'));
        }

        const payload: Omit<Comment, 'id' | 'createdAt' | 'editedAt'> & { createdAt: FieldValue } =
          {
            userId: user.uid,
            userName: user.displayName || user.email,
            userPhotoURL: user.photoURL ?? null,
            text: trimmedText,
            createdAt: serverTimestamp(),
          };

        return from(
          runInInjectionContext(this.injector, () =>
            addDoc(collection(this.firestore, 'recipes', recipeId, 'comments'), payload)
          )
        ).pipe(map((ref) => ref.id));
      })
    );
  }

  /** Edits an existing comment's text and records editedAt. */
  editComment(recipeId: string, commentId: string, text: string): Observable<void> {
    return from(
      runInInjectionContext(this.injector, () => {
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
      runInInjectionContext(this.injector, () => {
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

        return runInInjectionContext(this.injector, () => {
          const savedRef = doc(this.firestore, 'users', fbUser.uid, 'saved', recipeId);
          return docData(savedRef).pipe(
            map((data) => data !== undefined),
            catchError((error: unknown) => {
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
    return this.authService.currentUser$.pipe(
      take(1),
      switchMap((user) => {
        if (!user) {
          return throwError(() => new Error('You must be logged in to save a recipe.'));
        }

        return from(
          runInInjectionContext(this.injector, () =>
            runTransaction(this.firestore, async (transaction) => {
              const savedRef = doc(this.firestore, 'users', user.uid, 'saved', recipeId);
              const savedSnap = await transaction.get(savedRef);

              if (savedSnap.exists()) {
                transaction.delete(savedRef);
              } else {
                transaction.set(savedRef, {
                  recipeId,
                  savedAt: serverTimestamp(),
                });
              }
            })
          )
        );
      })
    );
  }

  /** Streams the currently signed-in user's saved recipe ids ordered newest saved first. */
  watchSavedIds(): Observable<string[]> {
    return this.authService.firebaseUser$.pipe(
      switchMap((fbUser) => {
        if (!fbUser) {
          return of([]);
        }

        return runInInjectionContext(this.injector, () => {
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
}
