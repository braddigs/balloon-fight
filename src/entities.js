import { PHYSICS, POWERUP_TYPES, BASE_WATER_Y } from './constants.js';
import { moveAndCollideTiles, hitsSpikeTile, rectsOverlap } from './physics.js';

export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.w = 18;
    this.h = 24;
    this.vx = 0;
    this.vy = 0;
    this.balloons = 2;
    this.facingRight = true;
    this.onGround = false;
    this.flapTimer = 0;
    this.autoFlapCounter = 0;
    this.invulnTimer = 0;
    this.hasShield = false;
    this.heldPowerup = null;
    this.dead = false;
    this.waterHoverFrames = 0;
    this.isPlayer = true;
  }

  respawn(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.balloons = 2;
    this.onGround = false;
    this.invulnTimer = PHYSICS.INVULN_FRAMES;
    this.dead = false;
    this.waterHoverFrames = 0;
  }

  update(input, level, audio, windZones) {
    if (this.dead) return;

    if (this.invulnTimer > 0) this.invulnTimer--;
    if (this.flapTimer > 0) this.flapTimer--;

    // Horizontal movement
    const accel = this.onGround ? PHYSICS.GROUND_ACCEL : PHYSICS.AIR_ACCEL;
    const maxSpd = this.onGround ? PHYSICS.MAX_RUN_SPEED : PHYSICS.MAX_AIR_SPEED;

    if (input.left()) {
      this.vx -= accel;
      this.facingRight = false;
    } else if (input.right()) {
      this.vx += accel;
      this.facingRight = true;
    } else {
      this.vx *= this.onGround ? PHYSICS.GROUND_FRICTION : PHYSICS.AIR_DRAG;
      if (Math.abs(this.vx) < 0.03) this.vx = 0;
    }
    this.vx = Math.max(-maxSpd, Math.min(maxSpd, this.vx));

    // Flapping (only if at least 1 balloon)
    if (this.balloons > 0) {
      let doFlap = input.flapPressed();
      if (input.autoFlapHeld()) {
        if (this.autoFlapCounter <= 0) {
          doFlap = true;
          this.autoFlapCounter = PHYSICS.AUTO_FLAP_INTERVAL;
        } else {
          this.autoFlapCounter--;
        }
      } else {
        this.autoFlapCounter = 0;
      }

      if (doFlap) {
        const impulse = this.balloons >= 2 ? PHYSICS.FLAP_IMPULSE_2 : PHYSICS.FLAP_IMPULSE_1;
        this.vy = Math.max(PHYSICS.MAX_RISE_SPEED, Math.min(this.vy, 0.5) + impulse * 0.72);
        this.flapTimer = 8;
        this.onGround = false;
        audio.sfxFlap();
      }
    }

    // Wind forces
    for (const wz of windZones) {
      if (rectsOverlap(this, wz)) {
        this.vx += wz.fx;
        this.vy += wz.fy;
      }
    }

    // Gravity
    const grav =
      this.balloons >= 2
        ? PHYSICS.GRAVITY_2_BALLOON
        : this.balloons === 1
        ? PHYSICS.GRAVITY_1_BALLOON
        : PHYSICS.GRAVITY_FALLING;
    const maxFall =
      this.balloons >= 2
        ? PHYSICS.MAX_FALL_SPEED_2
        : this.balloons === 1
        ? PHYSICS.MAX_FALL_SPEED_1
        : PHYSICS.MAX_FALL_SPEED_0;

    this.vy = Math.min(maxFall, this.vy + grav);

    // Move & collide
    if (this.balloons > 0) {
      moveAndCollideTiles(this, level, level.movingPlatforms, level.crumblingTiles);
      if (hitsSpikeTile(this, level)) {
        this.takeHit(audio);
      }
    } else {
      // Falling after 0 balloons: fall straight through to water
      this.x += this.vx * 0.3;
      this.y += this.vy;
    }
  }

  takeHit(audio, particles = null) {
    if (this.invulnTimer > 0 || this.dead) return false;

    if (this.hasShield) {
      this.hasShield = false;
      this.invulnTimer = 60;
      audio.sfxPop();
      if (particles) particles.burst(this.x + 9, this.y + 10, '#58f8f8', 10);
      return false;
    }

    if (this.balloons > 0) {
      this.balloons--;
      this.invulnTimer = PHYSICS.INVULN_FRAMES;
      this.vy = -1.2;
      audio.sfxPop();
      if (particles) particles.burst(this.x + 9, this.y + 4, '#f83800', 10);
      if (this.balloons === 0) {
        this.vy = -1.8;
      }
      return true;
    }
    return false;
  }
}

