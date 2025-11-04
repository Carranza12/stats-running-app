import { Component, input, viewChild, effect, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';

export interface ChartDataPoint {
  label: string;
  value: number;
}

@Component({
  selector: 'app-zones-chart',
  imports: [CommonModule, BaseChartDirective],
  templateUrl: './zones-chart.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './zones-chart.component.css'
})
export class ZonesChartComponent {
  // Inputs
  data = input.required<ChartDataPoint[]>();
  enabled = input<boolean>(true);
  
  // Chart ref
  chartRef = viewChild<BaseChartDirective>('zonesChart');
  
  // Chart configuration
  chartConfig: ChartConfiguration = {
    type: 'doughnut',
    data: {
      labels: [],
      datasets: [{
        data: [],
        backgroundColor: [
          'rgba(34, 197, 94, 0.8)',   // Green - Z1
          'rgba(59, 130, 246, 0.8)',  // Blue - Z2
          'rgba(251, 191, 36, 0.8)',  // Yellow - Z3
          'rgba(249, 115, 22, 0.8)',  // Orange - Z4
          'rgba(239, 68, 68, 0.8)'    // Red - Z5
        ],
        borderColor: '#171717',
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: '#d1d5db',
            padding: 15,
            font: {
              size: 12,
              weight: 500
            }
          }
        },
        tooltip: {
          backgroundColor: 'rgba(23, 23, 23, 0.95)',
          padding: 12,
          titleColor: '#f3f4f6',
          bodyColor: '#d1d5db',
          borderColor: '#374151',
          borderWidth: 1,
          callbacks: {
            label: (context) => {
              const label = context.label || '';
              const value = context.parsed || 0;
              return `${label}: ${value.toFixed(1)} km`;
            }
          }
        }
      }
    }
  };
  
  constructor() {
    // Update chart when data changes
    effect(() => {
      const chartData = this.data();
      if (chartData.length > 0) {
        this.chartConfig.data.labels = chartData.map(d => d.label);
        this.chartConfig.data.datasets[0].data = chartData.map(d => d.value);
        this.chartRef()?.chart?.update();
      }
    });
  }
}
