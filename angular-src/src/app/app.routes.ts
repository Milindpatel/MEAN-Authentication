import { Routes } from '@angular/router';
import { authGuard } from './auth.guard';
import { Dashboard } from './pages/dashboard';
import { Home } from './pages/home';
import { Login } from './pages/login';
import { Profile } from './pages/profile';
import { Register } from './pages/register';

export const routes: Routes = [
  { path: '', component: Home, title: 'MEAN Auth App' },
  { path: 'register', component: Register, title: 'Register' },
  { path: 'login', component: Login, title: 'Login' },
  { path: 'dashboard', component: Dashboard, canActivate: [authGuard], title: 'Dashboard' },
  { path: 'profile', component: Profile, canActivate: [authGuard], title: 'Profile' },
  { path: '**', redirectTo: '' },
];
