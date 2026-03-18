import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';

export type ThemeMode = 'dark' | 'light';

@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly storageKey = 'bank-udin-theme';

  readonly currentTheme = signal<ThemeMode>('dark');

  initializeTheme(): void {
    const savedTheme = this.readStoredTheme();
    this.setTheme(savedTheme ?? 'dark');
  }

  toggleTheme(): void {
    const nextTheme: ThemeMode = this.currentTheme() === 'dark' ? 'light' : 'dark';
    this.setTheme(nextTheme);
  }

  setTheme(theme: ThemeMode): void {
    this.currentTheme.set(theme);
    this.applyThemeClass(theme);
    this.storeTheme(theme);
  }

  private readStoredTheme(): ThemeMode | null {
    try {
      const stored = localStorage.getItem(this.storageKey);
      return stored === 'light' || stored === 'dark' ? stored : null;
    } catch {
      return null;
    }
  }

  private storeTheme(theme: ThemeMode): void {
    try {
      localStorage.setItem(this.storageKey, theme);
    } catch {
      // Ignore storage errors and keep in-memory theme state.
    }
  }

  private applyThemeClass(theme: ThemeMode): void {
    const root = this.document.documentElement;
    const body = this.document.body;
    const isLight = theme === 'light';

    root.classList.toggle('theme-light', isLight);
    root.classList.toggle('theme-dark', !isLight);

    body.classList.toggle('theme-light', isLight);
    body.classList.toggle('theme-dark', !isLight);
  }
}
