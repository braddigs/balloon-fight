import { PALETTE, POWERUP_TYPES } from './constants.js';

// Helper to create an offscreen pixel canvas
function makeCanvas(w, h, drawFn) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  drawFn(ctx, w, h);
  return c;
}

// Draw a pixel-art string grid onto a canvas
function drawGrid(ctx, grid, palette, offsetX = 0, offsetY = 0) {
  for (let y = 0; y < grid.length; y++) {
    const row = grid[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(offsetX + x, offsetY + y, 1, 1);
    }
  }
}

// Draw a 10x11 classic NES-style balloon
function drawBalloon(ctx, cx, cy, mainColor, highlightColor = PALETTE.BALLOON_HIGHLIGHT) {
  const grid = [
    '...BBBB...',
    '..BHHHBB..',
    '.BHHBBBB..',
    '.BHBBBBBB.',
    '.BBBBBBBB.',
    '.BBBBBBBB.',
    '..BBBBBB..',
    '...BBBB...',
    '....KK....',
    '....S.....',
    '....S.....',
  ];
  drawGrid(
    ctx,
    grid,
    {
      B: mainColor,
      H: highlightColor,
      K: PALETTE.CREAM,
      S: PALETTE.WHITE,
    },
    cx - 5,
    cy - 10
  );
}

// Draw a small 14x14 balloonist body
function drawCharacterBody(ctx, x, y, suitColor, helmColor, flapFrame, facingRight) {
  const armUp = flapFrame === 1;
  const grid = armUp
    ? [
        '....HHHH....',
        '...HHHHHH...',
        '...SSSSSS...',
        '..SSSSSSSS..',
        'A..BBBBBB..A',
        'AA.BBBBBB.AA',
        '...BBBBBB...',
        '...BBBBBB...',
        '....BBBB....',
        '...BB..BB...',
        '..KK....KK..',
      ]
    : [
        '....HHHH....',
        '...HHHHHH...',
        '...SSSSSS...',
        '..SSSSSSSS..',
        '...BBBBBB...',
        '..ABBBBBBA..',
        '.AA.BBBB.AA.',
        '....BBBB....',
        '....BBBB....',
        '...BB..BB...',
        '..KK....KK..',
      ];

  drawGrid(
    ctx,
    grid,
    {
      H: helmColor,
      S: PALETTE.PLAYER_SKIN,
      B: suitColor,
      A: PALETTE.CREAM,
      K: PALETTE.WHITE,
    },
    x,
    y
  );

  // Eyes to show facing direction
  ctx.fillStyle = PALETTE.BLACK;
  const eyeX = facingRight ? x + 7 : x + 3;
  ctx.fillRect(eyeX, y + 3, 1, 1);
  ctx.fillRect(eyeX + (facingRight ? 1 : -1), y + 3, 1, 1);
}

export class SpriteBank {
  constructor() {
    this.cache = new Map();
    this.buildTiles();
    this.buildMisc();
  }

  getPlayerSprite(balloons, flapFrame, facingRight) {
    const key = `p_${balloons}_${flapFrame}_${facingRight ? 1 : 0}`;
    if (this.cache.has(key)) return this.cache.get(key);

    // 24x28 sprite: balloons on top, character below
    const c = makeCanvas(24, 28, (ctx) => {
      if (balloons >= 2) {
        drawBalloon(ctx, 7, 11, PALETTE.BALLOON_RED);
        drawBalloon(ctx, 17, 11, PALETTE.BALLOON_RED);
      } else if (balloons === 1) {
        drawBalloon(ctx, 12, 11, PALETTE.BALLOON_RED);
      }
      drawCharacterBody(ctx, 6, 14, PALETTE.PLAYER_SUIT, PALETTE.BALLOON_RED, flapFrame, facingRight);
    });
    this.cache.set(key, c);
    return c;
  }

