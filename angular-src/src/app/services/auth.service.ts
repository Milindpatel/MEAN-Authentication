import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, of, tap } from 'rxjs';
import { RegisterForm } from './validate';

export interface User {
  id: string;
  name?: string;
  username: string;
  email: string;
}

export interface ApiResult {
  success: boolean;
  msg?: string;
  token?: string;
  user?: User;
}

const TOKEN_KEY = 'id_token';
const USER_KEY = 'user';

/** Seconds-since-epoch expiry from a JWT, or null if it can't be read. */
export function tokenExpiry(token: string | null): number | null {
  const payload = token?.replace(/^JWT /, '').split('.')[1];
  if (!payload) return null;
  try {
    const json = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    return typeof json.exp === 'number' ? json.exp : null;
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly token = signal<string | null>(localStorage.getItem(TOKEN_KEY));

  readonly loggedIn = computed(() => {
    const exp = tokenExpiry(this.token());
    return exp !== null && exp * 1000 > Date.now();
  });

  registerUser(user: RegisterForm): Observable<ApiResult> {
    return this.http.post<ApiResult>('/users/register', user).pipe(catchError(toResult));
  }

  authenticateUser(credentials: { username: string; password: string }): Observable<ApiResult> {
    return this.http.post<ApiResult>('/users/authenticate', credentials).pipe(
      tap((res) => res.success && res.token && res.user && this.storeUserData(res.token, res.user)),
      catchError(toResult),
    );
  }

  getProfile(): Observable<{ user: User }> {
    const headers = new HttpHeaders({ Authorization: this.token() ?? '' });
    return this.http.get<{ user: User }>('/users/profile', { headers });
  }

  storeUserData(token: string, user: User): void {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    this.token.set(token);
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.token.set(null);
  }
}

/** The API answers errors with { success: false, msg }; surface that instead of throwing. */
function toResult(err: HttpErrorResponse): Observable<ApiResult> {
  return of({ success: false, msg: err.error?.msg ?? 'Something went wrong' });
}
