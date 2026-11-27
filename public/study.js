import { drawBody, make } from './historical-content.js';

const route = '/api/study/';
const params = new URLSearchParams(location.search);
const initial = params.get('estudo');
const labels = { easy: 'Fácil', medium: 'Médio', hard: 'Difícil' };

async function api(path, payload) {
  const response = await fetch(route + path, payload === undefined ? undefined : {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error(result?.error ?? 'Estudo indisponível. Tente novamente.');
  return result;
}

function button(text, action, className = '') {
  const control = make('button', text);
  control.type = 'button';
  control.className = className;
  control.addEventListener('click', action);
  return control;
}

function saveUrl(chapter) {
  const url = new URL(location.href);
  if (chapter === null) url.searchParams.delete('estudo');
  else url.searchParams.set('estudo', chapter);
  history.replaceState(history.state, '', url);
}

async function mount() {
  const availability = await fetch(route + 'progress', { cache: 'no-store' });
  if (![200, 401].includes(availability.status)) return;
  let progress = availability.ok ? await availability.json() : null;
  const titles = fetch('/events.json').then(response => response.json())
    .then(entries => new Map(entries.map(entry => [entry.id, entry.title]))).catch(() => new Map());

  let stopClock = () => null;
  let advanceTimer;
  let reversed = 0;
  const open = button('Estudar', () => show(), 'study-open');
  open.setAttribute('aria-haspopup', 'dialog');
  const dialog = make('dialog');
  dialog.className = 'study-dialog';
  dialog.setAttribute('aria-labelledby', 'study-heading');
  const header = make('header');
  header.className = 'study-header';
  const frame = make('div');
  frame.className = 'study-frame';
  const notice = make('p');
  notice.className = 'study-notice';
  notice.setAttribute('role', 'status');
  const heading = make('h2');
  heading.id = 'study-heading';
  heading.tabIndex = -1;
  header.append(heading, button('Fechar', () => dialog.close(), 'study-secondary'));
  dialog.append(header, notice, frame);
  document.body.append(open, dialog);

  dialog.addEventListener('close', () => {
    reversed++;
    clearTimeout(advanceTimer);
    stopClock();
    saveUrl(null);
    open.focus();
  });

  function screen(title, chapter = '') {
    clearTimeout(advanceTimer);
    stopClock();
    heading.textContent = title;
    notice.textContent = '';
    frame.replaceChildren();
    dialog.scrollTop = 0;
    saveUrl(chapter);
    heading.focus({ preventScroll: true });
  }

  async function run(task, control) {
    if (control) control.disabled = true;
    const turn = reversed;
    notice.textContent = 'Carregando…';
    try {
      const apply = await task();
      if (dialog.open && turn === reversed) {
        notice.textContent = '';
        await apply?.();
      }
    } catch (error) {
      if (dialog.open && turn === reversed) notice.textContent = error.message;
    } finally {
      if (control) control.disabled = false;
    }
  }

  async function dashboard() {
    screen('Estudo');
    const names = await titles;
    if (!dialog.open) return;
    const { activeCycle, chapters, canStartLesson, hasOpenLesson, probeAvailable, metrics } = progress;
    const current = chapters.filter(chapter => chapter.cycle === activeCycle);
    const count = current.filter(chapter => chapter.read).length;
    const intro = make('p', current.length
      ? `Ciclo ${activeCycle + 1} · ${count} de ${current.length} leituras confirmadas`
      : 'Todos os ciclos estudados.');
    const meter = make('progress');
    meter.max = current.length || 1;
    meter.value = current.length ? count : 1;
    meter.setAttribute('aria-label', 'Leituras do ciclo');
    const action = hasOpenLesson
      ? button('Retomar prática', event => lesson('lesson', undefined, event.currentTarget))
      : button(canStartLesson ? 'Começar prática' : probeAvailable && !metrics.reviewsDue ? 'Testar lembrança' : 'Revisar cartões', event => lesson('lesson', {}, event.currentTarget));
    action.disabled = !hasOpenLesson && !canStartLesson && !metrics.reviewsDue && !probeAvailable;
    const list = make('ol');
    list.className = 'study-chapters';
    for (const chapter of chapters) {
      const row = make('li');
      const label = names.get(chapter.id) ?? `Capítulo ${chapters.indexOf(chapter) + 1}`;
      const link = button(label, event => reading(chapter.id, event.currentTarget), 'study-chapter');
      link.disabled = !chapter.accessible;
      const status = !chapter.accessible ? 'Bloqueado' : chapter.mastered ? 'Concluído' : chapter.read ? 'Lido' : 'Disponível';
      row.append(link, make('small', status));
      list.append(row);
    }
    const stats = make('div');
    stats.className = 'study-metrics';
    const { firstAttempt, delayedProbe, reviewsDue, cards } = metrics;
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
    const privacy = make('details');
    privacy.append(make('summary', 'Meu progresso'), make('p', 'O progresso fica associado a este navegador.'),
      button('Exportar', event => run(async () => {
        const data = await api('export');
        return () => {
          const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
          const link = make('a');
          link.href = url;
          link.download = 'history-timeline-progresso.json';
          link.click();
          setTimeout(() => URL.revokeObjectURL(url), 1_000);
        };
      }, event.currentTarget), 'study-secondary'),
      button('Excluir progresso', () => {
        screen('Excluir progresso?');
        frame.append(make('p', 'As leituras, sessões e revisões deste navegador serão apagadas.'),
          button('Manter progresso', dashboard, 'study-secondary'),
          button('Excluir definitivamente', event => run(async () => {
            await api('delete', {});
            return () => { progress = null; welcome(); };
          }, event.currentTarget)));
      }, 'study-secondary'));
    frame.append(intro, meter, action, list, stats, privacy);
  }

  function reading(id, control) {
    return run(async () => {
      const entries = await api('chapter/' + encodeURIComponent(id));
      return () => {
        screen(entries[0].title, id);
        frame.append(button('Voltar aos capítulos', dashboard, 'study-secondary'));
        for (const [index, entry] of entries.entries()) {
          if (index > 0) frame.append(make('h3', entry.title));
          frame.append(drawBody(entry));
        }
        const chapter = progress.chapters.find(row => row.id === id);
        if (!chapter.read) frame.append(button('Marcar como lido', event => run(async () => {
          progress = await api('read', { chapterId: id });
          return dashboard;
        }, event.currentTarget)));
      };
    }, control);
  }

  function welcome(deep = null) {
    screen('Estudo', deep ?? '');
    frame.append(make('p', 'Leia os capítulos do ciclo, pratique e volte quando houver revisões.'),
      button('Começar a estudar', event => run(async () => {
        progress = await api('bootstrap', {});
        return async () => {
          await dashboard();
          if (deep) await reading(deep);
        };
      }, event.currentTarget)));
  }

  async function show(deep = null) {
    if (!dialog.open) dialog.showModal();
    if (!progress) return welcome(deep);
    screen('Estudo', deep ?? '');
    await run(async () => {
      progress = await api('progress');
      return async () => {
        await dashboard();
        if (deep) await reading(deep);
      };
    });
  }

  function lesson(method, body, control) {
    return run(async () => {
      const item = await api(method, body);
      return item ? () => question(item) : async () => {
        progress = await api('progress');
        await dashboard();
      };
    }, control);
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
      lesson('lesson', undefined, event.currentTarget);
    });
    frame.append(block, action);
    if (result.eventIds.length) {
      void titles.then(names => {
        if (!block.isConnected) return;
        const references = make('ul');
        for (const id of result.eventIds) {
          const name = names.get(id);
          if (!name) continue;
          const link = make('a', 'Rever na linha do tempo · ' + name);
          link.href = '#' + encodeURIComponent(id);
          link.addEventListener('click', () => dialog.close());
          const row = make('li');
          row.append(link);
          references.append(row);
        }
        if (references.childElementCount) block.append(references);
      });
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

  if (initial !== null) await show(initial);
}

mount().catch(() => {});
