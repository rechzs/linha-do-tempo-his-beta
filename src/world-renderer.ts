import type PhaserTypes from 'phaser';

import type { WorldLandscape, WorldRegion } from './world-stages.js';

const transitionDuration = 280;
const profiles: Readonly<Record<string, number>> & { low: number; medium: number; high: number; ultra: number } = { low: 0, medium: 3, high: 7, ultra: 12 };

export function anchoredScrollDelta(from: number, to: number, center: number, before: number, after: number) {
  return (from - center) / before - (to - center) / after;
}

export function currentDensity(quality: string, webgl: boolean, reducedMotion: boolean) {
  if (reducedMotion) return 0;
  if (quality === 'auto') return webgl ? profiles.high : profiles.medium;
  const requested = Object.hasOwn(profiles, quality) ? (profiles[quality] ?? profiles.medium) : profiles.medium;
  return webgl ? requested : Math.min(requested, profiles.medium);
}

export function showsAtmosphere(density: number) {
  return density >= profiles.high;
}

export function summarizeFrames(samples: readonly number[]) {
  if (samples.length === 0) return undefined;
  const mean = samples.reduce((sum, time) => sum + time, 0) / samples.length;
  const sorted = [...samples].sort((a, b) => a - b);
  return { fps: 1_000 / mean, p95: sorted[Math.ceil(sorted.length * 0.95) - 1] ?? mean };
}

export function reduceCurrentDensity(density: number) {
  return density > profiles.medium ? profiles.medium : profiles.low;
}

export function showsLandscapeDetail(zoom: number) {
  return zoom >= 1.6;
}

function drawLandscape(
  graphics: PhaserTypes.GameObjects.Graphics,
  detail: PhaserTypes.GameObjects.Graphics,
  { hills, groves }: WorldLandscape,
) {
  for (const { x, y, size } of hills) {
    graphics.fillStyle(0x202b24, 0.36).fillEllipse(x + 12, y + 12, size * 1.9, size * 0.48);
    graphics.fillStyle(0x535944).fillTriangle(x - size, y, x + size, y, x + 2, y - size * 0.8);
    graphics.fillStyle(0x70745a).fillTriangle(x - size, y, x - 20, y - 8, x + 2, y - size * 0.8);
  }

  for (const [centerX, centerY] of groves) {
    graphics.fillStyle(0x3e5034, 0.7).fillEllipse(centerX, centerY, 78, 54);
    for (let index = 0; index < 22; index++) {
      const angle = index * 2.39996;
      const radius = 7 * Math.sqrt(index);
      const x = centerX + Math.cos(angle) * radius * 1.38;
      const y = centerY + Math.sin(angle) * radius;
      const crown = 4 + index % 5;
      detail.fillStyle(0x232e22, 0.45).fillEllipse(x + 3, y + 3, crown * 2, crown);
      detail.fillStyle(index % 3 === 0 ? 0x718052 : 0x515f3d).fillCircle(x, y, crown);
      detail.fillStyle(0xa1a46e, 0.38).fillCircle(x - 1, y - 2, crown * 0.44);
    }
  }
}

