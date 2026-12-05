import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { Observable, filter, map, startWith } from 'rxjs';
import { User } from '../../models/user';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-navbar',
  standalone: false,
  styleUrl: './navbar.css',
  templateUrl: './navbar.html',
})
export class Navbar {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly currentUser$: Observable<User | null> = this.authService.currentUser$;

  readonly isRecipesActive = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => this.checkRecipesRoute(event.urlAfterRedirects)),
      startWith(this.checkRecipesRoute(this.router.url))
    ),
    { initialValue: this.checkRecipesRoute(this.router.url) }
  );

  getInitials(displayName: string | null | undefined): string {
    const trimmed = displayName?.trim() ?? '';
    if (!trimmed) {
      return 'S';
    }

    const parts = trimmed.split(/\s+/);
    if (parts.length === 1) {
      return parts[0].charAt(0).toUpperCase();
    }

    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }

  onLogout(): void {
    this.authService
      .logout()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          void this.router.navigate(['/auth/login']);
        },
      });
  }

  private checkRecipesRoute(url: string): boolean {
    const path = url.split('?')[0].split('#')[0];
    return (
      path === '/recipes' || (path.startsWith('/recipes/') && !path.startsWith('/recipes/manage'))
    );
  }
}
