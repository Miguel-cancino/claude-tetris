'use strict';

// Skins visuales. Se carga después de game.js y usa sus globales
// (activeSkin, COLORS, gridColor, draw, drawNext).

const SKIN_KEY = 'tetris.skin';

const PASTEL_DARK = [null, '#a8e6ef', '#fdeaa7', '#d9b8f0', '#bde5b8', '#f5b5b5', '#b5c7f5', '#fdd0a8'];
const PASTEL_LIGHT = [null, '#7fcfdc', '#f2d473', '#c195e0', '#96d08f', '#ee9292', '#92a9e8', '#f7b57c'];

// Rectángulo de esquinas redondeadas, con arcTo si no existe roundRect
function roundedPath(ctx, x, y, w, h, radius) {
  ctx.beginPath();
  if (ctx.roundRect) {
    ctx.roundRect(x, y, w, h, radius);
    return;
  }
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

// x, y en celdas; size en píxeles. colors y grid son getters para seguir al tema.
const SKINS = {
  retro: {
    get colors() { return COLORS; },
    get grid() { return gridColor; },
    drawBlock(ctx, x, y, color, size, alpha) {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
      // brillo superior
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(x * size + 1, y * size + 1, size - 2, 4);
      ctx.globalAlpha = 1;
    },
  },

  neon: {
    colors: [null, '#00f5ff', '#fff200', '#d500f9', '#39ff14', '#ff1744', '#2979ff', '#ff9100'],
    grid: '#16161f', // fondo siempre negro, sea cual sea el tema
    drawBlock(ctx, x, y, color, size, alpha) {
      const px = x * size + 3;
      const py = y * size + 3;
      const side = size - 6;
      ctx.save(); // restore() deja shadowBlur como estaba (0)
      ctx.globalAlpha = alpha; // antes del trazo: la pieza fantasma debe verse tenue
      ctx.shadowColor = color;
      ctx.shadowBlur = 12;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.strokeRect(px, py, side, side);
      ctx.fillStyle = color;
      ctx.globalAlpha = alpha * 0.35;
      ctx.fillRect(px, py, side, side);
      ctx.restore();
    },
  },

  pastel: {
    get colors() {
      return document.documentElement.dataset.theme === 'light' ? PASTEL_LIGHT : PASTEL_DARK;
    },
    get grid() { return gridColor; },
    drawBlock(ctx, x, y, color, size, alpha) {
      const px = x * size + 1;
      const py = y * size + 1;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      roundedPath(ctx, px, py, size - 2, size - 2, 8);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      roundedPath(ctx, px + 4, py + 3, size - 10, 6, 3);
      ctx.fill();
      ctx.globalAlpha = 1;
    },
  },

  pixel: {
    get colors() { return COLORS; },
    get grid() { return gridColor; },
    drawBlock(ctx, x, y, color, size, alpha) {
      const n = 7; // sub-celdas por lado
      const unit = (size - 2) / n;
      const px = x * size + 1;
      const py = y * size + 1;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.fillRect(px, py, size - 2, size - 2);
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          let shade = null;
          if (r === 0 || c === 0) shade = 'rgba(255,255,255,0.45)';           // borde iluminado
          else if (r === n - 1 || c === n - 1) shade = 'rgba(0,0,0,0.4)';     // borde en sombra
          else if ((r + c) % 2 === 0) shade = 'rgba(0,0,0,0.15)';             // tramado
          if (!shade) continue;
          ctx.fillStyle = shade;
          ctx.fillRect(px + c * unit, py + r * unit, unit, unit);
        }
      }
      ctx.globalAlpha = 1;
    },
  },
};

const skinSelect = document.getElementById('skin-select');

function loadSkinName() {
  try {
    const name = localStorage.getItem(SKIN_KEY);
    return Object.prototype.hasOwnProperty.call(SKINS, name) ? name : 'retro';
  } catch {
    return 'retro';
  }
}

function setSkin(name) {
  activeSkin = SKINS[name];
  document.documentElement.dataset.skin = name;
  skinSelect.value = name;
  // Repintar (el rAF está cancelado en pausa / game over)
  if (current && next) { draw(); drawNext(); }
}

skinSelect.addEventListener('change', () => {
  setSkin(skinSelect.value);
  try {
    localStorage.setItem(SKIN_KEY, skinSelect.value);
  } catch {
    // almacenamiento no disponible: la preferencia dura solo esta sesión
  }
  skinSelect.blur(); // evita que flechas o Space cambien la skin durante la partida
});

// Si el select conserva el foco, las teclas de juego no deben cambiar la skin
skinSelect.addEventListener('keydown', e => {
  const gameKeys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyP', 'KeyX'];
  if (e.altKey || !gameKeys.includes(e.code)) return;
  e.preventDefault();
  skinSelect.blur();
});

setSkin(loadSkinName());
