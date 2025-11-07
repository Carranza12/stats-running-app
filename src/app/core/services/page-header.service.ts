import { Injectable, signal } from '@angular/core';

export interface PageHeaderConfig {
  title: string;
  subtitle?: string;
  showBackButton?: boolean;
  showOnMobile?: boolean;
  showOnDesktop?: boolean;
  showHeader?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class PageHeaderService {
  private headerConfig = signal<PageHeaderConfig | null>(null);

  // Getter para el config actual
  get config() {
    return this.headerConfig;
  }

  // Configurar el header para una página
  setHeader(config: PageHeaderConfig) {
    this.headerConfig.set(config);
  }

  // Ocultar el header
  hideHeader() {
    this.headerConfig.set(null);
  }

  // Resetear configuración (útil al cambiar de ruta)
  resetHeader() {
    this.headerConfig.set(null);
  }
}