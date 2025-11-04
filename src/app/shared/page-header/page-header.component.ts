import { Component, ChangeDetectionStrategy, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-page-header',
  imports: [CommonModule],
  templateUrl: './page-header.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './page-header.component.css'
})
export class PageHeaderComponent {
  // Inputs
  title = input.required<string>();
  subtitle = input<string>('');
  showBackButton = input<boolean>(true);
  showOnMobile = input<boolean>(true);
  showOnDesktop = input<boolean>(true);
  mobileFixed = input<boolean>(false);
  
  // Outputs
  back = output<void>();
  
  // Computed
  hasMobileHeader = computed(() => this.showOnMobile());
  hasDesktopHeader = computed(() => this.showOnDesktop());
  
  onBack() {
    this.back.emit();
  }
}
