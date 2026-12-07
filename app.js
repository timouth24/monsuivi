
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

const KEY = 'monsuivi_entries_v22';

let entries = load();
let viewDate = new Date();
let selectedDate = localDate();
let deferredPrompt = null;

const typeNames = {
  masturbation: 'Masturbation',
  rapports: 'Rapports sexuels'
};

const moods = {
  bien: 'Bien',
  neutre: 'Neutre',
  fatigue: 'Fatigue',
  inconfort: 'Inconfort'
};

const protections = {
  non_precise: 'Non renseigné',
  oui: 'Oui',
  non: 'Non',
  sans_objet: 'Sans objet'
};

const healthNotes = {
  aucune: 'Aucune observation particulière',
  douleur: 'Douleur ou inconfort',
  irritation: 'Irritation',
  fatigue: 'Fatigue',
  inquietude: 'Question de santé'
};

function localDate(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(data)
      ? data.filter(e =>
          e &&
          typeof e.id === 'string' &&
          /^\d{4}-\d{2}-\d{2}$/.test(e.date) &&
          Object.hasOwn(typeNames, e.type)
        )
      : [];
  } catch {
    return [];
  }
}

function save() {
  localStorage.setItem(KEY, JSON.stringify(entries));
  render();
}

function fmt(date, options = {
  day: 'numeric',
  month: 'short',
  year: 'numeric'
}) {
  return new Intl.DateTimeFormat('fr-FR', options)
    .format(new Date(date + 'T12:00:00'));
}

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[c]);
}

function monday(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - (d.getDay() + 6) % 7);
  return d;
}

function weekEntries() {
  const start = monday(new Date());
  const end = new Date(start);
  end.setDate(end.getDate() + 7);

  return entries.filter(e => {
    const d = new Date(e.date + 'T12:00:00');
    return d >= start && d < end;
  });
}

function render() {
  const today = localDate();
  const week = weekEntries();

  $('#todayLabel').textContent = fmt(today, {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  });

  $('#weekCount').textContent = week.length;

  const sorted = [...entries].sort((a, b) =>
    b.date.localeCompare(a.date)
  );

  $('#lastEntry').textContent = sorted.length
    ? fmt(sorted[0].date, { day: 'numeric', month: 'short' })
    : '—';

  $('#daysCount').textContent =
    new Set(entries.map(e => e.date)).size;

  const start = monday(new Date());
  const end = new Date(start);
  end.setDate(end.getDate() + 6);

  $('#weekRange').textContent =
    fmt(localDate(start), { day: 'numeric', month: 'short' }) +
    ' – ' +
    fmt(localDate(end), { day: 'numeric', month: 'short' });

  $('#weekPreview').innerHTML = week.length
    ? `<ul>${week.slice(0, 5).map(e =>
        `<li><b>${fmt(e.date, {
          weekday: 'short',
          day: 'numeric',
          month: 'short'
        })}</b> · ${typeNames[e.type]}</li>`
      ).join('')}</ul>`
    : '<div class="empty">Aucune entrée cette semaine.</div>';

  renderCalendar();
  renderEntries();
  renderReport();
}

function renderCalendar() {
  const y = viewDate.getFullYear();
  const m = viewDate.getMonth();

  $('#monthTitle').textContent =
    new Intl.DateTimeFormat('fr-FR', {
      month: 'long',
      year: 'numeric'
    }).format(viewDate);

  const first = new Date(y, m, 1);
  const offset = (first.getDay() + 6) % 7;
  const days = new Date(y, m + 1, 0).getDate();
  const previousDays = new Date(y, m, 0).getDate();
  const today = localDate();

  let html = '';

  for (let i = 0; i < 42; i++) {
    const day = i - offset + 1;
    let date;
    let other = false;

    if (day < 1) {
      date = new Date(y, m - 1, previousDays + day);
      other = true;
    } else if (day > days) {
      date = new Date(y, m + 1, day - days);
      other = true;
    } else {
      date = new Date(y, m, day);
    }

    const iso = localDate(date);

    const classes = [
      'day',
      other ? 'muted-day' : '',
      iso === today ? 'today' : '',
      entries.some(e => e.date === iso) ? 'has-entry' : '',
      iso === selectedDate ? 'selected' : ''
    ].filter(Boolean).join(' ');

    html += `
      <button class="${classes}" data-date="${iso}">
        ${date.getDate()}
      </button>`;
  }

  $('#calendarGrid').innerHTML = html;

  $$('#calendarGrid .day').forEach(button => {
    button.onclick = () => {
      selectedDate = button.dataset.date;
      renderCalendar();
      renderSelected();
    };
  });

  renderSelected();
}

function renderSelected() {
  const list = entries.filter(e => e.date === selectedDate);

  $('#selectedDay').innerHTML = `
    <div class="card-head">
      <h3>${fmt(selectedDate, {
        weekday: 'long',
        day: 'numeric',
        month: 'long'
      })}</h3>
      <button class="mini" id="selectedAdd">＋ Ajouter</button>
    </div>
    ${
      list.length
        ? list.map(e => `
            <p><b>${typeNames[e.type]}</b>
            · ${moods[e.mood] || 'Non renseigné'}</p>
          `).join('')
        : '<p class="muted">Aucune entrée pour cette date.</p>'
    }
  `;

  $('#selectedAdd').onclick = () => openDialog(selectedDate);
}

