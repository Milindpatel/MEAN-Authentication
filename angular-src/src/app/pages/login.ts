import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { FlashService } from '../services/flash.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  template: `
    <h2 class="page-header">Login</h2>
    <form (ngSubmit)="onLoginSubmit()">
      <div class="mb-3">
        <label class="form-label" for="username">Username</label>
        <input id="username" class="form-control" [(ngModel)]="username" name="username" autocomplete="username" required>
      </div>
      <div class="mb-3">
        <label class="form-label" for="password">Password</label>
        <input id="password" type="password" class="form-control" [(ngModel)]="password" name="password"
               autocomplete="current-password" required>
      </div>
      <button type="submit" class="btn btn-primary">Login</button>
    </form>
  `,
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly flash = inject(FlashService);

  username = '';
  password = '';

  onLoginSubmit(): void {
    this.auth.authenticateUser({ username: this.username, password: this.password }).subscribe((data) => {
      if (data.success) {
        this.flash.show('You are now logged in', 'success');
        this.router.navigate(['/dashboard']);
      } else {
        this.flash.show(data.msg ?? 'Login failed', 'danger');
      }
    });
  }
}
