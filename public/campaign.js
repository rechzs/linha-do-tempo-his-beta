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
  let audioContext;
  let activeEffect;
  let effectTurn = 0;
  const studyEffects = new Map();

  function stopStudyEffect() {
    effectTurn++;
    activeEffect?.stop();
    activeEffect = null;
  }

  function prefetchStudyEffects() {
    for (const name of ['start', 'victory', 'miss', 'seal']) {
      if (studyEffects.has(name)) continue;
      const url = '/audio/' + tracks[name] + '.m4a';
      const bytes = fetch(url).then(response => {
        if (!response.ok) throw new Error('Áudio indisponível');
        return response.arrayBuffer();
      }).catch(() => null);
      studyEffects.set(name, { bytes });
    }
  }

  function setSound(enabled) {
    muted = !enabled;
    renderSound(enabled);
    if (muted) {
      audio.pause();
      stopStudyEffect();
    } else prefetchStudyEffects();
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

  function playStudySound(action) {
    if (muted) return;
    stopStudyEffect();
    const turn = effectTurn;
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContext) return play(action);
    try {
      audioContext ??= new AudioContext();
      const ready = audioContext.state === 'running' ? Promise.resolve() : audioContext.resume();
      prefetchStudyEffects();
      const effect = studyEffects.get(action);
      effect.decoded ??= effect.bytes.then(bytes => bytes && audioContext.decodeAudioData(bytes.slice(0))).catch(() => null);
      // Decode the remaining tracks while the first prompt is on screen.
      if (action === 'start') {
        for (const preload of studyEffects.values()) {
          preload.decoded ??= preload.bytes.then(bytes => bytes && audioContext.decodeAudioData(bytes.slice(0))).catch(() => null);
        }
      }
      void Promise.all([ready, effect.decoded]).then(([, buffer]) => {
        if (muted || turn !== effectTurn) return;
        if (!buffer) return play(action);
        const source = audioContext.createBufferSource();
        const gain = audioContext.createGain();
        source.buffer = buffer;
        gain.gain.value = .45;
        source.connect(gain).connect(audioContext.destination);
        source.onended = () => {
          source.disconnect();
          gain.disconnect();
          if (activeEffect === source) activeEffect = null;
        };
        activeEffect = source;
        source.start();
      }).catch(() => {
        if (!muted && turn === effectTurn) play(action);
      });
    } catch {
      play(action);
    }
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
    playStudySound,
    onSoundChange(callback) { soundChanged = callback; },
    signal(action) {
      play(action);
      if (action !== 'miss') animate(action);
    },
  };
}
