import { Component, input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-step-success',
  templateUrl: './step-success.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./step-success.component.css'],
  imports: [CommonModule],
})
export class StepSuccessComponent {
  // Inputs
  title = input<string>('');
  date = input<string>('');
  time = input<string>('');
  trainingType = input<string>('');
  kilometers = input<number>(0);
  meters = input<number>(0);
  hours = input<number>(0);
  minutes = input<number>(0);
  seconds = input<number>(0);
  effort = input<number>(0);
  notes = input<string>('');
}