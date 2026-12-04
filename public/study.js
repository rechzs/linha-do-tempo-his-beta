import { drawFigure, make } from './historical-content.js';
import { correctAnswer } from './study-attempt.js';
import { icon, mountStudyChoices, mountStudyProgress, styleStudyButton } from './study-ui.js';

const route = '/api/study/';
const labels = { easy: 'Fácil', medium: 'Médio', hard: 'Difícil' };
const questionRequestTimeout = 12_000;

let accountScope = null;

async function api(path, payload, scope = accountScope, signal) {
  const headers = new Headers();
  if (scope) headers.set('X-Study-Account', scope);
  if (payload !== undefined) headers.set('Content-Type', 'application/json');
  const response = await fetch(route + path, {
    method: payload === undefined ? 'GET' : 'POST',
    headers, body: payload === undefined ? undefined : JSON.stringify(payload), signal,
  });
  const result = await response.json().catch(() => {
    if (signal?.aborted) throw signal.reason;
    if (response.ok) throw new Error('O servidor enviou uma resposta inesperada.');
    return null;
  });
  if (!response.ok) {
    const error = new Error(result?.error ?? 'Estudo indisponível. Tente novamente.');
    error.status = response.status;
    if (result?.code === 'study_account_changed') location.reload();
    throw error;
  }
  return result;
}

function button(text, action, className = '') {
  const control = make('button', text);
  control.type = 'button';
  control.className = className;
  styleStudyButton(control, className === 'study-secondary' ? 'outline' : 'default');
  control.addEventListener('click', action);
  return control;
}

