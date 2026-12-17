import { EnvironmentInjector, Injectable, runInInjectionContext } from '@angular/core';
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
import { Observable, catchError, firstValueFrom, from, map, of, switchMap } from 'rxjs';
import { User } from '../models/user';
import { AuthService } from './auth';

@Injectable({ providedIn: 'root' })
export class ProfileService {
  constructor(
    private firestore: Firestore,
    private authService: AuthService,
    private injector: EnvironmentInjector
  ) {}

  /** Streams a user's public profile document by uid. */
  watchUser(userId: string): Observable<User | undefined> {
    if (!userId) {
      return of(undefined);
    }

    return this.runInContext(() => {
      const userRef = doc(this.firestore, 'users', userId);
      return docData(userRef, { idField: 'uid' }) as Observable<User | undefined>;
    });
  }

  /** Streams the follower count for a user profile. */
  watchFollowerCount(userId: string): Observable<number> {
    if (!userId) {
      return of(0);
    }

    return this.runInContext(() => {
      const followersRef = collection(this.firestore, 'users', userId, 'followers');
      return collectionData(followersRef).pipe(
        map((followers) => followers.length),
        catchError((error) => {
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

        return this.runInContext(() => {
          const followerRef = doc(this.firestore, 'users', userId, 'followers', firebaseUser.uid);
          return docData(followerRef).pipe(
            map((data) => data !== undefined),
            catchError((error) => {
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
    return from(this.updateFollow(userId));
  }

  private async updateFollow(userId: string): Promise<void> {
    if (!userId) {
      throw new Error('Invalid user profile.');
    }

    const fbUser = await firstValueFrom(this.authService.firebaseUser$);
    if (!fbUser) {
      throw new Error('You must be logged in to follow a cook.');
    }
    if (fbUser.uid === userId) {
      throw new Error('You cannot follow your own profile.');
    }

    await this.runInContext(async () => {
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
    });
  }

  private runInContext<T>(fn: () => T): T {
    return runInInjectionContext(this.injector, fn);
  }
}
