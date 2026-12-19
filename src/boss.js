import { BOSS_ARENA_X, SCREEN_W, PHYSICS } from './constants.js';
import { LightningSpark, EnemyBalloonist } from './entities.js';
import { rectsOverlap } from './physics.js';

export class StormBaron {
  constructor() {
    this.x = BOSS_ARENA_X + 260;
    this.y = 64;
    this.w = 44;
    this.h = 44;
    this.vx = -1.2;
    this.vy = 0;
    this.maxHp = 6;
    this.hp = 6;
    this.hitFlash = 0;
    this.invulnTimer = 0;
    this.phaseTimer = 0;
    this.active = false;
    this.defeated = false;
    this.windActiveTimer = 0;
    this.windDir = -1;
  }

  get armoredBalloons() {
    return Math.ceil(this.hp / 2);
  }

  get phase() {
    if (this.hp >= 5) return 1;
    if (this.hp >= 3) return 2;
    return 3;
  }

  update(player, sparks, enemies, audio, particles) {
    if (!this.active || this.defeated) return;

    if (this.hitFlash > 0) this.hitFlash--;
    if (this.invulnTimer > 0) this.invulnTimer--;
    this.phaseTimer++;

    const minX = BOSS_ARENA_X + 24;
    const maxX = BOSS_ARENA_X + SCREEN_W - this.w - 24;

    // Movement pattern scales with phase
    const speedMult = this.phase === 3 ? 1.65 : this.phase === 2 ? 1.3 : 1.0;
    this.x += this.vx * speedMult;
    if (this.x < minX) {
      this.x = minX;
      this.vx = Math.abs(this.vx);
    } else if (this.x > maxX) {
      this.x = maxX;
      this.vx = -Math.abs(this.vx);
    }

    const baseHoverY = this.phase === 3 ? 72 : 58;
    const bobAmp = this.phase === 3 ? 38 : 24;
    const targetY = baseHoverY + Math.sin(this.phaseTimer * 0.045 * speedMult) * bobAmp;
    this.vy = (targetY - this.y) * 0.08;
    this.y += this.vy;

    // Periodic spark attack
    const sparkInterval = this.phase === 3 ? 110 : this.phase === 2 ? 150 : 190;
    if (this.phaseTimer % sparkInterval === 0 && sparks.length < 5) {
      const dir = player.x < this.x ? -1.4 : 1.4;
      sparks.push(new LightningSpark(this.x + 18, this.y + 36, dir, 1.1));
      if (this.phase === 3) {
        sparks.push(new LightningSpark(this.x + 18, this.y + 36, -dir, 0.9));
      }
    }

    // Phase 2+: Wind gust + occasional Green balloonist helper
    if (this.phase >= 2) {
      if (this.phaseTimer % 240 === 60) {
        this.windActiveTimer = 90;
        this.windDir = Math.random() > 0.5 ? 1 : -1;
      }
      if (this.windActiveTimer > 0) {
        this.windActiveTimer--;
        player.vx += this.windDir * 0.07;
      }
      if (this.phaseTimer % 320 === 120 && enemies.filter((e) => !e.dead).length < 2) {
        enemies.push(new EnemyBalloonist(BOSS_ARENA_X + SCREEN_W / 2, 32, 'green'));
      }
    }

    // Player collision with Storm Baron
    if (rectsOverlap(player, this) && !player.dead) {
      // Stomp armored balloons from above
      const playerCenterY = player.y + player.h * 0.6;
      const bossTopThreshold = this.y + 20;
      if (playerCenterY < bossTopThreshold && player.vy >= -0.4 && this.invulnTimer <= 0) {
        this.damage(1, audio, particles);
        player.vy = PHYSICS.POP_BOUNCE_VY * 1.15;
        player.invulnTimer = 25;
      } else if (player.invulnTimer <= 0) {
        player.takeHit(audio, particles);
        player.vx = player.x < this.x ? -2.2 : 2.2;
        player.vy = -1.6;
      }
    }
  }

  damage(amount, audio, particles) {
    if (this.defeated || this.invulnTimer > 0) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.hitFlash = 14;
    this.invulnTimer = 45;
    audio.sfxBossHit();
    particles.burst(this.x + 22, this.y + 16, '#f8d800', 14);
    if (this.hp <= 0) {
      this.defeated = true;
      particles.burst(this.x + 22, this.y + 22, '#f83800', 26);
    }
    return true;
  }
}
