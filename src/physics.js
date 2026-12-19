import { TILE_SIZE, PHYSICS } from './constants.js';

export function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

// Resolve AABB collision against solid tiles, crumbling tiles, and moving platforms
export function moveAndCollideTiles(entity, level, movingPlatforms = [], crumblingTiles = []) {
  entity.onGround = false;

  // Horizontal
  entity.x += entity.vx;
  if (entity.x < 0) {
    entity.x = 0;
    entity.vx = 0;
  }
  if (entity.x + entity.w > level.width) {
    entity.x = level.width - entity.w;
    entity.vx = 0;
  }

  let leftCol = Math.floor(entity.x / TILE_SIZE);
  let rightCol = Math.floor((entity.x + entity.w - 0.01) / TILE_SIZE);
  let topRow = Math.floor(entity.y / TILE_SIZE);
  let bottomRow = Math.floor((entity.y + entity.h - 0.01) / TILE_SIZE);

  for (let r = topRow; r <= bottomRow; r++) {
    for (let c = leftCol; c <= rightCol; c++) {
      if (level.isSolidTile(c, r)) {
        if (entity.vx > 0) {
          entity.x = c * TILE_SIZE - entity.w;
          entity.vx = -entity.vx * 0.4;
        } else if (entity.vx < 0) {
          entity.x = (c + 1) * TILE_SIZE;
          entity.vx = -entity.vx * 0.4;
        }
      }
    }
  }

  // Horizontal collision with active crumbling tiles
  for (const ct of crumblingTiles) {
    if (ct.state === 'broken') continue;
    if (rectsOverlap(entity, ct)) {
      if (entity.vx > 0) {
        entity.x = ct.x - entity.w;
        entity.vx = -entity.vx * 0.4;
      } else if (entity.vx < 0) {
        entity.x = ct.x + ct.w;
        entity.vx = -entity.vx * 0.4;
      }
    }
  }

  // Vertical
  const prevBottom = entity.y + entity.h;
  entity.y += entity.vy;
  if (entity.y < 8) {
    entity.y = 8;
    if (entity.vy < 0) entity.vy = 0.2;
  }

  leftCol = Math.floor(entity.x / TILE_SIZE);
  rightCol = Math.floor((entity.x + entity.w - 0.01) / TILE_SIZE);
  topRow = Math.floor(entity.y / TILE_SIZE);
  bottomRow = Math.floor((entity.y + entity.h - 0.01) / TILE_SIZE);

  for (let r = topRow; r <= bottomRow; r++) {
    for (let c = leftCol; c <= rightCol; c++) {
      if (level.isSolidTile(c, r)) {
        if (entity.vy > 0) {
          entity.y = r * TILE_SIZE - entity.h;
          entity.vy = 0;
          entity.onGround = true;
        } else if (entity.vy < 0) {
          entity.y = (r + 1) * TILE_SIZE;
          entity.vy = 0.3;
        }
      }
    }
  }

  // Vertical collision with active crumbling tiles
  for (const ct of crumblingTiles) {
    if (ct.state === 'broken') continue;
    if (rectsOverlap(entity, ct)) {
      if (entity.vy >= 0 && prevBottom <= ct.y + 6) {
        entity.y = ct.y - entity.h;
        entity.vy = 0;
        entity.onGround = true;
        if (entity.isPlayer) {
          ct.trigger();
        }
      } else if (entity.vy < 0) {
        entity.y = ct.y + ct.h;
        entity.vy = 0.3;
      }
    }
  }

  // One-way top landing + carry on moving platforms
  for (const mp of movingPlatforms) {
    if (
      entity.vy >= 0 &&
      entity.x + entity.w > mp.x + 1 &&
      entity.x < mp.x + mp.w - 1 &&
      prevBottom <= mp.y + 6 &&
      entity.y + entity.h >= mp.y
    ) {
      entity.y = mp.y - entity.h;
      entity.vy = 0;
      entity.onGround = true;
      entity.x += mp.dx;
    }
  }
}

// Check if entity overlaps any spike tile
export function hitsSpikeTile(entity, level) {
  const leftCol = Math.floor((entity.x + 2) / TILE_SIZE);
  const rightCol = Math.floor((entity.x + entity.w - 2) / TILE_SIZE);
  const topRow = Math.floor((entity.y + 4) / TILE_SIZE);
  const bottomRow = Math.floor((entity.y + entity.h - 1) / TILE_SIZE);

  for (let r = topRow; r <= bottomRow; r++) {
    for (let c = leftCol; c <= rightCol; c++) {
      if (level.isSpikeTile(c, r)) {
        return true;
      }
    }
  }
  return false;
}

// Elastic bounce between two entities
export function bounceEntities(a, b) {
  const acx = a.x + a.w / 2;
  const acy = a.y + a.h / 2;
  const bcx = b.x + b.w / 2;
  const bcy = b.y + b.h / 2;
  let dx = acx - bcx;
  let dy = acy - bcy;
  const dist = Math.hypot(dx, dy) || 1;
  dx /= dist;
  dy /= dist;

  a.vx = dx * 1.8 * PHYSICS.BOUNCE_RESTITUTION;
  a.vy = dy * 1.6 * PHYSICS.BOUNCE_RESTITUTION;
  b.vx = -dx * 1.8 * PHYSICS.BOUNCE_RESTITUTION;
  b.vy = -dy * 1.6 * PHYSICS.BOUNCE_RESTITUTION;
}
