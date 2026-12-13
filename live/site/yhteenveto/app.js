(() => {
  const $ = id => document.getElementById(id);
  const integer = n => n.toLocaleString('fi-FI');
  const average = (total, count) => count ? (total / count).toLocaleString('fi-FI', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : '–';
  const element = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  let state = null, signature = '', pending = false;

  function validate(data) {
    if (!data || !Array.isArray(data.concerts)) throw new Error('Vastaus ei sisällä konserttitietoja.');
    for (const concert of data.concerts) {
      if (typeof concert.label !== 'string' || !Array.isArray(concert.sets)) throw new Error('Konsertin tiedot ovat virheelliset.');
      for (const set of concert.sets) {
        if (!Array.isArray(set.rounds)) throw new Error('Setin tiedot ovat virheelliset.');
        for (const round of set.rounds) {
          const r = round.result;
          if (typeof round.title !== 'string' || !r || !Number.isSafeInteger(r.count) || r.count < 0 ||
              !Number.isSafeInteger(r.total) || r.total < r.count || r.total > r.count * 10) {
            throw new Error('Kappaleen äänestystiedot ovat virheelliset.');
          }
        }
      }
    }
    return data;
  }

  function summarize(rounds) {
    return rounds.reduce((sum, round) => {
      sum.count += round.result.count;
      sum.total += round.result.total;
      return sum;
    }, { count: 0, total: 0 });
  }

  function makeRow(title, stats, detail) {
    const row = element('tr'), name = element('td', title);
    if (detail) name.append(element('small', detail));
    const score = element('td'), contents = element('div', null, 'score');
    const bar = element('div', null, 'bar'), fill = element('span');
    bar.setAttribute('aria-hidden', 'true');
    fill.style.width = `${stats.count ? 10 * stats.total / stats.count : 0}%`;
    bar.append(fill);
    contents.append(bar, element('span', average(stats.total, stats.count)));
    score.append(contents);
    row.append(name, element('td', integer(stats.count)), score);
    return row;
  }

  function allSongs(concerts) {
    const songs = new Map();
    concerts.forEach((concert, ci) => concert.sets.forEach((set, si) => set.rounds.forEach((round, ri) => {
      const title = round.title.trim().replace(/\s+/g, ' ');
      const placeholder = !title || /^(kappale|encore)\s*\d*$/iu.test(title);
      const key = placeholder ? `placeholder:${ci}:${si}:${ri}` : `title:${title.toLocaleLowerCase('fi-FI').normalize('NFC')}`;
      if (!songs.has(key)) songs.set(key, {
        title: title || 'Nimeämätön kappale', count: 0, total: 0,
        detail: placeholder ? `${concert.label} · setti ${si + 1}` : ''
      });
      const song = songs.get(key);
      song.count += round.result.count;
      song.total += round.result.total;
    })));
    return [...songs.values()].sort((a, b) => b.count - a.count || a.title.localeCompare(b.title, 'fi'));
  }

  function renderConcert() {
    const root = $('concert-content');
    root.replaceChildren();
    const concert = state.concerts[Number($('concert-select').value)];
    if (!concert) { root.append(element('p', 'Ei konsertteja.', 'empty')); return; }
    root.append(element('h3', concert.label, 'concert-title'));
    const totals = summarize(concert.sets.flatMap(set => set.rounds));
    const summary = element('p', `${integer(totals.count)} ääntä yhteensä  /  keskiarvo ${average(totals.total, totals.count)} / 10`, 'explanation');
    root.append(summary);
    concert.sets.forEach((set, index) => {
      const totals = summarize(set.rounds);
      const heading = element('h4', `SETTI ${index + 1}`, 'set-heading');
      heading.append(element('small', `${integer(totals.count)} ääntä · ka ${average(totals.total, totals.count)}`));
      const wrap = element('div', null, 'table-wrap'), table = element('table'), head = element('thead');
      const headRow = element('tr');
      ['Kappale', 'Ääniä', 'Keskiarvo / 10'].forEach(label => {
        const th = element('th', label); th.scope = 'col'; headRow.append(th);
      });
      head.append(headRow);
      const body = element('tbody');
      set.rounds.forEach(round => body.append(makeRow(round.title || 'Nimeämätön kappale', round.result)));
      table.append(head, body); wrap.append(table); root.append(heading, wrap);
    });
  }

  function render(data) {
    const previousSelection = $('concert-select').value;
    state = data;
    const rounds = data.concerts.flatMap(concert => concert.sets.flatMap(set => set.rounds));
    const totals = summarize(rounds);
    $('total-votes').textContent = integer(totals.count);
    $('total-average').textContent = average(totals.total, totals.count);
    $('concert-count').textContent = integer(data.concerts.length);
    const songs = allSongs(data.concerts), body = $('all-songs');
    body.replaceChildren(...songs.map(song => makeRow(song.title, song, song.detail)));
    if (!songs.length) {
      const row = element('tr'), cell = element('td', 'Ei vielä kappaleita.', 'empty');
      cell.colSpan = 3; row.append(cell); body.append(row);
    }
    const select = $('concert-select');
    const labels = data.concerts.map(concert => concert.label);
    if (JSON.stringify([...select.options].map(option => option.textContent)) !== JSON.stringify(labels)) {
      select.replaceChildren(...labels.map((label, index) => {
        const option = element('option', label);
        option.value = String(index); return option;
      }));
      if (previousSelection !== '' && Number(previousSelection) < data.concerts.length) select.value = previousSelection;
    }
    renderConcert();
    $('dashboard').hidden = false;
  }

  async function refresh() {
    if (pending) return;
    pending = true;
    try {
      const response = await fetch('/api/admin', { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' } });
      if (response.status === 401 || response.status === 403) {
        state = null; signature = '';
        $('dashboard').hidden = true; $('dashboard').querySelectorAll('tbody').forEach(body => body.replaceChildren());
        $('login').hidden = false;
        throw new Error('Kirjautuminen tarvitaan.');
      }
      if (!response.ok) throw new Error(`Palvelinvirhe (${response.status}).`);
      const data = validate(await response.json());
      const next = JSON.stringify(data);
      if (next !== signature) { render(data); signature = next; }
      $('login').hidden = true;
      $('connection').classList.remove('error');
      $('connection').textContent = `● Päivitetty ${new Date().toLocaleTimeString('fi-FI')} · päivittyy automaattisesti`;
    } catch (error) {
      $('connection').classList.add('error');
      $('connection').textContent = `${error.message} ${state ? 'Näytössä viimeksi ladatut tiedot.' : 'Yritetään uudelleen.'}`;
    } finally { pending = false; }
  }

  $('concert-select').addEventListener('change', renderConcert);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  window.addEventListener('online', refresh);
  refresh();
  setInterval(() => { if (!document.hidden) refresh(); }, 30000);
})();
