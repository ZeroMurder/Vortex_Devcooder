import { GameObject, PostFXSettings } from './types';

export function exportSceneJson(
  sceneName: string,
  gravityY: number,
  postFX: PostFXSettings,
  entities: GameObject[]
): void {
  const payload = {
    engine: 'VORTEX-2D Neon Engine Pro',
    version: '4.8.0',
    exportedAt: new Date().toISOString(),
    sceneName,
    gravityY,
    postFX,
    entities,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${sceneName.toLowerCase().replace(/[^a-zа-я0-9]+/gi, '-')}-vortex2d.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportStandaloneHtmlGame(
  sceneName: string,
  gravityY: number,
  entities: GameObject[]
): void {
  const serialized = JSON.stringify(entities);
  const html = `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8" />
<title>${sceneName} — Powered by VORTEX 2D Engine</title>
<style>
  html, body { margin: 0; padding: 0; background: #08090D; color: #F0F4FF; font-family: system-ui, sans-serif; overflow: hidden; }
  canvas { display: block; width: 100vw; height: 100vh; }
  .hud { position: fixed; top: 14px; left: 16px; padding: 8px 14px; background: rgba(15,17,24,0.85); border: 1px solid #00F0FF66; border-radius: 8px; font-size: 13px; letter-spacing: 0.03em; box-shadow: 0 0 20px rgba(0,240,255,0.2); }
  .hud b { color: #00F0FF; }
</style>
</head>
<body>
<div class="hud"><b>VORTEX 2D RUNTIME</b> // ${sceneName} &nbsp;|&nbsp; Управление: <b>WASD / Стрелки</b>, Прыжок: <b>Space</b>, Рывок: <b>Shift</b></div>
<canvas id="game"></canvas>
<script>
const entities = ${serialized};
const gravityY = ${gravityY};
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const keys = {};
window.addEventListener('keydown', e => keys[e.code] = true);
window.addEventListener('keyup', e => keys[e.code] = false);
let camX = 0, camY = 0;
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  for (const e of entities) {
    if (!e.visible) continue;
    if (e.tag === 'player') {
      const dir = (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) - (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0);
      e.physics.vx += (dir * e.behavior.speed - e.physics.vx) * 10 * dt;
      if ((keys['Space'] || keys['KeyW'] || keys['ArrowUp']) && e.physics.grounded) {
        e.physics.vy = -e.behavior.jumpForce;
        e.physics.grounded = false;
      }
      camX += (e.transform.x - camX) * 0.08;
      camY += (e.transform.y - camY) * 0.08;
    }
    if (e.physics.enabled && e.physics.bodyType === 'dynamic') {
      e.physics.vy += gravityY * e.physics.gravityScale * dt;
      e.transform.x += e.physics.vx * dt;
      e.transform.y += e.physics.vy * dt;
      e.physics.grounded = false;
      for (const s of entities) {
        if (s === e || !s.visible || s.physics.bodyType !== 'static') continue;
        const dx = e.transform.x - s.transform.x;
        const dy = e.transform.y - s.transform.y;
        const ox = (e.transform.width + s.transform.width) * 0.5 - Math.abs(dx);
        const oy = (e.transform.height + s.transform.height) * 0.5 - Math.abs(dy);
        if (ox > 0 && oy > 0) {
          if (ox < oy) { e.transform.x += (dx > 0 ? ox : -ox); e.physics.vx = 0; }
          else { e.transform.y += (dy > 0 ? oy : -oy); e.physics.vy = 0; if (dy < 0) e.physics.grounded = true; }
        }
      }
    }
  }
  ctx.fillStyle = '#08090D';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(canvas.width / 2 - camX, canvas.height / 2 - camY);
  for (const e of entities) {
    if (!e.visible || !e.sprite.enabled) continue;
    ctx.save();
    ctx.translate(e.transform.x, e.transform.y);
    ctx.rotate(e.transform.rotation * Math.PI / 180);
    ctx.shadowColor = e.sprite.primaryColor;
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#121726';
    ctx.strokeStyle = e.sprite.primaryColor;
    ctx.lineWidth = 2;
    ctx.fillRect(-e.transform.width/2, -e.transform.height/2, e.transform.width, e.transform.height);
    ctx.strokeRect(-e.transform.width/2, -e.transform.height/2, e.transform.width, e.transform.height);
    ctx.restore();
  }
  ctx.restore();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
</script>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `vortex2d-game-build.html`;
  a.click();
  URL.revokeObjectURL(url);
}
