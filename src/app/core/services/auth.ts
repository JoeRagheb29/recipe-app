import { EnvironmentInjector, Injectable, runInInjectionContext } from '@angular/core';
import {
  Auth,
  User as FirebaseUser,
  authState,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from '@angular/fire/auth';
import {
  Firestore,
  Timestamp,
  doc,
  docData,
  serverTimestamp,
  setDoc,
} from '@angular/fire/firestore';
import { Observable, catchError, from, map, of, shareReplay, switchMap, throwError } from 'rxjs';
import { User } from '../models/user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  firebaseUser$: Observable<FirebaseUser | null>;
  isLoggedIn$: Observable<boolean>;
  currentUser$: Observable<User | null>;

  constructor(
    private auth: Auth,
    private firestore: Firestore,
    private injector: EnvironmentInjector
  ) {
    this.firebaseUser$ = authState(this.auth);

    this.isLoggedIn$ = this.firebaseUser$.pipe(map((fbUser) => fbUser !== null));

    // Whenever Firebase Auth user changes, load their profile document from Firestore.
    this.currentUser$ = this.firebaseUser$.pipe(
      switchMap((fbUser) => {
        if (!fbUser) {
          return of(null);
        }

        return this.runInContext(() => {
          const userRef = doc(this.firestore, 'users', fbUser.uid);
          return docData(userRef, { idField: 'uid' }).pipe(
            map((data) => (data ? (data as User) : this.fallbackUser(fbUser))),
            catchError(() => of(this.fallbackUser(fbUser)))
          );
        });
      }),
      shareReplay({ bufferSize: 1, refCount: true })
    );
  }

  isLoggedIn(): boolean {
    return this.auth.currentUser !== null;
  }

  register(email: string, password: string, displayName: string): Observable<void> {
    return from(this.createAccount(email, password, displayName)).pipe(
      catchError((error) => throwError(() => new Error(this.mapAuthError(error))))
    );
  }

  login(email: string, password: string): Observable<void> {
    return from(
      this.runInContext(() => signInWithEmailAndPassword(this.auth, email.trim(), password))
    ).pipe(
      map(() => undefined),
      catchError((error) => throwError(() => new Error(this.mapAuthError(error))))
    );
  }

  logout(): Observable<void> {
    return from(this.runInContext(() => signOut(this.auth))).pipe(
      catchError((error) => throwError(() => new Error(this.mapAuthError(error))))
    );
  }

  private async createAccount(
    email: string,
    password: string,
    displayName: string
  ): Promise<void> {
    const trimmedName = displayName.trim();
    const trimmedEmail = email.trim();

    const credential = await this.runInContext(() =>
      createUserWithEmailAndPassword(this.auth, trimmedEmail, password)
    );

    await this.runInContext(() =>
      updateProfile(credential.user, { displayName: trimmedName })
    );

    const newUser = {
      uid: credential.user.uid,
      email: credential.user.email ?? trimmedEmail,
      displayName: trimmedName,
      createdAt: serverTimestamp(),
    };

    await this.runInContext(() => {
      const userRef = doc(this.firestore, 'users', credential.user.uid);
      return setDoc(userRef, newUser);
    });
  }

  private fallbackUser(fbUser: FirebaseUser): User {
    return {
      uid: fbUser.uid,
      email: fbUser.email ?? '',
      displayName: fbUser.displayName ?? '',
      photoURL: fbUser.photoURL ?? undefined,
      createdAt: Timestamp.now(),
    };
  }

  private mapAuthError(error: unknown): string {
    const code = (error as { code?: string })?.code ?? '';

    switch (code) {
      case 'auth/wrong-password':
        return 'Incorrect password. Please try again.';
      case 'auth/user-not-found':
        return 'No account found with this email.';
      case 'auth/invalid-credential':
        return 'Invalid email or password.';
      case 'auth/email-already-in-use':
        return 'An account with this email already exists.';
      case 'auth/weak-password':
        return 'Password is too weak. Use at least 8 characters.';
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/too-many-requests':
        return 'Too many attempts. Please try again later.';
      case 'auth/network-request-failed':
        return 'Network error. Check your connection and try again.';
      default:
        return 'Something went wrong. Please try again.';
    }
  }

  // AngularFire requires Firebase calls inside async code to run in an injection context.
  private runInContext<T>(fn: () => T): T {
    return runInInjectionContext(this.injector, fn);
  }
}
