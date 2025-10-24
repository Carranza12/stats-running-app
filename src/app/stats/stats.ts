import {
  Component,
  ChangeDetectionStrategy,
  signal,
  computed,
  viewChild,
  AfterViewInit,
  OnInit,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { BaseChartDirective } from 'ng2-charts';
import { Chart, ChartConfiguration } from 'chart.js';
import { TrainingService } from '../services/training.service';
import { AuthService } from '../services/auth.service';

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
export class Stats implements AfterViewInit, OnInit {
  private router = inject(Router);
  private trainingService = inject(TrainingService);
  private authService = inject(AuthService);
  
  weeklyChartRef = viewChild<BaseChartDirective>('weeklyChart');
  yearlyChartRef = viewChild<BaseChartDirective>('yearlyChart');

  // Datos para el gráfico semanal (por día) - ahora dinámico
  weeklyData = signal<ChartDataPoint[]>([]);

  // Datos para el gráfico anual (últimas 12 semanas) - ahora dinámico
  yearlyData = signal<ChartDataPoint[]>([]);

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

  yearlyChartConfig = computed(() => {
    const data = this.yearlyData();
    const maxValue = data.length > 0 ? Math.max(...data.map(d => d.value)) : 55;
    const dynamicMax = Math.ceil((maxValue + 10) / 10) * 10; // Round up to nearest 10, add 10
    const stepSize = Math.max(5, Math.ceil(dynamicMax / 10)); // Adaptive step

    return {
      type: 'line' as const,
      data: {
        labels: data.map((d) => d.label),
        datasets: [
          {
            label: 'Kilometraje',
            data: data.map((d) => d.value),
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
          title: {
            display: true,
            text: 'Últimas 12 Semanas',
            color: '#ffffff',
            font: {
              size: 16,
            },
            padding: {
              top: 10,
              bottom: 20,
            },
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
            max: dynamicMax,
            ticks: {
              color: '#737373',
              font: {
                size: 11,
              },
              stepSize,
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
    };
  });

  ngAfterViewInit(): void {
    // Chart.js se inicializa automáticamente con ng2-charts
  }

  ngOnInit(): void {
    const userId = this.authService.currentUser()?.uid;
    console.log('userId:', userId);
    if (!userId) return;

    const { startDate, endDate } = this.getCurrentWeekDates();
    console.log('Semana semanal - startDate:', startDate, 'endDate:', endDate);
    this.trainingService.getWeeklyTrainings(userId, startDate, endDate).subscribe(trainings => {
      console.log('Entrenamientos semanales:', trainings);
      const data = this.processWeeklyData(trainings, startDate);
      console.log('Datos procesados semanales:', data);
      this.weeklyData.set(data);
    });

    console.log('Cargando datos anuales...');
    this.trainingService.getLast12WeeksTrainings(userId).subscribe(data => {
      console.log('Datos anuales:', data);
      this.yearlyData.set(data);
    });
  }

  private getCurrentWeekDates(): { startDate: string; endDate: string } {
    const now = new Date();
    console.log('Fecha actual (now):', now);
    console.log('Fecha actual toISOString:', now.toISOString());
    // Asumir zona CDMX, usar fecha local
    const dayOfWeek = now.getDay(); // 0 = Sunday, 1 = Monday, etc.
    console.log('Día de la semana (dayOfWeek):', dayOfWeek);
    const monday = new Date(now);
    monday.setDate(now.getDate() - dayOfWeek + 1); // Monday of current week
    console.log('Lunes calculado (monday):', monday);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6); // Sunday of current week
    console.log('Domingo calculado (sunday):', sunday);

    const formatDate = (date: Date) => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    const startDate = formatDate(monday);
    const endDate = formatDate(sunday);
    console.log('startDate:', startDate, 'endDate:', endDate);
    return {
      startDate,
      endDate,
    };
  }

  private processWeeklyData(trainings: any[], startDate: string): ChartDataPoint[] {
    const dayLabels = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    const dayMap: { [key: string]: number } = {};
    const start = new Date(startDate);

    // Initialize map with 0 for each day
    for (let i = 0; i < 7; i++) {
      const date = new Date(start);
      date.setDate(start.getDate() + i);
      const dateStr = date.toISOString().split('T')[0];
      dayMap[dateStr] = 0;
    }

    // Sum distances per date
    trainings.forEach(training => {
      const totalKm = training.distance?.total || 0;
      if (dayMap.hasOwnProperty(training.date)) {
        dayMap[training.date] += totalKm;
      }
    });

    // Map to ChartDataPoint
    return Object.keys(dayMap).sort().map((date, index) => ({
      label: dayLabels[index],
      value: Math.round(dayMap[date] * 100) / 100, // Round to 2 decimals
    }));
  }

  private processYearlyData(trainings: any[]): ChartDataPoint[] {
    const monthLabels = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    const monthMap: { [key: string]: number } = {};

    // Initialize map with 0 for each month
    monthLabels.forEach((_, index) => {
      monthMap[index] = 0;
    });

    // Sum distances per month
    trainings.forEach(training => {
      const totalKm = training.distance?.total || 0;
      const monthIndex = new Date(training.date).getMonth();
      if (monthMap.hasOwnProperty(monthIndex)) {
        monthMap[monthIndex] += totalKm;
      }
    });

    // Map to ChartDataPoint
    return Object.keys(monthMap).sort().map((month, index) => ({
      label: monthLabels[index],
      value: Math.round(monthMap[month] * 100) / 100, // Round to 2 decimals
    }));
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
