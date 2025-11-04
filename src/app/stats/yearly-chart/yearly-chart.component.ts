import { Component, input, viewChild, effect, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';

export interface ChartDataPoint {
  label: string;
  value: number;
}

@Component({
  selector: 'app-yearly-chart',
  imports: [CommonModule, BaseChartDirective],
  templateUrl: './yearly-chart.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './yearly-chart.component.css'
})
export class YearlyChartComponent {
  // Inputs
  data = input.required<ChartDataPoint[]>();
  
  // Chart ref
  chartRef = viewChild<BaseChartDirective>('yearlyChart');
  
  // Computed
  hasData = computed(() => this.data().some(d => d.value > 0));
  
  // Chart configuration
  chartConfig: ChartConfiguration = {
    type: 'line',
    data: {
      labels: [],
      datasets: [{
        label: 'Kilometraje',
        data: [],
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.15)',
        fill: true,
        tension: 0.4,
        pointRadius: 6,
        pointBackgroundColor: '#10b981',
        pointBorderColor: '#171717',
        pointBorderWidth: 3,
        pointHoverRadius: 8,
        borderWidth: 2.5
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: {
        padding: {
          top: 20,
          right: 10,
          bottom: 10,
          left: 10
        }
      },
      plugins: {
        legend: {
          display: false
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
              return `${context.parsed.y?.toFixed(1) ?? 0} km`;
            }
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            color: '#9ca3af',
            font: {
              size: 11
            }
          },
          grid: {
            color: 'rgba(75, 85, 99, 0.2)'
          }
        },
        x: {
          ticks: {
            color: '#9ca3af',
            font: {
              size: 11
            }
          },
          grid: {
            display: false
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
