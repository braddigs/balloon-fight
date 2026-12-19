import {
  SCREEN_W,
  STEP_DT,
  BASE_WATER_Y,
  BOSS_ARENA_X,
  LEVEL_WIDTH,
  POWERUP_TYPES,
  GAME_STATES,
  PHYSICS,
} from './constants.js';
import { InputManager } from './input.js';
import { SpriteBank } from './sprites.js';
import { ChiptuneAudio } from './audio.js';
import { Level } from './level.js';
import { Player, GiantFish, ParticleSystem, ShockOrb } from './entities.js';
import { StormBaron } from './boss.js';
import { Renderer } from './renderer.js';
import { rectsOverlap, bounceEntities } from './physics.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

const input = new InputManager();
const sprites = new SpriteBank();
const audio = new ChiptuneAudio();
const renderer = new Renderer(ctx, sprites);

const state = {
  level: new Level(),
  player: new Player(48, 150),
  fish: new GiantFish(),
  boss: new StormBaron(),
  particles: new ParticleSystem(),
  shockwaves: [],
  cameraX: 0,
  waterY: BASE_WATER_Y,
  tick: 0,
  score: 0,
  lives: 3,
  respawnX: 48,
  respawnY: 150,
  respawnTimer: 0,
  bossIntroTimer: 0,
  gameState: GAME_STATES.TITLE,
};

function resetGame() {
  state.level = new Level();
  state.player = new Player(48, 150);
  state.fish = new GiantFish();
  state.boss = new StormBaron();
  state.particles = new ParticleSystem();
  state.shockwaves = [];
  state.cameraX = 0;
  state.waterY = BASE_WATER_Y;
  state.score = 0;
  state.lives = 3;
  state.respawnX = 48;
  state.respawnY = 150;
  state.respawnTimer = 0;
  state.bossIntroTimer = 0;
  state.gameState = GAME_STATES.PLAYING;
  audio.setBossTheme(false);
  audio.startBGM(false);
}

function killPlayer() {
  if (state.player.dead) return;
  state.player.dead = true;
  state.player.balloons = 0;
  state.lives--;
  state.respawnTimer = 75;
  state.particles.burst(state.player.x + 9, state.player.y + 12, '#3cbcfc', 14);
}

function activateThunderPop() {
  const p = state.player;
  p.heldPowerup = null;
  audio.sfxShockwave();
  state.shockwaves.push({ x: p.x + 9, y: p.y + 12, r: 8 });

  // Pop all enemies within 130px
  for (const e of state.level.enemies) {
    if (e.dead) continue;
    if (Math.hypot(e.x - p.x, e.y - p.y) < 130) {
      if (e.hasBalloon) {
        e.popBalloon(audio, state.particles);
        state.score += 500;
      } else if (e.parachute) {
        e.dead = true;
        state.particles.burst(e.x + 9, e.y + 12, '#fcfcfc', 10);
        state.score += 750;
      }
    }
  }

  // Damage boss if nearby
  if (state.boss.active && !state.boss.defeated) {
    if (Math.hypot(state.boss.x - p.x, state.boss.y - p.y) < 150) {
      state.boss.damage(1, audio, state.particles);
    }
  }
}