export function mountWorld(
  Phaser: typeof PhaserTypes,
  parent: HTMLElement,
  stages: WorldRegion['points'],
  landscape: WorldLandscape,
  onSelect: (id: string) => void,
  options: {
    canvas?: boolean;
    reportFrames?: (measurement: { fps: number; p95: number; webgl: boolean; quality: string }) => void;
  } = {},
) {
  const { width, height, background, plains, rivers } = landscape;
  const { reportFrames } = options;
  const samples: number[] = [];
  let previousFrame: number | undefined;
  let selected: (typeof stages)[number] | undefined;
  let showInterventions = true;
  let selectionRing: PhaserTypes.GameObjects.Graphics | undefined;
  let transitionElapsed = transitionDuration;
  let layerTransition: { layer: PhaserTypes.GameObjects.Graphics; from: number; to: number }[] = [];
  let landscapeDetail: PhaserTypes.GameObjects.Graphics | undefined;
  let cameraFlight: {
    elapsed: number;
    fromX: number; fromY: number; fromZoom: number;
    toX: number; toY: number; toZoom: number;
  } | undefined;
  let camera: PhaserTypes.Cameras.Scene2D.Camera | undefined;
  let layers: readonly (readonly [(typeof stages)[number], PhaserTypes.GameObjects.Graphics])[] = [];
  let quality = 'auto';
  let waterAnimated = true;
  let userReducesMotion = false;
  let webgl = false;
  let channels: PhaserTypes.Curves.Spline[] = [];
  let currentPosition: PhaserTypes.Math.Vector2;
  let currentDirection: PhaserTypes.Math.Vector2;
  let currents: PhaserTypes.GameObjects.Ellipse[] = [];
  let currentCount = 0;
  let density = 0;
  let mist: PhaserTypes.GameObjects.Container | undefined;
  let autoDensity: number | undefined;
  let slowWindows = 0;
  let elapsed = 0;

  function applyQuality() {
    const maximum = currentDensity(quality, webgl, motionIsReduced());
    density = quality === 'auto' ? Math.min(autoDensity ?? maximum, maximum) : maximum;
    currentCount = waterAnimated ? density : 0;
    mist?.setVisible(showsAtmosphere(density));
    for (const [index, current] of currents.entries()) {
      current.setVisible(index % profiles.ultra < currentCount);
    }
  }
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const motionIsReduced = () => userReducesMotion || reducedMotion.matches;

  function updateLayers(progress: number) {
    for (const { layer, from, to } of layerTransition) {
      const alpha = Phaser.Math.Linear(from, to, progress);
      layer.setAlpha(alpha).setVisible(alpha > 0);
    }
  }

  function transitionLayers(animate: boolean) {
    layerTransition = layers.map(([stage, layer]) => ({
      layer, from: layer.visible ? layer.alpha : 0, to: Number(showInterventions && stage === selected),
    }));
    transitionElapsed = animate && !motionIsReduced() ? 0 : transitionDuration;
    updateLayers(transitionElapsed / transitionDuration);
  }

  function render(animate = true) {
    if (!camera) return;
    transitionLayers(animate);
    selectionRing?.clear();
    cameraFlight = undefined;
    if (selected) {
      selectionRing?.lineStyle(3, 0xffdb83).strokeCircle(selected.x, selected.y, 18);
      const targetZoom = Math.max(camera.zoom, 1.4);
      if (!animate || motionIsReduced()) {
        setZoom(targetZoom);
        camera.centerOn(selected.x, selected.y);
      } else {
        cameraFlight = {
          elapsed: 0,
          fromX: camera.scrollX + width / 2, fromY: camera.scrollY + height / 2,
          fromZoom: camera.zoom, toX: selected.x, toY: selected.y, toZoom: targetZoom,
        };
      }
    }
  }

  function setZoom(value: number) {
    if (!camera) return;
    const zoom = Phaser.Math.Clamp(value, 1, 3);
    camera.setZoom(zoom);
    landscapeDetail?.setVisible(showsLandscapeDetail(zoom));
  }

  function zoom(delta: number) {
    cameraFlight = undefined;
    if (camera) setZoom(camera.zoom + delta);
  }

  let destroyed = false;
  let signalReady: () => void;
  let signalFailure: (error: unknown) => void;
  const ready = new Promise<void>((resolve, reject) => {
    signalReady = resolve;
    signalFailure = reject;
  });

  const game = new Phaser.Game({
    type: options.canvas ? Phaser.CANVAS : Phaser.AUTO,
    width,
    height,
    parent,
    input: { activePointers: 2 },
    callbacks: { postBoot: () => queueMicrotask(syncVisibility) },
    backgroundColor: background,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: {
      create(this: PhaserTypes.Scene) {
        try {
          const labels: PhaserTypes.GameObjects.Text[] = [];
          const resizeLabels = () => {
            const fraction = this.scale.displaySize.width / width;
            const scale = Phaser.Math.Clamp(0.62 / Math.max(fraction, 0.01), 1, 1.65);
            for (const label of labels) label.setScale(scale);
          };
          const terrain = this.add.graphics();
          terrain.fillStyle(background).fillRect(0, 0, width, height);
          terrain.fillStyle(plains.color).fillPoints(plains.border.map(([x, y]) => ({ x, y })), true);
          landscapeDetail = this.add.graphics().setVisible(false);
          drawLandscape(terrain, landscapeDetail, landscape);
          channels = rivers.map(({ course }) => new Phaser.Curves.Spline(course.map(([x, y]) => [x, y])));
          currentPosition = new Phaser.Math.Vector2();
          currentDirection = new Phaser.Math.Vector2();
          for (const channel of channels) {
            const points = channel.getPoints(64);
            terrain.lineStyle(24, 0x333f31).strokePoints(points);
            terrain.lineStyle(18, 0x294841).strokePoints(points);
            terrain.lineStyle(2, 0x52766b, 0.7).strokePoints(points);
          }

          const terrainTexture = 'world-terrain';
          terrain.generateTexture(terrainTexture, width, height);
          this.add.image(0, 0, terrainTexture).setOrigin(0).setDepth(-1);
          terrain.destroy();
          for (const { name, labelAt: [x, y] } of rivers) {
            labels.push(this.add.text(x, y, name, {
              fontFamily: 'Georgia', fontSize: '17px', fontStyle: 'italic',
              color: '#dceee2', backgroundColor: '#27423e',
              padding: { x: 4, y: 2 },
            }).setOrigin(0.5));
          }

          webgl = this.game.renderer.type === Phaser.WEBGL;
          currents = rivers.flatMap(() => Array.from({ length: profiles.ultra }, () =>
            this.add.ellipse(-20, -20, 9, 2, 0xa2c9b8, 0.54)));
          mist = this.add.container(0, 0);
          for (const [x, y] of [[width * 0.22, height * 0.28], [width * 0.75, height * 0.57]] as const) {
            for (const scale of [1, 0.78, 0.56]) {
              mist.add(this.add.ellipse(x, y, 310 * scale, 52 * scale, 0xecdfaf, 0.025));
            }
          }
          applyQuality();

          const firstTouch = this.input.pointer1;
          const secondTouch = this.input.pointer2;
          const pinchPointers = new Set<number>();
          let pinchDistance = 0;

          layers = stages.map(stage => {
            const layer = this.add.graphics();
            for (const detail of stage.layers) {
              if (detail.kind === 'canals') {
                layer.lineStyle(5, detail.color);
                for (const path of detail.paths) layer.strokePoints(path.map(([x, y]) => ({ x, y })));
              } else {
                for (const [x, y, blockWidth, blockHeight] of detail.rectangles) {
                  if (detail.kind === 'buildings') {
                    layer.fillStyle(0x332719, 0.48).fillRect(x + 3, y + 4, blockWidth, blockHeight);
                  }
                  layer.fillStyle(detail.color).fillRect(x, y, blockWidth, blockHeight);
                  if (detail.kind === 'buildings') {
                    layer.fillStyle(0xf0cc91, 0.56).fillRect(x, y, blockWidth, 2);
                  }
                }
              }
            }
            this.add.circle(stage.x, stage.y, 10, 0xf1be6b)
              .setInteractive(new Phaser.Geom.Circle(10, 10, 20), Phaser.Geom.Circle.Contains)
              .on('pointerup', (pointer: PhaserTypes.Input.Pointer) => {
                if (!pinchPointers.has(pointer.id) && Phaser.Math.Distance.Between(pointer.downX, pointer.downY, pointer.x, pointer.y) < 8) {
                  onSelect(stage.id);
                }
              });
            const label = this.add.text(stage.x + 21, stage.y, stage.label, {
              fontFamily: 'Georgia', fontSize: '20px', color: '#fff0ce', backgroundColor: '#25281e',
            }).setOrigin(0, 0.5);
            labels.push(label);
            return [stage, layer] as const;
          });

          selectionRing = this.add.graphics();
          const mainCamera = this.cameras.main;
          camera = mainCamera;
          mainCamera.setBounds(0, 0, width, height);
          let pinchCenterX = 0;
          let pinchCenterY = 0;
          function zoomAround(value: number, fromX: number, fromY: number, toX: number, toY: number) {
            const previousZoom = mainCamera.zoom;
            setZoom(value);
            mainCamera.scrollX += anchoredScrollDelta(fromX, toX, width / 2, previousZoom, mainCamera.zoom);
            mainCamera.scrollY += anchoredScrollDelta(fromY, toY, height / 2, previousZoom, mainCamera.zoom);
          }
          this.input.on('wheel', (pointer: PhaserTypes.Input.Pointer, _objects: unknown[], _x: number, dy: number) => {
            if (!dy) return;
            cameraFlight = undefined;
            zoomAround(mainCamera.zoom + Math.sign(-dy) * 0.15, pointer.x, pointer.y, pointer.x, pointer.y);
          });
          this.input.on('pointerdown', (pointer: PhaserTypes.Input.Pointer) => {
            pinchPointers.delete(pointer.id);
            if (!firstTouch.isDown || !secondTouch.isDown) return;
            pinchPointers.add(firstTouch.id);
            pinchPointers.add(secondTouch.id);
            pinchDistance = Phaser.Math.Distance.Between(firstTouch.x, firstTouch.y, secondTouch.x, secondTouch.y);
            pinchCenterX = (firstTouch.x + secondTouch.x) / 2;
            pinchCenterY = (firstTouch.y + secondTouch.y) / 2;
            cameraFlight = undefined;
          });
          const endPinch = () => { pinchDistance = 0; };
          this.input.on('pointerup', endPinch);
          this.input.on('pointerupoutside', endPinch);
          this.input.on('pointermove', (pointer: PhaserTypes.Input.Pointer) => {
            if (!pointer.isDown) return;
            if (pinchPointers.has(pointer.id)) {
              if (!firstTouch.isDown || !secondTouch.isDown) return;
              const distance = Phaser.Math.Distance.Between(firstTouch.x, firstTouch.y, secondTouch.x, secondTouch.y);
              const centerX = (firstTouch.x + secondTouch.x) / 2;
              const centerY = (firstTouch.y + secondTouch.y) / 2;
              if (pinchDistance > 0 && distance > 0) {
                const nextZoom = mainCamera.zoom * distance / pinchDistance;
                zoomAround(nextZoom, pinchCenterX, pinchCenterY, centerX, centerY);
              }
              pinchDistance = distance;
              pinchCenterX = centerX;
              pinchCenterY = centerY;
              return;
            }
            cameraFlight = undefined;
            mainCamera.scrollX -= (pointer.x - pointer.prevPosition.x) / mainCamera.zoom;
            mainCamera.scrollY -= (pointer.y - pointer.prevPosition.y) / mainCamera.zoom;
          });
          resizeLabels();
          this.scale.on('resize', resizeLabels);
          this.events.once('shutdown', () => this.scale.off('resize', resizeLabels));
          this.events.once('destroy', () => this.scale.off('resize', resizeLabels));
          render(false);
          signalReady();
        } catch (error) {
          signalFailure(error);
        }
      },
      update(time: number, delta: number) {
        if (camera && cameraFlight) {
          const flight = cameraFlight;
          flight.elapsed += delta;
          const progress = Math.min(flight.elapsed / 380, 1);
          const eased = (1 - Math.cos(Math.PI * progress)) / 2;
          setZoom(Phaser.Math.Linear(flight.fromZoom, flight.toZoom, eased));
          camera.centerOn(
            Phaser.Math.Linear(flight.fromX, flight.toX, eased),
            Phaser.Math.Linear(flight.fromY, flight.toY, eased),
          );
          if (progress === 1) cameraFlight = undefined;
        }
        if (reportFrames || (quality === 'auto' && (currentCount > 0 || showsAtmosphere(density)))) {
          const interval = previousFrame === undefined ? 0 : time - previousFrame;
          previousFrame = document.hidden ? undefined : time;
          if (!document.hidden && interval > 0) {
            samples.push(interval);
            if (samples.length === 120) {
              const result = summarizeFrames(samples);
              if (result) {
                reportFrames?.({ ...result, webgl, quality });
                if (quality === 'auto' && (currentCount > 0 || showsAtmosphere(density))) {
                  slowWindows = result.fps < 45 && result.p95 > 25 ? slowWindows + 1 : 0;
                  if (slowWindows >= 2) {
                    autoDensity = reduceCurrentDensity(density);
                    slowWindows = 0;
                    applyQuality();
                  }
                }
              }
              samples.length = 0;
            }
          }
        }
        if (transitionElapsed < transitionDuration) {
          transitionElapsed = Math.min(transitionDuration, transitionElapsed + delta);
          updateLayers(transitionElapsed / transitionDuration);
        }
        const fogVisible = showsAtmosphere(density);
        if (!currentCount && !fogVisible) return;
        elapsed = (elapsed + delta) % 20_000;
        if (fogVisible) mist?.setX(Math.sin(elapsed / 20_000 * Math.PI * 2) * 18);
        if (!currentCount) return;
        for (const [riverIndex, channel] of channels.entries()) {
          for (let index = 0; index < currentCount; index++) {
            const progress = (elapsed / 10_000 + index / currentCount + riverIndex * 0.13) % 1;
            channel.getPointAt(progress, currentPosition);
            channel.getTangentAt(progress, currentDirection);
            currents[riverIndex * profiles.ultra + index]
              ?.setPosition(currentPosition.x, currentPosition.y)
              .setRotation(currentDirection.angle());
          }
        }
      },
    },
  });

  function onMotionChange() {
    resetMeasurements();
    applyQuality();
    if (motionIsReduced()) render(false);
  }
  function resetMeasurements() {
    samples.length = 0;
    previousFrame = undefined;
    slowWindows = 0;
  }
  reducedMotion.addEventListener('change', onMotionChange);
  function syncVisibility() {
    resetMeasurements();
    if (destroyed || !game.isRunning) return;
    if (document.hidden) game.loop.sleep();
    else game.loop.wake();
  }
  document.addEventListener('visibilitychange', syncVisibility);

  return {
    ready,
    select(id: string) {
      selected = stages.find(stage => stage.id === id);
      render();
      return selected?.description;
    },
    zoom,
    overview() {
      if (!camera) return;
      cameraFlight = undefined;
      setZoom(1);
      camera.centerOn(width / 2, height / 2);
    },
    pan(horizontal: number, vertical: number) {
      if (!camera) return;
      cameraFlight = undefined;
      camera.scrollX += horizontal / camera.zoom;
      camera.scrollY += vertical / camera.zoom;
    },
    setInterventionsVisible(visible: boolean) {
      showInterventions = visible;
      transitionLayers(false);
    },
    setReducedMotion(enabled: boolean) {
      if (userReducesMotion === enabled) return;
      userReducesMotion = enabled;
      onMotionChange();
    },
    setWaterAnimated(enabled: boolean) {
      if (waterAnimated === enabled) return;
      waterAnimated = enabled;
      resetMeasurements();
      applyQuality();
    },
    setQuality(value: string) {
      quality = value;
      autoDensity = undefined;
      resetMeasurements();
      applyQuality();
    },
    suspend() {
      if (game.isRunning) game.loop.sleep();
      resetMeasurements();
    },
    resume: syncVisibility,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      reducedMotion.removeEventListener('change', onMotionChange);
      document.removeEventListener('visibilitychange', syncVisibility);
      game.destroy(true);
      // Phaser processes pending destruction on the next iteration.
      if (game.isRunning) game.loop.wake();
    },
  };
}