export class EnemyBalloonist {
  constructor(x, y, tier = 'pink') {
    this.x = x;
    this.y = y;
    this.spawnX = x;
    this.spawnY = y;
    this.w = 18;
    this.h = 24;
    this.vx = 0;
    this.vy = 0;
    this.tier = tier;
    this.balloons = tier === 'ace' ? 2 : 1;
    this.parachute = false;
    this.pumpTimer = 0;
    this.onGround = false;
    this.facingRight = false;
    this.flapTimer = 0;
    this.aiTimer = Math.floor(Math.random() * 60);
    this.dead = false;
  }

  get hasBalloon() {
    return this.balloons > 0;
  }

  update(player, level, windZones, waterY, particles, audio) {
    if (this.dead) return null;
    this.aiTimer++;
    if (this.flapTimer > 0) this.flapTimer--;

    let dropEvent = null;

    if (this.balloons > 0) {
      const dx = player.x - this.x;
      const dy = player.y - this.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 260) {
        this.facingRight = dx > 0;
        const speed =
          this.tier === 'ace'
            ? 0.095
            : this.tier === 'red'
            ? 0.08
            : this.tier === 'bomber'
            ? 0.05
            : this.tier === 'green'
            ? 0.055
            : 0.035;
        const maxVx =
          this.tier === 'ace'
            ? 1.7
            : this.tier === 'red'
            ? 1.55
            : this.tier === 'bomber'
            ? 1.15
            : this.tier === 'green'
            ? 1.2
            : 0.9;
        this.vx += Math.sign(dx) * speed;
        this.vx = Math.max(-maxVx, Math.min(maxVx, this.vx));

        // Desired height
        const targetY =
          this.tier === 'pink'
            ? this.spawnY + Math.sin(this.aiTimer * 0.05) * 18
            : this.tier === 'bomber'
            ? Math.max(24, player.y - 58)
            : player.y - 22;
        const flapInterval =
          this.tier === 'ace' ? 11 : this.tier === 'red' ? 12 : this.tier === 'green' ? 15 : 18;
        if (this.y > targetY && this.aiTimer % flapInterval === 0) {
          this.vy = -1.85;
          this.flapTimer = 8;
        }

        if (this.tier === 'bomber' && dist < 210 && this.aiTimer % 140 === 0) {
          dropEvent = { event: 'drop_orb', x: this.x + 5, y: this.y + 20 };
        }
      } else {
        // Gentle patrol
        this.vx = Math.sin(this.aiTimer * 0.03) * 0.5;
        if (this.y > this.spawnY && this.aiTimer % 20 === 0) {
          this.vy = -1.6;
          this.flapTimer = 6;
        }
      }

      for (const wz of windZones) {
        if (rectsOverlap(this, wz)) {
          this.vx += wz.fx * 0.6;
          this.vy += wz.fy * 0.6;
        }
      }

      this.vy = Math.min(1.8, this.vy + 0.11);
      moveAndCollideTiles(this, level, level.movingPlatforms, level.crumblingTiles);
    } else if (this.parachute) {
      // Parachute descent
      this.vx *= 0.92;
      this.vy = 0.65;
      moveAndCollideTiles(this, level, level.movingPlatforms, level.crumblingTiles);

      if (this.onGround) {
        this.parachute = false;
        this.pumpTimer = 110;
      }
    } else {
      // Pumping up new balloon on ground
      this.vx = 0;
      this.vy = Math.min(2.5, this.vy + 0.2);
      moveAndCollideTiles(this, level, level.movingPlatforms, level.crumblingTiles);
      this.pumpTimer--;
      if (this.pumpTimer <= 0) {
        this.balloons = 1;
        this.vy = -1.8;
      }
    }

