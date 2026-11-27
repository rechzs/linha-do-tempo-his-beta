import { make } from './historical-content.js';

const route = '/api/study/';
const labels = { easy: 'Fácil', medium: 'Médio', hard: 'Difícil' };

async function api(path, payload) {
  const response = await fetch(route + path, payload === undefined ? undefined : {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(result?.error ?? 'Estudo indisponível. Tente novamente.');
    error.status = response.status;
    throw error;
  }
  return result;
}

function button(text, action, className = '') {
  const control = make('button', text);
  control.type = 'button';
  control.className = className;
  control.addEventListener('click', action);
  return control;
}

export async function loadStudyProgress() {
  try {
    return { enabled: true, progress: await api('progress') };
  } catch (error) {
    return { enabled: error.status !== 404, progress: null };
  }
}

export async function confirmStudyReading(id, progress) {
  const save = async () => {
    if (!progress) await api('bootstrap', {});
    return api('read', { chapterId: id });
  };
  return navigator.locks ? navigator.locks.request('history-timeline-reading', save) : save();
}

export function studyPrivacy(onDelete) {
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
  details.append(make('summary', 'Dados de estudo'), notice, button('Exportar progresso', manage(async () => {
    const data = await api('export');
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const link = make('a');
    link.href = url;
    link.download = 'history-timeline-progresso.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1_000);
  })), button('Excluir progresso', manage(async () => {
    if (!window.confirm('Excluir as leituras, sessões e revisões deste navegador?')) return;
    await api('delete', {});
    onDelete();
  })));
  return details;
}

export function createInlineStudy(panel, { onProgress, onExit, eventTitles }) {
  let stopClock = () => null;
  let advanceTimer;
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

  function close() {
    active = false;
    generation++;
    clearTimeout(advanceTimer);
    stopClock();
  }

  function exit() {
    close();
    onExit();
  }

  function screen(title) {
    clearTimeout(advanceTimer);
    stopClock();
    heading.textContent = title;
    notice.textContent = '';
    frame.replaceChildren();
    const header = make('header');
    header.className = 'study-header';
    header.append(heading, button('Voltar à leitura', exit, 'study-secondary'));
    panel.classList.add('study-inline');
    panel.replaceChildren(header, notice, frame);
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

  function summary(progress, unlocked) {
    screen(unlocked ? 'Próximo bloco liberado' : 'Prática concluída');
    if (unlocked) frame.append(make('p', 'Os próximos capítulos já estão disponíveis na linha do tempo.'));
    const { firstAttempt, delayedProbe, reviewsDue, cards } = progress.metrics;
    const stats = make('div');
    stats.className = 'study-metrics';
    stats.append(make('p', `Primeira tentativa · ${firstAttempt.correct}/${firstAttempt.total}`),
      make('p', delayedProbe.total ? `Sondagens após pelo menos 3 dias · ${delayedProbe.correct}/${delayedProbe.total}`
        : 'Sondagens após pelo menos 3 dias · sem respostas'),
      make('p', `Revisões disponíveis · ${reviewsDue}`));
    if (cards.length) {
      const stability = cards.reduce((sum, card) => sum + card.stabilityDays, 0) / cards.length;
      const recall = cards.reduce((sum, card) => sum + card.recallProbability, 0) / cards.length;
      const number = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
      stats.append(make('p', `Estabilidade média prevista · ${number.format(stability)} dias (${cards.length} cartões)`),
        make('p', `Probabilidade média de recordar hoje · ${number.format(recall * 100)}%`));
    }
    frame.append(stats);
    if (progress.canStartLesson) frame.append(button('Continuar estudo', event => lesson({}, event.currentTarget)));
    else if (unlocked) frame.append(button('Ler o próximo capítulo', () => {
      close();
      onExit(progress.chapters.find(chapter => chapter.cycle === progress.activeCycle)?.id);
    }));
  }

  let startedCycle = null;
  function lesson(payload, control) {
    return run(async () => {
      const item = await api('lesson', payload);
      return item ? () => question(item) : async () => {
        const progress = await api('progress');
        onProgress(progress);
        const unlocked = progress.activeCycle !== startedCycle;
        startedCycle = progress.activeCycle;
        summary(progress, unlocked);
      };
    }, control);
  }

  function start(progress) {
    close();
    active = true;
    startedCycle = progress.activeCycle;
    screen('Estudar');
    return lesson(progress.hasOpenLesson ? undefined : {});
  }

  function timer() {
    let elapsed = 0;
    let started = document.hidden ? null : performance.now();
    function visibility() {
      if (started !== null) elapsed += performance.now() - started;
      started = document.hidden ? null : performance.now();
    }
    document.addEventListener('visibilitychange', visibility);
    return () => {
      document.removeEventListener('visibilitychange', visibility);
      if (started !== null && !document.hidden) elapsed += performance.now() - started;
      started = null;
      return Math.round(elapsed) || null;
    };
  }

  function question(item) {
    screen('Prática');
    const { question: quiz } = item;
    const info = make('p', `Questão ${item.position} de ${item.total} · ${labels[item.difficulty]}`);
    const prompt = make('h3', quiz.prompt);
    prompt.id = 'study-prompt';
    const form = make('form');
    form.setAttribute('aria-labelledby', prompt.id);
    let answer = null;
    let activeMillis = null;
    const list = make('ol');
    list.className = 'study-options';
    const submit = make('button', 'Responder');
    submit.type = 'submit';
    submit.disabled = true;
    if (quiz.format === 'chronology') {
      list.setAttribute('aria-label', 'Ordem do mais antigo ao mais recente');
      answer = quiz.options.map((_, position) => position);
      submit.disabled = false;
      let dragged = null;
      const order = focus => {
        list.replaceChildren(...answer.map((index, position) => {
          const row = make('li');
          const label = quiz.options[index];
          row.draggable = true;
          row.addEventListener('dragstart', event => {
            dragged = index;
            event.dataTransfer.setData('text/plain', label);
            event.dataTransfer.effectAllowed = 'move';
          });
          row.addEventListener('dragend', () => { dragged = null; });
          row.addEventListener('dragover', event => {
            if (dragged !== null) event.preventDefault();
          });
          row.addEventListener('drop', event => {
            if (dragged === null) return;
            event.preventDefault();
            answer.splice(answer.indexOf(dragged), 1);
            answer.splice(position, 0, dragged);
            dragged = null;
            order();
          });
          const move = offset => {
            const next = position + offset;
            [answer[next], answer[position]] = [answer[position], answer[next]];
            order({ index, offset });
          };
          const up = button('↑', () => move(-1), 'study-secondary');
          const down = button('↓', () => move(1), 'study-secondary');
          up.setAttribute('aria-label', 'Subir: ' + label);
          down.setAttribute('aria-label', 'Descer: ' + label);
          up.disabled = position === 0;
          down.disabled = position === answer.length - 1;
          row.append(make('span', label), up, down);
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
      list.append(...quiz.options.map((text, index) => {
        const row = make('li');
        const label = make('label');
        const control = make('input');
        control.type = multiple ? 'checkbox' : 'radio';
        control.name = 'history-answer';
        control.addEventListener('change', () => {
          if (multiple) {
            if (control.checked) selection.add(index);
            else selection.delete(index);
            answer = [...selection];
            submit.disabled = selection.size === 0;
          } else {
            answer = index;
            submit.disabled = false;
          }
        });
        label.append(control, make('span', text));
        row.append(label);
        return row;
      }));
    }
    const submissionId = crypto.randomUUID();
    form.addEventListener('submit', event => {
      event.preventDefault();
      activeMillis ??= stopClock();
      void run(async () => {
        const outcome = await api('answer', { itemId: item.id, submissionId, answer, activeMillis });
        return () => feedback(outcome, quiz);
      }, submit);
    });
    form.append(list, submit);
    frame.append(info, prompt, form);
    stopClock = timer();
  }

  function feedback(result, quiz) {
    screen(result.correct ? 'Resposta correta' : 'Resposta incorreta');
    const block = make('div');
    block.className = result.correct ? 'study-result' : 'study-result study-miss';
    block.setAttribute('role', 'status');
    const answer = quiz.format === 'short' ? result.answer
      : (Array.isArray(result.answer) ? result.answer : [result.answer])
        .map(index => quiz.options[index]).join(quiz.format === 'chronology' ? ' → ' : ' · ');
    block.append(make('strong', answer), make('p', result.explanation));
    if (result.retryQueued) block.append(make('p', 'Você vai retomar este tema no fim da lição.'));
    if (result.spaced) block.append(make('p', 'Este cartão volta numa sessão futura.'));
    const action = button(result.finished ? 'Ver progresso' : 'Continuar', event => {
      clearTimeout(advanceTimer);
      lesson(undefined, event.currentTarget);
    });
    frame.append(block, action);
    if (result.eventIds.length) {
      const references = make('ul');
      for (const id of result.eventIds) {
        const name = eventTitles.get(id);
        if (!name) continue;
        const link = make('a', 'Rever na linha do tempo · ' + name);
        link.href = '#' + encodeURIComponent(id);
        link.addEventListener('click', exit);
        const row = make('li');
        row.append(link);
        references.append(row);
      }
      if (references.childElementCount) block.append(references);
    }
    if (!result.correct && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const wait = button('Pausar avanço automático', () => {
        clearTimeout(advanceTimer);
        wait.remove();
        action.focus();
      }, 'study-secondary');
      frame.append(wait);
      advanceTimer = setTimeout(() => action.click(), 12_000);
    }
  }

  return { start, close, get active() { return active; } };
}
