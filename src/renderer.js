import { SCREEN_W, SCREEN_H, TILE_SIZE, PALETTE, ZONES, POWERUP_TYPES } from './constants.js';
import { TILE_GRASS, TILE_STONE, TILE_CITADEL, TILE_SPIKE } from './level.js';

export class Renderer {
  constructor(ctx, sprites) {
    this.ctx = ctx;
    this.sprites = sprites;
    this.stars = Array.from({ length: 55 }, () => ({
      x: Math.random() * SCREEN_W,
      y: Math.random() * (SCREEN_H - 50),
      phase: Math.random() * Math.PI * 2,
      speed: 0.04 + Math.random() * 0.05,
    }));
  }

  render(state) {
    const {
      level,
      player,
      fish,
      boss,
      particles,
      shockwaves,
      cameraX,
      waterY,
      tick,
      score,
      lives,
      gameState,
      bossIntroTimer,
    } = state;
    const { enemies, sparks, homingSparks, shockOrbs, movingPlatforms, crumblingTiles } = level;

    const ctx = this.ctx;
    const zone = level.getZoneAt(cameraX + SCREEN_W / 2);

    // 1. Sky Background
    ctx.fillStyle = zone.sky;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    // Occasional lightning flash in Zones 3 & 4
    if (zone.index >= 2 && tick % 240 > 235) {
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    }

    // 2. Twinkling Parallax Stars
    for (const s of this.stars) {
      const sx = ((s.x - cameraX * 0.15) % SCREEN_W + SCREEN_W) % SCREEN_W;
      const bright = Math.sin(tick * s.speed + s.phase) > 0.1;
      ctx.fillStyle = bright ? PALETTE.WHITE : '#556090';
      ctx.fillRect(Math.floor(sx), Math.floor(s.y), 1, 1);
    }

    // 3. Parallax Pixel Clouds
    ctx.fillStyle = zone.index >= 2 ? '#231c3d' : '#253068';
    for (let i = 0; i < 8; i++) {
      const cx = ((i * 110 - cameraX * 0.3) % (SCREEN_W + 80) + (SCREEN_W + 80)) % (SCREEN_W + 80) - 40;
      const cy = 28 + (i % 3) * 26;
      ctx.fillRect(Math.floor(cx), cy, 34, 8);
      ctx.fillRect(Math.floor(cx) + 6, cy - 4, 20, 4);
    }

    // 4. Wind Zones (animated streaks)
    for (const wz of level.windZones) {
      if (wz.x + wz.w < cameraX || wz.x > cameraX + SCREEN_W) continue;
      const wx = Math.floor(wz.x - cameraX);
      ctx.fillStyle = 'rgba(88, 248, 248, 0.07)';
      ctx.fillRect(wx, wz.y, wz.w, wz.h);
      ctx.fillStyle = 'rgba(252, 252, 252, 0.35)';
      for (let i = 0; i < 5; i++) {
        const ox = ((tick * (wz.fx !== 0 ? Math.sign(wz.fx) * 3 : 0) + i * 23) % wz.w + wz.w) % wz.w;
        const oy = ((tick * (wz.fy !== 0 ? Math.sign(wz.fy) * 2 : 0) + i * 31) % wz.h + wz.h) % wz.h;
        ctx.fillRect(Math.floor(wx + ox), Math.floor(wz.y + oy), wz.fx !== 0 ? 8 : 2, wz.fy !== 0 ? 8 : 2);
      }
    }

    // 5. Tilemap
    const startCol = Math.max(0, Math.floor(cameraX / TILE_SIZE));
    const endCol = Math.min(level.cols - 1, Math.ceil((cameraX + SCREEN_W) / TILE_SIZE));
    for (let r = 0; r < level.rows; r++) {
      for (let c = startCol; c <= endCol; c++) {
        const t = level.getTile(c, r);
        if (t === 0) continue;
        const dx = Math.floor(c * TILE_SIZE - cameraX);
        const dy = r * TILE_SIZE;
        let img = this.sprites.tileGrass;
        if (t === TILE_STONE) img = this.sprites.tileStone;
        else if (t === TILE_CITADEL) img = this.sprites.tileCitadel;
        else if (t === TILE_SPIKE) img = this.sprites.tileSpike;
        ctx.drawImage(img, dx, dy);
      }
    }

    // 5b. Crumbling Tiles & Moving Platforms
    for (const ct of crumblingTiles) {
      if (ct.state === 'broken' || ct.x + ct.w < cameraX || ct.x > cameraX + SCREEN_W) continue;
      const shakeX = ct.state === 'shaking' ? (tick % 4 < 2 ? -1 : 1) : 0;
      ctx.drawImage(this.sprites.tileCrumble, Math.floor(ct.x - cameraX + shakeX), Math.floor(ct.y));
    }
    for (const mp of movingPlatforms) {
      if (mp.x + mp.w < cameraX || mp.x > cameraX + SCREEN_W) continue;
      ctx.drawImage(this.sprites.movingPlatform, Math.floor(mp.x - cameraX), Math.floor(mp.y));
    }

    // 6. Checkpoints
    for (const cp of level.checkpoints) {
      if (cp.x + cp.w < cameraX || cp.x > cameraX + SCREEN_W) continue;
      const img = cp.activated ? this.sprites.checkpointOn : this.sprites.checkpointOff;
      ctx.drawImage(img, Math.floor(cp.x - cameraX), Math.floor(cp.y));
    }

    // 7. Power-ups
    for (const pu of level.powerups) {
      if (pu.collected || pu.x + pu.w < cameraX || pu.x > cameraX + SCREEN_W) continue;
      ctx.drawImage(this.sprites.powerups[pu.type], Math.floor(pu.x - cameraX), Math.floor(pu.y));
    }

    // 8. Enemies
    for (const e of enemies) {
      if (e.dead || e.x + 24 < cameraX || e.x - 10 > cameraX + SCREEN_W) continue;
      const flapFrame = e.flapTimer > 0 ? 1 : 0;
      const img = this.sprites.getEnemySprite(e.tier, e.balloons, e.parachute, flapFrame, e.facingRight);
      ctx.drawImage(img, Math.floor(e.x - cameraX - 3), Math.floor(e.y - 3));
    }

    // 9. Boss (Storm Baron)
    if (boss.active && !boss.defeated) {
      const img = this.sprites.getBossSprite(boss.armoredBalloons, boss.hitFlash > 0);
      ctx.drawImage(img, Math.floor(boss.x - cameraX - 2), Math.floor(boss.y - 2));
      if (boss.windActiveTimer > 0) {
        ctx.fillStyle = 'rgba(248, 216, 0, 0.25)';
        const wx = ((tick * boss.windDir * 5) % SCREEN_W + SCREEN_W) % SCREEN_W;
        for (let wy = 40; wy < 200; wy += 32) {
          ctx.fillRect((wx + wy) % SCREEN_W, wy, 16, 2);
        }
      }
    }

    // 10. Lightning Sparks, Homing Sparks & Shock Orbs
    for (const sp of sparks) {
      if (sp.x + 12 < cameraX || sp.x > cameraX + SCREEN_W) continue;
      const img = this.sprites.sparkFrames[Math.floor(sp.frame / 4) % 2];
      ctx.drawImage(img, Math.floor(sp.x - cameraX - 1), Math.floor(sp.y - 1));
    }
    for (const hs of homingSparks) {
      if (hs.dead || hs.x + 12 < cameraX || hs.x > cameraX + SCREEN_W) continue;
      const img = this.sprites.homingSparkFrames[Math.floor(hs.frame / 4) % 2];
      ctx.drawImage(img, Math.floor(hs.x - cameraX - 1), Math.floor(hs.y - 1));
    }
    for (const orb of shockOrbs) {
      if (orb.dead || orb.x + 8 < cameraX || orb.x > cameraX + SCREEN_W) continue;
      ctx.drawImage(this.sprites.shockOrb, Math.floor(orb.x - cameraX), Math.floor(orb.y));
    }

    // 11. Player
    if (!player.dead && (player.invulnTimer === 0 || Math.floor(player.invulnTimer / 4) % 2 === 0)) {
      const flapFrame = player.flapTimer > 0 ? 1 : 0;
      const img = this.sprites.getPlayerSprite(player.balloons, flapFrame, player.facingRight);
      ctx.drawImage(img, Math.floor(player.x - cameraX - 3), Math.floor(player.y - 3));
      if (player.hasShield) {
        ctx.strokeStyle = PALETTE.SHIELD_CYAN;
        ctx.lineWidth = 1;
        ctx.strokeRect(Math.floor(player.x - cameraX - 2), Math.floor(player.y - 2), player.w + 4, player.h + 4);
      }
    }

    // 12. Shockwaves
    for (const sw of shockwaves) {
      ctx.strokeStyle = PALETTE.SPARK_YELLOW;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sw.x - cameraX, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 13. Giant Fish
    if (fish.active) {
      ctx.drawImage(this.sprites.fishSprite, Math.floor(fish.x - cameraX), Math.floor(fish.y));
    }

    // 14. Water Surface (animated NES waves)
    const wy = Math.floor(waterY);
    ctx.fillStyle = PALETTE.WATER_DEEP;
    ctx.fillRect(0, wy + 2, SCREEN_W, SCREEN_H - wy);
    ctx.fillStyle = PALETTE.WATER_TOP;
    for (let x = 0; x < SCREEN_W; x += 8) {
      const waveOffset = ((x + Math.floor(tick * 0.5)) % 16 < 8) ? 0 : 1;
      ctx.fillRect(x, wy + waveOffset, 8, 2);
    }

    // 15. Particles
    for (const p of particles.items) {
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.floor(p.x - cameraX), Math.floor(p.y), p.size, p.size);
    }

    // 16. NES HUD
    this.renderHUD(ctx, { score, lives, player, zone, boss, tick });

    // 17. Overlays
    if (gameState === 'TITLE') this.renderTitle(ctx, tick);
    else if (gameState === 'PAUSED') this.renderCenteredBanner(ctx, 'PAUSED', 'PRESS P OR ESC TO RESUME');
    else if (gameState === 'BOSS_INTRO') {
      if (Math.floor(bossIntroTimer / 8) % 2 === 0) {
        this.renderCenteredBanner(ctx, 'WARNING: STORM BARON', 'POP ITS ARMORED BALLOONS FROM ABOVE!');
      }
    } else if (gameState === 'GAME_OVER') {
      this.renderCenteredBanner(ctx, 'GAME OVER', `FINAL SCORE: ${score}  |  PRESS ENTER TO RETRY`);
    } else if (gameState === 'VICTORY') {
      this.renderCenteredBanner(ctx, 'MISSION COMPLETE!', `SCORE: ${score}  |  PRESS ENTER TO PLAY AGAIN`);
    }
  }