  getEnemySprite(tier, balloons, parachute, flapFrame, facingRight) {
    const key = `e_${tier}_${balloons}_${parachute ? 1 : 0}_${flapFrame}_${facingRight ? 1 : 0}`;
    if (this.cache.has(key)) return this.cache.get(key);

    const balloonColor =
      tier === 'ace'
        ? PALETTE.GOLD
        : tier === 'bomber'
        ? '#940084'
        : tier === 'red'
        ? PALETTE.ENEMY_RED
        : tier === 'green'
        ? PALETTE.ENEMY_GREEN
        : PALETTE.ENEMY_PINK;
    const suitColor =
      tier === 'ace'
        ? '#b87800'
        : tier === 'bomber'
        ? '#580068'
        : tier === 'red'
        ? '#881400'
        : tier === 'green'
        ? '#006800'
        : '#940084';

    const c = makeCanvas(24, 28, (ctx) => {
      if (balloons >= 2) {
        drawBalloon(ctx, 7, 11, balloonColor, PALETTE.WHITE);
        drawBalloon(ctx, 17, 11, balloonColor, PALETTE.WHITE);
      } else if (balloons === 1) {
        drawBalloon(ctx, 12, 11, balloonColor, PALETTE.WHITE);
      } else if (parachute) {
        // Parachute canopy
        const chute = [
          '...PPPPPP...',
          '..PWWWWWWP..',
          '.PWWPWWPWWP.',
          '.PPPPPPPPPP.',
          '..S..SS..S..',
          '...S.SS.S...',
          '....SSSS....',
        ];
        drawGrid(
          ctx,
          chute,
          { P: balloonColor, W: PALETTE.WHITE, S: PALETTE.CREAM },
          6,
          3
        );
      }
      drawCharacterBody(ctx, 6, 14, suitColor, balloonColor, flapFrame, facingRight);
    });
    this.cache.set(key, c);
    return c;
  }

  getBossSprite(armoredBalloons, hitFlash) {
    const key = `boss_${armoredBalloons}_${hitFlash ? 1 : 0}`;
    if (this.cache.has(key)) return this.cache.get(key);

    const c = makeCanvas(48, 48, (ctx) => {
      const bColor = hitFlash ? PALETTE.WHITE : PALETTE.CITADEL;
      const bHi = hitFlash ? PALETTE.WHITE : PALETTE.SPARK_YELLOW;
      // Up to 3 armored balloons across the top
      const positions = [12, 24, 36];
      for (let i = 0; i < armoredBalloons; i++) {
        drawBalloon(ctx, positions[i], 12, bColor, bHi);
        // Armor band
        ctx.fillStyle = PALETTE.GOLD;
        ctx.fillRect(positions[i] - 4, 6, 8, 2);
      }

      // Armored gondola / Storm Baron body
      const hullColor = hitFlash ? PALETTE.WHITE : '#381898';
      const trimColor = hitFlash ? PALETTE.WHITE : PALETTE.GOLD;
      ctx.fillStyle = trimColor;
      ctx.fillRect(10, 18, 28, 4);
      ctx.fillStyle = hullColor;
      ctx.fillRect(8, 22, 32, 18);
      ctx.fillStyle = PALETTE.BLACK;
      ctx.fillRect(12, 25, 24, 8);
      // Glowing eyes
      ctx.fillStyle = PALETTE.SPARK_YELLOW;
      ctx.fillRect(16, 27, 4, 4);
      ctx.fillRect(28, 27, 4, 4);
      // Spiked undercarriage
      ctx.fillStyle = PALETTE.STONE_LIGHT;
      for (let sx = 10; sx <= 34; sx += 6) {
        ctx.fillRect(sx, 40, 4, 4);
      }
    });
    this.cache.set(key, c);
    return c;
  }

