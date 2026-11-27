import { icon, mountSound } from './study-ui.js';

const tracks = {
  turn: 'button1', chapter: 'button2', start: 'start',
  victory: 'sf6', miss: 'error', seal: 'missioncomplete',
};

export function startGame() {
  const settings = document.querySelector('.settings');
  settings.querySelector('summary').append(icon('settings'));
  const renderSound = mountSound(document.querySelector('#sound-control'), enabled => {
    setSound(enabled);
    if (enabled) play('turn');
    soundChanged(enabled);
  });
  settings.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !settings.open) return;
    event.preventDefault();
    settings.open = false;
    settings.querySelector('summary').focus();
  });
  document.addEventListener('pointerdown', event => {
    if (settings.open && !settings.contains(event.target)) settings.open = false;
  });
  const audio = document.querySelector('#game-audio');
  audio.volume = .45;
  let muted = true;
  let soundChanged = () => {};
  function setSound(enabled) {
    muted = !enabled;
    renderSound(enabled);
    if (muted) audio.pause();
  }
  let localSound = false;
  try { localSound = localStorage.getItem('history-timeline-sound') === 'on'; } catch {}
  setSound(localSound);
  let scene;
  let engine;

  function play(action) {
    if (muted) return;
    const path = '/audio/' + tracks[action] + '.m4a';
    if (audio.getAttribute('src') !== path) audio.src = path;
    else audio.currentTime = 0;
    audio.play().catch(() => {});
  }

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
      for (let index = 0; index < (action === 'seal' ? 38 : action === 'victory' ? 24 : 7); index++) {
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

  return {
    setSound,
    get localSound() { return localSound; },
    setLocalSound(enabled) {
      localSound = enabled;
      try { localStorage.setItem('history-timeline-sound', enabled ? 'on' : 'off'); } catch {}
    },
    onSoundChange(callback) { soundChanged = callback; },
    signal(action) {
      play(action);
      if (action !== 'miss') animate(action);
    },
  };
}
