# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Proyecto

Tetris en JS vanilla + Canvas. Sin build, sin dependencias, sin tests, sin linter, sin `package.json`. README en español.

## Ejecutar

Abrir `index.html` directo, o servidor estático: `python -m http.server 8000` → `http://localhost:8000`.

## Arquitectura

Tres archivos: `index.html` (DOM + 2 canvas: `#board` 300×600, `#next-canvas` 120×120 + overlay), `style.css`, `game.js` (toda la lógica, script global, sin módulos).

Puntos no obvios de `game.js`:
- Estado en variables globales `let` (`board`, `current`, `next`, `score`, ...), reseteadas en `init()`. Reiniciar = `init()` (botón `#restart-btn`).
- Tablero: matriz `ROWS×COLS` con `0` o índice de color 1–7; `COLORS` y `PIECES` indexados igual (índice 0 = `null`).
- Flujo de pieza: `spawn()` (next→current) → caída por `loop` (rAF, acumulador `dropAccum` vs `dropInterval`) o input → `lockPiece()` = `merge()` + `clearLines()` + `spawn()`. Game over se detecta en `spawn()` si la nueva pieza colisiona.
- Rotación: `rotateCW` + kicks horizontales simples `[0,-1,1,-2,2]` en `tryRotate` (sin SRS).
- Pausa/game over cancelan el rAF (`cancelAnimationFrame(animId)`); reanudar llama `loop` manualmente tras resetear `lastTime`.
- Puntuación: `LINE_SCORES[n] * level`; soft drop +1/celda, hard drop +2/celda; nivel = `floor(lines/10)+1`; `dropInterval = max(100, 1000-(level-1)*90)`.
- Cambiar `COLS`/`ROWS`/`BLOCK` exige ajustar `width`/`height` de `#board` en `index.html`.
