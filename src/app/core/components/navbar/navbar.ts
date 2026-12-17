import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Observable, Subscription } from 'rxjs';
import { User } from '../../models/user';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-navbar',
  standalone: false,
  styleUrl: './navbar.css',
  templateUrl: './navbar.html',
})
export class Navbar implements OnInit, OnDestroy {
  currentUser$: Observable<User | null>;
  isRecipesActive = false;

  private subscriptions = new Subscription();

  constructor(
    private authService: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {
    this.currentUser$ = this.authService.currentUser$;
  }

  ngOnInit(): void {
    this.isRecipesActive = this.checkRecipesRoute(this.router.url);

    this.subscriptions.add(
      this.router.events.subscribe((event) => {
        if (event instanceof NavigationEnd) {
          this.isRecipesActive = this.checkRecipesRoute(event.urlAfterRedirects);
          this.cdr.markForCheck();
        }
      })
    );
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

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
    this.subscriptions.add(
      this.authService.logout().subscribe({
        next: () => {
          this.router.navigate(['/auth/login']);
        },
      })
    );
  }

  private checkRecipesRoute(url: string): boolean {
    const path = url.split('?')[0].split('#')[0];
    return (
      path === '/recipes' || (path.startsWith('/recipes/') && !path.startsWith('/recipes/manage'))
    );
  }
}
