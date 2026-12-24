const byId = id => document.getElementById(id);
const note = byId('note');
const message = byId('message');
function count() {
  byId('count').textContent = 'Знаков: ' + Array.from(note.value).length;
}
try {
  note.value = localStorage.getItem('note') || '';
  byId('sync').textContent = note.value ? 'Сохранено' : 'Автосохранение';
} catch { byId('sync').textContent = 'Хранилище недоступно'; }
count();
let unsaved = false;
note.addEventListener('input', () => {
  count();
  try {
    localStorage.setItem('note', note.value);
    unsaved = false;
    byId('sync').textContent = 'Сохранено';
  } catch {
    unsaved = true;
    byId('sync').textContent = 'Не удалось сохранить';
  }
});
function network() {
  byId('network').textContent = navigator.onLine ? 'Онлайн' : 'Офлайн';
  byId('network').classList.toggle('off', !navigator.onLine);
}
window.addEventListener('online', network);
window.addEventListener('offline', network);
network();

async function register() {
  const sw = navigator.serviceWorker;
  if (!sw) throw new Error('Нет Service Worker');
  let previous = sw.controller;
  sw.addEventListener('controllerchange', () => {
    const current = sw.controller;
    if (!current || previous === current) return;
    if (previous && !unsaved) {
      location.reload();
      return;
    }
    previous = current;
    current.postMessage('version');
  });
  sw.addEventListener('message', event => {
    if (typeof event.data === 'string' && event.data.startsWith('pwa-note-')) {
      byId('version').textContent = 'Доступно офлайн · ' + event.data;
    }
  });
  const reg = await sw.register('./service-worker.js', {updateViaCache:'none'});
  await sw.ready;
  sw.controller?.postMessage('version');
  const check = byId('check');
  check.disabled = false;
  check.onclick = async () => {
    check.disabled = true;
    message.textContent = 'Проверяем обновления…';
    try {
      await reg.update();
      message.textContent = reg.installing ? 'Устанавливаем обновление…' : 'Установлена последняя версия.';
    } catch { message.textContent = 'Для проверки обновлений подключитесь к сети.'; }
    finally { check.disabled = false; }
  };
}
register().catch(() => { byId('version').textContent = 'Офлайн-режим недоступен'; });

async function initWasm() {
  const response = await fetch('./function.wasm');
  if (!response.ok) throw new Error('Модуль недоступен');
  const bytes = await response.arrayBuffer();
  const {instance} = await WebAssembly.instantiate(bytes);
  const number = byId('number');
  const result = byId('result');
  number.oninput = () => { result.value = '—'; };
  byId('square').onsubmit = event => {
    event.preventDefault();
    const x = number.valueAsNumber;
    result.value = x + '² = ' + instance.exports.square(x);
  };
  byId('calc').disabled = false;
}
initWasm().catch(() => { byId('result').value = 'Модуль недоступен'; });
