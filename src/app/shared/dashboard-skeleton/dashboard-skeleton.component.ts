import { Component, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SkeletonComponent } from '../skeleton';

@Component({
  selector: 'app-dashboard-skeleton',
  imports: [CommonModule, SkeletonComponent],
  template: `
    <!-- Header con stats - Skeleton -->
    <header class="bg-gradient-to-b from-gray-900 to-gray-800 rounded-2xl p-4 md:p-6 mb-6 max-w-4xl xl:max-w-6xl mx-auto">
      <!-- Avatar and Menu - Solo visible en mobile -->
      <div class="flex md:hidden items-center justify-between mb-6">
        <div class="flex items-center space-x-4">
          <app-skeleton variant="circle" width="48px" height="48px"></app-skeleton>
          <div class="space-y-2">
            <app-skeleton variant="text" width="120px"></app-skeleton>
            <app-skeleton variant="text" width="100px" height="12px"></app-skeleton>
          </div>
        </div>
        <app-skeleton variant="circle" width="24px" height="24px"></app-skeleton>
      </div>

      <!-- Desktop Header Title -->
      <div class="hidden md:block mb-6">
        <app-skeleton variant="text" width="400px" height="32px"></app-skeleton>
      </div>

      <!-- Streak Section - Mobile -->
      <div class="mb-6 md:hidden space-y-2">
        <app-skeleton variant="text" width="160px"></app-skeleton>
        <app-skeleton variant="text" width="140px" height="12px"></app-skeleton>
        <app-skeleton variant="text" width="180px" height="12px"></app-skeleton>
      </div>

      <!-- Stats Grid -->
      <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-3 gap-4 md:gap-6 mb-8">
        @for (item of [1,2,3]; track item) {
          <div class="bg-gray-800/50 backdrop-blur-sm rounded-2xl p-4 md:p-6">
            <app-skeleton variant="text" width="80px" height="12px"></app-skeleton>
            <div class="flex items-end justify-between mt-2">
              <app-skeleton variant="text" width="60px" height="32px"></app-skeleton>
              <app-skeleton variant="circle" width="20px" height="20px"></app-skeleton>
            </div>
          </div>
        }
      </div>

      <!-- Desktop Streak and Status -->
      <div class="hidden md:flex items-center justify-between">
        <div class="space-y-2">
          <app-skeleton variant="text" width="180px" height="14px"></app-skeleton>
          <app-skeleton variant="text" width="200px" height="14px"></app-skeleton>
        </div>
      </div>
    </header>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DashboardSkeletonComponent {}
