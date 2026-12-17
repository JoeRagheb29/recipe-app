import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';

interface CloudinaryUploadResponse {
  secure_url: string;
}

@Injectable({ providedIn: 'root' })
export class CloudinaryService {
  constructor(private http: HttpClient) {}

  /** Uploads an image file via unsigned Cloudinary preset and returns its secure URL. */
  upload(file: File): Observable<string> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', environment.cloudinary.uploadPreset);

    const url = `https://api.cloudinary.com/v1_1/${environment.cloudinary.cloudName}/image/upload`;
    return this.http
      .post<CloudinaryUploadResponse>(url, formData)
      .pipe(map((response) => response.secure_url));
  }
}