    // Check water splash
    if (this.y + this.h >= waterY) {
      this.dead = true;
      audio.sfxSplash();
      particles.burst(this.x + 9, waterY - 2, '#3cbcfc', 12);
      return { event: 'splash', points: 250 };
    }
    return dropEvent;
  }

  popBalloon(audio, particles) {
    if (this.balloons <= 0) return false;
    this.balloons--;
    if (this.balloons === 0) {
      this.parachute = true;
      this.vy = -0.5;
    } else {
      this.vy = -1.2;
    }
    audio.sfxPop();
    particles.burst(this.x + 9, this.y + 4, '#fcfcfc', 10);
    return true;
  }
}

export class LightningSpark {
  constructor(x, y, vx = 1.1, vy = 0.9) {
    this.x = x;
    this.y = y;
    this.w = 10;
    this.h = 10;
    this.vx = vx;
    this.vy = vy;
    this.frame = 0;
    this.dead = false;
  }

  update(level, waterY, minX = 0, maxX = level.width) {
    this.frame++;
    this.x += this.vx;
    if (this.x < minX || this.x + this.w > maxX) {
      this.vx = -this.vx;
      this.x = Math.max(minX, Math.min(maxX - this.w, this.x));
    }
    const colL = Math.floor(this.x / 16);
    const colR = Math.floor((this.x + this.w) / 16);
    const rowM = Math.floor((this.y + 5) / 16);
    if (level.isSolidTile(colL, rowM) || level.isSolidTile(colR, rowM)) {
      this.vx = -this.vx;
      this.x += this.vx * 2;
    }

    this.y += this.vy;
    if (this.y < 14 || this.y + this.h > waterY - 6) {
      this.vy = -this.vy;
      this.y = Math.max(14, Math.min(waterY - 6 - this.h, this.y));
    }
    const rowT = Math.floor(this.y / 16);
    const rowB = Math.floor((this.y + this.h) / 16);
    const colM = Math.floor((this.x + 5) / 16);
    if (level.isSolidTile(colM, rowT) || level.isSolidTile(colM, rowB)) {
      this.vy = -this.vy;
      this.y += this.vy * 2;
    }
  }
}

export class GiantFish {
  constructor() {
    this.active = false;
    this.x = 0;
    this.y = BASE_WATER_Y + 20;
    this.w = 24;
    this.h = 18;
    this.vy = 0;
    this.baseY = BASE_WATER_Y;
  }

  update(player, waterY, audio, particles) {
    if (player.dead) {
      this.active = false;
      return false;
    }

    if (!this.active) {
      // Trigger if player hovers close to water surface
      const distToWater = waterY - (player.y + player.h);
      if (distToWater < 20 && distToWater > -12) {
        player.waterHoverFrames++;
        if (player.waterHoverFrames > 18) {
          this.active = true;
          this.x = player.x - 3;
          this.y = waterY + 4;
          this.baseY = waterY;
          this.vy = -4.2;
          audio.sfxFish();
          particles.burst(this.x + 12, waterY, '#3cbcfc', 10);
        }
      } else {
        player.waterHoverFrames = Math.max(0, player.waterHoverFrames - 1);
      }
    } else {
      this.y += this.vy;
      this.vy += 0.19;
      if (rectsOverlap(this, player) && player.invulnTimer <= 0) {
        return true; // Caught player!
      }
      if (this.y > this.baseY + 24 && this.vy > 0) {
        this.active = false;
        player.waterHoverFrames = 0;
      }
    }
    return false;
  }
}

export class PowerUp {
  constructor(x, y, type) {
    this.x = x;
    this.y = y;
    this.baseY = y;
    this.w = 14;
    this.h = 14;
    this.type = type;
    this.collected = false;
    this.timer = Math.random() * 10;
  }

  update() {
    this.timer += 0.08;
    this.y = this.baseY + Math.sin(this.timer) * 3;
  }
}

export class Checkpoint {
  constructor(x, y, zoneIndex) {
    this.x = x;
    this.y = y;
    this.w = 16;
    this.h = 24;
    this.zoneIndex = zoneIndex;
    this.activated = false;
  }
}

