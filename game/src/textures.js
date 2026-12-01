// MOONBLOOM textures — every sprite baked once via Phaser Graphics
// generateTexture: tiles, 4 crops x 4 stages (ripe ones glow), the four
// places, Nara x3 facings, tools, moth, cat, moon shards, produce icons,
// particles. No image files.
import { GRID, CROPS, CROP_ORDER } from './config.js';

function g(scene) {
  return scene.add.graphics();
}

function bake(scene, key, w, h, draw) {
  const gfx = g(scene);
  draw(gfx);
  gfx.generateTexture(key, w, h);
  gfx.destroy();
}

export function bakeTextures(scene) {
  const T = GRID.tile;

  // --- ground tiles ---
  bake(scene, 'tile-grass', T, T, (x) => {
    x.fillStyle(0x2e4a3a, 1);
    x.fillRect(0, 0, T, T);
    x.fillStyle(0x38573f, 1);
    x.fillRect(4, 4, T - 8, T - 8);
    x.fillStyle(0x2a4436, 1);
    for (let i = 0; i < 8; i++) x.fillRect(6 + ((i * 17) % 48), 8 + ((i * 23) % 44), 3, 5);
  });
  bake(scene, 'tile-soil', T, T, (x) => {
    x.fillStyle(0x6b6f8e, 1);
    x.fillRect(0, 0, T, T);
    x.fillStyle(0x3a2a1e, 1);
    x.fillRect(3, 3, T - 6, T - 6);
    x.fillStyle(0x2c2016, 1);
    for (let i = 0; i < 4; i++) x.fillRect(8, 12 + i * 12, T - 16, 3);
    x.fillStyle(0x4a3826, 1);
    x.fillCircle(14, 16, 2);
    x.fillCircle(44, 34, 2);
    x.fillCircle(28, 48, 2);
  });
  bake(scene, 'tile-wet', T, T, (x) => {
    x.fillStyle(0x6b6f8e, 1);
    x.fillRect(0, 0, T, T);
    x.fillStyle(0x241812, 1);
    x.fillRect(3, 3, T - 6, T - 6);
    x.fillStyle(0x1a100a, 1);
    for (let i = 0; i < 4; i++) x.fillRect(8, 12 + i * 12, T - 16, 3);
    x.fillStyle(0x4a6a8a, 1);
    x.fillCircle(20, 22, 2);
    x.fillCircle(40, 44, 2);
  });

  // --- crops: 4 types x 4 stages; ripe stage gets a glow halo ---
  for (const type of CROP_ORDER) {
    const crop = CROPS[type];
    for (let stage = 0; stage < 4; stage++) {
      const key = `crop-${type}-${stage}`;
      bake(scene, key, 64, 64, (x) => {
        const cx = 32;
        const cy = 40;
        if (stage === 3) {
          // soft additive-style glow halo (drawn as concentric translucent circles)
          x.fillStyle(crop.color, 0.16);
          x.fillCircle(cx, cy - 8, 26);
          x.fillStyle(crop.color, 0.22);
          x.fillCircle(cx, cy - 8, 19);
        }
        if (stage === 0) {
          // seed: two tiny glowing dots in the soil
          x.fillStyle(crop.color, 1);
          x.fillCircle(cx - 6, cy + 6, 3);
          x.fillCircle(cx + 7, cy + 8, 3);
          x.fillStyle(0xffffff, 0.8);
          x.fillCircle(cx - 6, cy + 5, 1);
          x.fillCircle(cx + 7, cy + 7, 1);
        } else {
          // stem
          const h = stage === 1 ? 12 : stage === 2 ? 22 : 26;
          x.lineStyle(3, 0x3f7a4a, 1);
          x.lineBetween(cx, cy + 10, cx, cy + 10 - h);
          if (stage === 1) {
            x.fillStyle(0x5da864, 1);
            x.fillEllipse(cx - 6, cy + 2, 12, 6);
            x.fillEllipse(cx + 6, cy + 2, 12, 6);
          } else if (stage === 2) {
            x.fillStyle(0x5da864, 1);
            x.fillEllipse(cx - 9, cy - 2, 16, 8);
            x.fillEllipse(cx + 9, cy - 6, 16, 8);
            x.fillEllipse(cx, cy - 12, 12, 7);
          } else {
            // ripe bloom / fruit
            x.fillStyle(0x5da864, 1);
            x.fillEllipse(cx - 10, cy - 4, 16, 8);
            x.fillEllipse(cx + 10, cy - 4, 16, 8);
            if (type === 'moonpetal' || type === 'nebula_berry') {
              x.fillStyle(crop.color, 1);
              for (let i = 0; i < 5; i++) {
                const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
                x.fillCircle(cx + Math.cos(a) * 9, cy - 16 + Math.sin(a) * 9, 6);
              }
              x.fillStyle(0xffffff, 1);
              x.fillCircle(cx, cy - 16, 4);
            } else if (type === 'comet_carrot') {
              x.fillStyle(crop.color, 1);
              x.fillTriangle(cx, cy - 26, cx - 8, cy - 8, cx + 8, cy - 8);
              x.fillStyle(0xffffff, 0.85);
              x.fillCircle(cx - 2, cy - 18, 1.5);
              x.fillCircle(cx + 3, cy - 13, 1.5);
            } else {
              // star melon: round glowing fruit
              x.fillStyle(crop.color, 1);
              x.fillCircle(cx, cy - 14, 11);
              x.fillStyle(0xffffff, 0.9);
              x.fillCircle(cx - 3, cy - 18, 3);
              x.fillStyle(0x2e7a4a, 1);
              x.fillRect(cx - 1, cy - 28, 3, 5);
            }
            // sparkles
            x.fillStyle(0xffffff, 1);
            x.fillCircle(cx - 16, cy - 26, 1.5);
            x.fillCircle(cx + 15, cy - 22, 1.5);
            x.fillCircle(cx + 18, cy - 6, 1.2);
          }
        }
      });
    }
  }

  // --- places ---
  bake(scene, 'well', 110, 120, (x) => {
    x.fillStyle(0x3a3f5e, 1);
    x.fillEllipse(55, 104, 100, 22);
    x.fillStyle(0x555a7a, 1);
    x.fillRect(12, 46, 86, 56);
    x.fillStyle(0x6b6f8e, 1);
    x.fillRect(8, 40, 94, 10);
    x.fillStyle(0x0e1a3a, 1);
    x.fillEllipse(55, 52, 62, 14);
    x.fillStyle(0x7fd4ff, 0.85);
    x.fillEllipse(55, 52, 48, 9);
    x.fillStyle(0xffffff, 0.9);
    x.fillCircle(40, 50, 2);
    x.fillCircle(66, 54, 2);
    // little roof posts + bucket rope
    x.fillStyle(0x4a3826, 1);
    x.fillRect(16, 8, 6, 36);
    x.fillRect(88, 8, 6, 36);
    x.fillStyle(0x8a5a3a, 1);
    x.fillTriangle(8, 12, 102, 12, 55, -6 + 12);
    x.lineStyle(2, 0xd8c9a0, 1);
    x.lineBetween(55, 10, 55, 48);
  });
  bake(scene, 'stall', 150, 130, (x) => {
    // Mama Owl's Twilight Stall: striped awning + counter + owl
    x.fillStyle(0x5a3a6e, 1);
    x.fillRect(10, 8, 130, 34);
    for (let i = 0; i < 5; i++) {
      x.fillStyle(i % 2 ? 0xffd76a : 0x8a5a9e, 1);
      x.fillRect(10 + i * 26, 8, 26, 34);
    }
    x.fillStyle(0x4a3826, 1);
    x.fillRect(18, 42, 114, 8);
    x.fillStyle(0x6a4a2e, 1);
    x.fillRect(22, 50, 106, 56);
    x.fillStyle(0x8a6a42, 1);
    x.fillRect(22, 50, 106, 6);
    // jars on the counter
    x.fillStyle(0xc9a7ff, 1);
    x.fillCircle(40, 40, 6);
    x.fillStyle(0x7dffb0, 1);
    x.fillCircle(62, 40, 6);
    x.fillStyle(0xffb347, 1);
    x.fillCircle(84, 40, 6);
    // Mama Owl behind the counter
    x.fillStyle(0x8a6a4a, 1);
    x.fillEllipse(75, 34, 34, 30);
    x.fillStyle(0xa8845c, 1);
    x.fillEllipse(75, 26, 30, 22);
    x.fillStyle(0xffffff, 1);
    x.fillCircle(66, 22, 6);
    x.fillCircle(84, 22, 6);
    x.fillStyle(0x1a1a2e, 1);
    x.fillCircle(66, 22, 3);
    x.fillCircle(84, 22, 3);
    x.fillStyle(0xffb347, 1);
    x.fillTriangle(72, 28, 78, 28, 75, 34);
  });
  bake(scene, 'shrine', 110, 140, (x) => {
    x.fillStyle(0x3a3f5e, 1);
    x.fillRect(30, 100, 50, 30);
    x.fillStyle(0x555a7a, 1);
    x.fillRect(22, 92, 66, 10);
    x.fillStyle(0x6b6f8e, 1);
    x.fillRect(38, 40, 34, 54);
    x.fillStyle(0x8a94c8, 1);
    x.fillRect(42, 46, 26, 42);
    // crescent moon on top
    x.fillStyle(0xffd76a, 1);
    x.fillCircle(55, 24, 14);
    x.fillStyle(0x1b2340, 1);
    x.fillCircle(60, 21, 12);
    // glow ring
    x.lineStyle(2, 0xffd76a, 0.5);
    x.strokeCircle(55, 24, 20);
  });
  bake(scene, 'cottage', 150, 110, (x) => {
    x.fillStyle(0x4a3a5e, 1);
    x.fillRect(25, 46, 100, 56);
    x.fillStyle(0x6a4a7e, 1);
    x.fillTriangle(15, 50, 135, 50, 75, 10);
    x.fillStyle(0xffd76a, 0.9);
    x.fillRect(62, 66, 26, 30);
    x.fillStyle(0x2a1a3e, 1);
    x.fillRect(66, 70, 18, 26);
    x.fillStyle(0x7fd4ff, 0.85);
    x.fillRect(34, 60, 18, 18);
    x.fillRect(98, 60, 18, 18);
    // fireflies around the cottage
    x.fillStyle(0xd8ff9a, 1);
    x.fillCircle(12, 30, 2);
    x.fillCircle(140, 24, 2);
    x.fillCircle(128, 90, 2);
  });

  // --- Nara: hooded night gardener, 3 facings ---
  const nara = (facing) => (x) => {
    // indigo cloak
    x.fillStyle(0x2a2a5e, 1);
    x.fillTriangle(32, 62, 14, 34, 50, 34);
    x.fillStyle(0x34346e, 1);
    x.fillRect(20, 30, 24, 32);
    // hood + face
    x.fillStyle(0x2a2a5e, 1);
    x.fillCircle(32, 22, 13);
    x.fillStyle(0xf4c9a0, 1);
    x.fillCircle(32, 24, 8);
    if (facing === 'down') {
      x.fillStyle(0x1a1a2e, 1);
      x.fillCircle(29, 24, 1.6);
      x.fillCircle(35, 24, 1.6);
    } else if (facing === 'up') {
      x.fillStyle(0x2a2a5e, 1);
      x.fillCircle(32, 24, 8);
      x.fillStyle(0x1a1a2e, 1);
      x.fillCircle(32, 20, 2);
    } else {
      // side profile: hood peak + one eye
      x.fillStyle(0x2a2a5e, 1);
      x.fillTriangle(32, 10, 44, 22, 32, 26);
      x.fillStyle(0x1a1a2e, 1);
      x.fillCircle(36, 24, 1.6);
    }
    // lantern in the off-hand (glowing)
    x.fillStyle(0xffd76a, 0.35);
    x.fillCircle(50, 44, 10);
    x.fillStyle(0x8a6a2a, 1);
    x.fillRect(47, 36, 6, 14);
    x.fillStyle(0xffe9a0, 1);
    x.fillRect(48, 38, 4, 10);
    // boots
    x.fillStyle(0x1a1a2e, 1);
    x.fillRect(22, 60, 8, 4);
    x.fillRect(34, 60, 8, 4);
  };
  bake(scene, 'nara-down', 64, 64, nara('down'));
  bake(scene, 'nara-up', 64, 64, nara('up'));
  bake(scene, 'nara-side', 64, 64, nara('side'));

  // --- tools (hotbar icons) ---
  bake(scene, 'icon-hoe', 40, 40, (x) => {
    x.lineStyle(4, 0x8a6a42, 1);
    x.lineBetween(12, 30, 28, 12);
    x.fillStyle(0xb8bcc8, 1);
    x.fillTriangle(26, 8, 36, 12, 30, 20);
  });
  bake(scene, 'icon-can', 40, 40, (x) => {
    x.fillStyle(0x7fd4ff, 1);
    x.fillRect(12, 14, 16, 18);
    x.fillStyle(0x5aa8d8, 1);
    x.fillTriangle(28, 16, 38, 10, 38, 22);
    x.lineStyle(3, 0x7fd4ff, 1);
    x.lineBetween(14, 14, 10, 8);
  });
  bake(scene, 'icon-scythe', 40, 40, (x) => {
    x.lineStyle(4, 0x8a6a42, 1);
    x.lineBetween(12, 32, 26, 12);
    x.lineStyle(3, 0xd8e0ff, 1);
    x.beginPath();
    x.arc(28, 14, 10, Math.PI * 0.9, Math.PI * 1.9, false);
    x.strokePath();
  });
  bake(scene, 'icon-dust', 40, 40, (x) => {
    x.fillStyle(0xffe9a0, 1);
    x.fillCircle(20, 18, 8);
    x.fillStyle(0xffffff, 1);
    x.fillCircle(14, 12, 2);
    x.fillCircle(27, 24, 2);
    x.fillCircle(30, 10, 1.5);
  });

  // --- moth, cat, shard, produce ---
  bake(scene, 'moth', 48, 48, (x) => {
    x.fillStyle(0x3a2a4e, 1);
    x.fillEllipse(24, 26, 10, 16);
    x.fillStyle(0x6a5a8e, 0.9);
    x.fillEllipse(12, 18, 14, 10);
    x.fillEllipse(36, 18, 14, 10);
    x.fillStyle(0xff7ad9, 1);
    x.fillCircle(12, 16, 2);
    x.fillCircle(36, 16, 2);
    x.fillStyle(0xffffff, 1);
    x.fillCircle(22, 22, 1.5);
    x.fillCircle(26, 22, 1.5);
  });
  bake(scene, 'cat', 56, 44, (x) => {
    // Luna, white cat
    x.fillStyle(0xf4f1ff, 1);
    x.fillEllipse(28, 30, 34, 16);
    x.fillCircle(42, 18, 10);
    x.fillTriangle(36, 10, 40, 2, 44, 10);
    x.fillTriangle(44, 10, 48, 2, 50, 10);
    x.fillStyle(0x1a1a2e, 1);
    x.fillCircle(45, 17, 1.5);
    x.fillStyle(0xff9ab0, 1);
    x.fillTriangle(47, 20, 49, 20, 48, 22);
    // tail
    x.lineStyle(5, 0xf4f1ff, 1);
    x.beginPath();
    x.arc(12, 26, 8, Math.PI * 0.5, Math.PI * 1.6, false);
    x.strokePath();
  });
  bake(scene, 'shard', 28, 28, (x) => {
    x.fillStyle(0x9fe8ff, 1);
    x.fillTriangle(14, 2, 24, 16, 14, 26);
    x.fillTriangle(14, 2, 4, 16, 14, 26);
    x.fillStyle(0xffffff, 0.9);
    x.fillCircle(13, 12, 2);
  });
  bake(scene, 'orb', 20, 20, (x) => {
    x.fillStyle(0xffe9a0, 0.4);
    x.fillCircle(10, 10, 9);
    x.fillStyle(0xffe9a0, 1);
    x.fillCircle(10, 10, 5);
    x.fillStyle(0xffffff, 1);
    x.fillCircle(8, 8, 2);
  });
  bake(scene, 'particle-star', 16, 16, (x) => {
    x.fillStyle(0xffffff, 1);
    x.fillTriangle(8, 0, 10, 6, 16, 8);
    x.fillTriangle(8, 0, 6, 6, 0, 8);
    x.fillTriangle(8, 16, 10, 10, 16, 8);
    x.fillTriangle(8, 16, 6, 10, 0, 8);
  });
  bake(scene, 'particle-dot', 12, 12, (x) => {
    x.fillStyle(0xd8ff9a, 1);
    x.fillCircle(6, 6, 5);
    x.fillStyle(0xffffff, 1);
    x.fillCircle(6, 6, 2);
  });
  bake(scene, 'moon-big', 220, 220, (x) => {
    x.fillStyle(0xffe9a0, 0.25);
    x.fillCircle(110, 110, 108);
    x.fillStyle(0xfff6d8, 1);
    x.fillCircle(110, 110, 92);
    x.fillStyle(0xe8d8a8, 1);
    x.fillCircle(80, 84, 14);
    x.fillCircle(136, 128, 18);
    x.fillCircle(120, 70, 9);
    x.fillCircle(92, 140, 7);
  });
}
