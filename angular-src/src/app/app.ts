import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './services/auth.service';
import { FlashService } from './services/flash.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
})
export class App {
  protected readonly auth = inject(AuthService);
  protected readonly flash = inject(FlashService);
  private readonly router = inject(Router);

  logout(): void {
    this.auth.logout();
    this.flash.show('You are logged out', 'success', 3000);
    this.router.navigate(['/login']);
  }
}
