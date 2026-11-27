import { eventForWorldFragment, regionContextForHistory, regionForWorldFragment, regions } from './world-stages.js';
import { createHistoricalCatalog } from './historical-core.js';
import { drawBody, loadHistory, make } from './historical-content.js';

const status = document.querySelector('#status');

async function initialize() {
  const events = await loadHistory();
  const catalog = createHistoricalCatalog(events);
  const picker = document.querySelector('#event');
  const earlier = document.querySelector('#earlier');
  const later = document.querySelector('#later');
  const timelineEvent = document.querySelector('#timeline-event');
  const chapters = document.querySelector('#chapters');
  const chapterLinks = catalog.chapters.map((chapter, index) => {
    const link = make('a', chapter.label);
    link.setAttribute('aria-label', 'Capítulo ' + (index + 1) + ' · ' + chapter.label);
    link.href = '#' + encodeURIComponent(chapter.id);
    chapters.append(link);
    return link;
  });
  for (const event of events) {
    const option = make('option', event.title);
    option.value = event.id;
    picker.append(option);
  }

  const yearForm = document.querySelector('#year-jump');
  const yearInput = document.querySelector('#year');
  yearInput.addEventListener('input', () => yearInput.setCustomValidity(''));
  const region = regionForWorldFragment(location.hash.slice(1), new URLSearchParams(location.search).get('regiao'));

  function preserveRegion() {
    const url = new URL(location.href);
    const context = regionContextForHistory(url.hash.slice(1), region);
    if (context) url.searchParams.set('regiao', context);
    else url.searchParams.delete('regiao');
    if (url.href !== location.href) history.replaceState(history.state, '', url);
  }
  document.querySelector('#map-title').textContent = region.title;
  const regionLinks = document.querySelector('#map-regions');
  for (const candidate of regions) {
    const link = make('a', candidate.label);
    const url = new URL(location.href);
    url.searchParams.delete('regiao');
    url.hash = candidate.fragment;
    link.href = url.href;
    if (candidate === region) link.setAttribute('aria-current', 'location');
    regionLinks.append(link);
  }
  const points = document.querySelector('#map-points');
  const pointLinks = new Map();
  for (const point of region.points) {
    if (!catalog.has(point.id)) continue;
    const link = make('a', point.label);
    link.href = '#' + encodeURIComponent(point.id);
    const item = make('li');
    item.append(link);
    points.append(item);
    pointLinks.set(point.id, link);
  }
  const reading = document.querySelector('#reading');
  const editorial = document.querySelector('#editorial');
  let renderedEntryId;
  let selection;

  function renderReading() {
    if (!reading.open || !selection || renderedEntryId === selection.event.id) return;
    editorial.replaceChildren(drawBody(selection.event));
    renderedEntryId = selection.event.id;
  }

  reading.addEventListener('toggle', renderReading);
  let renderer;
  let mapReady = false;
  const map = document.querySelector('#world-map');
  const mapStatus = document.querySelector('#map-status');
  function renderMap() {
    if (!mapReady) return;
    mapStatus.textContent = renderer.select(selection.event.id)
      ?? 'Este evento ainda não tem representação neste mapa.';
  }
  function selectionFromUrl() {
    return catalog.resolve(eventForWorldFragment(location.hash.slice(1), region));
  }
  function render() {
    selection = selectionFromUrl();
    if (!selection) throw new Error('Catálogo vazio.');
    const entry = selection.event;
    picker.value = entry.id;
    timelineEvent.textContent = entry.title;
    for (const [id, link] of pointLinks) {
      if (id === entry.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    renderMap();
    for (const [index, link] of chapterLinks.entries()) {
      if (index === selection.chapterIndex) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    }
    const currentChapter = chapterLinks[selection.chapterIndex];
    chapters.scrollLeft += currentChapter.getBoundingClientRect().left - chapters.getBoundingClientRect().left
      - (chapters.clientWidth - currentChapter.clientWidth) / 2;
    earlier.disabled = !selection.earlier;
    later.disabled = !selection.later;
    const classicUrl = new URL('/', location.origin);
    const regionContext = regionContextForHistory(entry.id, region);
    if (regionContext) classicUrl.searchParams.set('regiao', regionContext);
    classicUrl.hash = encodeURIComponent(entry.id);
    document.querySelector('#classic').href = classicUrl.href;
    document.querySelector('#entry-title').textContent = entry.title;
    renderReading();
    preserveRegion();
  }
  const tour = document.querySelector('#map-tour');
  const tourHint = document.querySelector('#map-tour-hint');
  const tourEvents = [...pointLinks.keys()];
  let timer;
  function stopTour(label = 'Comparar estágios') {
    clearTimeout(timer);
    timer = undefined;
    tour.textContent = label;
  }

  function showTourStep(index, first = false) {
    const hash = '#' + encodeURIComponent(tourEvents[index]);
    const changed = location.hash !== hash;
    if (first) history.pushState(null, '', hash);
    else if (changed) history.replaceState(null, '', hash);
    if (changed) render();
    timer = setTimeout(() => {
      if (index + 1 < tourEvents.length) showTourStep(index + 1);
      else stopTour();
    }, 5000);
  }

  tour.addEventListener('click', () => {
    if (timer !== undefined) {
      stopTour('Retomar comparação');
      return;
    }
    const resume = tour.textContent === 'Retomar comparação';
    const current = tourEvents.indexOf(selection.event.id);
    tour.textContent = 'Pausar comparação';
    showTourStep(resume && current >= 0 ? current : 0, !resume);
  });

  picker.addEventListener('change', () => { location.hash = picker.value; });
  for (const [button, direction] of [[earlier, 'earlier'], [later, 'later']]) {
    button.addEventListener('click', () => {
      const adjacent = selectionFromUrl()?.[direction];
      if (adjacent) location.hash = encodeURIComponent(adjacent.id);
    });
  }
  yearForm.addEventListener('submit', event => {
    event.preventDefault();
    const nearest = catalog.nearestTo(yearInput.valueAsNumber);
    if (!nearest) {
      yearInput.setCustomValidity('Informe um ano inteiro diferente de zero.');
      yearInput.reportValidity();
      return;
    }
    const hash = '#' + encodeURIComponent(nearest.id);
    const title = document.querySelector('#entry-title');
    if (location.hash === hash) title.focus();
    else {
      window.addEventListener('hashchange', () => title.focus(), { once: true });
      location.hash = hash;
    }
  });
  window.addEventListener('hashchange', () => {
    stopTour();
    const fragment = location.hash.slice(1);
    const requestedRegion = new URLSearchParams(location.search).get('regiao');
    const targetRegion = regionForWorldFragment(fragment, requestedRegion ?? region.id);
    if (targetRegion !== region) {
      location.reload();
      return;
    }
    render();
  });
  // The first step can have the same URL as the historical entry preceding it.
  window.addEventListener('popstate', () => stopTour());
  window.addEventListener('pagehide', () => stopTour());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && timer !== undefined) stopTour('Retomar comparação');
  });
  document.querySelector('#experience').hidden = false;
  render();
  status.hidden = true;

  try {
    const [{ mountWorld }, { landscape }] = await Promise.all([
      import('./world-renderer.js'),
      region.loadLandscape(),
      new Promise((resolve, reject) => {
        const script = make('script');
        script.src = '/phaser.js';
        script.onload = resolve;
        script.onerror = reject;
        document.head.append(script);
      }),
    ]);
    const rivers = document.querySelector('#map-rivers');
    const riverNames = landscape.rivers.map(({ name }) => name);
    if (riverNames.length) {
      rivers.textContent = new Intl.ListFormat('pt-BR').format(riverNames);
      rivers.hidden = false;
    }
    const performanceLabel = document.querySelector('#map-performance');
    const params = new URLSearchParams(location.search);
    const diagnostic = params.get('diagnostico') === '1';
    const reportFrames = diagnostic
      ? ({ fps, p95, webgl, quality }) => {
        performanceLabel.hidden = false;
        performanceLabel.textContent = `${webgl ? 'WebGL' : 'Canvas'} · ${quality} · ${fps.toFixed(1)} FPS médios · P95 ${p95.toFixed(1)} ms`;
      }
      : undefined;
    renderer = mountWorld(window.Phaser, map, region.points, landscape, id => {
      if (catalog.has(id)) location.hash = id;
    }, { reportFrames, canvas: diagnostic && params.get('renderizador') === 'canvas' });
    window.addEventListener('pagehide', event => {
      if (event.persisted) renderer?.suspend();
      else renderer?.destroy();
    });
    window.addEventListener('pageshow', event => {
      if (event.persisted) renderer?.resume();
    });
    await renderer.ready;
    mapReady = true;
    renderMap();
    map.tabIndex = 0;
    tour.hidden = tourHint.hidden = tourEvents.length < 2;
    const panSteps = new Map([
      ['ArrowLeft', [-48, 0]], ['ArrowRight', [48, 0]],
      ['ArrowUp', [0, -48]], ['ArrowDown', [0, 48]],
    ]);
    map.addEventListener('keydown', event => {
      const step = panSteps.get(event.key);
      if (step) renderer.pan(...step);
      else if (event.key === '+') renderer.zoom(0.25);
      else if (event.key === '-') renderer.zoom(-0.25);
      else return;
      event.preventDefault();
    });
    const interventions = document.querySelector('#map-interventions');
    const water = document.querySelector('#map-water');
    const motion = document.querySelector('#map-motion');
    const quality = document.querySelector('#quality');
    const preferencesKey = 'history-timeline:world:graphics';
    try {
      const stored = JSON.parse(localStorage.getItem(preferencesKey));
      if (typeof stored?.interventions === 'boolean') interventions.checked = stored.interventions;
      if (typeof stored?.reducedMotion === 'boolean') motion.checked = stored.reducedMotion;
      if (typeof stored?.water === 'boolean') water.checked = stored.water;
      if ([...quality.options].some(option => option.value === stored?.quality)) quality.value = stored.quality;
    } catch {
      // Storage may be unavailable in restricted browsing contexts.
    }

    function savePreferences() {
      try {
        localStorage.setItem(preferencesKey, JSON.stringify({
          interventions: interventions.checked,
          water: water.checked,
          reducedMotion: motion.checked,
          quality: quality.value,
        }));
      } catch {
        // The settings still apply for this visit.
      }
    }

    renderer.setInterventionsVisible(interventions.checked);
    renderer.setWaterAnimated(water.checked);
    renderer.setReducedMotion(motion.checked);
    renderer.setQuality(quality.value);
    for (const control of [interventions, water, motion, quality]) control.disabled = false;
    interventions.addEventListener('change', () => {
      renderer.setInterventionsVisible(interventions.checked);
      savePreferences();
    });
    water.addEventListener('change', () => {
      renderer.setWaterAnimated(water.checked);
      savePreferences();
    });
    motion.addEventListener('change', () => {
      renderer.setReducedMotion(motion.checked);
      savePreferences();
    });
    quality.addEventListener('change', () => {
      if (reportFrames) performanceLabel.textContent = 'Medindo o novo nível de qualidade…';
      renderer.setQuality(quality.value);
      savePreferences();
    });
    for (const [id, delta] of [['#zoom-out', -0.25], ['#zoom-in', 0.25]]) {
      const button = document.querySelector(id);
      button.disabled = false;
      button.addEventListener('click', () => renderer.zoom(delta));
    }
    const overview = document.querySelector('#map-overview');
    overview.disabled = false;
    overview.addEventListener('click', () => renderer.overview());
  } catch (error) {
    mapReady = false;
    renderer?.destroy();
    renderer = undefined;
    console.warn('Falha ao inicializar o mapa histórico.', error);
    map.hidden = true;
    document.querySelector('#map-keys').hidden = true;
    mapStatus.textContent = 'O mapa está indisponível nesta sessão.';
  }
}

initialize().catch(() => {
  document.querySelector('#experience').hidden = true;
  status.textContent = 'Não foi possível carregar os eventos.';
});

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
