import { Timestamp } from '@angular/fire/firestore';

export interface Comment {
  id: string;
  userId: string;
  userName: string;
  userPhotoURL: string | null;
  text: string;
  createdAt: Timestamp;
  editedAt?: Timestamp;
}
