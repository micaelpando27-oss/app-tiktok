// Clave donde se guarda el estado en localStorage
const STORAGE_KEY = 'mini_tiktok_state_v1';

// Datos por defecto: si no hay nada en localStorage se usan estos videos de ejemplo
// Videos por defecto: uso de URLs públicas de ejemplo para que reproduzcan inmediatamente.
// Si prefieres usar archivos locales coloca .mp4 dentro de la carpeta `videos/` y
// ajusta las URLs a "videos/video1.mp4", etc.
const DEFAULT_VIDEOS = [
  { url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4", title: "Big Buck Bunny", likes: 142, comments: ["¡Genial!"] },
  { url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4", title: "Elephants Dream", likes: 89, comments: ["Me encanta"] },
  { url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4", title: "Sintel", likes: 65, comments: ["Qué buena animación"] },
  { url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4", title: "Tears of Steel", likes: 120, comments: ["Impresionante"] },
  { url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4", title: "For Bigger Fun", likes: 30, comments: ["Divertido"] },
  { url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4", title: "For Bigger Joyrides", likes: 17, comments: ["Me gusta"] }
];

// Cargar estado desde localStorage si existe
// Cargar el estado guardado en localStorage. Devuelve DEFAULT_VIDEOS si no hay nada válido.
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_VIDEOS.slice();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_VIDEOS.slice();
    return parsed;
  } catch (e) {
    console.warn('No se pudo cargar estado:', e);
    return DEFAULT_VIDEOS.slice();
  }
}

// Guardar el arreglo de videos (con likes y comentarios) en localStorage
function saveState(videos) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(videos));
  } catch (e) {
    console.warn('No se pudo guardar estado:', e);
  }
}

// Estado en memoria que representa el feed actual (se carga desde localStorage al inicio)
let VIDEOS = loadState();

// Si existe una configuración de Firebase (usuario la puso), intentamos cargar el feed desde Firestore
async function tryLoadRemoteFeed() {
  try {
    if (!window.FIREBASE_CONFIG) return false;
    // Cargar SDKs mínimos si no existen
    if (!window.firebase) {
      const s1 = document.createElement('script'); s1.src = 'https://www.gstatic.com/firebasejs/9.22.1/firebase-app-compat.js';
      const s2 = document.createElement('script'); s2.src = 'https://www.gstatic.com/firebasejs/9.22.1/firebase-firestore-compat.js';
      document.head.appendChild(s1); document.head.appendChild(s2);
      await new Promise((res) => setTimeout(res, 700));
    }
    if (!window.firebase) return false;
    firebase.initializeApp(window.FIREBASE_CONFIG);
    const db = firebase.firestore();
    // Suscribirse en tiempo real
    db.collection('videos').orderBy('createdAt', 'desc').limit(100)
      .onSnapshot(snapshot => {
        const arr = [];
      snapshot.forEach(doc => { arr.push(Object.assign({ id: doc.id }, doc.data())); });
        if (arr.length) {
          VIDEOS = arr;
          // re-render del feed: limpiar y renderizar
          feed.innerHTML = '';
          VIDEOS.forEach((v, idx) => { const node = createCard(v, idx); feed.appendChild(node); });
          saveState(VIDEOS);
        }
      }, (err) => { console.warn('Firestore onSnapshot error:', err); });
    return true;
  } catch (e) {
    console.warn('No se pudo cargar feed remoto:', e);
    return false;
  }
}

// Referencias al DOM: contenedor del feed y template de la tarjeta
const feed = document.getElementById('feed');
const tpl = document.getElementById('card-template');

// Registrar service worker (PWA) si está soportado
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').then(() => {
    console.log('Service Worker registrado');
  }).catch(() => {});
}

// IntersectionObserver: detecta qué tarjeta está visible y reproduce/pausa su <video>
const observer = new IntersectionObserver(entries => {
  entries.forEach(en => {
    const video = en.target.querySelector('video');
    if (!video) return;
    if (en.isIntersecting) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  });
}, { threshold: 0.7 });

