import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { FlashService } from '../services/flash.service';
import { RegisterForm, allFieldsFilled, isValidEmail } from '../services/validate';

@Component({
  selector: 'app-register',
  imports: [FormsModule],
  template: `
    <h2 class="page-header">Register</h2>
    <form (ngSubmit)="onRegisterSubmit()">
      <div class="mb-3">
        <label class="form-label" for="name">Name</label>
        <input id="name" class="form-control" [(ngModel)]="user.name" name="name" autocomplete="name">
      </div>
      <div class="mb-3">
        <label class="form-label" for="username">Username</label>
        <input id="username" class="form-control" [(ngModel)]="user.username" name="username" autocomplete="username">
      </div>
      <div class="mb-3">
        <label class="form-label" for="email">Email</label>
        <input id="email" type="email" class="form-control" [(ngModel)]="user.email" name="email" autocomplete="email">
      </div>
      <div class="mb-3">
        <label class="form-label" for="password">Password</label>
        <input id="password" type="password" class="form-control" [(ngModel)]="user.password" name="password"
               autocomplete="new-password">
        <div class="form-text">At least 8 characters.</div>
      </div>
      <button type="submit" class="btn btn-primary">Submit</button>
    </form>
  `,
})
export class Register {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly flash = inject(FlashService);

  user: RegisterForm = { name: '', email: '', username: '', password: '' };

  onRegisterSubmit(): void {
    if (!allFieldsFilled(this.user)) {
      this.flash.show('Please fill in all fields', 'danger', 3000);
      return;
    }
    if (!isValidEmail(this.user.email)) {
      this.flash.show('Please use a valid email', 'danger', 3000);
      return;
    }
    this.auth.registerUser(this.user).subscribe((data) => {
      if (data.success) {
        this.flash.show('You are now registered and can log in', 'success', 3000);
        this.router.navigate(['/login']);
      } else {
        this.flash.show(data.msg ?? 'Something went wrong', 'danger', 3000);
      }
    });
  }
}
