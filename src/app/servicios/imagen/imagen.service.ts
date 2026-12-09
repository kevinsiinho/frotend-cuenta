import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Camera } from '@capacitor/camera';
import { environment } from 'src/environments/environment.prod';

@Injectable({
  providedIn: 'root',
})
export class ImagenService {
  /** true en app nativa (Capacitor), false en navegador. */
  esNativo(): boolean {
    return Capacitor.isNativePlatform();
  }

  /**
   * En la app nativa abre SOLO la galería (Photo Picker).
   * No usa cámara ni Prompt (eso en emulador/Android a veces abre la cámara).
   */
  async elegirComprobanteNativo(): Promise<string> {
    // En Android 13+ el Photo Picker suele funcionar sin permiso amplio.
    // Pedimos photos si aplica; si está denegado igual intentamos el picker del sistema.
    try {
      const permisos = await Camera.requestPermissions({
        permissions: ['photos'],
      });
      if (permisos.photos === 'denied') {
        // En muchos Android el picker del sistema igual funciona sin READ_MEDIA_IMAGES
        console.warn('[ImagenService] Permiso photos denegado; se intenta Photo Picker del sistema.');
      }
    } catch {
      // Algunos dispositivos no exponen "photos"; seguimos con pickImages
    }

    const galeria = await Camera.pickImages({
      quality: 80,
      width: 1280,
      limit: 1,
    });

    const primera = galeria.photos?.[0];
    if (!primera?.webPath) {
      throw new Error('No se seleccionó ninguna imagen.');
    }

    const blob = await (await fetch(primera.webPath)).blob();
    return await this.blobADataUrl(blob);
  }

  private blobADataUrl(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
      reader.onload = () => resolve(String(reader.result));
      reader.readAsDataURL(blob);
    });
  }

  /**
   * Comprime (si es File) y sube a Cloudinary.
   * Acepta File (web) o data URL (app nativa).
   */
  async subirComprobante(fileOrDataUrl: File | string): Promise<string> {
    const dataUrl =
      typeof fileOrDataUrl === 'string'
        ? fileOrDataUrl
        : await this.comprimirADataUrl(fileOrDataUrl, 1280, 0.72);

    const cloudName = (environment as any).cloudinaryCloudName as string | undefined;
    const preset = (environment as any).cloudinaryUploadPreset as string | undefined;

    if (cloudName && preset) {
      const blob = await (await fetch(dataUrl)).blob();
      const form = new FormData();
      form.append('file', blob, 'comprobante.jpg');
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