// createCard: clona la plantilla y asigna datos y handlers para una entrada de vídeo
function createCard(v, idx) {
  const clone = tpl.content.cloneNode(true);
  const card = clone.querySelector('.card');
  const vid = clone.querySelector('.clip');
  const title = clone.querySelector('.title');
  const caption = clone.querySelector('.caption');
  const likeBtn = clone.querySelector('.like-btn');
  const likeCount = clone.querySelector('.like-count');
  const input = clone.querySelector('.comment-input');
  const list = clone.querySelector('.comments');
  const followBtn = clone.querySelector('.follow-btn');
  const commentBtn = clone.querySelector('.comment-btn');
  const shareBtn = clone.querySelector('.share-btn');

  // elementos visuales centrales añadidos dinámicamente: play icon y animación de corazón
  const center = document.createElement('div');
  center.className = 'center-action';
  const playIcon = document.createElement('div');
  playIcon.className = 'play-icon';
  playIcon.innerHTML = '▶';
  const heart = document.createElement('div');
  heart.className = 'heart-pop';
  center.appendChild(playIcon);
  center.appendChild(heart);
  card.appendChild(center);

  // Asignar datos del objeto v a los elementos del template
  // Si la URL parece ser una playlist HLS (.m3u8), intentamos usar hls.js si está disponible
  const isHls = typeof v.url === 'string' && v.url.endsWith('.m3u8');
  if (isHls) {
    // cargar hls.js dinámicamente si no existe
    if (!window.Hls) {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/hls.js@1.5.0/dist/hls.min.js';
      document.head.appendChild(s);
    }
    // si hls.js se cargó y es soportado, crear instancia
    setTimeout(() => {
      if (window.Hls && window.Hls.isSupported()) {
        try {
          const hls = new window.Hls();
          hls.loadSource(v.url);
          hls.attachMedia(vid);
        } catch (e) {
          // fallback: asignar src directo (algunos navegadores reproducen .m3u8)
          vid.src = v.url;
        }
      } else {
        vid.src = v.url;
      }
    }, 600);
  } else {
    vid.src = v.url;
  }
  title.textContent = v.title;
  caption.textContent = v.caption || '';
  likeCount.textContent = v.likes;
  // Renderizar comentarios iniciales
  v.comments.forEach(c => { const li = document.createElement('li'); li.textContent = c; list.appendChild(li); });

  // Handler: like cuando se pulsa el botón
  likeBtn.onclick = () => {
    v.likes++;
    likeCount.textContent = v.likes;
    likeBtn.classList.add('liked');
    setTimeout(() => likeBtn.classList.remove('liked'), 900);
    saveState(VIDEOS);
    likeBtn.setAttribute('aria-pressed', 'true');
    // animación contador
    likeCount.classList.add('bump');
    setTimeout(() => likeCount.classList.remove('bump'), 320);
    showToast('¡Dado like!');
  };

  // Toggle follow (simulado localmente)
  followBtn.onclick = () => {
    const next = followBtn.textContent === 'Seguir' ? 'Siguiendo' : 'Seguir';
    followBtn.textContent = next;
    followBtn.setAttribute('aria-pressed', String(next === 'Siguiendo'));
    // acción local, podría guardarse por usuario en un backend
  };

  // Abrir modal de comentarios para esta tarjeta
  commentBtn.onclick = () => {
    openCommentsModal(v, list);
  };

  // Mute/unmute local para la tarjeta
  const muteBtn = clone.querySelector('.mute-btn');
  muteBtn.onclick = () => {
    if (vid.muted) { vid.muted = false; muteBtn.textContent = '🔊'; muteBtn.setAttribute('aria-label','Silenciado: false'); }
    else { vid.muted = true; muteBtn.textContent = '🔈'; muteBtn.setAttribute('aria-label','Silenciado: true'); }
  };

  // Progreso: actualiza la barra superior según currentTime / duration
  const progressBar = clone.querySelector('.progress-bar');
  vid.addEventListener('timeupdate', () => {
    try {
      const pct = (vid.currentTime / (vid.duration || 1)) * 100;
      if (progressBar) progressBar.style.width = pct + '%';
    } catch (e) {}
  });

  // Compartir (simulado): copia enlace al portapapeles
  shareBtn.onclick = () => {
    // copia la URL simulada al portapapeles
    try { navigator.clipboard.writeText(location.href + '#' + idx); } catch (e) { console.warn('Clipboard not available'); }
    alert('Enlace copiado (simulado).');
  };

  // Añadir comentario desde el input de la tarjeta
  input.addEventListener('keypress', e => {
    if (e.key === 'Enter' && input.value.trim()) {
      v.comments.push(input.value.trim());
      const li = document.createElement('li');
      li.textContent = input.value.trim();
      list.appendChild(li);
      input.value = '';
      saveState(VIDEOS);
    }
  });

  // Toggle play/pause al tocar el vídeo (click/tap)
  vid.addEventListener('click', () => {
    if (vid.paused) {
      vid.play().catch(() => {});
      playIcon.classList.add('show');
      setTimeout(() => playIcon.classList.remove('show'), 400);
    } else {
      vid.pause();
      playIcon.classList.add('show');
      setTimeout(() => playIcon.classList.remove('show'), 400);
    }
  });

  // Detección de double-tap (touch) y dblclick (ratón) para like con animación
  let lastTap = 0;
  vid.addEventListener('touchend', (e) => {
    const now = Date.now();
    if (now - lastTap < 300) {
      // double tap
      v.likes++;
      likeCount.textContent = v.likes;
      heart.classList.add('show');
      setTimeout(() => heart.classList.remove('show'), 500);
      likeBtn.classList.add('liked');
      setTimeout(() => likeBtn.classList.remove('liked'), 900);
      saveState(VIDEOS);
    }
    lastTap = now;
  });

  // también soportar doble click con ratón
  vid.addEventListener('dblclick', () => {
    v.likes++;
    likeCount.textContent = v.likes;
    heart.classList.add('show');
    setTimeout(() => heart.classList.remove('show'), 500);
    likeBtn.classList.add('liked');
    setTimeout(() => likeBtn.classList.remove('liked'), 900);
    saveState(VIDEOS);
    likeCount.classList.add('bump');
    setTimeout(() => likeCount.classList.remove('bump'), 320);
    showToast('¡Dado like!');
  });

  // Observar la tarjeta recién añadida para que el IntersectionObserver la controle
  setTimeout(() => {
    // debemos obtener la tarjeta real dentro del DOM, así que esperamos al append
    const realCard = feed.lastElementChild || card;
    const toObserve = realCard.classList.contains('card') ? realCard : card;
    observer.observe(toObserve);
  }, 50);

  return clone;
}

