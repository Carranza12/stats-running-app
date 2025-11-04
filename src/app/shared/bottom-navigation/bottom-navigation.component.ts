import { Component, ChangeDetectionStrategy, output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

interface NavigationItem {
  icon: SafeHtml;
  label: string;
  route: string;
  active?: boolean;
}

@Component({
  selector: 'app-bottom-navigation',
  imports: [CommonModule],
  templateUrl: './bottom-navigation.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './bottom-navigation.component.css'
})
export class BottomNavigationComponent {
  private sanitizer = inject(DomSanitizer);
  
  // Output signal para navegación
  navigate = output<string>();

  navigationItems: NavigationItem[] = [
    {
      icon: this.sanitizer.bypassSecurityTrustHtml(`<svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
          d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
      </svg>`),
      label: 'Inicio',
      route: '/dashboard',
      active: true
    },
    {
      icon: this.sanitizer.bypassSecurityTrustHtml(`<svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
          d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>`),
      label: 'Estadísticas',
      route: '/my-stats'
    },
    {
      icon: this.sanitizer.bypassSecurityTrustHtml(`<svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
          d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
      </svg>`),
      label: 'Historial',
      route: '/training-history'
    },
    {
      icon: this.sanitizer.bypassSecurityTrustHtml(`<svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
          d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
      </svg>`),
      label: 'Perfil',
      route: '/mi-perfil'
    }
  ];

  onNavigate(route: string) {
    this.navigate.emit(route);
  }
}