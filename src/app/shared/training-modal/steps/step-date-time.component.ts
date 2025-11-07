import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-step-date-time',
  templateUrl: './step-date-time.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./step-date-time.component.css'],
  imports: [CommonModule, FormsModule],
})
export class StepDateTimeComponent {
  date = input<string>('');
  time = input<string>('');

  dateChange = output<string>();
  timeChange = output<string>();
}