import { EnvironmentInjector, Service, inject, runInInjectionContext } from '@angular/core';
import {
  Firestore,
  collection,
  collectionData,
  deleteDoc,
  doc,
  docData,
  getDoc,
  serverTimestamp,
  setDoc,
} from '@angular/fire/firestore';
import { Observable, catchError, from, map, of, switchMap, take, throwError } from 'rxjs';
import { User } from '../models/user';
import { AuthService } from './auth';

@Service()
export class ProfileService {
  private readonly firestore = inject(Firestore);
  private readonly authService = inject(AuthService);
  private readonly injector = inject(EnvironmentInjector);

  /** Streams a user's public profile document by uid. */
  watchUser(userId: string): Observable<User | undefined> {
    if (!userId) {
      return of(undefined);
    }

    return runInInjectionContext(this.injector, () => {
      const userRef = doc(this.firestore, 'users', userId);
      return docData(userRef, { idField: 'uid' }) as Observable<User | undefined>;
    });
  }

  /** Streams the follower count for a user profile. */
  watchFollowerCount(userId: string): Observable<number> {
    if (!userId) {
      return of(0);
    }

    return runInInjectionContext(this.injector, () => {
      const followersRef = collection(this.firestore, 'users', userId, 'followers');
      return collectionData(followersRef).pipe(
        map((followers) => followers.length),
        catchError((error: unknown) => {
          console.error('watchFollowerCount failed', error);
          return of(0);
        })
      );
    });
  }

  /** Streams whether the currently signed-in user follows the target user. */
  isFollowing(userId: string): Observable<boolean> {
    if (!userId) {
      return of(false);
    }

    return this.authService.firebaseUser$.pipe(
      switchMap((firebaseUser) => {
        if (!firebaseUser || firebaseUser.uid === userId) {
          return of(false);
        }

        return runInInjectionContext(this.injector, () => {
          const followerRef = doc(this.firestore, 'users', userId, 'followers', firebaseUser.uid);
          return docData(followerRef).pipe(
            map((data) => data !== undefined),
            catchError((error: unknown) => {
              console.error('isFollowing failed', error);
              return of(false);
            })
          );
        });
      })
    );
  }

  /** Toggles follow state for the signed-in user on the target user's followers subcollection. */
  toggleFollow(userId: string): Observable<void> {
    if (!userId) {
      return throwError(() => new Error('Invalid user profile.'));
    }

    return this.authService.firebaseUser$.pipe(
      take(1),
      switchMap((fbUser) => {
        if (!fbUser) {
          return throwError(() => new Error('You must be logged in to follow a cook.'));
        }
        if (fbUser.uid === userId) {
          return throwError(() => new Error('You cannot follow your own profile.'));
        }

        return from(
          runInInjectionContext(this.injector, async () => {
            const followerRef = doc(this.firestore, 'users', userId, 'followers', fbUser.uid);
            const followerSnapshot = await getDoc(followerRef);

            if (followerSnapshot.exists()) {
              await deleteDoc(followerRef);
            } else {
              await setDoc(followerRef, {
                followerId: fbUser.uid,
                followedAt: serverTimestamp(),
              });
            }
          })
        );
      })
    );
  }
}
