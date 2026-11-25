const notes = { turn: [220, 277], victory: [392, 494, 587], miss: [220, 165] };

export function startGame() {
  const toggle = document.querySelector('#sound');
  let audio;
  let muted = true;
  let scene;
  let engine;

  function play(action) {
    if (muted || audio?.state !== 'running') return;
    for (const [index, frequency] of notes[action].entries()) {
      const tone = audio.createOscillator();
      const gain = audio.createGain();
      const start = audio.currentTime + index * .065;
      tone.type = 'triangle';
      tone.frequency.value = frequency;
      gain.gain.setValueAtTime(.002, start);
      gain.gain.exponentialRampToValueAtTime(.07, start + .018);
      gain.gain.exponentialRampToValueAtTime(.002, start + .15);
      tone.connect(gain).connect(audio.destination);
      tone.start(start);
      tone.stop(start + .16);
    }
  }

  toggle.addEventListener('click', async () => {
    muted = !muted;
    toggle.setAttribute('aria-pressed', String(!muted));
    toggle.textContent = muted ? 'Som' : 'Som ligado';
    if (muted) return;
    try {
      const Audio = window.AudioContext ?? window.webkitAudioContext;
      audio ??= new Audio();
      await audio.resume();
      play('turn');
    } catch {
      muted = true;
      toggle.setAttribute('aria-pressed', 'false');
      toggle.textContent = 'Som indisponível';
    }
  });

  function animate(action) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!engine) {
      engine = new Promise(resolve => {
        const script = document.createElement('script');
        script.src = '/phaser.js';
        script.onload = () => {
          const Phaser = window.Phaser;
          new Phaser.Game({
            type: Phaser.CANVAS, parent: 'game-stage', width: 260, height: 200,
            transparent: true, banner: false, audio: { noAudio: true },
            input: { keyboard: false, mouse: false, touch: false },
            scene: { create() { scene = this; resolve(); } },
          });
        };
        script.onerror = resolve;
        document.head.append(script);
      });
    }
    engine.then(() => {
      if (!scene) return;
      const colors = [0xffd88d, 0xe6b55d, 0xffffff];
      for (let index = 0; index < (action === 'victory' ? 24 : 7); index++) {
        const spark = scene.add.circle(130, 92, 2 + (index % 3), colors[index % colors.length]);
        const angle = Math.random() * Math.PI * 2;
        const distance = 20 + Math.random() * 72;
        scene.tweens.add({
          targets: spark,
          x: 130 + Math.cos(angle) * distance,
          y: 92 + Math.sin(angle) * distance,
          alpha: 0, scale: .25, duration: 470 + index * 12, ease: 'Cubic.Out',
          onComplete: () => spark.destroy(),
        });
      }
    });
  }

  return { signal(action) {
    play(action);
    if (action !== 'miss') animate(action);
  }};
}
