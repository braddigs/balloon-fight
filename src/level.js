import { LEVEL_WIDTH, SCREEN_H, TILE_SIZE, POWERUP_TYPES, ZONES } from './constants.js';
import {
  EnemyBalloonist,
  LightningSpark,
  HomingSpark,
  MovingPlatform,
  CrumblingTile,
  PowerUp,
  Checkpoint,
} from './entities.js';

export const TILE_EMPTY = 0;
export const TILE_GRASS = 1;
export const TILE_STONE = 2;
export const TILE_CITADEL = 3;
export const TILE_SPIKE = 4;

export class Level {
  constructor() {
    this.width = LEVEL_WIDTH;
    this.cols = Math.floor(LEVEL_WIDTH / TILE_SIZE); // 450
    this.rows = Math.floor(SCREEN_H / TILE_SIZE);    // 15
    this.tiles = Array.from({ length: this.rows }, () => new Uint8Array(this.cols));

    this.enemies = [];
    this.sparks = [];
    this.homingSparks = [];
    this.shockOrbs = [];
    this.movingPlatforms = [];
    this.crumblingTiles = [];
    this.windZones = [];
    this.powerups = [];
    this.checkpoints = [];

    this.build();
  }

  setRect(c0, r0, w, h, tileType) {
    for (let r = r0; r < r0 + h; r++) {
      for (let c = c0; c < c0 + w; c++) {
        if (r >= 0 && r < this.rows && c >= 0 && c < this.cols) {
          this.tiles[r][c] = tileType;
        }
      }
    }
  }

  getTile(c, r) {
    if (c < 0 || c >= this.cols || r < 0 || r >= this.rows) return TILE_EMPTY;
    return this.tiles[r][c];
  }

  isSolidTile(c, r) {
    const t = this.getTile(c, r);
    return t === TILE_GRASS || t === TILE_STONE || t === TILE_CITADEL;
  }

  isSpikeTile(c, r) {
    return this.getTile(c, r) === TILE_SPIKE;
  }

  getZoneAt(x) {
    for (let i = ZONES.length - 1; i >= 0; i--) {
      if (x >= ZONES[i].startX) return { index: i, ...ZONES[i] };
    }
    return { index: 0, ...ZONES[0] };
  }

