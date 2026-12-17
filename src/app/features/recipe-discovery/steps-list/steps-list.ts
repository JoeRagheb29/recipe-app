import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-steps-list',
  standalone: false,
  templateUrl: './steps-list.html',
  styleUrl: './steps-list.css',
})
export class StepsList {
  @Input() steps: string[] = [];
}
