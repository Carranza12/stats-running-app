import { Component, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SkeletonComponent } from '../skeleton';

@Component({
  selector: 'app-stats-skeleton',
  imports: [CommonModule, SkeletonComponent],
  template: `
    <main class="px-4 md:px-6 py-6 md:py-8 space-y-6 md:space-y-8 max-w-4xl xl:max-w-6xl mx-auto">
      <!-- Gráfico Distribución por Zonas Skeleton -->
      <section class="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl p-5">
        <div class="space-y-2 mb-4">
          <app-skeleton variant="text" width="200px" height="24px"></app-skeleton>
          <app-skeleton variant="text" width="300px" height="14px"></app-skeleton>
        </div>
        <app-skeleton variant="chart" height="256px"></app-skeleton>
      </section>

      <!-- Gráfico Kilometraje por día Skeleton -->
      <section class="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl p-5">
        <div class="space-y-2 mb-4">
          <app-skeleton variant="text" width="180px" height="24px"></app-skeleton>
          <app-skeleton variant="text" width="100px" height="14px"></app-skeleton>
        </div>
        <app-skeleton variant="chart" height="256px"></app-skeleton>
      </section>

      <!-- Gráfico Kilometraje por semana Skeleton -->
      <section class="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl p-5">
        <div class="space-y-2 mb-4">
          <app-skeleton variant="text" width="200px" height="24px"></app-skeleton>
          <app-skeleton variant="text" width="80px" height="14px"></app-skeleton>
        </div>
        <app-skeleton variant="chart" height="256px"></app-skeleton>
      </section>
    </main>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class StatsSkeletonComponent {}
