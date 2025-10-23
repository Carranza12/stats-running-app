import {
  Component,
  ChangeDetectionStrategy,
  signal,
  computed,
  viewChild,
  AfterViewInit,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { BaseChartDirective } from 'ng2-charts';
import { Chart, ChartConfiguration } from 'chart.js';

interface ChartDataPoint {
  label: string;
  value: number;
}

@Component({
  selector: 'app-stats',
  imports: [CommonModule, BaseChartDirective],
  templateUrl: './stats.html',
  styleUrl: './stats.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Stats implements AfterViewInit {
  private router = inject(Router);
  
  weeklyChartRef = viewChild<BaseChartDirective>('weeklyChart');
  yearlyChartRef = viewChild<BaseChartDirective>('yearlyChart');

  // Datos para el gráfico semanal (por día)
  weeklyData = signal<ChartDataPoint[]>([
    { label: 'Lun', value: 5 },
    { label: 'Mar', value: 12 },
    { label: 'Mié', value: 7 },
    { label: 'Jue', value: 13 },
    { label: 'Vie', value: 11 },
    { label: 'Sáb', value: 17 },
    { label: 'Dom', value: 10 },
  ]);

  // Datos para el gráfico anual (por mes)
  yearlyData = signal<ChartDataPoint[]>([
    { label: 'Ene', value: 12 },
    { label: 'Feb', value: 22 },
    { label: 'Mar', value: 18 },
    { label: 'Abr', value: 28 },
    { label: 'May', value: 24 },
    { label: 'Jun', value: 42 },
    { label: 'Jul', value: 18 },
    { label: 'Ago', value: 52 },
  ]);

  totalDistance = signal(1234);

  weeklyChartConfig = computed(() => ({
    type: 'line' as const,
    data: {
      labels: this.weeklyData().map((d) => d.label),
      datasets: [
        {
          label: 'Kilometraje',
          data: this.weeklyData().map((d) => d.value),
          borderColor: '#3b82f6',
          backgroundColor: 'rgba(59, 130, 246, 0.15)',
          fill: true,
          tension: 0.4,
          pointRadius: 6,
          pointBackgroundColor: '#3b82f6',
          pointBorderColor: '#171717',
          pointBorderWidth: 3,
          pointHoverRadius: 8,
          borderWidth: 2.5,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: {
        padding: {
          top: 20,
          right: 10,
          bottom: 10,
          left: 5,
        },
      },
      plugins: {
        legend: {
          display: false,
        },
        filler: {
          propagate: true,
        },
        tooltip: {
          enabled: true,
          backgroundColor: '#171717',
          titleColor: '#ffffff',
          bodyColor: '#a3a3a3',
          borderColor: '#3b82f6',
          borderWidth: 1,
          padding: 12,
          displayColors: false,
          callbacks: {
            label: (context: any) => `${context.parsed.y} km`,
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          max: 18,
          ticks: {
            color: '#737373',
            font: {
              size: 11,
            },
            stepSize: 6,
            callback: (value: string | number) => `${value} km`,
            padding: 8,
          },
          grid: {
            color: '#262626',
            drawBorder: false,
            lineWidth: 1,
          },
          border: {
            display: false,
          },
        },
        x: {
          ticks: {
            color: '#a3a3a3',
            font: {
              size: 12,
            },
            padding: 8,
          },
          grid: {
            display: false,
            drawBorder: false,
          },
          border: {
            display: false,
          },
        },
      },
    },
  }));

  yearlyChartConfig = computed(() => ({
    type: 'line' as const,
    data: {
      labels: this.yearlyData().map((d) => d.label),
      datasets: [
        {
          label: 'Kilometraje',
          data: this.yearlyData().map((d) => d.value),
          borderColor: '#3b82f6',
          backgroundColor: 'rgba(59, 130, 246, 0.15)',
          fill: true,
          tension: 0.4,
          pointRadius: 6,
          pointBackgroundColor: '#3b82f6',
          pointBorderColor: '#171717',
          pointBorderWidth: 3,
          pointHoverRadius: 8,
          borderWidth: 2.5,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: {
        padding: {
          top: 20,
          right: 10,
          bottom: 10,
          left: 5,
        },
      },
      plugins: {
        legend: {
          display: false,
        },
        filler: {
          propagate: true,
        },
        tooltip: {
          enabled: true,
          backgroundColor: '#171717',
          titleColor: '#ffffff',
          bodyColor: '#a3a3a3',
          borderColor: '#3b82f6',
          borderWidth: 1,
          padding: 12,
          displayColors: false,
          callbacks: {
            label: (context: any) => `${context.parsed.y} km`,
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          max: 55,
          ticks: {
            color: '#737373',
            font: {
              size: 11,
            },
            stepSize: 15,
            callback: (value: string | number) => `${value} km`,
            padding: 8,
          },
          grid: {
            color: '#262626',
            drawBorder: false,
            lineWidth: 1,
          },
          border: {
            display: false,
          },
        },
        x: {
          ticks: {
            color: '#a3a3a3',
            font: {
              size: 12,
            },
            padding: 8,
          },
          grid: {
            display: false,
            drawBorder: false,
          },
          border: {
            display: false,
          },
        },
      },
    },
  }));

  ngAfterViewInit(): void {
    // Chart.js se inicializa automáticamente con ng2-charts
  }

  goBack(): void {
    this.router.navigate(['/dashboard']);
  }

  goToDashboard(): void {
    this.router.navigate(['/dashboard']);
  }

  goToTrainingHistory(): void {
    this.router.navigate(['/training-history']);
  }
}
