// Cliente simple para subir videos a Firebase Storage y guardar metadatos en Firestore
// Requisitos: crear `firebase-config.js` basado en `firebase-config.example.js` y añadir las librerías de Firebase
// Nota: para minimizar dependencias fuera de npm, usamos los SDKs CDN en este ejemplo.

const form = document.getElementById('upload-form');
const fileInput = document.getElementById('file');
const titleInput = document.getElementById('title');
const captionInput = document.getElementById('caption');
const status = document.getElementById('upload-status');

function setStatus(msg, isError=false) {
  status.textContent = msg;
  status.style.color = isError ? 'crimson' : 'inherit';
}

// Verificar que exista la configuración (usuario debe copiar firebase-config.example.js a firebase-config.js)
if (!window.FIREBASE_CONFIG) {
  setStatus('Falta firebase-config.js. Copia firebase-config.example.js y pega tu configuración.', true);
}

// Cargar SDKs (recomendado usar versiones específicas en producción)
function loadFirebaseSDKs() {
  return new Promise((resolve, reject) => {
    if (window.firebase && window.firebase.apps && window.firebase.apps.length > 0) return resolve();
    const s1 = document.createElement('script');
    s1.src = 'https://www.gstatic.com/firebasejs/9.22.1/firebase-app-compat.js';
    s1.onload = () => {
      const s2 = document.createElement('script');
      s2.src = 'https://www.gstatic.com/firebasejs/9.22.1/firebase-storage-compat.js';
      s2.onload = () => {
        const s3 = document.createElement('script');
        s3.src = 'https://www.gstatic.com/firebasejs/9.22.1/firebase-firestore-compat.js';
        s3.onload = () => resolve();
        s3.onerror = reject;
      };
      s2.onerror = reject;
      document.head.appendChild(s2);
    };
    s1.onerror = reject;
    document.head.appendChild(s1);
  });
}

async function initFirebase() {
  await loadFirebaseSDKs();
  if (!window.firebase) throw new Error('Firebase no disponible');
  firebase.initializeApp(window.FIREBASE_CONFIG);
  window.__firebase = firebase;
  window.__storage = firebase.storage();
  window.__firestore = firebase.firestore();
  window.__auth = firebase.auth();
}

const MAX_SIZE = 50 * 1024 * 1024; // 50 MB
const MAX_DURATION = 65; // segundos
const MAX_UPLOADS_PER_USER = 10; // límite simple para demo

async function uploadFile(file, meta) {
  const ext = file.name.split('.').pop();
  const name = `videos/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
  const ref = window.__storage.ref().child(name);
  const uploadTask = ref.put(file);
  return new Promise((resolve, reject) => {
    uploadTask.on('state_changed', (snapshot) => {
      const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
      setStatus(`Subiendo... ${pct}%`);
    }, reject, async () => {
      const url = await ref.getDownloadURL();
      // Guardar metadatos en Firestore
      const user = window.__auth.currentUser || {};
      const doc = {
        url,
        title: meta.title,
        caption: meta.caption || '',
        likes: 0,
        comments: [],
        createdAt: new Date().toISOString(),
        creatorUid: user.uid || null,
        creatorName: user.displayName || null
      };
      const res = await window.__firestore.collection('videos').add(doc);
      resolve({ url, id: res.id });
    });
  });
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!window.FIREBASE_CONFIG) return;
  if (!fileInput.files.length) { setStatus('Selecciona un archivo', true); return; }
  const file = fileInput.files[0];
  // Validar tipo y tamaño
  if (!file.type.includes('mp4') && !file.name.endsWith('.mp4')) { setStatus('Solo se permiten archivos .mp4', true); return; }
  if (file.size > MAX_SIZE) { setStatus('El archivo excede el tamaño máximo de 50MB', true); return; }
  // Validar duración leyendo metadata del video
  try {
    const duration = await new Promise((resolve, reject) => {
      const v = document.createElement('video');
      v.preload = 'metadata';
      v.src = URL.createObjectURL(file);
      v.onloadedmetadata = () => { URL.revokeObjectURL(v.src); resolve(v.duration); };
      v.onerror = (err) => reject(err);
    });
    if (duration > MAX_DURATION) { setStatus('Duración máxima permitida: ' + MAX_DURATION + 's', true); return; }
  } catch (e) { /* si falla la lectura, permitimos continuar pero avisamos */ console.warn('No se pudo obtener duración', e); }
  try {
    setStatus('Inicializando Firebase...');
    await initFirebase();
    // Verificar usuario autenticado
    const user = window.__auth.currentUser;
    if (!user) { setStatus('Debes iniciar sesión para subir', true); return; }

    // Límite simple: contar documentos subidos por el usuario
    try {
      const snap = await window.__firestore.collection('videos').where('creatorUid', '==', user.uid).get();
      if (snap.size >= MAX_UPLOADS_PER_USER) { setStatus('Has alcanzado el límite de subidas ('+MAX_UPLOADS_PER_USER+').', true); return; }
    } catch (err) { console.warn('No se pudo verificar límite de subidas', err); }
    setStatus('Subiendo video...');
    const res = await uploadFile(file, { title: titleInput.value.trim(), caption: captionInput.value.trim() });
    setStatus('Subida completada. ID: ' + res.id);
    // Mostrar enlace para volver al feed
    const a = document.createElement('a');
    a.href = 'index.html';
    a.textContent = 'Volver al feed';
    status.appendChild(document.createElement('br'));
    status.appendChild(a);
  } catch (err) {
    console.error(err);
    setStatus('Error durante la subida: ' + (err.message || err), true);
  }
});

// --- Auth UI handlers ---
const emailEl = document.getElementById('email');
const passEl = document.getElementById('password');
const signupBtn = document.getElementById('signup-btn');
const loginBtn = document.getElementById('login-btn');
const anonBtn = document.getElementById('anon-btn');
const signoutBtn = document.getElementById('signout-btn');

async function ensureInit() { if (!window.__auth) await initFirebase(); }

signupBtn && signupBtn.addEventListener('click', async () => {
  try { await ensureInit(); const u = await window.__auth.createUserWithEmailAndPassword(emailEl.value, passEl.value); setStatus('Cuenta creada: ' + (u.user.email || '')); signoutBtn.style.display = 'inline-block'; } catch (e) { setStatus(e.message || e, true); }
});
loginBtn && loginBtn.addEventListener('click', async () => { try { await ensureInit(); const u = await window.__auth.signInWithEmailAndPassword(emailEl.value, passEl.value); setStatus('Sesión iniciada: ' + (u.user.email || '')); signoutBtn.style.display = 'inline-block'; } catch (e) { setStatus(e.message || e, true); } });
anonBtn && anonBtn.addEventListener('click', async () => { try { await ensureInit(); const u = await window.__auth.signInAnonymously(); setStatus('Ingreso anónimo'); signoutBtn.style.display = 'inline-block'; } catch (e) { setStatus(e.message || e, true); } });
signoutBtn && signoutBtn.addEventListener('click', async () => { try { if (window.__auth) await window.__auth.signOut(); setStatus('Sesión cerrada'); signoutBtn.style.display = 'none'; } catch (e) { setStatus(e.message || e, true); } });

// Mantener estado de auth visible
function onAuthStateChanged(cb) { if (window.__auth) window.__auth.onAuthStateChanged(cb); else setTimeout(() => { if (window.__auth) window.__auth.onAuthStateChanged(cb); }, 400); }
onAuthStateChanged((u) => { if (u) signoutBtn.style.display = 'inline-block'; else signoutBtn.style.display = 'none'; });