export function studyReportButton(target, onOpen, subject) {
  const wrapper = make('div');
  wrapper.className = 'study-report';
  const dialog = make('dialog');
  dialog.className = 'study-report-dialog shadcn-surface';
  const title = make('h2', 'Relatar um problema');
  title.id = 'study-report-' + crypto.randomUUID();
  dialog.setAttribute('aria-labelledby', title.id);
  const trigger = button('', () => {
    onOpen?.();
    dialog.showModal();
  }, 'study-report-trigger');
  trigger.append(icon('flag'));
  trigger.setAttribute('aria-label', subject ? 'Relatar um problema em ' + subject : 'Relatar um problema neste cartão');
  trigger.title = 'Relatar um problema';

  const form = make('form');
  const categoryLabel = make('label', 'Categoria');
  const category = make('select');
  category.required = true;
  for (const [value, text] of [
    ['', 'Selecione uma categoria'],
    ['platform', 'Erro na plataforma'],
    ['concept', 'Erro conceitual'],
    ['visibility', 'Não consigo visualizar o conteúdo'],
  ]) {
    const option = make('option', text);
    option.value = value;
    category.append(option);
  }
  categoryLabel.append(category);
  const explanationLabel = make('label', 'Explique melhor');
  const description = make('textarea');
  description.rows = 4;
  description.setAttribute('aria-required', 'true');
  description.maxLength = 1000;
  description.placeholder = 'Escreva pelo menos 5 palavras';
  explanationLabel.append(description);
  const message = make('p');
  message.setAttribute('role', 'status');
  message.id = title.id + '-status';
  description.setAttribute('aria-describedby', message.id);
  const result = make('span');
  result.className = 'study-report-result';
  result.setAttribute('role', 'status');
  const actions = make('div');
  actions.className = 'study-report-actions';
  const cancel = button('Cancelar', () => dialog.close(), 'study-secondary');
  const send = make('button', 'Enviar');
  send.type = 'submit';
  styleStudyButton(send);
  actions.append(cancel, send);
  form.append(categoryLabel, explanationLabel, message, actions);
  dialog.append(title, form);
  wrapper.append(trigger, dialog, result);
  let reportId = crypto.randomUUID();
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (send.disabled) return;
    result.textContent = '';
    const value = description.value.trim();
    if ((value.match(/[\p{L}\p{N}]+(?:[-’'][\p{L}\p{N}]+)*/gu)?.length ?? 0) < 5) {
      message.textContent = 'Escreva mais um pouco...';
      description.setAttribute('aria-invalid', 'true');
      description.focus();
      return;
    }
    message.textContent = '';
    description.removeAttribute('aria-invalid');
    send.disabled = true;
    try {
      await api('report', { ...target, reportId, category: category.value, description: value });
      form.reset();
      reportId = crypto.randomUUID();
      result.textContent = 'Relato enviado.';
      dialog.close();
    } catch (error) {
      message.textContent = error.message;
    } finally {
      send.disabled = false;
    }
  });
  description.addEventListener('input', () => {
    if (description.hasAttribute('aria-invalid')) {
      description.removeAttribute('aria-invalid');
      message.textContent = '';
    }
  });
  return wrapper;
}

function drawQuestionExcerpt(excerpt) {
  const figure = make('figure');
  figure.className = 'study-source study-excerpt';
  const credit = make('figcaption', excerpt.attribution);
  credit.id = 'study-excerpt-credit';
  if (/^https:\/\//i.test(excerpt.sourceUrl ?? '')) {
    const link = make('a', 'Consultar fonte');
    link.href = excerpt.sourceUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    credit.append(' · ', link);
  }
  figure.append(...excerpt.paragraphs.map(paragraph => make('p', paragraph)), credit);
  return figure;
}

export async function loadStudyProgress(initial = false) {
  let account;
  try {
    account = await api('account', undefined, null);
  } catch (error) {
    if (error.status !== 404) return { enabled: true, accounts: true, unavailable: true, user: null, progress: null };
  }
  const user = account?.user ?? null;
  if (initial && account) accountScope = user?.id ?? 'anonymous';
  if (account && (!user || (accountScope && user.id !== accountScope))) {
    return { enabled: true, accounts: true, user, progress: null };
  }
  try {
    const progress = await api('progress');
    return { enabled: true, accounts: Boolean(account), user, progress };
  } catch (error) {
    return { enabled: error.status !== 404, accounts: Boolean(account), user, progress: null };
  }
}

export const loadStudyChapter = id => api('chapter/' + encodeURIComponent(id));
export const saveStudyVisit = eventId => api('visit', { eventId });
export const setStudyCardAccess = enabled => api('unlock-cards', { enabled });
export const saveStudySound = soundEnabled => api('preferences', { soundEnabled });

export async function confirmStudyReading(id, progress) {
  const scope = accountScope;
  const save = async () => {
    if (!progress) await api('bootstrap', {}, scope);
    return api('read', { chapterId: id }, scope);
  };
  return navigator.locks ? navigator.locks.request('history-timeline-reading', save) : save();
}

function field(name, text, type, autocomplete) {
  const label = make('label', text);
  const input = make('input');
  input.name = name;
  input.type = type;
  input.autocomplete = autocomplete;
  input.required = true;
  input.maxLength = type === 'email' ? 254 : type === 'password' ? 128 : 100;
  if (type === 'password') input.minLength = 8;
  label.append(input);
  return label;
}

export function showStudyAccount(panel, user, onChange, onExit, initialMode = 'sign-in') {
  const heading = make('h2');
  const header = make('header');
  const frame = make('div');
  const notice = make('p');
  heading.tabIndex = -1;
  header.className = 'study-header';
  frame.className = 'study-frame';
  notice.setAttribute('role', 'status');
  header.append(heading, button('Voltar à leitura', onExit, 'study-secondary'));
  panel.classList.add('study-inline', 'shadcn-surface');
  panel.replaceChildren(header, frame);
  panel.scrollIntoView({ block: 'start' });

  async function submit(control, route, payload) {
    control.disabled = true;
    notice.textContent = 'Carregando…';
    try {
      const signingIn = route === 'sign-in' || route === 'sign-up';
      const result = await api(route, payload, signingIn ? null : accountScope);
      if (signingIn) accountScope = result.user.id;
      if (result.signedOut || result.deleted) accountScope = 'anonymous';
      if (result.changed) {
        control.form?.reset();
        notice.textContent = 'Senha alterada.';
      } else await onChange(result);
    } catch (error) {
      notice.textContent = error.message;
    } finally {
      control.disabled = false;
    }
  }

  function show(mode) {
    const creating = mode === 'sign-up';
    const editing = mode === 'password';
    const deleting = mode === 'delete-account';
    const title = creating ? 'Criar conta' : editing ? 'Trocar senha' : deleting ? 'Excluir conta' : 'Entrar';
    heading.textContent = user && !editing && !deleting ? 'Minha conta' : title;
    frame.replaceChildren();
    notice.textContent = '';
    if (user && !editing && !deleting) {
      frame.append(make('p', user.name), make('p', user.email),
        button('Sair', event => submit(event.currentTarget, 'sign-out', {})), notice);
      heading.focus({ preventScroll: true });
      return;
    }

    const form = make('form');
    form.className = 'study-account-form';
    if (creating) form.append(field('name', 'Nome', 'text', 'name'));
    if (!user) form.append(field('email', 'E-mail', 'email', 'email'));
    if (editing) {
      form.append(field('currentPassword', 'Senha atual', 'password', 'current-password'),
        field('newPassword', 'Nova senha (pelo menos 8 caracteres)', 'password', 'new-password'));
    } else {
      form.append(field('password', deleting ? 'Confirme sua senha' : 'Senha (pelo menos 8 caracteres)',
        'password', creating ? 'new-password' : 'current-password'));
    }
    const action = make('button', deleting ? 'Excluir conta definitivamente' : title);
    action.type = 'submit';
    styleStudyButton(action, deleting ? 'destructive' : 'default');
    if (deleting) {
      action.classList.add('study-destructive');
      frame.append(make('p', 'Sua conta, leituras, tentativas e revisões serão apagadas permanentemente.'));
    }
    form.append(action);
    form.addEventListener('submit', event => {
      event.preventDefault();
      void submit(action, mode, Object.fromEntries(new FormData(form)));
    });
    frame.append(form, notice);
    if (!user) frame.append(button(creating ? 'Já tenho conta' : 'Criar uma conta',
      () => show(creating ? 'sign-in' : 'sign-up'), 'study-secondary'));
    heading.focus({ preventScroll: true });
  }
  show(initialMode);
}

export function studyPrivacy({ openAccount, onDelete }) {
  const details = make('details');
  details.className = 'study-privacy';
  details.hidden = true;
  const notice = make('p');
  notice.setAttribute('role', 'status');
  const manage = action => async event => {
    const control = event.currentTarget;
    control.disabled = true;
    notice.textContent = '';
    try { await action(); }
    catch (error) { notice.textContent = error.message; }
    finally { control.disabled = false; }
  };
  const password = button('Trocar senha', () => openAccount('password'));
  const account = button('Excluir conta', () => openAccount('delete-account'));
  const progress = button('Excluir progresso', manage(async () => {
    if (!window.confirm('Excluir permanentemente suas leituras, sessões e revisões?')) return;
    await api('delete', {});
    onDelete();
  }));
  details.append(make('summary', 'Dados e conta'), notice, button('Exportar dados em JSON', manage(async () => {
    const data = await api('export');
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const link = make('a');
    link.href = url;
    link.download = 'history-timeline-dados.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1_000);
  })), password, account, progress);
  return {
    element: details,
    update(user, savedProgress) {
      details.hidden = !user && !savedProgress;
      password.hidden = !user;
      account.hidden = !user;
      progress.hidden = Boolean(user);
    },
  };
}

export function createInlineStudy(panel, { onProgress, onLessonOpened, onExit, eventTitles, canReport, playSound }) {
  let stopClock = () => null;
  let unmountChoices = () => {};
  let prefetchedImage;
  let generation = 0;
  let active = false;
  const frame = make('div');
  frame.className = 'study-frame';
  const notice = make('p');
  notice.className = 'study-notice';
  notice.setAttribute('role', 'status');
  const heading = make('h2');
  heading.id = 'study-heading';
  heading.tabIndex = -1;
  const progressBar = make('div');
  const showProgress = mountStudyProgress(progressBar);
  let lessonTotal = 0;

  function clearChoices() {
    unmountChoices();
    unmountChoices = () => {};
  }

  function close() {
    active = false;
    generation++;
    panel.classList.remove('study-lesson');
    panel.removeAttribute('data-study-result');
    prefetchedImage = null;
    clearChoices();
    stopClock();
  }

  function exit() {
    close();
    onExit();
  }

  function screen(title) {
    clearChoices();
    stopClock();
    heading.textContent = title;
    notice.textContent = '';
    frame.replaceChildren();
    const header = make('header');
    header.className = 'study-header';
    header.append(heading, button('Voltar à leitura', exit, 'study-secondary'));
    panel.removeAttribute('data-study-result');
    panel.classList.add('study-inline', 'study-lesson', 'shadcn-surface');
    panel.replaceChildren(header, progressBar, notice, frame);
    heading.focus({ preventScroll: true });
    panel.scrollIntoView({ block: 'start' });
  }

  async function run(task, control) {
    if (control) control.disabled = true;
    const turn = generation;
    notice.textContent = 'Carregando…';
    try {
      const apply = await task();
      if (active && turn === generation) {
        notice.textContent = '';
        await apply?.();
      }
    } catch (error) {
      if (active && turn === generation) notice.textContent = error.message;
    } finally {
      if (control) control.disabled = false;
    }
  }

  function showExperience(experience) {
    if (!experience) return;
    const reward = make('section');
    reward.className = 'study-experience';
    const heading = make('h3', 'XP da lição');
    const total = make('strong');
    total.className = 'study-experience-total';
    const value = make('span', '0 XP');
    value.dataset.slot = 'experience-counter';
    value.setAttribute('aria-hidden', 'true');
    const finalValue = make('span', `${experience.total} XP ganhos`);
    finalValue.className = 'sr-only';
    total.append(icon('bolt'), value, finalValue);
    const breakdown = make('dl');
    for (const [label, points] of [
      ['Dificuldade', experience.difficulty], ['Acertos', experience.accuracy],
      ['Velocidade', experience.speed], ['Estabilidade', experience.stability],
    ]) {
      const line = make('div');
      line.append(make('dt', label), make('dd', '+' + points));
      breakdown.append(line);
    }
    reward.append(heading, total, breakdown);
    frame.append(reward);

    const update = points => { value.textContent = points + ' XP'; };
    if (experience.total > 0) playSound('xp');
    if (experience.total === 0 || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      update(experience.total);
      return;
    }
    const start = performance.now();
    function tick(now) {
      if (!reward.isConnected) return;
      const fraction = Math.min(1, (now - start) / 650);
      const eased = 1 - (1 - fraction) ** 2;
      update(Math.floor(experience.total * eased));
      if (fraction < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function summary(progress, unlocked, experience) {
    screen(unlocked ? 'Próximo bloco liberado' : 'Prática concluída');
    showExperience(experience);
    if (unlocked) frame.append(make('p', 'Os próximos capítulos já estão disponíveis na linha do tempo.'));
    const { firstAttempt, delayedProbe, delayedReview = delayedProbe, reviewsDue, cards } = progress.metrics;
    const stats = make('div');
    stats.className = 'study-metrics';
    stats.append(make('p', `Primeira tentativa · ${firstAttempt.correct}/${firstAttempt.total}`),
      make('p', delayedReview.total ? `Revisões após pelo menos 3 dias · ${delayedReview.correct}/${delayedReview.total}`
        : 'Revisões após pelo menos 3 dias · sem respostas'),
      make('p', `Revisões disponíveis · ${reviewsDue}`));
    if (cards.length) {
      const stability = cards.reduce((sum, card) => sum + card.stabilityDays, 0) / cards.length;
      const recall = cards.reduce((sum, card) => sum + card.recallProbability, 0) / cards.length;
      const number = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
      stats.append(make('p', `Estabilidade média prevista · ${number.format(stability)} dias (${cards.length} cartões)`),
        make('p', `Probabilidade média de recordar hoje · ${number.format(recall * 100)}%`));
    }
    frame.append(stats);
    if (progress.canStartLesson) frame.append(button('Continuar estudo', event => {
      playSound('start');
      lessonTotal = 0;
      screen('Estudar');
      progressBar.hidden = true;
      lesson({}, event.currentTarget);
    }));
    else if (unlocked) frame.append(button('Ler o próximo capítulo', () => {
      close();
      onExit(progress.chapters.find(chapter => chapter.cycle === progress.activeCycle)?.id);
    }));
  }

  let startedCycle = null;
  function lesson(payload, control) {
    return run(async () => {
      const item = await api('lesson', payload);
      if (item) return () => {
        onLessonOpened();
        question(item);
      };
      const progress = await api('progress');
      return () => applySummary(progress);
    }, control);
  }

  function applySummary(progress, experience) {
    onProgress(progress);
    const unlocked = progress.activeCycle !== null && progress.activeCycle !== startedCycle;
    startedCycle = progress.activeCycle;
    summary(progress, unlocked, experience);
  }

  function start(progress) {
    close();
    active = true;
    startedCycle = progress.activeCycle;
    lessonTotal = 0;
    playSound('start');
    screen('Estudar');
    progressBar.hidden = true;
    return lesson(progress.hasOpenLesson ? undefined : {});
  }

  function timer() {
    let elapsed = 0;
    let started = document.hidden ? null : performance.now();
    let pageHidden = false;
    function visibility(event) {
      if (event.type === 'pagehide') pageHidden = true;
      if (event.type === 'pageshow') pageHidden = false;
      const now = performance.now();
      if (started !== null) elapsed += now - started;
      started = document.hidden || pageHidden ? null : now;
    }
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', visibility);
    window.addEventListener('pageshow', visibility);
    return () => {
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pagehide', visibility);
      window.removeEventListener('pageshow', visibility);
      if (started !== null && !document.hidden && !pageHidden) elapsed += performance.now() - started;
      started = null;
      return Math.round(elapsed) || null;
    };
  }

  function question(item, preview = false) {
    screen('Prática');
    progressBar.hidden = false;
    lessonTotal = item.total;
    showProgress(item.position - 1, item.total);
    const { question: quiz } = item;
    const info = make('div');
    info.className = 'study-report-heading';
    info.append(make('p', `Questão ${item.position} · ${labels[item.difficulty]}`));
    const prompt = make('h3', quiz.prompt);
    prompt.id = 'study-prompt';
    const form = make('form');
    form.setAttribute('aria-labelledby', prompt.id);
    let answer = null;
    let activeMillis;
    const isChoice = quiz.format === 'choice' || quiz.format === 'multiple';
    const list = make(isChoice ? 'div' : 'ol');
    list.className = isChoice ? 'study-choices' : 'study-options';
    const submit = make('button', 'Responder');
    submit.type = 'submit';
    styleStudyButton(submit);
    submit.disabled = true;
    if (quiz.format === 'chronology') {
      list.classList.add('study-order');
      list.setAttribute('aria-label', 'Ordem do mais antigo ao mais recente');
      if (quiz.allowsEqualRank) {
        const guidance = make('p', 'Quando dois marcos tiverem a mesma data na escala pedida, você pode trocar a ordem entre eles.');
        guidance.id = 'study-chronology-guidance';
        list.setAttribute('aria-describedby', guidance.id);
        form.append(guidance);
      }
      answer = quiz.options.map((_, position) => position);
      submit.disabled = false;
      const order = focus => {
        list.replaceChildren(...answer.map((index, position) => {
          const row = make('li');
          const label = quiz.options[index];
          const handle = icon('grip');
          handle.classList.add('study-drag-handle');
          let pointerId = null;
          let over = null;
          const targetRow = event => {
            const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('li');
            return target?.parentElement === list ? target : null;
          };
          const clearDrag = () => {
            pointerId = null;
            over?.classList.remove('study-drop-target');
            over = null;
            row.classList.remove('study-dragging');
          };
          handle.addEventListener('pointerdown', event => {
            if (!event.isPrimary || event.button !== 0 || pointerId !== null) return;
            pointerId = event.pointerId;
            handle.setPointerCapture(pointerId);
            row.classList.add('study-dragging');
          });
          handle.addEventListener('pointermove', event => {
            if (event.pointerId !== pointerId) return;
            over?.classList.remove('study-drop-target');
            over = targetRow(event);
            if (over !== row) over?.classList.add('study-drop-target');
          });
          handle.addEventListener('pointerup', event => {
            if (event.pointerId !== pointerId) return;
            const target = targetRow(event);
            const destination = target ? [...list.children].indexOf(target) : position;
            clearDrag();
            if (destination === position) return;
            answer.splice(position, 1);
            answer.splice(destination, 0, index);
            order();
          });
          handle.addEventListener('lostpointercapture', clearDrag);
          const move = offset => {
            const next = position + offset;
            [answer[next], answer[position]] = [answer[position], answer[next]];
            order({ index, offset });
          };
          const up = button('', () => move(-1), 'study-secondary');
          const down = button('', () => move(1), 'study-secondary');
          up.append(icon('up'));
          down.append(icon('down'));
          up.setAttribute('aria-label', 'Subir: ' + label);
          down.setAttribute('aria-label', 'Descer: ' + label);
          up.disabled = position === 0;
          down.disabled = position === answer.length - 1;
          row.append(handle, make('span', label), up, down);
          if (focus?.index === index) queueMicrotask(() => {
            const focused = focus.offset < 0 ? up : down;
            (focused.disabled ? (focused === up ? down : up) : focused).focus();
          });
          return row;
        }));
      };
      order();
    } else if (quiz.format === 'short') {
      const row = make('li');
      const label = make('label', 'Resposta curta');
      label.className = 'study-short-answer';
      const control = make('input');
      control.type = 'text';
      control.dataset.slot = 'input';
      control.maxLength = 100;
      control.autocomplete = 'off';
      control.addEventListener('input', () => {
        answer = control.value;
        submit.disabled = !answer.trim();
      });
      label.append(control);
      row.append(label);
      list.append(row);
    } else {
      const multiple = quiz.format === 'multiple';
      const selection = new Set();
      list.setAttribute('role', 'group');
      list.setAttribute('aria-label', multiple ? 'Selecione todas as alternativas corretas' : 'Escolha uma alternativa');
      unmountChoices = mountStudyChoices(list, quiz.options, multiple, (index, control) => {
        if (submitting) return;
        if (multiple) {
          const selected = !selection.delete(index);
          if (selected) selection.add(index);
          answer = [...selection];
          control.dataset.selected = String(selected);
          control.setAttribute('aria-pressed', String(selected));
          submit.disabled = selection.size === 0;
        } else {
          answer = index;
          for (const choice of list.children) delete choice.dataset.selected;
          control.dataset.selected = 'true';
          void submitAnswer();
        }
      });
      if (multiple) {
        const instructions = make('p', 'Selecione todas as alternativas corretas.');
        instructions.className = 'study-instructions';
        form.append(instructions);
      }
    }

    const submissionId = crypto.randomUUID();
    const scope = accountScope;
    let submitting = false;
    let presenting;
    let eligible = item.timingEligible;
    let imageReady = !quiz.image;
    const startClock = () => {
      if (eligible && imageReady && form.isConnected && activeMillis === undefined) {
        stopClock = timer();
      }
    };

    function present() {
      if (!preview) return Promise.resolve(true);
      presenting ??= api('lesson', undefined, scope, AbortSignal.timeout(questionRequestTimeout)).then(current => {
        if (current?.id !== item.id) {
          if (form.isConnected) {
            if (current) question(current);
            else lesson(undefined);
          }
          return false;
        }
        eligible = current.timingEligible;
        startClock();
        return true;
      }).catch(error => {
        presenting = undefined;
        throw error;
      });
      return presenting;
    }

    async function submitAnswer() {
      if (submitting || answer === null) return;
      const local = item.reveal;
      const correct = local ? correctAnswer({ ...quiz, ...local }, answer) : null;
      if (local && correct === null) {
        notice.textContent = 'Confira a resposta e tente novamente.';
        return;
      }
      submitting = true;
      form.inert = true;
      notice.textContent = '';
      if (activeMillis === undefined) activeMillis = stopClock();
      const save = async () => {
        if (!await present()) return null;
        return api('answer', { itemId: item.id, submissionId, answer, activeMillis, prefetch: true },
          scope, AbortSignal.timeout(questionRequestTimeout));
      };
      if (local) {
        feedback({ ...local, correct, chronologyGroups: local.equivalentGroups }, item, form, answer, save);
        return;
      }
      try {
        const outcome = await save();
        if (outcome && form.isConnected) feedback(outcome, item, form, answer);
      } catch (error) {
        if (form.isConnected) {
          notice.textContent = error.message;
          submitting = false;
          form.inert = false;
        }
      }
    }

    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!submit.disabled) void submitAnswer();
    });
    form.append(list);
    if (quiz.format !== 'choice') form.append(submit);
    if (canReport()) {
      info.append(studyReportButton({ itemId: item.id }, () => {
        stopClock();
        stopClock = () => null;
        activeMillis = null;
      }));
    }
    frame.append(info, prompt);
    const sourceLabels = [];
    if (quiz.excerpt) {
      frame.append(drawQuestionExcerpt(quiz.excerpt));
      sourceLabels.push('study-excerpt-credit');
    }
    stopClock = () => null;
    const source = quiz.image && drawFigure(quiz.image, 'eager');
    const cached = prefetchedImage?.src === source?.querySelector('img')?.src ? prefetchedImage : null;
    prefetchedImage = null;
    if (source) {
      if (cached?.complete && cached.naturalWidth) {
        const image = source.querySelector('img');
        cached.alt = image.alt;
        cached.width = image.width;
        cached.height = image.height;
        image.replaceWith(cached);
      }
      source.className = 'study-source';
      source.id = 'study-question-source';
      sourceLabels.push(source.id);
      frame.append(source);
      const image = source.querySelector('img');
      imageReady = image.complete && Boolean(image.naturalWidth);
      if (!imageReady) image.addEventListener('load', () => {
        imageReady = true;
        startClock();
      }, { once: true });
    }
    if (sourceLabels.length) form.setAttribute('aria-describedby', sourceLabels.join(' '));
    frame.append(form);
    prompt.tabIndex = -1;
    prompt.focus({ preventScroll: true });
    if (preview) void present().catch(() => {});
    else startClock();
  }

  function feedback(result, item, form, picked, save) {
    const { question: quiz, id } = item;
    notice.textContent = '';
    panel.dataset.studyResult = result.correct ? 'correct' : 'incorrect';
    playSound(result.correct ? 'victory' : 'miss');
    showProgress(item.position, lessonTotal);
    const correct = new Set(Array.isArray(result.answer) ? result.answer : [result.answer]);
    const selected = new Set(Array.isArray(picked) ? picked : [picked]);
    for (const option of form.querySelectorAll('[data-option]')) {
      const index = Number(option.dataset.option);
      if (correct.has(index)) option.dataset.feedback = 'correct';
      else if (selected.has(index)) option.dataset.feedback = 'incorrect';
    }
    const block = make('div');
    block.className = result.correct ? 'study-result' : 'study-result study-miss';
    const title = make('h4', result.correct ? 'Resposta correta' : 'Resposta incorreta');
    title.tabIndex = -1;
    title.prepend(icon(result.correct ? 'check' : 'close'));
    let answer;
    if (quiz.format === 'short') answer = result.answer;
    else if (result.chronologyGroups) {
      answer = result.chronologyGroups.map(group => group.map(index => quiz.options[index]).join(' e ')).join(' → ');
    } else {
      answer = [...correct].map(index => quiz.options[index]).join(quiz.format === 'chronology' ? ' → ' : ' · ');
    }
    block.append(title, make('strong', answer), make('p', result.explanation));
    if (canReport()) block.append(studyReportButton({ itemId: id }));
    const followUp = make('p');
    followUp.hidden = true;
    block.append(followUp);
    let confirmed;
    let completedProgress;
    let saving = false;
    let advanceRequested = false;
    function advance() {
      if (confirmed.next) question(confirmed.next, true);
      else if (confirmed.finished) {
        playSound('seal');
        if (completedProgress) applySummary(completedProgress, confirmed.experience);
        else run(async () => {
          const progress = await api('progress');
          return () => applySummary(progress, confirmed.experience);
        }, action);
      } else lesson(undefined, action);
    }
    function confirm(outcome) {
      confirmed = outcome;
      notice.textContent = outcome.correct === result.correct ? '' : 'Outra aba já registrou uma resposta para esta questão.';
      showProgress(item.position, outcome.next?.total ?? lessonTotal);
      const image = outcome.next?.question.image;
      prefetchedImage = image ? new Image() : null;
      if (image) prefetchedImage.src = image.path;
      followUp.textContent = outcome.retryQueued ? 'Você vai retomar este tema no fim da lição.'
        : outcome.spaced ? 'Este cartão volta numa sessão futura.' : '';
      followUp.hidden = !followUp.textContent;
      linkEvents(outcome.eventIds);
      action.textContent = outcome.finished ? 'Ver progresso' : 'Próxima questão';
      if (outcome.finished) void api('progress').then(progress => { completedProgress = progress; }).catch(() => {});
      if (advanceRequested) advance();
    }
    async function persist() {
      saving = true;
      try {
        const outcome = await save();
        if (outcome && block.isConnected) confirm(outcome);
      } catch (error) {
        if (block.isConnected) {
          advanceRequested = false;
          const message = error instanceof TypeError || error.name === 'TimeoutError'
            ? 'Confira sua conexão e tente novamente.' : error.message;
          notice.textContent = 'O salvamento da resposta ainda não foi confirmado. ' + message;
          action.textContent = 'Tentar salvar novamente';
        }
      } finally {
        saving = false;
      }
    }
    const action = button(result.finished ? 'Ver progresso' : 'Próxima questão', () => {
      if (confirmed) return advance();
      if (!saving) {
        notice.textContent = '';
        void persist();
        return;
      }
      advanceRequested = true;
      notice.textContent = 'Salvando tentativa…';
    });
    action.classList.add('study-next');
    block.append(action);
    frame.append(block);
    title.focus({ preventScroll: true });
    block.scrollIntoView({ block: 'nearest' });
    const references = make('ul');
    references.hidden = true;
    function linkEvents(eventIds) {
      for (const eventId of eventIds) {
        const name = eventTitles.get(eventId);
        if (!name) continue;
        const link = make('a', 'Rever na linha do tempo · ' + name);
        link.href = '#' + encodeURIComponent(eventId);
        link.addEventListener('click', exit);
        const row = make('li');
        row.append(link);
        references.append(row);
      }
      references.hidden = !references.childElementCount;
    }
    block.append(references);
    if (save) void persist();
    else confirm(result);
  }

  return { start, close, get active() { return active; } };
}