// Renderizar (mount) todas las tarjetas iniciales en el DOM
(async () => {
  const ok = await tryLoadRemoteFeed();
  VIDEOS.forEach((v, idx) => {
    // Preferir HLS si el documento remoto incluye transcodes.hls.playlist
    if (v.transcodes && v.transcodes.hls && v.transcodes.hls.playlist) {
      v.url = v.transcodes.hls.playlist;
    }
    const node = createCard(v, idx);
    feed.appendChild(node);
  });
})();

// Si en el futuro añadimos cards dinámicamente, podemos exponer createCard
window.__createCard = (videoObj) => {
  const node = createCard(videoObj, VIDEOS.length);
  VIDEOS.push(videoObj);
  feed.appendChild(node);
};

// Utilidades globales (útiles para depuración desde la consola)
window.__resetState = () => {
  localStorage.removeItem(STORAGE_KEY);
  location.reload();
};

// Modal de comentarios
const modal = document.getElementById('comments-modal');
const modalComments = modal && modal.querySelector('.modal-comments');
const modalInput = modal && modal.querySelector('.modal-input');
const closeModalBtn = modal && modal.querySelector('.close-modal');

// Abrir modal de comentarios y manejar envío desde el modal
function openCommentsModal(videoObj, listEl) {
  if (!modal) return;
  modal.classList.remove('hidden');
  // Limpiar y llenar la lista con los comentarios del video
  modalComments.innerHTML = '';
  (videoObj.comments || []).forEach(c => { const li = document.createElement('li'); li.textContent = c; modalComments.appendChild(li); });
  // Enviar nuevo comentario desde el input del modal
  modalInput.onkeypress = (e) => {
    if (e.key === 'Enter' && modalInput.value.trim()) {
      videoObj.comments.push(modalInput.value.trim());
      const li = document.createElement('li'); li.textContent = modalInput.value.trim(); modalComments.appendChild(li);
      saveState(VIDEOS);
      modalInput.value = '';
    }
  };
}

if (closeModalBtn) closeModalBtn.onclick = () => modal.classList.add('hidden');

// Atajos de teclado globales
document.addEventListener('keydown', (e) => {
  // espacio: reproducir/pausar vídeo visible
  if (e.code === 'Space') {
    e.preventDefault();
    const visibleCard = Array.from(document.querySelectorAll('.card')).find(c => c.getBoundingClientRect().top >= 0 && c.getBoundingClientRect().top < 200);
    if (visibleCard) {
      const vid = visibleCard.querySelector('video');
      if (vid) {
        if (vid.paused) vid.play().catch(() => {}); else vid.pause();
      }
    }
  }
  // Escape: cerrar modal si está abierto
  if (e.code === 'Escape' && modal && !modal.classList.contains('hidden')) {
    modal.classList.add('hidden');
  }
});

// Toasts
const toastContainer = document.getElementById('toast-container');
function showToast(text, timeout=1600) {
  if (!toastContainer) return;
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = text;
  toastContainer.appendChild(t);
  // forzar reflow
  void t.offsetWidth;
  t.classList.add('show');
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 200); }, timeout);
}

// Simple carga infinita: cuando el usuario llega al final, duplicamos los videos de ejemplo
let loadingMore = false;
function maybeLoadMore() {
  if (loadingMore) return;
  const nearBottom = (feed.scrollTop + feed.clientHeight) >= (feed.scrollHeight - 120);
  if (nearBottom) {
    loadingMore = true;
    // simulamos carga de 2 vídeos más
    setTimeout(() => {
      const toAdd = DEFAULT_VIDEOS.map(v => Object.assign({}, v));
      toAdd.forEach(v => {
        VIDEOS.push(v);
        const node = createCard(v, VIDEOS.length - 1);
        feed.appendChild(node);
      });
      saveState(VIDEOS);
      loadingMore = false;
    }, 500);
  }
}

feed.addEventListener('scroll', () => { maybeLoadMore(); });