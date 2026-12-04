import { createHistoricalCatalog } from './historical-core.js';
import { drawBody, loadHistory, make } from './historical-content.js';
import { confirmStudyReading, createInlineStudy, loadStudyChapter, loadStudyProgress, saveStudySound, saveStudyVisit, setStudyCardAccess, showStudyAccount, studyPrivacy, studyReportButton } from './study.js';
import { icon, mountAccountButton, mountCardAccess, styleStudyButton } from './study-ui.js';
import { startGame } from './campaign.js';

const status = document.querySelector('#status');
const rail = document.querySelector('#rail');
const chapters = document.querySelector('#chapters');
const caption = document.querySelector('#chapter-caption');
const game = startGame();
const journey = document.querySelector('#journey');
const exploration = document.querySelector('#exploration');
const explored = new Set();
const marks = [
  [/\bnascimento\b/i, 'birth', 'Nascimento'],
  [/\b(morte|falecimento)\b/i, 'death', 'Morte'],
  [/\b(guerras?|batalhas?)\b/i, 'conflict', 'Guerra'],
  [/\b(tratados?|acordos?|pactos?|paz de)\b/i, 'treaty', 'Tratado ou acordo'],
  [/\b(revolu[cç](?:[aã]o|[oõ]es)|revoltas?|rebeli(?:[aã]o|[oõ]es))\b/i, 'conflict', 'Revolução ou revolta'],
  [/(?:^|\s)(?:leis?\b|constitui[cç](?:[aã]o|[oõ]es)\b|[ée]ditos?\b|ato adicional\b|ai-5\b|magna carta\b|bill of rights\b|habeas corpus act\b|homestead act\b|clt\b)/i, 'law', 'Lei ou norma'],
];
async function initialize() {
  const [{ dated, studyChapters }, study] = await Promise.all([loadHistory(), loadStudyProgress(true)]);
  for (const entry of dated) entry.markIndex = marks.findIndex(([pattern]) => pattern.test(entry.title));

  const campaign = study.enabled ? studyChapters : createHistoricalCatalog(dated).chapters;
  const chapterById = new Map(campaign.map((chapter, index) => [chapter.id, index]));
  const events = new Map(campaign.flatMap((chapter, index) =>
    chapter.events.map(entry => [entry.id, { index, entry }])));
  const selectedMilestone = document.querySelector('#selected-milestone');
  const chapterIndex = document.querySelector('.chapter-index');
  const review = document.querySelector('#chapter-review');
  let progress = study.progress;
  let user = study.user;
  let lastViewed;
  let pending = Promise.resolve();
  let savingSound = false;
  let soundRevision = 0;
  let accountScreen = false;
  let reviewTimer;
  let refreshingProgress = false;
  let lastScheduleCheck = performance.now();
  const reviewDateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  for (const id of progress?.visitedEventIds ?? []) explored.add(id);
  if (user) game.setSound(progress?.soundEnabled ?? false);

  function persistForUser(action, onError) {
    const owner = user;
    pending = pending.then(() => owner && owner === user ? action() : undefined).catch(onError);
  }

  game.onSoundChange(enabled => {
    if (!user) return game.setLocalSound(enabled);
    const revision = ++soundRevision;
    savingSound = true;
    persistForUser(async () => {
      await saveStudySound(enabled);
      if (progress) progress.soundEnabled = enabled;
    }, () => {
      if (revision !== soundRevision) return;
      if (progress) game.setSound(progress.soundEnabled);
      status.textContent = 'Não foi possível salvar a preferência de som.';
      status.hidden = false;
    });
    void pending.then(() => {
      if (revision === soundRevision) savingSound = false;
    });
  });
  let current = campaign[0];
  const chaptersPerCycle = 5;
  const initial = new URL(location.href);
  const previousStudyLink = initial.searchParams.get('estudo');
  if (previousStudyLink !== null) {
    initial.searchParams.delete('estudo');
    if (previousStudyLink) initial.hash = previousStudyLink;
    history.replaceState(history.state, '', initial);
  }

  function stateFor(chapter, index) {
    if (!study.enabled) return { accessible: true };
    return progress?.chapters.find(state => state.id === chapter.id) ??
      { cycle: Math.floor(index / chaptersPerCycle), accessible: index < chaptersPerCycle };
  }

  const privacy = studyPrivacy({ openAccount, onDelete() {
    progress = null;
    explored.clear();
    history.replaceState(history.state, '', '#' + campaign[0].id);
    render();
  } });
  const settingsPanel = document.querySelector('.settings-panel');
  const cardAccessControl = make('div');
  cardAccessControl.hidden = true;
  let savingCardAccess = false;
  const drawCardAccess = mountCardAccess(cardAccessControl, async enabled => {
    if (savingCardAccess || !progress?.cardAccess) return;
    const owner = user;
    savingCardAccess = true;
    renderCardAccess();
    try {
      await pending;
      if (owner !== user) return;
      const next = await setStudyCardAccess(enabled);
      if (owner !== user) return;
      progress = next;
      restoreVisited(next);
      render(false);
    } catch (error) {
      if (owner === user) {
        status.textContent = error.message;
        status.hidden = false;
      }
    } finally {
      savingCardAccess = false;
      renderCardAccess();
    }
  });
  function renderCardAccess() {
    cardAccessControl.hidden = !progress?.cardAccess;
    if (progress?.cardAccess) drawCardAccess(progress.cardAccess.enabled, savingCardAccess);
  }
  if (study.enabled) settingsPanel.append(cardAccessControl, privacy.element);
  const account = make('div');
  let renderAccount = () => {};
  if (study.accounts) {
    account.className = 'timeline-account shadcn-surface';
    document.querySelector('main').append(account);
    renderAccount = mountAccountButton(account, () => openAccount());
    renderAccount(Boolean(user));
  }

  const practice = createInlineStudy(selectedMilestone, {
    eventTitles: new Map([...events].map(([id, { entry }]) => [id, entry.title])),
    canReport: () => Boolean(user),
    playSound: game.playStudySound,
    onProgress(next) { progress = next; drawDock(); },
    onLessonOpened() {
      if (progress.hasOpenLesson) return;
      progress = { ...progress, hasOpenLesson: true };
      drawDock();
    },
    onExit(nextId) {
      if (nextId) select(nextId, 'chapter');
      else render();
      selectedMilestone.querySelector('h2')?.focus({ preventScroll: true });
      refreshProgress();
    },
  });

  const reviewAction = make('button', 'Revisar cartões');
  reviewAction.type = 'button';
  styleStudyButton(reviewAction);
  reviewAction.addEventListener('click', launchPractice);
  const reviewStatus = make('div');
  reviewStatus.setAttribute('role', 'status');
  const reviewDate = make('time');
  reviewDate.className = 'chapter-review-time';
  reviewStatus.append(reviewDate);
  review.append(reviewStatus, reviewAction);

  function launchPractice() {
    chapterIndex.hidden = true;
    void practice.start(progress);
    drawDock();
  }

  function drawReviewSchedule() {
    const available = Boolean(progress?.metrics.reviewsDue || progress?.probeAvailable);
    const canReview = available && !progress.canStartLesson && !progress.hasOpenLesson;
    const next = progress?.metrics.nextReview;
    const showDate = Boolean(next && !available);
    reviewAction.hidden = !canReview;
    reviewDate.hidden = !showDate;
    if (showDate && reviewDate.dateTime !== next) {
      reviewDate.dateTime = next;
      reviewDate.textContent = 'Próxima revisão · ' + reviewDateFormat.format(new Date(next));
    }
    review.hidden = accountScreen || practice.active || !(canReview || showDate);
  }

  async function openAccount(mode) {
    await pending;
    document.querySelector('.settings').open = false;
    practice.close();
    chapterIndex.hidden = true;
    accountScreen = true;
    drawReviewSchedule();
    showStudyAccount(selectedMilestone, user, result => {
      user = result.user ?? null;
      progress = result.progress ?? null;
      explored.clear();
      lastViewed = undefined;
      for (const id of progress?.visitedEventIds ?? []) explored.add(id);
      if (progress?.lastVisitedEventId || !user) {
        history.replaceState(history.state, '', '#' + (progress?.lastVisitedEventId ?? campaign[0].id));
      }
      renderAccount(Boolean(user));
      game.setSound(user ? progress.soundEnabled : game.localSound);
      render();
    }, render, mode);
  }

  function select(id, sound) {
    game.signal(sound);
    if (location.hash.slice(1) !== id) history.pushState(null, '', '#' + id);
    render();
  }

  function canRefreshProgress() {
    return (progress || study.accounts) && !savingCardAccess && !accountScreen && !practice.active && !document.hidden &&
      !journey.querySelector('dialog[open]');
  }

  function refreshProgress() {
    if (!canRefreshProgress() || refreshingProgress) return;
    const previous = progress;
    const owner = user;
    const revision = soundRevision;
    const soundWasSaving = savingSound;
    refreshingProgress = true;
    lastScheduleCheck = performance.now();
    void loadStudyProgress().then(next => {
      if (progress !== previous || user !== owner || !canRefreshProgress()) return;
      if (next.unavailable) return;
      if (next.accounts && next.user?.id !== owner?.id) {
        location.reload();
        return;
      }
      if (!previous || !next.progress || (owner && !next.accounts)) return;
      const index = chapterById.get(current.id);
      const oldChapter = stateFor(current, index);
      const chapterChanged = next.progress.chapters.some((chapter, position) => {
        const old = previous.chapters[position];
        return !old || chapter.id !== old.id || chapter.accessible !== old.accessible ||
          chapter.read !== old.read || chapter.mastered !== old.mastered ||
          chapter.hasPractice !== old.hasPractice;
      });
      const gateChanged = next.progress.activeCycle !== previous.activeCycle ||
        next.progress.canStartLesson !== previous.canStartLesson ||
        next.progress.hasOpenLesson !== previous.hasOpenLesson;
      // A refresh must not replace an audio preference while its save is in flight.
      const keepSound = soundWasSaving || savingSound || revision !== soundRevision;
      progress = next.progress;
      renderCardAccess();
      if (keepSound) progress.soundEnabled = previous.soundEnabled;
      else if (owner && progress.soundEnabled !== previous.soundEnabled) game.setSound(progress.soundEnabled);
      restoreVisited(progress);
      const newChapter = stateFor(current, index);
      if (newChapter.accessible !== oldChapter.accessible || newChapter.read !== oldChapter.read) render(false);
      else if (chapterChanged || gateChanged) drawDock();
      else drawReviewSchedule();
    }).finally(() => {
      refreshingProgress = false;
      scheduleReviewRefresh();
    });
  }

  function scheduleReviewRefresh() {
    clearTimeout(reviewTimer);
    const next = Date.parse(progress?.metrics.nextReview);
    if (!Number.isFinite(next)) return;
    const untilDue = next - Date.now();
    const wait = untilDue > 0 ? Math.max(500, untilDue) : 30_000;
    reviewTimer = setTimeout(() => {
      if (canRefreshProgress()) refreshProgress();
      else if (!document.hidden) scheduleReviewRefresh();
    }, Math.min(86_400_000, wait));
  }

  function refreshOnReturn() {
    if (Date.parse(progress?.metrics.nextReview) <= Date.now() || performance.now() - lastScheduleCheck >= 1_000) {
      refreshProgress();
    }
  }
  document.addEventListener('visibilitychange', refreshOnReturn);
  window.addEventListener('focus', refreshOnReturn);
  journey.addEventListener('close', event => {
    if (event.target.matches('dialog') && Date.parse(progress?.metrics.nextReview) <= Date.now()) refreshProgress();
  }, true);

  function drawDock(center = false) {
    privacy.update(user, progress);
    drawReviewSchedule();
    const tiles = [];
    const savedScroll = chapters.scrollLeft;
    const activeCycle = progress ? progress.activeCycle : 0;
    for (const [index, chapter] of campaign.entries()) {
      const state = stateFor(chapter, index);
      const item = make('li');
      const link = make(state.accessible ? 'a' : 'span');
      link.className = 'chapter-tile';
      if (state.accessible) {
        link.href = '#' + (study.enabled ? chapter.id : chapter.events[0].id);
        if (current === chapter && !practice.active) link.setAttribute('aria-current', 'step');
        link.addEventListener('click', event => {
          if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          select(link.hash.slice(1), 'chapter');
          chapters.querySelector('[aria-current]')?.focus({ preventScroll: true });
          window.scrollTo(0, 0);
        });
      } else {
        item.className = 'chapter-locked';
      }
      const suffix = !state.accessible ? ' · Bloqueado' : state.mastered ? ' · Concluído' : state.read ? ' · Lido' : '';
      link.append(make('small', 'Capítulo ' + (index + 1) + suffix), make('span', chapter.label));
      item.append(link);
      if (user) {
        item.classList.add('chapter-with-report');
        item.append(studyReportButton({ chapterId: chapter.id }, undefined, chapter.label));
      }
      tiles.push(item);
      if (!study.enabled || ((index + 1) % chaptersPerCycle !== 0 && index !== campaign.length - 1)) continue;

      const gate = make('li');
      gate.className = 'chapter-gate shadcn-surface';
      const cycle = state.cycle;
      const done = activeCycle === null || cycle < activeCycle;
      const currentGate = activeCycle === null ? index === campaign.length - 1 : cycle === activeCycle;
      const studyReady = currentGate && Boolean(progress?.canStartLesson || progress?.hasOpenLesson);
      if (studyReady) {
        const label = progress.hasOpenLesson ? 'Retomar estudo' : 'Estudar';
        const action = make('button', label);
        action.type = 'button';
        styleStudyButton(action);
        if (practice.active) action.setAttribute('aria-current', 'step');
        action.addEventListener('click', launchPractice);
        gate.append(action);
      } else {
        const currentStates = progress?.chapters.filter(chapter => chapter.cycle === cycle) ?? [];
        const read = currentStates.filter(chapter => chapter.read).length;
        const count = currentStates.length || chaptersPerCycle;
        const caption = done ? 'Bloco concluído' : currentGate
          ? read < count ? `${read}/${count} capítulos lidos` : 'Prática em preparação'
          : 'Estudo bloqueado';
        if (!done) {
          const lock = icon('lock');
          lock.classList.add('chapter-lock-icon');
          gate.append(lock);
        }
        gate.append(make('small', caption));
      }
      tiles.push(gate);
    }
    chapters.replaceChildren(...tiles);
    chapters.scrollLeft = savedScroll;
    scheduleReviewRefresh();
    const selected = chapters.querySelector('[aria-current]');
    if (center && selected) chapters.scrollLeft += selected.getBoundingClientRect().left - chapters.getBoundingClientRect().left -
      (chapters.clientWidth - selected.clientWidth) / 2;
  }

  chapters.addEventListener('keydown', event => {
    if (event.target.closest('dialog')) return;
    const links = [...chapters.querySelectorAll('a, button:enabled')].filter(link => !link.closest('dialog'));
    const index = links.indexOf(event.target);
    if (index < 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const destination = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: links.length - 1 }[event.key];
    if (!Number.isInteger(destination)) return;
    event.preventDefault();
    links[Math.max(0, Math.min(links.length - 1, destination))]?.focus();
  });
  rail.addEventListener('keydown', event => {
    const links = [...rail.querySelectorAll('a')];
    const index = links.indexOf(event.target);
    if (index < 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const target = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: links.length - 1 }[event.key];
    if (!Number.isInteger(target)) return;
    event.preventDefault();
    const next = links[Math.max(0, Math.min(links.length - 1, target))];
    select(next.hash.slice(1), 'turn');
    rail.querySelector('[aria-current]')?.focus({ preventScroll: true });
  });

  function restoreVisited(saved) {
    for (const id of saved.visitedEventIds) explored.add(id);
    updateExploration();
  }

  function updateExploration() {
    const visited = current.events.filter(event => explored.has(event.id)).length;
    exploration.textContent = visited + ' de ' + current.events.length + ' marcos explorados';
    for (const link of rail.querySelectorAll('a')) {
      if (explored.has(link.hash.slice(1)) && !link.querySelector('[data-explored]')) {
        const label = make('small', 'Explorado');
        label.dataset.explored = '';
        link.append(label);
      }
    }
  }

  function render(center) {
    renderCardAccess();
    const wasInPanel = accountScreen || practice.active;
    accountScreen = false;
    practice.close();
    if (wasInPanel) refreshProgress();
    chapterIndex.hidden = false;
    selectedMilestone.classList.remove('study-inline', 'study-lesson');
    selectedMilestone.removeAttribute('data-study-result');
    const id = location.hash.slice(1);
    const requested = events.get(id);
    const index = requested?.index ?? chapterById.get(id) ?? 0;
    current = campaign[index];
    if (!current) return;
    const state = stateFor(current, index);
    const locked = !state.accessible;
    status.textContent = locked ? 'Conclua o estudo do bloco anterior para liberar este capítulo.' : '';
    status.hidden = !locked;
    caption.textContent = 'Capítulo ' + (index + 1);
    journey.hidden = false;
    drawDock(center !== false);
    rail.replaceChildren();
    selectedMilestone.replaceChildren();
    if (locked) {
      chapterIndex.hidden = true;
      selectedMilestone.append(make('h2', current.label));
      return;
    }

    const entry = requested?.entry ?? current.events[0];
    if (!entry) return;
    if (entry.date) {
      const stamp = make('p', entry.date.label);
      stamp.className = 'event-stamp';
      selectedMilestone.append(stamp);
    }
    const title = make('h2', entry.date ? entry.title.slice(entry.date.label.length + 3) : entry.title);
    title.tabIndex = -1;
    const reading = make('div');
    const cardHeading = make('div');
    cardHeading.className = 'study-report-heading';
    cardHeading.append(title);
    if (user) cardHeading.append(studyReportButton({ eventId: entry.id }));
    selectedMilestone.append(cardHeading, reading);
    if (!entry.restricted) reading.append(drawBody(entry));
    else {
      reading.setAttribute('aria-live', 'polite');
      reading.textContent = 'Carregando leitura…';
      void loadStudyChapter(current.id).then(records => {
        if (!reading.isConnected) return;
        const record = records.find(record => record.id === entry.id);
        reading.replaceChildren();
        if (record) reading.append(drawBody(record));
        else reading.textContent = 'Leitura indisponível.';
      }).catch(error => { reading.textContent = error.message; });
    }
    explored.add(entry.id);
    if (user && lastViewed !== entry.id) {
      lastViewed = entry.id;
      persistForUser(() => saveStudyVisit(entry.id), () => {
        if (lastViewed === entry.id) lastViewed = undefined;
      });
    }
    rail.append(...current.events.map(event => {
      const item = make('li');
      const link = make('a');
      link.href = '#' + event.id;
      const marker = marks[event.markIndex]?.[1] ?? 'milestone';
      if (event.date) {
        const date = make('small');
        date.className = 'event-icon-label';
        date.append(icon(marker), event.date.label);
        link.append(date);
      }
      link.append(make('span', event.date ? event.title.slice(event.date.label.length + 3) : event.title));
      if (event === entry) link.setAttribute('aria-current', 'step');
      link.addEventListener('click', action => {
        if (action.button || action.metaKey || action.ctrlKey || action.shiftKey || action.altKey) return;
        action.preventDefault();
        select(event.id, 'turn');
        if (matchMedia('(max-width: 44rem)').matches) {
          selectedMilestone.querySelector('h2')?.focus({ preventScroll: true });
          selectedMilestone.scrollIntoView({ block: 'start' });
        } else rail.querySelector('[aria-current]')?.focus({ preventScroll: true });
      });
      item.append(link);
      return item;
    }));
    updateExploration();

    if (study.enabled && !state.read) {
      const chapterId = current.id;
      const mustSignIn = study.accounts && !user;
      const readButton = make('button', mustSignIn ? 'Entrar para salvar leitura' : 'Marcar capítulo como lido');
      readButton.type = 'button';
      readButton.className = 'chapter-read shadcn-surface';
      styleStudyButton(readButton);
      readButton.addEventListener('click', async () => {
        if (mustSignIn) return openAccount();
        const owner = user;
        readButton.disabled = true;
        try {
          const next = await confirmStudyReading(chapterId, progress);
          if (user !== owner) return;
          if (progress) next.soundEnabled = progress.soundEnabled;
          progress = next;
          restoreVisited(next);
          if (accountScreen) return;
          if (current.id !== chapterId || practice.active) drawDock();
          else {
            render();
            const gate = chapters.querySelector('.chapter-gate button');
            if (progress.canStartLesson && gate) {
              gate.focus({ preventScroll: true });
              gate.scrollIntoView({ block: 'nearest', inline: 'center' });
            } else selectedMilestone.querySelector('h2')?.focus({ preventScroll: true });
          }
        } catch (error) {
          if (user === owner && current.id === chapterId && readButton.isConnected) {
            status.textContent = error.message;
            status.hidden = false;
            readButton.disabled = false;
          }
        }
      });
      selectedMilestone.append(readButton);
    } else if (state.read) {
      const confirmation = make('p', 'Leitura confirmada');
      confirmation.className = 'chapter-read meta';
      selectedMilestone.append(confirmation);
    }
  }

  window.addEventListener('hashchange', render);
  window.addEventListener('popstate', render);
  if (previousStudyLink === '' && study.enabled && !location.hash) {
    const next = progress?.chapters.find(chapter => chapter.cycle === progress.activeCycle && !chapter.read);
    if (next) history.replaceState(history.state, '', '#' + next.id);
  }
  if (!location.hash && progress?.lastVisitedEventId) {
    history.replaceState(history.state, '', '#' + progress.lastVisitedEventId);
  }
  render();
}

initialize().catch(() => {
  status.hidden = false;
  status.textContent = 'Não foi possível carregar a cronologia. Recarregue a página para tentar novamente.';
});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
