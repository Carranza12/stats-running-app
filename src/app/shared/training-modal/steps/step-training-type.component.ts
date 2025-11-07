import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-step-training-type',
  templateUrl: './step-training-type.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./step-training-type.component.css'],
  imports: [CommonModule],
})
export class StepTrainingTypeComponent {
  selectedType = input<string>('');

  trainingTypes = [
    'Entrenamiento de recuperación',
    'Entrenamiento de pista o de intensidad',
    'Distancia larga',
    'Trote suave',
    'Entrenamiento cruzado',
    'Ejercicios de fuerza'
  ];

  typeSelected = output<string>();
}