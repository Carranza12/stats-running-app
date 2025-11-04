import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { PwaService } from '../../core/services/pwa.service';

@Component({
  selector: 'app-pwa-install-prompt',
  template: `
    @if (pwaService.canInstall() && isMobile()) {
      <div class="fixed bottom-4 left-4 right-4 bg-blue-600 text-white p-4 rounded-lg shadow-lg z-50">
        <div class="flex items-center justify-between">
          <div class="flex-1">
            <h3 class="font-semibold">Instalar App</h3>
            <p class="text-sm opacity-90">Instala la app para una mejor experiencia</p>
          </div>
          <div class="flex gap-2 ml-4">
            <button
              (click)="install()"
              class="bg-white text-blue-600 px-4 py-2 rounded-md font-medium hover:bg-gray-100 transition-colors"
            >
              Instalar
            </button>
            <button
              (click)="dismiss()"
              class="text-white opacity-70 hover:opacity-100 px-3 py-2"
            >
              ×
            </button>
          </div>
        </div>
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: []
})
export class PwaInstallPromptComponent {
  protected pwaService = inject(PwaService);

  isMobile(): boolean {
    return typeof window !== 'undefined' && window.innerWidth < 768;
  }

  install(): void {
    this.pwaService.installPwa();
  }

  dismiss(): void {
    this.pwaService.canInstall.set(false);
  }
}