function updatePlaying() {
  const { player, level, fish, boss, particles } = state;

  // Handle respawn countdown
  if (player.dead) {
    state.respawnTimer--;
    if (state.respawnTimer <= 0) {
      if (state.lives > 0) {
        player.respawn(state.respawnX, state.respawnY);
        state.cameraX = Math.max(0, Math.min(LEVEL_WIDTH - SCREEN_W, player.x - SCREEN_W * 0.35));
      } else {
        state.gameState = GAME_STATES.GAME_OVER;
        audio.sfxGameOver();
      }
    }
    particles.update();
    return;
  }

  // Tidal water in Zone 2 (Gale Canyons)
  const zone = level.getZoneAt(player.x);
  if (zone.index === 1) {
    state.waterY = BASE_WATER_Y - 6 + Math.sin(state.tick * 0.03) * 8;
  } else {
    state.waterY = BASE_WATER_Y;
  }

  // Power-up activation
  if (input.powerupPressed() && player.heldPowerup === POWERUP_TYPES.THUNDER_POP) {
    activateThunderPop();
  }

  // Update dynamic platforms & crumbling tiles
  for (const mp of level.movingPlatforms) {
    mp.update();
  }
  for (const ct of level.crumblingTiles) {
    ct.update(audio, particles);
  }

  // Update player
  player.update(input, level, audio, level.windZones);

  // Check water death
  if (player.y + player.h >= state.waterY + 6) {
    audio.sfxSplash();
    killPlayer();
  }

  // Giant fish check
  if (fish.update(player, state.waterY, audio, particles)) {
    audio.sfxFish();
    killPlayer();
  }

  // Checkpoints
  for (const cp of level.checkpoints) {
    if (!cp.activated && rectsOverlap(player, cp)) {
      cp.activated = true;
      state.respawnX = cp.x;
      state.respawnY = cp.y - 24;
      if (player.balloons < 2) player.balloons = 2;
      state.score += 500;
      audio.sfxCheckpoint();
      particles.burst(cp.x + 8, cp.y + 4, '#f8b800', 12);
    }
  }

  // Power-ups
  for (const pu of level.powerups) {
    if (pu.collected) continue;
    pu.update();
    if (rectsOverlap(player, pu)) {
      pu.collected = true;
      audio.sfxPowerup();
      particles.burst(pu.x + 7, pu.y + 7, '#f8d800', 10);
      if (pu.type === POWERUP_TYPES.EXTRA_BALLOON) {
        if (player.balloons < 2) player.balloons = 2;
        else state.score += 500;
      } else if (pu.type === POWERUP_TYPES.BUBBLE_SHIELD) {
        player.hasShield = true;
      } else if (pu.type === POWERUP_TYPES.THUNDER_POP) {
        player.heldPowerup = POWERUP_TYPES.THUNDER_POP;
      }
      state.score += 250;
    }
  }

  // Enemies
  for (const e of level.enemies) {
    if (e.dead) continue;
    // Only simulate enemies near the camera or in boss arena
    if (Math.abs(e.x - player.x) > SCREEN_W * 1.4 && !boss.active) continue;

    const res = e.update(player, level, level.windZones, state.waterY, particles, audio);
    if (res && res.event === 'splash') {
      state.score += res.points;
      continue;
    }
    if (res && res.event === 'drop_orb') {
      level.shockOrbs.push(new ShockOrb(res.x, res.y));
    }

    if (rectsOverlap(player, e) && !player.dead) {
      if (e.hasBalloon) {
        const playerFeetY = player.y + player.h * 0.65;
        const enemyMidY = e.y + e.h * 0.45;
        if (playerFeetY < enemyMidY && player.vy >= -0.5) {
          // Player pops enemy's balloon from above
          e.popBalloon(audio, particles);
          player.vy = PHYSICS.POP_BOUNCE_VY;
          state.score += 500;
        } else if (e.y + e.h * 0.65 < player.y + player.h * 0.45) {
          // Enemy hits player's balloons from above
          player.takeHit(audio, particles);
          bounceEntities(player, e);
        } else {
          bounceEntities(player, e);
        }
      } else if (e.parachute) {
        // Bump parachuting enemy to knock them out
        e.dead = true;
        audio.sfxPop();
        particles.burst(e.x + 9, e.y + 12, '#fcfcfc', 10);
        state.score += 750;
      }
    }
  }

  // Lightning Sparks, Homing Sparks & Shock Orbs
  for (const sp of level.sparks) {
    if (Math.abs(sp.x - player.x) > SCREEN_W * 1.4 && !boss.active) continue;
    const minX = boss.active ? BOSS_ARENA_X : 0;
    const maxX = LEVEL_WIDTH;
    sp.update(level, state.waterY, minX, maxX);
    if (rectsOverlap(player, sp) && !player.dead) {
      player.takeHit(audio, particles);
    }
  }

  for (let i = level.homingSparks.length - 1; i >= 0; i--) {
    const hs = level.homingSparks[i];
    if (hs.dead) {
      level.homingSparks.splice(i, 1);
      continue;
    }
    if (Math.abs(hs.x - player.x) > SCREEN_W * 1.2) continue;
    hs.update(player, level, state.waterY);
    if (rectsOverlap(player, hs) && !player.dead) {
      player.takeHit(audio, particles);
      hs.dead = true;
    }
  }

  for (let i = level.shockOrbs.length - 1; i >= 0; i--) {
    const orb = level.shockOrbs[i];
    orb.update(level, state.waterY, particles);
    if (!orb.dead && rectsOverlap(player, orb) && !player.dead) {
      player.takeHit(audio, particles);
      orb.dead = true;
    }
    if (orb.dead) level.shockOrbs.splice(i, 1);
  }

  // Shockwaves visual update
  for (let i = state.shockwaves.length - 1; i >= 0; i--) {
    state.shockwaves[i].r += 7;
    if (state.shockwaves[i].r > 130) state.shockwaves.splice(i, 1);
  }

  // Boss trigger & update
  if (!boss.active && !boss.defeated && player.x >= BOSS_ARENA_X + 40) {
    boss.active = true;
    state.gameState = GAME_STATES.BOSS_INTRO;
    state.bossIntroTimer = 90;
    audio.setBossTheme(true);
  }

  if (boss.active && !boss.defeated) {
    boss.update(player, level.sparks, level.enemies, audio, particles);
    if (boss.defeated) {
      state.score += 5000;
      state.gameState = GAME_STATES.VICTORY;
      audio.sfxVictory();
    }
  }

  // Camera follow (locked in Boss Arena once active)
  if (boss.active) {
    state.cameraX += (BOSS_ARENA_X - state.cameraX) * 0.12;
    if (player.x < BOSS_ARENA_X) {
      player.x = BOSS_ARENA_X;
      player.vx = Math.max(0, player.vx);
    }
  } else {
    const targetCamX = Math.max(0, Math.min(LEVEL_WIDTH - SCREEN_W, player.x - SCREEN_W * 0.35));
    state.cameraX += (targetCamX - state.cameraX) * 0.14;
  }

  particles.update();
}