  renderHUD(ctx, { score, lives, player, zone, boss }) {
    ctx.fillStyle = PALETTE.HUD_BG;
    ctx.fillRect(0, 0, SCREEN_W, 16);

    ctx.font = 'bold 8px "Courier New", monospace';
    ctx.textBaseline = 'top';

    ctx.fillStyle = PALETTE.WHITE;
    ctx.fillText(`SCORE ${String(score).padStart(6, '0')}`, 6, 4);

    ctx.fillStyle = PALETTE.BALLOON_RED;
    ctx.fillText(`LIVES ${lives}`, 104, 4);

    ctx.fillStyle = PALETTE.GOLD;
    ctx.fillText(zone.name, 162, 4);

    // Held powerup indicator
    if (player.heldPowerup === POWERUP_TYPES.THUNDER_POP) {
      ctx.fillStyle = PALETTE.SPARK_YELLOW;
      ctx.fillText('[C:ZAP]', 302, 4);
    } else if (player.hasShield) {
      ctx.fillStyle = PALETTE.SHIELD_CYAN;
      ctx.fillText('[SHIELD]', 298, 4);
    } else {
      const pct = Math.min(100, Math.floor((player.x / 7000) * 100));
      ctx.fillStyle = PALETTE.STONE_LIGHT;
      ctx.fillText(`${pct}%`, 352, 4);
    }

    // Boss HP Bar
    if (boss.active && !boss.defeated) {
      ctx.fillStyle = PALETTE.BLACK;
      ctx.fillRect(112, 18, 160, 10);
      ctx.strokeStyle = PALETTE.WHITE;
      ctx.strokeRect(112, 18, 160, 10);
      ctx.fillStyle = PALETTE.BALLOON_RED;
      ctx.fillRect(114, 20, Math.floor((156 * boss.hp) / boss.maxHp), 6);
    }
  }

