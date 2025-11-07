import { Component, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SkeletonComponent } from '../skeleton';

@Component({
  selector: 'app-training-history-skeleton',
  imports: [CommonModule, SkeletonComponent],
  template: `
    <div class="p-4 md:p-6 pb-6 space-y-6 max-w-4xl mx-auto">
      @for (group of [1, 2]; track group) {
        <!-- Day Label Skeleton -->
        <div>
          <div class="flex items-center gap-2 mb-3">
            <div class="flex-1 h-px bg-gray-700"></div>
            <app-skeleton variant="text" width="120px" height="14px"></app-skeleton>
            <div class="flex-1 h-px bg-gray-700"></div>
          </div>

          <!-- Training Cards Skeleton -->
          <div class="space-y-3">
            @for (card of [1, 2]; track card) {
              <div class="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-4 border border-gray-800">
                <!-- Card Header -->
                <div class="flex items-start justify-between mb-3">
                  <div class="flex-1 space-y-2">
                    <app-skeleton variant="text" width="150px" height="18px"></app-skeleton>
                    <app-skeleton variant="text" width="100px" height="12px"></app-skeleton>
                  </div>
                  <app-skeleton variant="button" width="48px" height="28px"></app-skeleton>
                </div>

                <!-- Date & Time -->
                <div class="mb-3">
                  <app-skeleton variant="text" width="200px" height="12px"></app-skeleton>
                </div>

                <!-- Stats Grid -->
                <div class="grid grid-cols-3 gap-3">
                  @for (stat of [1, 2, 3]; track stat) {
                    <div class="bg-gray-800/50 rounded-lg p-2">
                      <div class="flex flex-col items-center space-y-2">
                        <app-skeleton variant="circle" width="16px" height="16px"></app-skeleton>
                        <app-skeleton variant="text" width="50px" height="10px"></app-skeleton>
                        <app-skeleton variant="text" width="40px" height="12px"></app-skeleton>
                      </div>
                    </div>
                  }
                </div>
              </div>
            }
          </div>
        </div>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TrainingHistorySkeletonComponent {}
