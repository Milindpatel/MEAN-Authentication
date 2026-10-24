import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService, User } from '../services/auth.service';
import { FlashService } from '../services/flash.service';

@Component({
  selector: 'app-profile',
  template: `
    @if (user(); as u) {
      <h2 class="page-header">{{ u.name || u.username }}</h2>
      <ul class="list-group">
        <li class="list-group-item">Username: {{ u.username }}</li>
        <li class="list-group-item">Email: {{ u.email }}</li>
      </ul>
    }
  `,
})
export class Profile {
  protected readonly user = signal<User | null>(null);

  constructor() {
    const auth = inject(AuthService);
    const router = inject(Router);
    const flash = inject(FlashService);
    auth.getProfile().subscribe({
      next: (res) => this.user.set(res.user),
      error: () => {
        auth.logout();
        flash.show('Your session has expired, please log in again', 'danger');
        router.navigate(['/login']);
      },
    });
  }
}
