import { Component, input } from '@angular/core';

@Component({
  selector: 'app-steps-list',
  standalone: false,
  templateUrl: './steps-list.html',
  styleUrl: './steps-list.css',
})
export class StepsList {
  readonly steps = input<string[]>([]);
}