  build() {
    // =========================================================================
    // ZONE 1: TWILIGHT ARCHIPELAGO (Cols 0 - 112)
    // =========================================================================
    this.setRect(0, 12, 11, 3, TILE_GRASS);   // Starting island
    this.setRect(16, 10, 6, 1, TILE_GRASS);
    this.setRect(26, 8, 5, 1, TILE_GRASS);
    this.setRect(35, 12, 8, 3, TILE_GRASS);
    this.setRect(48, 9, 6, 1, TILE_GRASS);
    this.setRect(59, 6, 5, 1, TILE_GRASS);
    this.setRect(68, 11, 7, 4, TILE_GRASS);
    this.setRect(81, 8, 6, 1, TILE_GRASS);
    this.setRect(93, 10, 7, 1, TILE_GRASS);
    this.setRect(104, 12, 10, 3, TILE_GRASS); // Bridge into Zone 2

    // Zone 1 Enemies (Pink)
    this.enemies.push(
      new EnemyBalloonist(280, 90, 'pink'),
      new EnemyBalloonist(440, 70, 'pink'),
      new EnemyBalloonist(650, 95, 'pink'),
      new EnemyBalloonist(860, 60, 'pink'),
      new EnemyBalloonist(1080, 90, 'pink'),
      new EnemyBalloonist(1320, 75, 'pink'),
      new EnemyBalloonist(1520, 85, 'green')
    );

    // Zone 1 Powerups
    this.powerups.push(
      new PowerUp(440, 108, POWERUP_TYPES.EXTRA_BALLOON),
      new PowerUp(976, 72, POWERUP_TYPES.BUBBLE_SHIELD),
      new PowerUp(1520, 134, POWERUP_TYPES.THUNDER_POP)
    );

    // =========================================================================
    // ZONE 2: GALE CANYONS (Cols 112 - 225)
    // =========================================================================
    this.checkpoints.push(new Checkpoint(113 * TILE_SIZE, 12 * TILE_SIZE - 24, 1));

    this.setRect(112, 12, 8, 3, TILE_STONE);
    this.setRect(126, 8, 4, 7, TILE_STONE);
    this.setRect(127, 7, 2, 1, TILE_SPIKE);
    this.setRect(137, 10, 6, 1, TILE_STONE);
    this.setRect(149, 6, 4, 9, TILE_STONE);
    this.setRect(150, 5, 2, 1, TILE_SPIKE);
    this.setRect(160, 11, 7, 4, TILE_STONE);
    this.setRect(174, 8, 5, 1, TILE_STONE);
    this.setRect(186, 10, 5, 5, TILE_STONE);
    this.setRect(187, 9, 3, 1, TILE_SPIKE);
    this.setRect(198, 7, 6, 1, TILE_STONE);
    this.setRect(210, 11, 6, 1, TILE_STONE);
    this.setRect(221, 12, 10, 3, TILE_STONE); // Bridge into Zone 3

    // Wind zones (Updrafts & Headwinds)
    this.windZones.push(
      { x: 1920, y: 32, w: 96, h: 170, fx: 0, fy: -0.09, label: 'UP' },
      { x: 2480, y: 24, w: 120, h: 170, fx: -0.06, fy: 0, label: 'LEFT' },
      { x: 2940, y: 40, w: 100, h: 160, fx: 0.07, fy: -0.06, label: 'GUST' }
    );

    // Zone 2 Enemies (Green + Pink + Bomber)
    this.enemies.push(
      new EnemyBalloonist(2120, 80, 'green'),
      new EnemyBalloonist(2340, 70, 'pink'),
      new EnemyBalloonist(2620, 85, 'green'),
      new EnemyBalloonist(2780, 45, 'bomber'),
      new EnemyBalloonist(2860, 65, 'green'),
      new EnemyBalloonist(3120, 90, 'green'),
      new EnemyBalloonist(3360, 75, 'red')
    );

    // Zone 2 Moving Platforms & Crumbling Tiles
    this.movingPlatforms.push(
      new MovingPlatform(2040, 152, 2130, 152, 0.025),
      new MovingPlatform(2720, 160, 2720, 100, 0.03)
    );
    this.crumblingTiles.push(
      new CrumblingTile(132 * TILE_SIZE, 11 * TILE_SIZE),
      new CrumblingTile(133 * TILE_SIZE, 11 * TILE_SIZE),
      new CrumblingTile(168 * TILE_SIZE, 10 * TILE_SIZE),
      new CrumblingTile(169 * TILE_SIZE, 10 * TILE_SIZE)
    );

    this.powerups.push(
      new PowerUp(2230, 134, POWERUP_TYPES.EXTRA_BALLOON),
      new PowerUp(2820, 102, POWERUP_TYPES.BUBBLE_SHIELD),
      new PowerUp(3210, 84, POWERUP_TYPES.THUNDER_POP)
    );

    // =========================================================================
    // ZONE 3: THUNDER SPIRE (Cols 225 - 350)
    // =========================================================================
    this.checkpoints.push(new Checkpoint(226 * TILE_SIZE, 12 * TILE_SIZE - 24, 2));

    this.setRect(225, 12, 8, 3, TILE_STONE);
    this.setRect(240, 9, 5, 1, TILE_STONE);
    this.setRect(252, 6, 4, 1, TILE_STONE);
    this.setRect(263, 11, 6, 4, TILE_STONE);
    this.setRect(265, 10, 2, 1, TILE_SPIKE);
    this.setRect(277, 8, 5, 1, TILE_STONE);
    this.setRect(290, 5, 4, 1, TILE_STONE);
    this.setRect(302, 10, 6, 5, TILE_STONE);
    this.setRect(316, 7, 5, 1, TILE_STONE);
    this.setRect(328, 11, 6, 1, TILE_STONE);
    this.setRect(342, 12, 12, 3, TILE_CITADEL); // Bridge into Zone 4

    // Lightning Sparks in Zone 3
    this.sparks.push(
      new LightningSpark(3820, 90, 1.1, 0.8),
      new LightningSpark(4150, 70, -1.2, 1.0),
      new LightningSpark(4480, 110, 1.3, -0.9),
      new LightningSpark(4860, 80, -1.2, 1.1),
      new LightningSpark(5240, 95, 1.3, -1.0)
    );

    // Zone 3 Enemies (Red + Green + Bomber + Gold Ace)
    this.enemies.push(
      new EnemyBalloonist(3960, 80, 'green'),
      new EnemyBalloonist(4260, 65, 'red'),
      new EnemyBalloonist(4420, 48, 'bomber'),
      new EnemyBalloonist(4620, 85, 'red'),
      new EnemyBalloonist(4980, 70, 'ace'),
      new EnemyBalloonist(5280, 75, 'red')
    );

    // Zone 3 Homing Sparks, Moving Platforms & Crumbling Tiles
    this.homingSparks.push(
      new HomingSpark(4320, 90),
      new HomingSpark(5060, 75)
    );
    this.movingPlatforms.push(
      new MovingPlatform(4340, 144, 4440, 144, 0.028),
      new MovingPlatform(5020, 158, 5020, 96, 0.032)
    );
    this.crumblingTiles.push(
      new CrumblingTile(258 * TILE_SIZE, 9 * TILE_SIZE),
      new CrumblingTile(259 * TILE_SIZE, 9 * TILE_SIZE),
      new CrumblingTile(296 * TILE_SIZE, 8 * TILE_SIZE),
      new CrumblingTile(297 * TILE_SIZE, 8 * TILE_SIZE)
    );

    this.powerups.push(
      new PowerUp(4050, 72, POWERUP_TYPES.BUBBLE_SHIELD),
      new PowerUp(4660, 56, POWERUP_TYPES.EXTRA_BALLOON),
      new PowerUp(5090, 88, POWERUP_TYPES.THUNDER_POP)
    );

    // =========================================================================
    // ZONE 4: SKY CITADEL & BOSS ARENA (Cols 350 - 450)
    // =========================================================================
    this.setRect(350, 12, 6, 3, TILE_CITADEL);
    this.setRect(363, 9, 5, 1, TILE_CITADEL);
    this.setRect(375, 6, 5, 1, TILE_CITADEL);
    this.setRect(388, 10, 6, 5, TILE_CITADEL);
    this.setRect(390, 9, 2, 1, TILE_SPIKE);
    this.setRect(402, 8, 5, 1, TILE_CITADEL);
    this.setRect(415, 12, 10, 3, TILE_CITADEL); // Pre-boss platform

    this.checkpoints.push(new Checkpoint(418 * TILE_SIZE, 12 * TILE_SIZE - 24, 3));

    // Pre-boss enemies & sparks
    this.enemies.push(
      new EnemyBalloonist(5820, 75, 'red'),
      new EnemyBalloonist(6000, 46, 'bomber'),
      new EnemyBalloonist(6180, 65, 'ace'),
      new EnemyBalloonist(6480, 80, 'ace')
    );
    this.sparks.push(
      new LightningSpark(6040, 90, 1.4, 1.1),
      new LightningSpark(6380, 75, -1.4, 1.0)
    );
    this.homingSparks.push(new HomingSpark(6280, 88));
    this.movingPlatforms.push(new MovingPlatform(6500, 150, 6610, 150, 0.03));
    this.crumblingTiles.push(
      new CrumblingTile(382 * TILE_SIZE, 9 * TILE_SIZE),
      new CrumblingTile(383 * TILE_SIZE, 9 * TILE_SIZE),
      new CrumblingTile(409 * TILE_SIZE, 10 * TILE_SIZE),
      new CrumblingTile(410 * TILE_SIZE, 10 * TILE_SIZE)
    );
    this.powerups.push(
      new PowerUp(6240, 128, POWERUP_TYPES.EXTRA_BALLOON),
      new PowerUp(6720, 160, POWERUP_TYPES.BUBBLE_SHIELD)
    );

    // Boss Arena (Cols 424 - 449, X: 6784 - 7200)
    this.setRect(425, 11, 5, 1, TILE_CITADEL);  // Left arena perch
    this.setRect(434, 13, 4, 2, TILE_CITADEL);  // Center low island
    this.setRect(442, 11, 5, 1, TILE_CITADEL);  // Right arena perch
  }
}
