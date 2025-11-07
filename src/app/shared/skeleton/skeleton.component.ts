import { Component, input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

type SkeletonVariant = 'text' | 'circle' | 'card' | 'chart' | 'button';

@Component({
  selector: 'app-skeleton',
  imports: [CommonModule],
  template: `
    <div
      class="animate-pulse bg-gradient-to-r from-gray-800 via-gray-700 to-gray-800 bg-[length:200%_100%] rounded"
      [ngClass]="{
        'h-4': variant() === 'text' && !height(),
        'h-10': variant() === 'button' && !height(),
        'rounded-full aspect-square': variant() === 'circle',
        'h-32': variant() === 'card' && !height(),
        'h-64': variant() === 'chart' && !height(),
        'rounded-2xl': variant() === 'card' || variant() === 'chart'
      }"
      [style.width]="width()"
      [style.height]="height()"
      [ngStyle]="customStyles()">
    </div>
  `,
  styles: [`
    @keyframes shimmer {
      0% {
        background-position: -200% 0;
      }
      100% {
        background-position: 200% 0;
      }
    }

    .animate-pulse {
      animation: shimmer 2s infinite linear;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SkeletonComponent {
  variant = input<SkeletonVariant>('text');
  width = input<string>('100%');
  height = input<string>('');
  customStyles = input<Record<string, string>>({});
}
