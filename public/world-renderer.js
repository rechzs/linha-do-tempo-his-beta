const width = 960;
const height = 540;
const riverOffsets = [0, 122];
const river = [[310, 0], [393, 142], [487, 185], [587, 351], [735, height]];
const profiles = { low: 0, medium: 3, high: 7, ultra: 12 };

export function currentDensity(quality, webgl, reducedMotion) {
  if (reducedMotion) return 0;
  if (quality === 'auto') return webgl ? profiles.high : profiles.medium;
  const requested = Object.hasOwn(profiles, quality) ? profiles[quality] : profiles.medium;
  return webgl ? requested : Math.min(requested, profiles.medium);
}

const stages = [
  {
    id: '1-c-10-000-4-000-a-c-revolucao-neolitica',
    label: 'Crescente Fértil', x: 258, y: 174,
    description: 'Campos cultivados e moradias representam agricultura e sedentarização.',
  },
  {
    id: '2-c-3-500-a-c-em-diante-mesopotamia',
    label: 'Ur e Uruk', x: 680, y: 370,
    description: 'Canais e construções representam a irrigação e as cidades-Estado.',
  },
];

export function mountWorld(Phaser, parent, onSelect) {
  let selected;
  let camera;
  let layers;
  let quality = 'auto';
  let webgl = false;
  let currents = [];
  let density = 0;
  let elapsed = 0;

  function applyQuality() {
    density = currentDensity(quality, webgl, reducedMotion.matches);
    for (const [index, current] of currents.entries()) {
      current.setVisible(index % profiles.ultra < density);
    }
  }
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  function render() {
    if (!layers) return;
    for (const [stage, layer] of layers) layer.setVisible(stage === selected);
    camera.panEffect.reset();
    if (selected) {
      if (reducedMotion.matches) camera.centerOn(selected.x, selected.y);
      else camera.pan(selected.x, selected.y, 380, 'Sine.easeInOut', true);
    }
  }

  function zoom(delta) {
    if (camera) camera.setZoom(Phaser.Math.Clamp(camera.zoom + delta, 1, 3));
  }

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    width,
    height,
    parent,
    backgroundColor: '#445037',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: {
      create() {
        const terrain = this.add.graphics();
        terrain.fillStyle(0x8d744a).fillPoints([
          { x: 560, y: 0 }, { x: width, y: 0 }, { x: width, y: height },
          { x: 120, y: height }, { x: 420, y: 321 },
        ], true);
        for (const offset of riverOffsets) {
          const points = river.map(([x, y]) => ({ x: x + offset, y }));
          terrain.lineStyle(24, 0x333f31).strokePoints(points);
          terrain.lineStyle(18, 0x294841).strokePoints(points);
          terrain.lineStyle(2, 0x52766b, 0.7).strokePoints(points);
        }

        webgl = this.game.renderer.type === Phaser.WEBGL;
        currents = riverOffsets.flatMap(() => Array.from({ length: profiles.ultra }, () =>
          this.add.ellipse(-20, -20, 9, 2, 0xa2c9b8, 0.54)));
        applyQuality();

        layers = stages.map((stage, index) => {
          const layer = this.add.graphics();
          if (index === 0) {
            for (let row = 0; row < 5; row++) layer.fillStyle(0xb49a56).fillRect(172, 202 + 7 * row, 60, 4);
            for (let house = 0; house < 3; house++) layer.fillStyle(0xc68b5a).fillRect(250 + 16 * house, 209, 10, 13);
          } else {
            layer.lineStyle(5, 0x789d8d).beginPath().moveTo(587, 351)
              .lineTo(636, 398).lineTo(764, 398).moveTo(642, 398).lineTo(642, 335).strokePath();
            for (let block = 0; block < 5; block++) layer.fillStyle(0xc68b5a).fillRect(656 + 17 * block, 409, 12, 15);
          }
          layer.lineStyle(3, 0xffdb83).strokeCircle(stage.x, stage.y, 18);
          this.add.circle(stage.x, stage.y, 10, 0xf1be6b)
            .setInteractive(new Phaser.Geom.Circle(10, 10, 20), Phaser.Geom.Circle.Contains)
            .on('pointerup', pointer => {
              if (Phaser.Math.Distance.Between(pointer.downX, pointer.downY, pointer.x, pointer.y) < 8) {
                onSelect(stage.id);
              }
            });
          this.add.text(stage.x + 21, stage.y - 12, stage.label, {
            fontFamily: 'Georgia', fontSize: '20px', color: '#fff0ce', backgroundColor: '#25281e',
          });
          return [stage, layer];
        });

        camera = this.cameras.main;
        camera.setBounds(0, 0, width, height);
        this.input.on('wheel', (_pointer, _objects, _x, dy) => zoom(Math.sign(-dy) * 0.15));
        this.input.on('pointermove', pointer => {
          if (!pointer.isDown) return;
          camera.panEffect.reset();
          camera.scrollX -= (pointer.x - pointer.prevPosition.x) / camera.zoom;
          camera.scrollY -= (pointer.y - pointer.prevPosition.y) / camera.zoom;
        });
        render();
      },
      update(_time, delta) {
        if (!density) return;
        elapsed = (elapsed + delta) % 10_000;
        for (const [riverIndex, offset] of riverOffsets.entries()) {
          for (let index = 0; index < density; index++) {
            const progress = ((elapsed / 10_000 + index / density + riverIndex * 0.13) % 1) * (river.length - 1);
            const segment = Math.floor(progress);
            const [x, y] = river[segment];
            const [nextX, nextY] = river[segment + 1];
            const fraction = progress - segment;
            currents[riverIndex * profiles.ultra + index]
              .setPosition(x + offset + (nextX - x) * fraction, y + (nextY - y) * fraction)
              .setRotation(Math.atan2(nextY - y, nextX - x));
          }
        }
      },
    },
  });

  reducedMotion.addEventListener('change', applyQuality);

  return {
    select(id) {
      selected = stages.find(stage => stage.id === id);
      render();
      return selected?.description;
    },
    zoom,
    setQuality(value) {
      quality = value;
      applyQuality();
    },
    destroy() {
      reducedMotion.removeEventListener('change', applyQuality);
      game.destroy(true);
    },
  };
}
