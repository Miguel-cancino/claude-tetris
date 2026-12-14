'use strict';

// Tabla de récords local (localStorage) y pantalla de inicio.
// game.js solo llama a Records.onGameStart / onLock / onGameOver.
const Records = (() => {
  const KEY = 'tetris.records';
  const MAX_TOP = 5;
  const MAX_NAME = 12;
  const DEFAULT_NAME = 'Jugador';

  const startScreen = document.getElementById('start-screen');
  const playBtn = document.getElementById('play-btn');
  const startPanel = document.getElementById('records-start');
  const overPanel = document.getElementById('records-gameover');
  const message = document.getElementById('records-message');
  const form = document.getElementById('records-form');
  const nameInput = document.getElementById('records-name');

  let persistent = true;   // false si no se puede escribir en localStorage
  let cache = sanitize();  // copia en memoria, por si no hay almacenamiento
  let combo = 0;           // bloqueos consecutivos que limpian línea
  let pending = null;      // puntuación del top pendiente de nombre
  let current = null;      // entrada a resaltar en la tabla de game over
  let focusTimer = 0;

  function count(value) {
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  }

  // Devuelve siempre una estructura válida, venga lo que venga del almacenamiento
  function sanitize(data) {
    const top = (Array.isArray(data?.top) ? data.top : [])
      .filter(e => e && count(e.score))
      .map(e => ({
        name: String(e.name || DEFAULT_NAME).slice(0, MAX_NAME),
        score: count(e.score),
        lines: count(e.lines),
        level: count(e.level) || 1,
        date: String(e.date || ''),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_TOP);
    return { top, bestCombo: count(data?.bestCombo), maxLines: count(data?.maxLines) };
  }

  function load() {
    if (persistent) {
      try {
        cache = sanitize(JSON.parse(localStorage.getItem(KEY)));
      } catch {
        cache = sanitize(); // JSON corrupto o almacenamiento bloqueado
      }
    }
    return cache;
  }

  function save(data) {
    cache = data;
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
      persistent = true;
    } catch {
      persistent = false;
    }
  }

  // Los empates quedan por detrás de las puntuaciones ya guardadas
  function insert(top, entry) {
    return [...top, entry].sort((a, b) => b.score - a.score).slice(0, MAX_TOP);
  }

  function qualifies(top, score) {
    return score > 0 && (top.length < MAX_TOP || score > top[MAX_TOP - 1].score);
  }

  function typedName() {
    return nameInput.value.trim().slice(0, MAX_NAME) || DEFAULT_NAME;
  }

  function addRow(parent, cells, cellTag) {
    const tr = document.createElement('tr');
    for (const text of cells) {
      const cell = document.createElement(cellTag);
      cell.textContent = text;
      tr.appendChild(cell);
    }
    parent.appendChild(tr);
    return tr;
  }

  function renderBoard(panel, data, top) {
    const container = panel.querySelector('.records-board');
    container.textContent = '';

    if (top.length) {
      const table = document.createElement('table');
      table.className = 'records-table';
      addRow(table.createTHead(), ['#', 'Nombre', 'Puntos', 'Líneas', 'Nivel'], 'th');
      const body = table.createTBody();
      top.forEach((e, i) => {
        const tr = addRow(body, [i + 1, e.name, e.score.toLocaleString(), e.lines, e.level], 'td');
        const date = new Date(e.date);
        if (!Number.isNaN(date.getTime())) tr.title = date.toLocaleDateString();
        if (current && e.date === current.date && e.score === current.score) {
          tr.classList.add('highlight');
        }
      });
      container.appendChild(table);
    } else {
      const empty = document.createElement('p');
      empty.className = 'records-empty';
      empty.textContent = 'Todavía no hay récords';
      container.appendChild(empty);
    }

    const stats = document.createElement('p');
    stats.className = 'records-stats';
    stats.textContent = `Mejor combo: ${data.bestCombo} · Líneas máx.: ${data.maxLines}`;
    container.appendChild(stats);
  }

  function render() {
    const data = load();
    renderBoard(startPanel, data, data.top);
    // Mientras no se guarda, la tabla muestra una vista previa de la fila
    const top = pending ? insert(data.top, { ...pending, name: typedName() }) : data.top;
    renderBoard(overPanel, data, top);
  }

  function onGameStart() {
    clearTimeout(focusTimer);
    combo = 0;
    pending = null;
    current = null;
    startScreen.classList.add('hidden');
    overPanel.hidden = true;
  }

  function onLock(cleared, lines) {
    combo = cleared ? combo + 1 : 0;
    if (!cleared) return;
    const data = load();
    if (combo > data.bestCombo || lines > data.maxLines) {
      save({ ...data, bestCombo: Math.max(data.bestCombo, combo), maxLines: Math.max(data.maxLines, lines) });
    }
  }

  function onGameOver({ score, lines, level }) {
    const enters = qualifies(load().top, score);
    pending = enters ? { score, lines, level, date: new Date().toISOString() } : null;
    current = pending;
    message.textContent = `¡Entras en el top ${MAX_TOP}!`;
    message.hidden = !enters;
    form.hidden = !enters;
    nameInput.value = DEFAULT_NAME;
    overPanel.hidden = false;
    render();
    // Foco diferido: las teclas de juego que aún se estén pulsando no tocan el nombre
    if (enters) {
      focusTimer = setTimeout(() => {
        if (document.activeElement === nameInput) return;
        nameInput.focus();
        nameInput.select();
      }, 600);
    }
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!pending) return;
    const data = load();
    const entry = { name: typedName(), ...pending };
    const top = insert(data.top, entry);
    save({ ...data, top });
    pending = null;
    form.hidden = true;
    if (!top.includes(entry)) message.textContent = `Ya no entra en el top ${MAX_TOP}`;
    else message.textContent = persistent ? '¡Puntuación guardada!' : 'No se pudo guardar de forma permanente';
    render();
  });

  nameInput.addEventListener('input', render);

  // Evita que la ráfaga de Space (caída) que acaba la partida borre el nombre
  nameInput.addEventListener('keydown', e => {
    if (e.code === 'Space' && nameInput.selectionStart === 0) e.preventDefault();
  });

  for (const btn of document.querySelectorAll('.records-reset')) {
    btn.addEventListener('click', () => {
      btn.blur();
      if (!confirm('¿Borrar todos los récords?')) return;
      save(sanitize());
      if (!pending) message.hidden = true;
      render();
    });
  }

  playBtn.addEventListener('click', init);

  render();
  playBtn.focus();

  return { onGameStart, onLock, onGameOver };
})();
