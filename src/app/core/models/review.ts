import { Timestamp } from '@angular/fire/firestore';

export interface Review {
  userId: string;
  userName: string;
  userPhotoURL: string | null;
  rating: number;
  text: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
