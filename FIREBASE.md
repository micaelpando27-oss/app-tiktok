Guía rápida para configurar Firebase para este proyecto

1) Crear proyecto en https://console.firebase.google.com/
2) Ir a "Firestore Database" -> Crear base de datos en modo de prueba (para pruebas locales). Para producción, configura reglas seguras.
3) Ir a "Storage" -> Crear bucket y configurar reglas (temporalmente en modo abierto para pruebas).
4) Copiar la configuración del proyecto (Project settings -> Your apps -> Config) y pegarla en `firebase-config.js` como se muestra en `firebase-config.example.js`.
5) Crear una colección llamada `videos` (Firestore) — el cliente añadirá documentos con campos: url, title, caption, likes, comments, createdAt.

Reglas de seguridad recomendadas (Firestore) — ejemplo mínimo para permitir escritura solo a usuarios autenticados:

// Firestore rules (ejemplo)
// allow read: if true; allow write: if request.auth != null
service cloud.firestore {
  match /databases/{database}/documents {
    match /videos/{docId} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}

Reglas de Storage recomendadas (ejemplo)

rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /videos/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}

Notas:
- Para pruebas locales puedes usar reglas abiertas, pero no dejes esto en producción.
- Para integración con autenticación, agrega Firebase Auth y solicita a los usuarios iniciar sesión antes de permitir la subida.
- Si no quieres usar Firebase, el uploader es sencillo de adaptar a cualquier backend que acepte multipart uploads.
