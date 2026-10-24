import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { AuthService, tokenExpiry } from './services/auth.service';
import { allFieldsFilled, isValidEmail } from './services/validate';

function fakeToken(exp: number): string {
  const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '');
  return `JWT ${b64({ alg: 'HS256' })}.${b64({ sub: '1', exp })}.sig`;
}

describe('validate', () => {
  it('requires every field', () => {
    expect(allFieldsFilled({ name: 'A', email: 'a@b.co', username: 'a', password: 'x' })).toBe(true);
    expect(allFieldsFilled({ name: ' ', email: 'a@b.co', username: 'a', password: 'x' })).toBe(false);
  });

  it('checks emails', () => {
    expect(isValidEmail('a@b.co')).toBe(true);
    expect(isValidEmail('a@b')).toBe(false);
    expect(isValidEmail('not an email')).toBe(false);
  });
});

describe('tokenExpiry', () => {
  it('reads exp from a JWT', () => {
    expect(tokenExpiry(fakeToken(123))).toBe(123);
    expect(tokenExpiry('garbage')).toBeNull();
    expect(tokenExpiry(null)).toBeNull();
  });
});

describe('App', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('shows Login/Register when logged out', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const text = (fixture.nativeElement as HTMLElement).querySelector('nav')?.textContent;
    expect(text).toContain('Login');
    expect(text).not.toContain('Logout');
  });

  it('logs in, stores the token and shows the logged-in menu', async () => {
    const fixture = TestBed.createComponent(App);
    const auth = TestBed.inject(AuthService);
    const http = TestBed.inject(HttpTestingController);

    let ok = false;
    auth.authenticateUser({ username: 'alice', password: 'pw' }).subscribe((r) => (ok = r.success));
    const token = fakeToken(Date.now() / 1000 + 3600);
    http.expectOne('/users/authenticate').flush({
      success: true,
      token,
      user: { id: '1', username: 'alice', email: 'a@b.co' },
    });

    expect(ok).toBe(true);
    expect(localStorage.getItem('id_token')).toBe(token);
    expect(auth.loggedIn()).toBe(true);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('nav')?.textContent).toContain('Logout');

    auth.logout();
    expect(auth.loggedIn()).toBe(false);
    http.verify();
  });

  it('treats an expired token as logged out', () => {
    localStorage.setItem('id_token', fakeToken(Date.now() / 1000 - 10));
    expect(TestBed.inject(AuthService).loggedIn()).toBe(false);
  });

  it('turns API errors into a failed result with the server message', () => {
    const auth = TestBed.inject(AuthService);
    const http = TestBed.inject(HttpTestingController);
    let msg: string | undefined;
    auth.registerUser({ name: 'A', email: 'a@b.co', username: 'a', password: 'pw' }).subscribe((r) => (msg = r.msg));
    http.expectOne('/users/register').flush({ success: false, msg: 'Username is already taken' }, { status: 409, statusText: 'Conflict' });
    expect(msg).toBe('Username is already taken');
  });
});
