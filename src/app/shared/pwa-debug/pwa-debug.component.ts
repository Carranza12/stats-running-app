import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PwaService } from '../../services/pwa.service';

@Component({
  selector: 'app-pwa-debug',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="fixed bottom-4 right-4 bg-black/90 text-white p-4 rounded-lg text-xs font-mono max-w-sm z-50" *ngIf="showDebug">
      <div class="flex justify-between items-center mb-2">
        <h3 class="font-bold">PWA Debug</h3>
        <button (click)="toggleDebug()" class="text-gray-400 hover:text-white">×</button>
      </div>
      <div class="space-y-1">
        <div>Can Install: <span [class]="diagnostics.canInstall ? 'text-green-400' : 'text-red-400'">{{diagnostics.canInstall}}</span></div>
        <div>Online: <span [class]="diagnostics.isOnline ? 'text-green-400' : 'text-red-400'">{{diagnostics.isOnline}}</span></div>
        <div>Standalone: <span [class]="diagnostics.isStandalone ? 'text-green-400' : 'text-red-400'">{{diagnostics.isStandalone}}</span></div>
        <div>SW Enabled: <span [class]="diagnostics.swUpdateEnabled ? 'text-green-400' : 'text-red-400'">{{diagnostics.swUpdateEnabled}}</span></div>
        <div>Has Prompt: <span [class]="diagnostics.hasDeferredPrompt ? 'text-green-400' : 'text-red-400'">{{diagnostics.hasDeferredPrompt}}</span></div>
        <div>Update Available: <span [class]="diagnostics.updateAvailable ? 'text-yellow-400' : 'text-gray-400'">{{diagnostics.updateAvailable}}</span></div>
        <div>Window Width: <span class="text-blue-400">{{diagnostics.windowWidth}}px</span></div>
        <div>Desktop View: <span [class]="diagnostics.isDesktopView ? 'text-green-400' : 'text-red-400'">{{diagnostics.isDesktopView}}</span></div>
        <div>Can Show Button: <span [class]="diagnostics.canShowInstallButton ? 'text-green-400' : 'text-red-400'">{{diagnostics.canShowInstallButton}}</span></div>
      </div>
      <div class="flex flex-col gap-1 mt-2">
        <button
          (click)="checkManifest()"
          class="bg-blue-600 hover:bg-blue-700 px-2 py-1 rounded text-xs">
          Check Manifest
        </button>
        <button
          (click)="forceInstallCheck()"
          class="bg-yellow-600 hover:bg-yellow-700 px-2 py-1 rounded text-xs">
          Force Check
        </button>
        <button
          (click)="forceInstall()"
          class="bg-green-600 hover:bg-green-700 px-2 py-1 rounded text-xs">
          Force Install
        </button>
      </div>
    </div>

    <button
      (click)="toggleDebug()"
      class="fixed bottom-4 right-4 bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-full z-40"
      [class.hidden]="showDebug">
      🐛
    </button>
  `,
  styles: []
})
export class PwaDebugComponent implements OnInit {
  private pwaService = inject(PwaService);
  showDebug = false;
  diagnostics: any = {};

  ngOnInit() {
    this.updateDiagnostics();
    // Actualizar cada 2 segundos para ver cambios en tiempo real
    setInterval(() => {
      this.updateDiagnostics();
    }, 2000);
  }

  toggleDebug() {
    this.showDebug = !this.showDebug;
    if (this.showDebug) {
      this.updateDiagnostics();
    }
  }

  private updateDiagnostics() {
    const baseDiagnostics = this.pwaService.getDiagnostics();
    this.diagnostics = {
      ...baseDiagnostics,
      windowWidth: typeof window !== 'undefined' ? window.innerWidth : 0,
      isDesktopView: typeof window !== 'undefined' ? window.innerWidth >= 768 : false,
      canShowInstallButton: baseDiagnostics.canInstall && (typeof window !== 'undefined' ? window.innerWidth >= 768 : false)
    };
  }

  checkManifest() {
    this.pwaService.checkManifest().then((manifest: any) => {
      console.log('Manifest check result:', manifest);
      alert('Manifest loaded successfully! Check console for details.');
    }).catch((error: any) => {
      console.error('Manifest check failed:', error);
      alert('Manifest check failed! Check console for details.');
    });
  }

  forceInstallCheck() {
    console.log('Forzando verificación de criterios de instalación...');
    // Acceder al método privado a través de una propiedad pública
    if ((this.pwaService as any).checkInstallabilityCriteria) {
      (this.pwaService as any).checkInstallabilityCriteria();
      alert('Verificación forzada completada. Revisa la consola.');
    }
  }

  async forceInstall() {
    console.log('Intentando instalación forzada...');
    try {
      const result = await this.pwaService.installPwa();
      alert(result.message);
      this.updateDiagnostics();
    } catch (error) {
      console.error('Error en instalación forzada:', error);
      alert('Error durante la instalación forzada.');
    }
  }
}