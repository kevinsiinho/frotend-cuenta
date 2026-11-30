import { Injectable } from '@angular/core';
import { environment } from 'src/environments/environment.prod';

@Injectable({
  providedIn: 'root',
})
export class ImagenService {
  /**
   * Comprime la imagen y la sube a Cloudinary (si hay config).
   * Si no hay Cloudinary configurado, usa data URL comprimida (funciona para ver en app).
   */
  async subirComprobante(file: File): Promise<string> {
    const dataUrl = await this.comprimirADataUrl(file, 1280, 0.72);
    const cloudName = (environment as any).cloudinaryCloudName as string | undefined;
    const preset = (environment as any).cloudinaryUploadPreset as string | undefined;

    if (cloudName && preset) {
      const blob = await (await fetch(dataUrl)).blob();
      const form = new FormData();
      form.append('file', blob, file.name || 'comprobante.jpg');
      form.append('upload_preset', preset);

      const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
        method: 'POST',
        body: form,
      });
      if (!res.ok) {
        throw new Error('No se pudo subir la imagen al servidor de archivos.');
      }
      const json = await res.json();
      if (!json?.secure_url) {
        throw new Error('La subida no devolvió una URL válida.');
      }
      return json.secure_url as string;
    }

    // Fallback local (sin Cloudinary): data URL para poder verla en la app
    return dataUrl;
  }

  private comprimirADataUrl(file: File, maxWidth: number, quality: number): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Imagen inválida.'));
        img.onload = () => {
          const scale = Math.min(1, maxWidth / (img.width || maxWidth));
          const w = Math.max(1, Math.round((img.width || maxWidth) * scale));
          const h = Math.max(1, Math.round((img.height || maxWidth) * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('No se pudo procesar la imagen.'));
            return;
          }
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });
  }
}
