import { Injectable, signal } from '@angular/core';
import { Training } from './training.service';

@Injectable({
  providedIn: 'root'
})
export class TrainingModalService {
  showModal = signal(false);
  editData = signal<Training | null>(null);

  openModal(editData?: Training) {
    this.editData.set(editData || null);
    this.showModal.set(true);
  }

  closeModal() {
    this.showModal.set(false);
    this.editData.set(null);
  }
}