  buildTiles() {
    // Grass island tile (16x16)
    this.tileGrass = makeCanvas(16, 16, (ctx) => {
      ctx.fillStyle = PALETTE.DIRT;
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = PALETTE.DIRT_DARK;
      ctx.fillRect(2, 6, 4, 3);
      ctx.fillRect(10, 10, 4, 3);
      ctx.fillStyle = PALETTE.GRASS;
      ctx.fillRect(0, 0, 16, 4);
      ctx.fillStyle = PALETTE.GRASS_DARK;
      ctx.fillRect(0, 4, 16, 2);
      ctx.fillRect(3, 5, 2, 2);
      ctx.fillRect(11, 5, 2, 2);
    });

    // Stone / Canyon tile (16x16)
    this.tileStone = makeCanvas(16, 16, (ctx) => {
      ctx.fillStyle = PALETTE.STONE;
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = PALETTE.STONE_LIGHT;
      ctx.fillRect(0, 0, 16, 2);
      ctx.fillRect(0, 0, 2, 16);
      ctx.fillStyle = PALETTE.STONE_DARK;
      ctx.fillRect(0, 14, 16, 2);
      ctx.fillRect(14, 0, 2, 16);
      ctx.fillRect(0, 7, 16, 2);
      ctx.fillRect(7, 0, 2, 8);
    });

    // Citadel tile (16x16)
    this.tileCitadel = makeCanvas(16, 16, (ctx) => {
      ctx.fillStyle = PALETTE.CITADEL_DARK;
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = PALETTE.CITADEL;
      ctx.fillRect(1, 1, 14, 6);
      ctx.fillRect(1, 9, 6, 6);
      ctx.fillRect(9, 9, 6, 6);
    });

    // Upward Spike tile (16x16)
    this.tileSpike = makeCanvas(16, 16, (ctx) => {
      ctx.fillStyle = PALETTE.STONE_LIGHT;
      for (let i = 0; i < 2; i++) {
        const ox = i * 8;
        ctx.fillRect(ox + 3, 4, 2, 12);
        ctx.fillRect(ox + 2, 8, 4, 8);
        ctx.fillRect(ox + 1, 12, 6, 4);
      }
      ctx.fillStyle = PALETTE.BALLOON_RED;
      ctx.fillRect(3, 4, 2, 2);
      ctx.fillRect(11, 4, 2, 2);
    });

    // Crumbling Tile (16x16 cracked stone)
    this.tileCrumble = makeCanvas(16, 16, (ctx) => {
      ctx.fillStyle = '#9c7858';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = PALETTE.CREAM;
      ctx.fillRect(0, 0, 16, 2);
      ctx.fillStyle = '#4a321c';
      ctx.fillRect(0, 14, 16, 2);
      // Cracks
      ctx.fillRect(4, 2, 2, 5);
      ctx.fillRect(6, 6, 3, 2);
      ctx.fillRect(8, 8, 2, 6);
      ctx.fillRect(11, 3, 2, 4);
    });

    // Moving Platform (32x10 girder)
    this.movingPlatform = makeCanvas(32, 10, (ctx) => {
      ctx.fillStyle = PALETTE.GOLD;
      ctx.fillRect(0, 0, 32, 3);
      ctx.fillStyle = PALETTE.STONE_DARK;
      ctx.fillRect(1, 3, 30, 5);
      ctx.fillStyle = PALETTE.STONE_LIGHT;
      for (let x = 3; x < 29; x += 6) {
        ctx.fillRect(x, 4, 3, 3);
      }
      ctx.fillStyle = PALETTE.SHIELD_CYAN;
      ctx.fillRect(2, 8, 28, 2);
    });
  }

