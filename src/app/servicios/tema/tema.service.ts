import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Preferences } from '@capacitor/preferences';

export type TemaPreferencia = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'cv_theme_preference';

@Injectable({
  providedIn: 'root',
})
export class TemaService {
  private readonly preferencia$ = new BehaviorSubject<TemaPreferencia>('system');
  private mediaQuery?: MediaQueryList;
  private mediaListener?: (e: MediaQueryListEvent) => void;

  readonly preferenciaCambios$ = this.preferencia$.asObservable();

  get preferencia(): TemaPreferencia {
    return this.preferencia$.value;
  }

  get esOscuro(): boolean {
    return document.documentElement.classList.contains('ion-palette-dark');
  }

  async init(): Promise<void> {
    const { value } = await Preferences.get({ key: STORAGE_KEY });
    const pref = this.normalizar(value);
    this.preferencia$.next(pref);
    this.aplicar(pref);
    this.escucharSistema();
  }

  async setPreferencia(pref: TemaPreferencia): Promise<void> {
    const next = this.normalizar(pref);
    this.preferencia$.next(next);
    await Preferences.set({ key: STORAGE_KEY, value: next });
    this.aplicar(next);
  }

  private normalizar(value: string | null | undefined): TemaPreferencia {
    if (value === 'light' || value === 'dark' || value === 'system') {
      return value;
    }
    return 'system';
  }

  private aplicar(pref: TemaPreferencia): void {
    const dark =
      pref === 'dark' ||
      (pref === 'system' &&
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches);

    document.documentElement.classList.toggle('ion-palette-dark', dark);
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
  }

  private escucharSistema(): void {
    if (typeof window === 'undefined') return;

    this.mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    this.mediaListener = () => {
      if (this.preferencia$.value === 'system') {
        this.aplicar('system');
      }
    };

    if (this.mediaQuery.addEventListener) {
      this.mediaQuery.addEventListener('change', this.mediaListener);
    } else {
      // Safari / WebViews antiguos
      this.mediaQuery.addListener(this.mediaListener);
    }
  }
}
