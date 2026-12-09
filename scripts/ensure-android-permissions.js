/**
 * Reaplica permisos de cámara/galería en AndroidManifest.xml.
 * Úsalo después de regenerar la carpeta android o de `npx cap sync`,
 * porque esos cambios no viven en src/ y se pierden al recrear el proyecto.
 *
 * Uso: node scripts/ensure-android-permissions.js
 */
const fs = require('fs');
const path = require('path');

const manifestPath = path.join(
  __dirname,
  '..',
  'android',
  'app',
  'src',
  'main',
  'AndroidManifest.xml'
);

// Solo galería (no cámara)
const PERMISSIONS = [
  { name: 'android.permission.READ_MEDIA_IMAGES' },
  { name: 'android.permission.READ_EXTERNAL_STORAGE', maxSdkVersion: '32' },
];

if (!fs.existsSync(manifestPath)) {
  console.warn('[ensure-android-permissions] No existe android/app/src/main/AndroidManifest.xml. Omite.');
  process.exit(0);
}

let xml = fs.readFileSync(manifestPath, 'utf8');
let added = 0;

for (const permission of PERMISSIONS) {
  if (xml.includes(permission.name)) continue;

  const tag = permission.maxSdkVersion
    ? `    <uses-permission android:name="${permission.name}" android:maxSdkVersion="${permission.maxSdkVersion}" />`
    : `    <uses-permission android:name="${permission.name}" />`;

  if (xml.includes('</manifest>')) {
    xml = xml.replace('</manifest>', `${tag}\n</manifest>`);
    added++;
  }
}

fs.writeFileSync(manifestPath, xml, 'utf8');
console.log(
  added > 0
    ? `[ensure-android-permissions] Añadidos ${added} permiso(s)/feature(s).`
    : '[ensure-android-permissions] Permisos ya estaban presentes.'
);
