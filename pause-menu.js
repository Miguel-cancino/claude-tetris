'use strict';

// Menú de pausa. Se carga después de game.js y usa sus globales.

const MAX_START_LEVEL = 15;

const pauseMenu = document.getElementById('pause-menu');
const pauseResumeBtn = document.getElementById('pause-resume');
const pauseRestartBtn = document.getElementById('pause-restart');
const pauseControls = document.getElementById('pause-controls');
const pauseLevelSelect = document.getElementById('pause-start-level');

// Teclas cuya pulsación empezó con el juego activo: solo ellas pueden autorrepetir
const pauseArmedKeys = new Set();

function showPauseMenu() {
  pauseArmedKeys.clear();
  pauseMenu.classList.remove('hidden');
}

function hidePauseMenu() {
  if (pauseMenu.contains(document.activeElement)) document.activeElement.blur();
  pauseControls.open = false;
  pauseMenu.classList.add('hidden');
}

for (let n = 1; n <= MAX_START_LEVEL; n++) pauseLevelSelect.add(new Option(n, n));
pauseLevelSelect.value = startLevel;

// Con teclado, cada flecha dispara 'change': solo se quita el foco si se usa el ratón
let pauseSelectByKeyboard = false;
pauseLevelSelect.addEventListener('keydown', () => { pauseSelectByKeyboard = true; });
pauseLevelSelect.addEventListener('pointerdown', () => { pauseSelectByKeyboard = false; });

pauseLevelSelect.addEventListener('change', () => {
  startLevel = Number(pauseLevelSelect.value);
  if (!pauseSelectByKeyboard) pauseLevelSelect.blur();
});

pauseResumeBtn.addEventListener('click', togglePause);

pauseRestartBtn.addEventListener('click', () => {
  hidePauseMenu();
  init();
});

// Evita que Space o Enter vuelvan a activar el desplegable tras un clic de ratón
pauseControls.querySelector('summary').addEventListener('click', e => {
  if (e.detail > 0) e.currentTarget.blur(); // detail es 0 al activar con teclado
});

// En fase de captura: filtra las teclas antes de que lleguen a game.js
window.addEventListener('keydown', e => {
  const isPauseKey = (e.code === 'KeyP' || e.code === 'Escape') && !e.ctrlKey && !e.metaKey && !e.altKey;

  if (isPauseKey) {
    e.stopPropagation();
    if (gameOver) return;
    e.preventDefault();
    if (!e.repeat) togglePause();
    return;
  }

  if (paused) {
    e.stopPropagation();
    // Sin un control enfocado, Space y flechas no deben desplazar la página
    if (!e.target.closest?.('button, select, summary') && (e.code === 'Space' || e.code.startsWith('Arrow'))) {
      e.preventDefault();
    }
    return;
  }

  // Tecla que ya estaba pulsada al reanudar o reiniciar: ignorar hasta su keyup
  if (!e.repeat) {
    pauseArmedKeys.add(e.code);
  } else if (!pauseArmedKeys.has(e.code)) {
    e.stopPropagation();
    e.preventDefault();
  }
}, true);
