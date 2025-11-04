import { Component, input, signal, viewChild, ElementRef, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FabConfig, FabAction } from './fab.types';
import { ClickOutsideDirective } from '../directives';

@Component({
  selector: 'app-fab',
  imports: [CommonModule, ClickOutsideDirective],
  templateUrl: './fab.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './fab.component.css'
})
export class FabComponent {
  config = input.required<FabConfig>();
  showMenu = signal(false);

  // ViewChild para acceder al menú FAB
  fabMenu = viewChild<ElementRef>('fabMenu');

  toggleMenu() {
    if (this.showMenu()) {
      this.closeMenuWithAnimation();
    } else {
      this.showMenu.set(true);
    }
  }

  onActionClick(action: FabAction) {
    if (action.disabled) return;

    this.closeMenuWithAnimation();
    action.action();
  }

  onClickOutside() {
    if (this.showMenu()) {
      this.closeMenuWithAnimation();
    }
  }

  private closeMenuWithAnimation() {
    const menuElement = this.fabMenu()?.nativeElement;
    if (menuElement) {
      menuElement.classList.add('fab-menu-exit');
      setTimeout(() => {
        this.showMenu.set(false);
      }, 300); // Tiempo de la animación de salida
    } else {
      this.showMenu.set(false);
    }
  }

  getPositionClasses(): string {
    const position = this.config().position || 'bottom-right';
    const baseClasses = 'fixed z-40';

    switch (position) {
      case 'bottom-right':
        return `${baseClasses} bottom-20 right-6`;
      case 'bottom-left':
        return `${baseClasses} bottom-20 left-6`;
      case 'top-right':
        return `${baseClasses} top-20 right-6`;
      case 'top-left':
        return `${baseClasses} top-20 left-6`;
      default:
        return `${baseClasses} bottom-20 right-6`;
    }
  }

  getSizeClasses(): string {
    const size = this.config().size || 'md';

    switch (size) {
      case 'sm':
        return 'w-12 h-12';
      case 'md':
        return 'w-14 h-14';
      case 'lg':
        return 'w-16 h-16';
      default:
        return 'w-14 h-14';
    }
  }

  getIconSizeClasses(): string {
    const size = this.config().size || 'md';

    switch (size) {
      case 'sm':
        return 'w-5 h-5';
      case 'md':
        return 'w-6 h-6';
      case 'lg':
        return 'w-7 h-7';
      default:
        return 'w-6 h-6';
    }
  }
}