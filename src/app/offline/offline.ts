import { Component, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-offline',
  imports: [CommonModule],
  template: `
    <div class="min-h-screen bg-gray-900 flex items-center justify-center px-4">
      <div class="max-w-md w-full bg-gray-800 rounded-lg shadow-xl p-8 text-center">
        <div class="mb-6">
          <svg class="mx-auto h-16 w-16 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18.364 5.636l-12.728 12.728m0 0L5.636 18.364m12.728-12.728L18.364 5.636zM12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15h2v2h-2v-2zm0-10h2v8h-2V7z" />
          </svg>
        </div>

        <h1 class="text-2xl font-bold text-white mb-4">
          Sin conexión
        </h1>

        <p class="text-gray-300 mb-6">
          Parece que has perdido la conexión a internet. No te preocupes, puedes continuar usando la aplicación con los datos que ya tienes guardados.
        </p>

        <div class="space-y-4">
          <button
            (click)="retryConnection()"
            class="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-lg transition-colors duration-200"
          >
            Reintentar conexión
          </button>

          <button
            (click)="goToDashboard()"
            class="w-full bg-gray-700 hover:bg-gray-600 text-white font-medium py-3 px-4 rounded-lg transition-colors duration-200"
          >
            Ir al Dashboard
          </button>
        </div>

        <div class="mt-6 text-sm text-gray-400">
          <p class="font-medium mb-2">Funcionalidades disponibles sin conexión:</p>
          <ul class="space-y-1">
            <li>• ✅ Ver entrenamientos guardados</li>
            <li>• ✅ Ver estadísticas y gráficos</li>
            <li>• ✅ Navegar entre secciones</li>
            <li>• ❌ Crear nuevos entrenamientos</li>
            <li>• ❌ Editar entrenamientos existentes</li>
            <li>• ❌ Subir fotos</li>
          </ul>
          <p class="mt-3 text-xs">
            Para crear o editar entrenamientos, necesitas conexión a internet.
          </p>
        </div>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: []
})
export class OfflineComponent {
  retryConnection() {
    window.location.reload();
  }

  goToDashboard() {
    window.location.href = '/dashboard';
  }
}