const width = 960;
const height = 540;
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
        for (const offset of [0, 122]) {
          terrain.lineStyle(20, 0x294841).beginPath().moveTo(310 + offset, 0)
            .lineTo(393 + offset, 142).lineTo(487 + offset, 185).lineTo(587 + offset, 351)
            .lineTo(735 + offset, height).strokePath();
        }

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
    },
  });

  return {
    select(id) {
      selected = stages.find(stage => stage.id === id);
      render();
      return selected?.description;
    },
    zoom,
    destroy() { game.destroy(true); },
  };
}
