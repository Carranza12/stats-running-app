import { Injectable, signal } from '@angular/core';
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker';
import { filter } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class PwaService {
  private deferredPrompt: any;
  public canInstall = signal(false);
  public isOnline = signal(navigator.onLine);
  public updateAvailable = signal(false);

  constructor(private swUpdate: SwUpdate) {
    this.initPwaFeatures();
  }

  private initPwaFeatures(): void {
    console.log('PWA: Inicializando características PWA');

    // Verificar soporte del navegador
    const hasServiceWorker = 'serviceWorker' in navigator;
    const hasBeforeInstallPrompt = 'BeforeInstallPromptEvent' in window;
    console.log('PWA: Service Worker soportado:', hasServiceWorker);
    console.log('PWA: BeforeInstallPrompt soportado:', hasBeforeInstallPrompt);

    if (!hasServiceWorker || !hasBeforeInstallPrompt) {
      console.warn('PWA: El navegador no tiene soporte completo para PWA');
      return;
    }

    // Detectar si la app puede instalarse
    window.addEventListener('beforeinstallprompt', (event) => {
      console.log('PWA: Evento beforeinstallprompt recibido - la app puede instalarse');
      event.preventDefault();
      this.deferredPrompt = event;
      this.canInstall.set(true);
    });

    // Verificar si ya está instalada
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
    const isInWebAppiOS = (window.navigator as any).standalone === true;
    console.log('PWA: Modo standalone:', isStandalone);
    console.log('PWA: WebApp iOS:', isInWebAppiOS);

    // Detectar cambios de conectividad
    window.addEventListener('online', () => {
      console.log('PWA: Conexión online detectada');
      this.isOnline.set(true);
    });
    window.addEventListener('offline', () => {
      console.log('PWA: Conexión offline detectada');
      this.isOnline.set(false);
    });

    // Verificar service worker después de un breve delay
    setTimeout(() => {
      this.checkServiceWorkerStatus();
    }, 2000);

    // Forzar verificación de criterios de instalación después de un tiempo
    setTimeout(() => {
      this.checkInstallabilityCriteria();
    }, 3000);

    // Verificar periódicamente si podemos instalar (cada 10 segundos)
    setInterval(() => {
      this.periodicInstallCheck();
    }, 10000);

    // Detectar actualizaciones del service worker
    if (this.swUpdate.isEnabled) {
      console.log('PWA: Service Worker updates habilitado');
      this.swUpdate.versionUpdates
        .pipe(filter((evt): evt is VersionReadyEvent => evt.type === 'VERSION_READY'))
        .subscribe(() => {
          console.log('PWA: Nueva versión disponible');
          this.updateAvailable.set(true);
        });
    } else {
      console.warn('PWA: Service Worker updates no está habilitado');
    }
  }

  private checkServiceWorkerStatus(): void {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then(registrations => {
        console.log('PWA: Service Workers registrados:', registrations.length);
        registrations.forEach((registration, index) => {
          console.log(`PWA: SW ${index + 1}:`, registration.scope, registration.active ? 'activo' : 'inactivo');
        });
      }).catch(error => {
        console.error('PWA: Error verificando service workers:', error);
      });
    }
  }

  public installPwa(): Promise<{success: boolean, message: string}> {
    return new Promise((resolve) => {
      if (this.deferredPrompt) {
        console.log('PWA: Mostrando prompt de instalación nativo');
        this.deferredPrompt.prompt();
        this.deferredPrompt.userChoice.then((choiceResult: any) => {
          console.log('PWA: Resultado de instalación:', choiceResult.outcome);
          if (choiceResult.outcome === 'accepted') {
            console.log('PWA: Usuario aceptó instalar la app');
            this.canInstall.set(false);
            resolve({success: true, message: 'App instalada exitosamente'});
          } else {
            console.log('PWA: Usuario rechazó instalar la app');
            resolve({success: false, message: 'Instalación cancelada por el usuario'});
          }
          this.deferredPrompt = null;
        }).catch((error: any) => {
          console.error('PWA: Error en userChoice:', error);
          resolve({success: false, message: 'Error durante la instalación'});
        });
      } else {
        // Intentar instalación programática o dar instrucciones
        this.attemptProgrammaticInstall().then(result => {
          resolve(result);
        }).catch(() => {
          // Fallback: dar instrucciones al usuario
          const instructions = this.getInstallInstructions();
          resolve({success: false, message: instructions});
        });
      }
    });
  }

  private async attemptProgrammaticInstall(): Promise<{success: boolean, message: string}> {
    // Verificar si estamos en un navegador que soporta instalación programática
    if ('getInstalledRelatedApps' in navigator) {
      try {
        const relatedApps = await (navigator as any).getInstalledRelatedApps();
        const isInstalled = relatedApps.some((app: any) => app.platform === 'webapp');

        if (isInstalled) {
          return {success: false, message: 'La aplicación ya está instalada'};
        }
      } catch (error) {
        console.log('PWA: No se pudo verificar apps relacionadas:', error);
      }
    }

    // Para Chrome/Edge, intentar mostrar instrucciones específicas
    const isChrome = /Chrome/.test(navigator.userAgent) && /Google Inc/.test(navigator.vendor);
    const isEdge = /Edg/.test(navigator.userAgent);

    if (isChrome || isEdge) {
      console.log('PWA: Detectado Chrome/Edge - mostrando instrucciones de instalación');
      return {
        success: false,
        message: '🔽 Para instalar en Chrome/Edge:\n\n1. Haz click en el ícono ⊕ (Instalar) en la barra de direcciones\n2. O presiona Ctrl+Shift+I > Application > Install\n\nSi no ves el ícono, la app ya puede estar instalada.'
      };
    }

    // Para Firefox
    const isFirefox = /Firefox/.test(navigator.userAgent);
    if (isFirefox) {
      console.log('PWA: Detectado Firefox - mostrando instrucciones de instalación');
      return {
        success: false,
        message: '🔥 Para instalar en Firefox:\n\n1. Haz click en el ícono de instalación (+) en la barra de direcciones\n2. O ve a Menú > Instalar Esta Aplicación\n\nSi no aparece la opción, Firefox no soporta PWA completamente.'
      };
    }

    // Para Safari
    const isSafari = /Safari/.test(navigator.userAgent) && !/Chrome/.test(navigator.userAgent);
    if (isSafari) {
      console.log('PWA: Detectado Safari - mostrando instrucciones de instalación');
      return {
        success: false,
        message: '🍎 Para instalar en Safari:\n\n1. Toca el botón compartir (cuadrado con flecha)\n2. Selecciona "Agregar a pantalla de inicio"\n\nSafari tiene soporte limitado para PWA.'
      };
    }

    // Instrucciones genéricas
    return {
      success: false,
      message: 'Busca el botón "Instalar" o "Agregar a pantalla de inicio" en el menú de tu navegador'
    };
  }

  private getInstallInstructions(): string {
    const userAgent = navigator.userAgent;

    if (/Android/.test(userAgent)) {
      return 'En Android: abre el menú (tres puntos) > "Agregar a pantalla de inicio"';
    } else if (/iPhone|iPad|iPod/.test(userAgent)) {
      return 'En iOS: toca el botón compartir > "Agregar a pantalla de inicio"';
    } else if (/Chrome/.test(userAgent)) {
      return 'En Chrome: haz click en el ícono de instalación en la barra de direcciones';
    } else if (/Firefox/.test(userAgent)) {
      return 'En Firefox: haz click en el ícono de instalación en la barra de direcciones';
    } else if (/Safari/.test(userAgent)) {
      return 'En Safari: usa "Archivo > Guardar en Dock"';
    } else {
      return 'Busca la opción "Instalar aplicación" o "Agregar a pantalla de inicio" en tu navegador';
    }
  }

  public getDiagnostics(): any {
    return {
      canInstall: this.canInstall(),
      isOnline: this.isOnline(),
      updateAvailable: this.updateAvailable(),
      hasServiceWorker: 'serviceWorker' in navigator,
      hasBeforeInstallPrompt: 'BeforeInstallPromptEvent' in window,
      isStandalone: window.matchMedia('(display-mode: standalone)').matches,
      isIOSWebApp: (window.navigator as any).standalone === true,
      hasDeferredPrompt: !!this.deferredPrompt,
      swUpdateEnabled: this.swUpdate.isEnabled
    };
  }

  public checkManifest(): Promise<any> {
    return fetch('/manifest.json')
      .then(response => {
        if (response.ok) {
          return response.json();
        } else {
          throw new Error(`HTTP ${response.status}`);
        }
      })
      .then(manifest => {
        console.log('PWA: Manifest cargado correctamente:', manifest);
        return manifest;
      })
      .catch(error => {
        console.error('PWA: Error cargando manifest:', error);
        throw error;
      });
  }

  private checkInstallabilityCriteria(): void {
    console.log('PWA: Verificando criterios de instalación...');

    // Verificar si ya tenemos el deferred prompt
    if (this.deferredPrompt) {
      console.log('PWA: ✅ Deferred prompt ya disponible');
      return;
    }

    // Verificar criterios manualmente
    const checks = {
      https: location.protocol === 'https:' || location.hostname === 'localhost',
      serviceWorker: 'serviceWorker' in navigator,
      manifest: !!document.querySelector('link[rel="manifest"]'),
      beforeInstallPrompt: 'BeforeInstallPromptEvent' in window,
      notStandalone: !window.matchMedia('(display-mode: standalone)').matches,
      userEngaged: true // Asumimos que el usuario está engaged si llegó aquí
    };

    console.log('PWA: Criterios de instalación:', checks);

    const allCriteriaMet = Object.values(checks).every(criterion => criterion === true);
    console.log('PWA: Todos los criterios cumplidos:', allCriteriaMet);

    if (!allCriteriaMet) {
      console.warn('PWA: Algunos criterios no se cumplen:', Object.entries(checks).filter(([_, value]) => !value));
    }

    // Intentar forzar el evento si no tenemos prompt pero cumplimos criterios
    if (allCriteriaMet && !this.deferredPrompt) {
      console.log('PWA: Intentando forzar verificación de instalación...');

      // Verificar si el manifest es válido
      this.checkManifest().then(manifest => {
        console.log('PWA: Manifest válido para instalación');

        // Verificar que tenemos los iconos requeridos
        const hasRequiredIcons = manifest.icons && manifest.icons.some((icon: any) =>
          icon.sizes && (icon.sizes.includes('192x192') || icon.sizes.includes('512x512'))
        );

        console.log('PWA: Tiene iconos requeridos:', hasRequiredIcons);

        if (hasRequiredIcons) {
          console.log('PWA: Todos los criterios cumplidos pero no hay prompt. Posibles causas:');
          console.log('PWA: 1. Usuario ya rechazó instalación anteriormente');
          console.log('PWA: 2. App ya instalada (verificar standalone mode)');
          console.log('PWA: 3. Navegador considera que no es momento apropiado');
          console.log('PWA: 4. Problema con el timing del evento');
        }
      }).catch(error => {
        console.error('PWA: Manifest inválido:', error);
      });
    }
  }

  private periodicInstallCheck(): void {
    // Si ya tenemos el deferred prompt, no necesitamos hacer nada
    if (this.deferredPrompt || this.canInstall()) {
      return;
    }

    console.log('PWA: Verificación periódica de instalación...');

    // Verificar criterios básicos
    const checks = {
      https: location.protocol === 'https:' || location.hostname === 'localhost',
      serviceWorker: 'serviceWorker' in navigator,
      manifest: !!document.querySelector('link[rel="manifest"]'),
      beforeInstallPrompt: 'BeforeInstallPromptEvent' in window,
      notStandalone: !window.matchMedia('(display-mode: standalone)').matches,
      notIOSWebApp: !(window.navigator as any).standalone
    };

    const allCriteriaMet = Object.values(checks).every(criterion => criterion === true);

    if (allCriteriaMet && !this.canInstall()) {
      console.log('PWA: Todos los criterios cumplidos pero no hay prompt. Forzando canInstall = true');
      // Forzar canInstall = true si todos los criterios están cumplidos
      // Esto es una solución temporal para navegadores que no disparan el evento
      this.canInstall.set(true);
    }
  }

  public canShowInstallButton(): boolean {
    // Para desktop, mostrar el botón si se cumplen criterios básicos
    // incluso si no hay deferredPrompt
    if (typeof window !== 'undefined' && window.innerWidth >= 768) {
      const checks = {
        https: location.protocol === 'https:' || location.hostname === 'localhost',
        serviceWorker: 'serviceWorker' in navigator,
        manifest: !!document.querySelector('link[rel="manifest"]'),
        notStandalone: !window.matchMedia('(display-mode: standalone)').matches,
      };
      return Object.values(checks).every(criterion => criterion === true);
    }

    // Para móvil, usar la lógica original
    return this.canInstall();
  }

  public updatePwa(): void {
    if (this.swUpdate.isEnabled) {
      this.swUpdate.activateUpdate().then(() => {
        document.location.reload();
      });
    }
  }

  public checkForUpdates(): void {
    if (this.swUpdate.isEnabled) {
      this.swUpdate.checkForUpdate();
    }
  }
}