  renderTitle(ctx, tick) {
    ctx.fillStyle = 'rgba(8, 8, 14, 0.72)';
    ctx.fillRect(28, 36, SCREEN_W - 56, 164);
    ctx.strokeStyle = PALETTE.GOLD;
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 36, SCREEN_W - 56, 164);

    ctx.textAlign = 'center';
    ctx.font = 'bold 16px "Courier New", monospace';
    ctx.fillStyle = PALETTE.BALLOON_RED;
    ctx.fillText('BALLOON FIGHT', SCREEN_W / 2, 54);
    ctx.font = 'bold 11px "Courier New", monospace';
    ctx.fillStyle = PALETTE.SPARK_YELLOW;
    ctx.fillText('SKYWARD ODYSSEY', SCREEN_W / 2, 76);

    ctx.font = '9px "Courier New", monospace';
    ctx.fillStyle = PALETTE.CREAM;
    ctx.fillText('4 ZONES  |  CHECKPOINTS  |  STORM BARON BOSS', SCREEN_W / 2, 104);
    ctx.fillStyle = PALETTE.STONE_LIGHT;
    ctx.fillText('POP ENEMIES FROM ABOVE  -  AVOID THE GIANT FISH', SCREEN_W / 2, 120);

    if (Math.floor(tick / 25) % 2 === 0) {
      ctx.font = 'bold 11px "Courier New", monospace';
      ctx.fillStyle = PALETTE.WHITE;
      ctx.fillText('PRESS ENTER OR SPACE TO LAUNCH', SCREEN_W / 2, 158);
    }
    ctx.textAlign = 'left';
  }

  renderCenteredBanner(ctx, title, subtitle) {
    ctx.fillStyle = 'rgba(8, 8, 14, 0.82)';
    ctx.fillRect(32, 82, SCREEN_W - 64, 68);
    ctx.strokeStyle = PALETTE.WHITE;
    ctx.lineWidth = 2;
    ctx.strokeRect(32, 82, SCREEN_W - 64, 68);

    ctx.textAlign = 'center';
    ctx.font = 'bold 13px "Courier New", monospace';
    ctx.fillStyle = PALETTE.GOLD;
    ctx.fillText(title, SCREEN_W / 2, 98);

    ctx.font = '9px "Courier New", monospace';
    ctx.fillStyle = PALETTE.WHITE;
    ctx.fillText(subtitle, SCREEN_W / 2, 124);
    ctx.textAlign = 'left';
  }
}
