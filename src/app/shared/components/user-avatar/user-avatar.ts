import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-user-avatar',
  standalone: false,
  styleUrl: './user-avatar.css',
  templateUrl: './user-avatar.html',
})
export class UserAvatar {
  @Input() name: string | null | undefined = '';
  @Input() photoUrl: string | null | undefined = null;
  @Input() size = 32;

  get initial(): string {
    const trimmed = this.name?.trim() ?? '';
    return trimmed ? trimmed.charAt(0).toUpperCase() : '?';
  }

  get fontSizePx(): number {
    return Math.max(11, Math.round(this.size * 0.42));
  }
}