function renderEntries() {
  const list = [...entries].sort((a, b) =>
    b.date.localeCompare(a.date) ||
    b.created - a.created
  );

  $('#entriesList').innerHTML = list.length
    ? list.map(e => `
        <article class="entry">
          <div>
            <strong>${typeNames[e.type]}</strong>
            <small>${fmt(e.date)}</small>
            <p>Ressenti : ${moods[e.mood] || 'Non renseigné'}</p>
            <p>Protection : ${protections[e.protection] || 'Non renseigné'}</p>
            <p>Santé : ${healthNotes[e.healthNote] || 'Non renseigné'}</p>
            ${e.note ? `<p>${esc(e.note)}</p>` : ''}
          </div>
          <div class="entry-actions">
            <button class="mini" data-del="${esc(e.id)}">Suppr.</button>
          </div>
        </article>
      `).join('')
    : '<div class="card empty">Ton journal est encore vide.</div>';

  $$('[data-del]').forEach(button => {
    button.onclick = () => {
      if (confirm('Supprimer cette entrée ?')) {
        entries = entries.filter(e => e.id !== button.dataset.del);
        save();
      }
    };
  });
}

function renderReport() {
  const data = weekEntries();
  const output = $('#reportContent');

  if (!data.length) {
    output.innerHTML =
      '<p class="empty">Ton bilan apparaîtra après quelques entrées.</p>';
    return;
  }

  const counts = {};

  data.forEach(e => {
    counts[e.type] = (counts[e.type] || 0) + 1;
  });

  const discomfort = data.filter(e =>
    ['douleur', 'irritation', 'inquietude'].includes(e.healthNote)
  ).length;

  output.innerHTML = `
    <p><b>${data.length} entrée(s)</b> cette semaine.</p>
    <ul>
      ${Object.entries(counts).map(([type, count]) =>
        `<li>${typeNames[type]} : ${count}</li>`
      ).join('')}
      <li>${discomfort} observation(s) de santé à surveiller.</li>
    </ul>
    <p>Ce résumé décrit uniquement les informations enregistrées.
    Il ne constitue pas un diagnostic médical.</p>
  `;
}

function openDialog(date = localDate()) {
  $('#entryForm').reset();
  $('#entryDate').value = date;
  $('#entryDialog').showModal();
}

['addBtn', 'calendarAdd', 'journalAdd'].forEach(id => {
  $('#' + id).onclick = () => openDialog();
});

$('#closeDialog').onclick =
$('#cancelDialog').onclick = () => {
  $('#entryDialog').close();
};

$('#entryForm').onsubmit = event => {
  event.preventDefault();

  const date = $('#entryDate').value;

  if (!date) {
    alert('Choisis une date.');
    return;
  }

  entries.push({
    id: crypto.randomUUID
      ? crypto.randomUUID()
      : String(Date.now()) + Math.random(),
    date,
    type: $('#entryType').value,
    mood: $('#mood').value,
    protection: $('#protection').value,
    healthNote: $('#healthNote').value,
    note: $('#entryNote').value.trim(),
    created: Date.now()
  });

  $('#entryDialog').close();
  save();
};

$$('.tab').forEach(button => {
  button.onclick = () => {
    $$('.tab').forEach(b =>
      b.classList.toggle('active', b === button)
    );

    $$('.panel').forEach(panel =>
      panel.classList.toggle('active', panel.id === button.dataset.tab)
    );

    if (button.dataset.tab === 'insights') renderReport();
  };
});

$('#prevMonth').onclick = () => {
  viewDate.setMonth(viewDate.getMonth() - 1);
  renderCalendar();
};

$('#nextMonth').onclick = () => {
  viewDate.setMonth(viewDate.getMonth() + 1);
  renderCalendar();
};

function showReport() {
  $$('.tab').forEach(b =>
    b.classList.toggle('active', b.dataset.tab === 'insights')
  );

  $$('.panel').forEach(p =>
    p.classList.toggle('active', p.id === 'insights')
  );

  renderReport();
}

$('#openReport').onclick =
$('#refreshReport').onclick = showReport;

$('#exportBtn').onclick = () => {
  const blob = new Blob([
    JSON.stringify({
      app: 'MonSuivi',
      version: '2.2',
      exportedAt: new Date().toISOString(),
      entries
    }, null, 2)
  ], { type: 'application/json' });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = 'monsuivi-sauvegarde.json';
  link.click();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

$('#importBtn').onclick = () => $('#importFile').click();

$('#importFile').onchange = async event => {
  try {
    const file = event.target.files[0];
    if (!file) return;

    const object = JSON.parse(await file.text());

    if (!Array.isArray(object.entries)) throw Error();

    const valid = object.entries.filter(e =>
      e &&
      typeof e.id === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(e.date) &&
      Object.hasOwn(typeNames, e.type)
    );

    if (valid.length !== object.entries.length) {
      throw Error();
    }

    if (confirm('Remplacer le journal actuel par cette sauvegarde ?')) {
      entries = valid;
      save();
    }
  } catch {
    alert('Fichier invalide ou incompatible.');
  }

  event.target.value = '';
};

$('#deleteBtn').onclick = () => {
  if (confirm('Effacer toutes les entrées de cet appareil ?')) {
    entries = [];
    save();
  }
};

window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  deferredPrompt = event;
  $('#installBtn').hidden = false;
});

$('#installBtn').onclick = async () => {
  if (!deferredPrompt) return;

  deferredPrompt.prompt();
  await deferredPrompt.userChoice;

  deferredPrompt = null;
  $('#installBtn').hidden = true;
};

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

render();
  