  buildMisc() {
    // Lightning spark (2 frames, 12x12)
    this.sparkFrames = [0, 1].map((f) =>
      makeCanvas(12, 12, (ctx) => {
        ctx.fillStyle = f === 0 ? PALETTE.SPARK_YELLOW : PALETTE.SPARK_ORANGE;
        ctx.fillRect(4, 1, 4, 10);
        ctx.fillRect(1, 4, 10, 4);
        if (f === 1) {
          ctx.fillRect(2, 2, 8, 8);
        }
        ctx.fillStyle = PALETTE.WHITE;
        ctx.fillRect(4, 4, 4, 4);
      })
    );

    // Homing spark (2 frames, 12x12 magenta/yellow)
    this.homingSparkFrames = [0, 1].map((f) =>
      makeCanvas(12, 12, (ctx) => {
        ctx.fillStyle = f === 0 ? '#f85898' : PALETTE.SPARK_YELLOW;
        ctx.fillRect(3, 1, 6, 10);
        ctx.fillRect(1, 3, 10, 6);
        ctx.fillStyle = PALETTE.WHITE;
        ctx.fillRect(4, 4, 4, 4);
      })
    );

    // Shock Orb (8x8)
    this.shockOrb = makeCanvas(8, 8, (ctx) => {
      ctx.fillStyle = '#940084';
      ctx.fillRect(1, 1, 6, 6);
      ctx.fillStyle = PALETTE.SPARK_YELLOW;
      ctx.fillRect(2, 2, 4, 4);
      ctx.fillStyle = PALETTE.WHITE;
      ctx.fillRect(3, 2, 2, 2);
    });

    // Giant Fish (28x20)
    this.fishSprite = makeCanvas(28, 20, (ctx) => {
      ctx.fillStyle = '#008888';
      ctx.fillRect(4, 4, 18, 12);
      ctx.fillRect(2, 6, 22, 8);
      // Tail
      ctx.fillRect(22, 2, 4, 6);
      ctx.fillRect(22, 12, 4, 6);
      // Open jaw & teeth
      ctx.fillStyle = PALETTE.BALLOON_RED;
      ctx.fillRect(2, 8, 8, 5);
      ctx.fillStyle = PALETTE.WHITE;
      ctx.fillRect(3, 8, 2, 2);
      ctx.fillRect(6, 8, 2, 2);
      ctx.fillRect(3, 12, 2, 2);
      // Eye
      ctx.fillStyle = PALETTE.SPARK_YELLOW;
      ctx.fillRect(8, 5, 3, 3);
      ctx.fillStyle = PALETTE.BLACK;
      ctx.fillRect(8, 6, 1, 1);
    });

    // Powerups (14x14)
    this.powerups = {
      [POWERUP_TYPES.EXTRA_BALLOON]: makeCanvas(14, 14, (ctx) => {
        ctx.fillStyle = PALETTE.WHITE;
        ctx.fillRect(1, 1, 12, 12);
        ctx.fillStyle = PALETTE.BLACK;
        ctx.fillRect(2, 2, 10, 10);
        drawBalloon(ctx, 7, 11, PALETTE.BALLOON_RED);
      }),
      [POWERUP_TYPES.BUBBLE_SHIELD]: makeCanvas(14, 14, (ctx) => {
        ctx.fillStyle = PALETTE.SHIELD_CYAN;
        ctx.fillRect(3, 1, 8, 12);
        ctx.fillRect(1, 3, 12, 8);
        ctx.fillStyle = PALETTE.SKY_NIGHT;
        ctx.fillRect(3, 3, 8, 8);
        ctx.fillStyle = PALETTE.WHITE;
        ctx.fillRect(4, 4, 2, 2);
      }),
      [POWERUP_TYPES.THUNDER_POP]: makeCanvas(14, 14, (ctx) => {
        ctx.fillStyle = PALETTE.GOLD;
        ctx.fillRect(1, 1, 12, 12);
        ctx.fillStyle = PALETTE.BLACK;
        ctx.fillRect(2, 2, 10, 10);
        ctx.fillStyle = PALETTE.SPARK_YELLOW;
        ctx.fillRect(6, 3, 4, 3);
        ctx.fillRect(4, 6, 6, 2);
        ctx.fillRect(5, 8, 3, 3);
      }),
    };

    // Checkpoint flag (16x24)
    this.checkpointOff = makeCanvas(16, 24, (ctx) => {
      ctx.fillStyle = PALETTE.STONE_LIGHT;
      ctx.fillRect(3, 2, 2, 22);
      ctx.fillStyle = PALETTE.STONE;
      ctx.fillRect(5, 3, 9, 6);
    });
    this.checkpointOn = makeCanvas(16, 24, (ctx) => {
      ctx.fillStyle = PALETTE.WHITE;
      ctx.fillRect(3, 2, 2, 22);
      ctx.fillStyle = PALETTE.GOLD;
      ctx.fillRect(5, 3, 9, 6);
      ctx.fillStyle = PALETTE.BALLOON_RED;
      ctx.fillRect(7, 4, 4, 4);
    });
  }
}
