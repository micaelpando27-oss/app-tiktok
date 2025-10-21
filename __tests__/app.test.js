/**
 * Tests básicos para la mini app TikTok
 * Nota: Jest con jsdom simula DOM, pero no ejecuta <video>. Usamos comprobaciones en DOM y localStorage.
 */

const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(path.resolve(__dirname, '..', 'index.html'), 'utf8');

// Antes de cada test, reiniciamos el DOM
beforeEach(() => {
  document.documentElement.innerHTML = html.toString();
  // limpiar localStorage
  localStorage.clear();
  // require del script (se ejecuta y monta la app)
  jest.isolateModules(() => {
    require('../scrypt.js');
  });
});

test('renderiza cards desde los datos', () => {
  const cards = document.querySelectorAll('.card');
  expect(cards.length).toBeGreaterThan(0);
});

test('like incrementa contador y guarda en localStorage', () => {
  const likeBtn = document.querySelector('.like-btn');
  const likeCount = document.querySelector('.like-count');
  const initial = Number(likeCount.textContent);
  likeBtn.click();
  const after = Number(likeCount.textContent);
  expect(after).toBe(initial + 1);
  // comprobar que localStorage contiene la clave
  const raw = localStorage.getItem('mini_tiktok_state_v1');
  expect(raw).not.toBeNull();
  const parsed = JSON.parse(raw);
  expect(Array.isArray(parsed)).toBe(true);
  expect(parsed[0].likes).toBe(after);
});

test('añadir comentario y persistir', () => {
  const input = document.querySelector('.comment-input');
  input.value = 'Prueba';
  const e = new KeyboardEvent('keypress', { key: 'Enter' });
  input.dispatchEvent(e);
  const comments = document.querySelectorAll('.comments li');
  expect(comments.length).toBeGreaterThan(0);
  const raw = localStorage.getItem('mini_tiktok_state_v1');
  const parsed = JSON.parse(raw);
  expect(parsed[0].comments.includes('Prueba')).toBe(true);
});