export class HomingSpark {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.spawnX = x;
    this.spawnY = y;
    this.w = 10;
    this.h = 10;
    this.vx = 0;
    this.vy = 0;
    this.frame = 0;
    this.life = 420;
    this.dead = false;
  }

  update(player, level, waterY) {
    if (this.dead) return;
    this.frame++;
    const dx = player.x + 9 - (this.x + 5);
    const dy = player.y + 12 - (this.y + 5);
    const dist = Math.hypot(dx, dy);

    if (dist < 160 && dist > 1) {
      this.life--;
      this.vx += (dx / dist) * 0.045;
      this.vy += (dy / dist) * 0.045;
      const spd = Math.hypot(this.vx, this.vy);
      if (spd > 1.25) {
        this.vx = (this.vx / spd) * 1.25;
        this.vy = (this.vy / spd) * 1.25;
      }
      if (this.life <= 0) {
        this.dead = true;
      }
    } else {
      this.vx = Math.sin(this.frame * 0.04) * 0.4;
      this.vy = Math.cos(this.frame * 0.04) * 0.4;
    }

    this.x += this.vx;
    this.y = Math.max(16, Math.min(waterY - 12, this.y + this.vy));
    const c = Math.floor((this.x + 5) / 16);
    const r = Math.floor((this.y + 5) / 16);
    if (level.isSolidTile(c, r)) {
      this.vx = -this.vx;
      this.vy = -this.vy;
    }
  }
}

export class ShockOrb {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.w = 8;
    this.h = 8;
    this.vy = 1.2;
    this.dead = false;
  }

  update(level, waterY, particles) {
    this.vy = Math.min(2.4, this.vy + 0.05);
    this.y += this.vy;
    const c = Math.floor((this.x + 4) / 16);
    const r = Math.floor((this.y + 4) / 16);
    if (level.isSolidTile(c, r) || this.y >= waterY) {
      this.dead = true;
      particles.burst(this.x + 4, this.y + 4, '#f8d800', 6);
    }
  }
}

export class MovingPlatform {
  constructor(x1, y1, x2, y2, speed = 0.02) {
    this.x1 = x1;
    this.y1 = y1;
    this.x2 = x2;
    this.y2 = y2;
    this.x = x1;
    this.y = y1;
    this.w = 32;
    this.h = 10;
    this.dx = 0;
    this.dy = 0;
    this.speed = speed;
    this.t = 0;
  }

  update() {
    const prevX = this.x;
    const prevY = this.y;
    this.t += this.speed;
    const factor = (Math.sin(this.t) + 1) * 0.5;
    this.x = this.x1 + (this.x2 - this.x1) * factor;
    this.y = this.y1 + (this.y2 - this.y1) * factor;
    this.dx = this.x - prevX;
    this.dy = this.y - prevY;
  }
}

export class CrumblingTile {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.w = 16;
    this.h = 16;
    this.state = 'idle'; // 'idle' | 'shaking' | 'broken'
    this.timer = 0;
  }

  trigger() {
    if (this.state === 'idle') {
      this.state = 'shaking';
      this.timer = 35;
    }
  }

  update(audio, particles) {
    if (this.state === 'shaking') {
      this.timer--;
      if (this.timer <= 0) {
        this.state = 'broken';
        this.timer = 240; // Respawns after 4 seconds
        audio.sfxCrumble();
        particles.burst(this.x + 8, this.y + 8, '#9c7858', 8);
      }
    } else if (this.state === 'broken') {
      this.timer--;
      if (this.timer <= 0) {
        this.state = 'idle';
      }
    }
  }
}

export class ParticleSystem {
  constructor() {
    this.items = [];
  }

  burst(x, y, color, count = 8) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 0.8 + Math.random() * 2.0;
      this.items.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.5,
        life: 18 + Math.floor(Math.random() * 12),
        color,
        size: Math.random() > 0.5 ? 2 : 3,
      });
    }
  }

  update() {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const p = this.items[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.06;
      p.life--;
      if (p.life <= 0) {
        this.items.splice(i, 1);
      }
    }
  }
}
