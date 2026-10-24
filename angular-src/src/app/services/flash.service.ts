import { Injectable, signal } from '@angular/core';

export interface Flash {
  text: string;
  kind: 'success' | 'danger';
}

/** One dismissable message shown above the page content. */
@Injectable({ providedIn: 'root' })
export class FlashService {
  readonly message = signal<Flash | null>(null);
  private timer?: ReturnType<typeof setTimeout>;

  show(text: string, kind: Flash['kind'], timeoutMs = 4000): void {
    clearTimeout(this.timer);
    this.message.set({ text, kind });
    this.timer = setTimeout(() => this.message.set(null), timeoutMs);
  }

  clear(): void {
    clearTimeout(this.timer);
    this.message.set(null);
  }
}
