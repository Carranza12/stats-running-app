import { Component, inject, input, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NetworkStatusService } from '../../core/services/network-status.service';

type BannerPosition = 'fixed-top' | 'fixed-below-header' | 'relative';
type BannerColor = 'red' | 'amber' | 'blue' | 'green';

@Component({
  selector: 'app-offline-banner',
  imports: [CommonModule],
  template: `
    @if (shouldShow()) {
      <div 
        [class]="bannerClasses()"
        class="text-white px-4 py-2 md:px-6 md:py-3 text-center text-sm font-medium">
        <div class="flex items-center justify-center space-x-2">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
          <span>{{ message() }}</span>
        </div>
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: []
})
export class OfflineBannerComponent {
  private networkStatus = inject(NetworkStatusService);
  
  // Inputs
  message = input<string>('Sin conexión a internet - Modo offline activado');
  position = input<BannerPosition>('fixed-top');
  color = input<BannerColor>('red');
  topOffset = input<string>('0');
  showOnlyWhenOffline = input<boolean>(true);
  zIndex = input<number>(50);
  
  // Computed
  shouldShow = computed(() => {
    if (this.showOnlyWhenOffline()) {
      return this.networkStatus.isOffline;
    }
    return true;
  });
  
  bannerClasses = computed(() => {
    const classes: string[] = [];
    
    // Position classes
    switch (this.position()) {
      case 'fixed-top':
        classes.push('fixed', 'top-0', 'left-0', 'right-0');
        break;
      case 'fixed-below-header':
        classes.push('fixed', 'md:static', `top-[${this.topOffset()}]`, 'md:top-auto', 'left-0', 'right-0');
        break;
      case 'relative':
        classes.push('relative');
        break;
    }
    
    // Color classes
    switch (this.color()) {
      case 'red':
        classes.push('bg-red-600');
        break;
      case 'amber':
        classes.push('bg-amber-600');
        break;
      case 'blue':
        classes.push('bg-blue-600');
        break;
      case 'green':
        classes.push('bg-green-600');
        break;
    }
    
    // Z-index
    classes.push(`z-${this.zIndex()}`);
    
    // Desktop styling for fixed-below-header
    if (this.position() === 'fixed-below-header') {
      classes.push('md:rounded-lg', 'md:mx-6', 'md:mt-6');
    }
    
    return classes.join(' ');
  });
}