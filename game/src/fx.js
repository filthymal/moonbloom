// MOONBLOOM fx — game feel: trauma camera shake (trauma^2), hit-stop via a
// real-time deadline the scene checks, a floating-text pool, event->feedback
// bundles by tier, and ambient firefly particles.
// NOTE: Phaser Camera has setScroll; there is NO setOffset — do not use it.
export function createFx(scene) {
  let trauma = 0;
  let hitStopUntil = 0;
  const floaters = [];
  const FLOATER_COUNT = 14;

  for (let i = 0; i < FLOATER_COUNT; i++) {
    const t = scene.add.text(-100, -100, '', {
      fontFamily: 'Georgia, serif', fontSize: '20px', color: '#ffe9a0',
      stroke: '#1a1a2e', strokeThickness: 4,
    }).setOrigin(0.5).setDepth(90).setVisible(false);
    floaters.push({ text: t, until: 0 });
  }

  function floatText(x, y, str, color = '#ffe9a0', size = 20) {
    const now = performance.now();
    let slot = floaters.find((f) => now > f.until);
    if (!slot) slot = floaters[0];
    slot.text.setText(str).setColor(color).setFontSize(size);
    slot.text.setPosition(x, y).setVisible(true).setAlpha(1);
    slot.until = now + 1100;
    scene.tweens.add({
      targets: slot.text, y: y - 46, alpha: 0, duration: 1100,
      ease: 'Cubic.easeOut',
      onComplete: () => slot.text.setVisible(false),
    });
  }

  function addTrauma(amount) {
    trauma = Math.min(1, trauma + amount);
  }

  function hitStop(seconds) {
    hitStopUntil = Math.max(hitStopUntil, performance.now() + seconds * 1000);
  }

  function inHitStop() {
    return performance.now() < hitStopUntil;
  }

  // Feedback bundles by tier, driven by rules events.
  function feedback(ev) {
    const tier = ev.tier || 'small';
    if (tier === 'small') {
      addTrauma(0.12);
      if (ev.text) floatText(ev.x ?? 640, ev.y ?? 360, ev.text, '#d8e0ff', 17);
    } else if (tier === 'medium') {
      addTrauma(0.35);
      hitStop(0.05);
      if (ev.text) floatText(ev.x ?? 640, ev.y ?? 360, ev.text, '#ffe9a0', 21);
    } else {
      addTrauma(0.8);
      hitStop(0.09);
      if (ev.text) floatText(ev.x ?? 640, ev.y ?? 360, ev.text, '#ffd76a', 26);
      scene.cameras.main.flash(120, 255, 233, 160);
    }
    // SFX routing is done by the scene (it owns the audio handle).
  }

  function update(dt) {
    if (trauma > 0) {
      trauma = Math.max(0, trauma - dt * 1.6);
      const s = trauma * trauma;
      const cam = scene.cameras.main;
      cam.setScroll((Math.random() - 0.5) * 14 * s, (Math.random() - 0.5) * 14 * s);
      if (trauma === 0) cam.setScroll(0, 0);
    }
  }

  function fireflies(count = 26) {
    // Ambient drifting fireflies across the garden, looping forever.
    for (let i = 0; i < count; i++) {
      const f = scene.add.image(
        60 + Math.random() * 1160, 120 + Math.random() * 540, 'particle-dot',
      ).setDepth(5).setAlpha(0.25 + Math.random() * 0.5).setScale(0.6 + Math.random() * 0.7);
      scene.tweens.add({
        targets: f,
        x: f.x + (Math.random() - 0.5) * 160,
        y: f.y + (Math.random() - 0.5) * 90,
        alpha: 0.1,
        duration: 2600 + Math.random() * 2600,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
      });
    }
  }

  function burst(x, y, key = 'particle-star', n = 10, color = 0xffe9a0) {
    for (let i = 0; i < n; i++) {
      const p = scene.add.image(x, y, key).setDepth(60).setTint(color).setScale(0.7);
      const a = (i / n) * Math.PI * 2;
      const d = 26 + Math.random() * 34;
      scene.tweens.add({
        targets: p, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d - 18,
        alpha: 0, scale: 0.2, duration: 550 + Math.random() * 250,
        ease: 'Cubic.easeOut', onComplete: () => p.destroy(),
      });
    }
  }

  return { floatText, addTrauma, hitStop, inHitStop, feedback, update, fireflies, burst };
}