let lastTime = performance.now();
let accumulator = 0;

function loop(now) {
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  accumulator += dt;

  while (accumulator >= STEP_DT) {
    state.tick++;

    if (input.mutePressed()) {
      audio.toggleMute();
    }

    if (state.gameState === GAME_STATES.TITLE) {
      if (input.startPressed()) {
        resetGame();
      }
    } else if (state.gameState === GAME_STATES.PLAYING) {
      if (input.pausePressed()) {
        state.gameState = GAME_STATES.PAUSED;
      } else {
        updatePlaying();
      }
    } else if (state.gameState === GAME_STATES.PAUSED) {
      if (input.pausePressed()) {
        state.gameState = GAME_STATES.PLAYING;
      }
    } else if (state.gameState === GAME_STATES.BOSS_INTRO) {
      state.bossIntroTimer--;
      state.cameraX += (BOSS_ARENA_X - state.cameraX) * 0.15;
      if (state.bossIntroTimer <= 0) {
        state.gameState = GAME_STATES.PLAYING;
      }
    } else if (state.gameState === GAME_STATES.GAME_OVER || state.gameState === GAME_STATES.VICTORY) {
      state.particles.update();
      if (input.startPressed()) {
        resetGame();
      }
    }

    input.endFrame();
    accumulator -= STEP_DT;
  }

  renderer.render(state);
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
