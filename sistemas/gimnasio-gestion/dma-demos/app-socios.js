(() => {
  'use strict';

  const exercises = [
    {
      name: 'Sentadilla goblet',
      focus: 'TREN INFERIOR · MOVIMIENTO CONTROLADO',
      target: '3 series · 10 repeticiones',
      sets: 3,
      steps: ['Sujeta la carga cerca del pecho.', 'Flexiona cadera y rodillas con control.', 'Vuelve a la posición inicial manteniendo estabilidad.'],
      guidance: 'Usa solo la variante indicada para ti. Detente si sientes dolor.',
    },
    {
      name: 'Prensa de piernas',
      focus: 'TREN INFERIOR · CONTROL DEL MOVIMIENTO',
      target: '3 series · 12 repeticiones',
      sets: 3,
      steps: ['Ajusta el equipo según la indicación del entrenador.', 'Desciende solo hasta un rango cómodo.', 'Empuja de forma controlada, sin bloquear las rodillas.'],
      guidance: 'Si no conoces el ajuste de la máquina, pide apoyo antes de empezar.',
    },
    {
      name: 'Puente de glúteos',
      focus: 'CADERA · TÉCNICA ANTES QUE CARGA',
      target: '3 series · 10 repeticiones',
      sets: 3,
      steps: ['Recuéstate con las rodillas flexionadas.', 'Eleva la cadera con control, sin arquear la espalda.', 'Baja despacio y repite el movimiento.'],
      guidance: 'Usa la variante que tu entrenador te haya recomendado.',
    },
    {
      name: 'Elevación de talones',
      focus: 'PANTORRILLA · RANGO CÓMODO',
      target: '3 series · 12 repeticiones',
      sets: 3,
      steps: ['Sujétate a un apoyo estable si lo necesitas.', 'Eleva los talones con control.', 'Desciende despacio, sin rebotes.'],
      guidance: 'Detente si aparece dolor o una molestia inusual.',
    },
  ];

  const panels = [...document.querySelectorAll('[data-panel]')];
  const tabs = [...document.querySelectorAll('[data-tab]')];
  const content = document.querySelector('#member-app-content');
  const restButton = document.querySelector('[data-action="start-rest"]');
  const recordButton = document.querySelector('[data-action="record-set"]');
  const nextButton = document.querySelector('[data-action="next-exercise"]');
  const setCount = document.querySelector('#set-count');
  const setProgressBar = document.querySelector('.set-progress .progress-track');
  const setProgressFill = document.querySelector('#set-progress-fill');
  const setFeedback = document.querySelector('#set-feedback');
  let exerciseIndex = 0;
  let setsRecorded = 0;
  let weeklySessions = 2;
  let monthlySessions = 8;
  let restTimer = null;
  let restSeconds = 60;

  function showPanel(name) {
    panels.forEach((panel) => {
      panel.hidden = panel.dataset.panel !== name;
    });
    const activeTab = name === 'workout' || name === 'complete' ? 'home' : name;
    tabs.forEach((tab) => {
      const active = tab.dataset.tab === activeTab;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-pressed', String(active));
    });
    if (content) content.scrollTop = 0;
  }

  function clearRestTimer() {
    if (restTimer !== null) {
      window.clearInterval(restTimer);
      restTimer = null;
    }
    restSeconds = 60;
    if (restButton) restButton.textContent = 'Descanso · 60 s';
  }

  function renderExercise() {
    const exercise = exercises[exerciseIndex];
    document.querySelector('#exercise-progress').textContent = `EJERCICIO ${exerciseIndex + 1} DE ${exercises.length}`;
    document.querySelector('#exercise-name').textContent = exercise.name;
    document.querySelector('#exercise-focus').textContent = exercise.focus;
    document.querySelector('#exercise-target').textContent = exercise.target;
    document.querySelector('#exercise-guidance').textContent = exercise.guidance;
    const steps = exercise.steps.map((instruction) => {
      const step = document.createElement('li');
      step.textContent = instruction;
      return step;
    });
    document.querySelector('#exercise-steps').replaceChildren(...steps);
    setCount.textContent = `${setsRecorded} / ${exercise.sets}`;
    setProgressFill.style.width = `${(setsRecorded / exercise.sets) * 100}%`;
    setProgressBar.setAttribute('aria-valuenow', String(setsRecorded));
    recordButton.disabled = setsRecorded >= exercise.sets;
    nextButton.disabled = setsRecorded < exercise.sets;
    setFeedback.textContent = setsRecorded >= exercise.sets
      ? 'Series completas. Avanza cuando estés listo.'
      : 'Completa la serie según tu rutina.';
  }

  function beginWorkout() {
    clearRestTimer();
    exerciseIndex = 0;
    setsRecorded = 0;
    renderExercise();
    showPanel('workout');
  }

  function recordSet() {
    const exercise = exercises[exerciseIndex];
    if (setsRecorded >= exercise.sets) return;
    setsRecorded += 1;
    renderExercise();
  }

  function nextExercise() {
    if (setsRecorded < exercises[exerciseIndex].sets) return;
    if (exerciseIndex === exercises.length - 1) {
      clearRestTimer();
      showPanel('complete');
      return;
    }
    exerciseIndex += 1;
    setsRecorded = 0;
    clearRestTimer();
    renderExercise();
    content.scrollTop = 0;
  }

  function toggleRestTimer() {
    if (restTimer !== null) {
      clearRestTimer();
      setFeedback.textContent = 'Descanso cancelado.';
      return;
    }
    restSeconds = 60;
    restButton.textContent = `Descanso · ${restSeconds} s`;
    setFeedback.textContent = 'Toma el descanso indicado por tu rutina.';
    restTimer = window.setInterval(() => {
      restSeconds -= 1;
      restButton.textContent = `Descanso · ${restSeconds} s`;
      if (restSeconds <= 0) {
        clearRestTimer();
        setFeedback.textContent = 'Descanso terminado. Continúa cuando estés listo.';
      }
    }, 1000);
  }

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => showPanel(tab.dataset.tab));
  });

  document.querySelectorAll('[data-action="begin-workout"]').forEach((button) => {
    button.addEventListener('click', beginWorkout);
  });
  document.querySelector('[data-action="record-set"]')?.addEventListener('click', recordSet);
  document.querySelector('[data-action="next-exercise"]')?.addEventListener('click', nextExercise);
  restButton?.addEventListener('click', toggleRestTimer);
  document.querySelector('[data-action="show-home"]')?.addEventListener('click', () => {
    clearRestTimer();
    showPanel('home');
  });
  document.querySelector('[data-action="finish-workout"]')?.addEventListener('click', () => {
    weeklySessions = Math.min(weeklySessions + 1, 4);
    monthlySessions += 1;
    document.querySelector('#session-count').textContent = String(monthlySessions);
    const weeklySummary = document.querySelector('.week-progress .member-section-title > strong');
    weeklySummary.firstChild.textContent = `${weeklySessions} `;
    const weeklyProgress = document.querySelector('.week-progress .progress-track > span');
    weeklyProgress.style.width = `${(weeklySessions / 4) * 100}%`;
    document.querySelector('.week-progress .progress-track').setAttribute('aria-valuenow', String(weeklySessions));
    const completedToday = document.querySelector('.week-days .day-today');
    if (completedToday) {
      completedToday.classList.replace('day-today', 'day-done');
      completedToday.querySelector('i').textContent = '✓';
    }
    clearRestTimer();
    showPanel('home');
  });
})();
