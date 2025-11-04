import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { PwaService } from '../../core/services/pwa.service';

@Component({
  selector: 'app-pwa-update-prompt',
  template: `
    @if (pwaService.updateAvailable()) {
      <div class="fixed top-4 left-4 right-4 bg-green-600 text-white p-4 rounded-lg shadow-lg z-50 md:left-auto md:right-4 md:max-w-sm">
        <div class="flex items-center justify-between">
          <div class="flex-1">
            <h3 class="font-semibold">Actualización Disponible</h3>
            <p class="text-sm opacity-90">Hay una nueva versión disponible</p>
          </div>
          <div class="flex gap-2 ml-4">
            <button
              (click)="update()"
              class="bg-white text-green-600 px-4 py-2 rounded-md font-medium hover:bg-gray-100 transition-colors"
            >
              Actualizar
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
export class PwaUpdatePromptComponent {
  protected pwaService = inject(PwaService);

  update(): void {
    this.pwaService.updatePwa();
  }

  dismiss(): void {
    this.pwaService.updateAvailable.set(false);
  }
}