/* Signalsteg Messtechnik – Übersichtsseite der Gruppe 7
   Inhalte: daten.json · Freigaben: Dateien freigabe_<ID>.json im Repository (ein Klick + Commit) · status.json für Sonderfälle */

const REPO = 'jonakess12-cell/signalsteg-website';
const BRANCH = 'main';
const GH = `https://github.com/${REPO}`;
const EDIT_STATUS = `${GH}/edit/${BRANCH}/status.json`;

const STATUS = {
  offen:    { kurz: 'offen' },
  pruefen:  { kurz: 'zu prüfen' },
  erledigt: { kurz: 'erledigt' },
  ruhend:   { kurz: 'ruht' }
};

let D = null;      // daten.json
let S = {};        // Status je ID (aus status.json und freigabe_*.json)
let FREI = {};     // freigabe-Dateien: id -> {von, datum}
let apiOk = true;
let P = null;      // pruefung.json
let DAT = null;    // dateien.json (wird bei Bedarf geladen)
let W = null;      // weg.json (Schritt für Schritt, für alle gleich)
const WP = {};     // weg_<id>.json je Person (optional)

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const chip = st => `<span class="chip ${st}">${STATUS[st]?.kurz ?? st}</span>`;
const stOf = item => (S[item.id] && S[item.id].status) || item.status || 'offen';
const person = id => D.personen.find(p => p.id === id);
const heute = () => new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });

async function laden() {
  const t = Date.now();
  const [d, s, p, w] = await Promise.all([
    fetch(`daten.json?t=${t}`).then(r => r.json()),
    fetch(`status.json?t=${t}`).then(r => r.json()).catch(() => ({})),
    fetch(`pruefung.json?t=${t}`).then(r => r.json()).catch(() => null),
    fetch(`weg.json?t=${t}`).then(r => r.json()).catch(() => null)
  ]);
  P = p; W = w;
  D = d; S = { ...((s && s.aufgaben) || {}) };
  await freigabenLaden();
  document.getElementById('stand').textContent = `Stand der Inhalte: ${D.stand} · nächste Sitzung: ${D.naechsteSitzung}`;
  nav(); route();
}

/* Freigaben: Dateien freigabe_<id>.json im Repository, gelesen über die öffentliche GitHub-API */
async function freigabenLaden() {
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}/contents/?ref=${BRANCH}&t=${Date.now()}`);
    if (!r.ok) throw new Error(r.status);
    const files = (await r.json()).filter(f => /^freigabe_.+\.json$/.test(f.name));
    await Promise.all(files.map(async f => {
      const id = f.name.replace(/^freigabe_/, '').replace(/\.json$/, '');
      let info = {};
      try { info = await fetch(f.download_url + '?t=' + Date.now()).then(x => x.json()); } catch { }
      FREI[id] = { ...info, datei: f.name };
      S[id] = { status: info.status || 'erledigt', von: info.von, datum: info.datum };
    }));
  } catch { apiOk = false; }
}

function freigabeLink(a) {
  const besitzer = a.besitzer === 'gemeinsam' ? (a.wer ? person(a.wer) : null) : person(a.besitzer);
  const von = besitzer ? besitzer.name.split(' ')[0] : 'Gruppe';
  const inhalt = JSON.stringify({ status: 'erledigt', von, datum: heute(), aufgabe: a.titel }, null, 2);
  return `${GH}/new/${BRANCH}?filename=${encodeURIComponent('freigabe_' + a.id + '.json')}&value=${encodeURIComponent(inhalt)}`;
}

function alleAufgaben() {
  const list = D.gemeinsam.aufgaben.map(a => ({ ...a, besitzer: 'gemeinsam' }));
  D.personen.forEach(p => p.aufgaben.forEach(a => list.push({ ...a, besitzer: p.id })));
  return list;
}
function zaehle(list) {
  const z = { offen: 0, pruefen: 0, erledigt: 0, ruhend: 0 };
  list.forEach(a => z[stOf(a)] = (z[stOf(a)] || 0) + 1);
  return z;
}
function chipsFuer(list) {
  const z = zaehle(list);
  return ['offen', 'pruefen', 'erledigt'].filter(k => z[k]).map(k => `<span class="chip ${k}">${z[k]} ${STATUS[k].kurz}</span>`).join('');
}

function nav() {
  const h = location.hash;
  const links = [['#/', 'Übersicht'], ['#/weg', 'Schritt für Schritt'], ['#/pruefung', 'Prüfung'], ['#/dateien', 'Dateien'], ['#/protokolle', 'Lernprotokolle'], ['#/anleitung', 'So prüfst du'], ['#/person/gemeinsam', 'Gemeinsam'], ...D.personen.map(p => [`#/person/${p.id}`, p.name.split(' ')[0]])];
  document.getElementById('nav').innerHTML = links.map(([href, t]) =>
    `<a href="${href}" class="${(h === href || (href !== '#/' && h.startsWith(href + '/')) || (href === '#/' && (h === '' || h === '#/'))) ? 'aktiv' : ''}">${t}</a>`).join('');
}

function route() {
  const h = location.hash.replace(/^#\/?/, '');
  const [teil, arg] = h.split('/');
  const app = document.getElementById('app');
  if (teil === 'person') app.innerHTML = seitePerson(arg);
  else if (teil === 'entwurf') { app.innerHTML = '<p class="laden">Lade Entwurf …</p>'; seiteEntwurf(arg); }
  else if (teil === 'anleitung') app.innerHTML = seiteAnleitung();
  else if (teil === 'ute') { location.replace('#/weg/ute'); return; }
  else if (teil === 'weg') { if (arg) { app.innerHTML = '<p class="laden">Lade Anleitung …</p>'; seiteWeg(arg); } else app.innerHTML = seiteWegAuswahl(); }
  else if (teil === 'protokolle') app.innerHTML = seiteProtokolle();
  else if (teil === 'pruefung') app.innerHTML = seitePruefung(arg);
  else if (teil === 'loesung') { app.innerHTML = seiteLoesung(+arg); loesungHaken(+arg); }
  else if (teil === 'dateien') { app.innerHTML = '<p class="laden">Lade Dateiübersicht …</p>'; seiteDateien(decodeURIComponent(arg || '')); }
  else app.innerHTML = seiteStart();
  nav(); window.scrollTo(0, 0);
}

/* ---------- Übersicht ---------- */
function seiteStart() {
  const F = D.firma, alle = alleAufgaben(), z = zaehle(alle);
  const ges = z.offen + z.pruefen + z.erledigt || 1;
  const mappe = (href, nr, name, sub, list, cls = '') =>
    `<a class="mappe ${cls}" href="${href}"><div class="nr">${nr}</div><h3>${esc(name)}</h3><p>${esc(sub)}</p><div class="chips">${chipsFuer(list)}</div></a>`;

  return `
  <section class="hero">
    <div>
      <h1>${esc(F.name)}</h1>
      <p class="lead">${esc(F.kurz)}</p>
    </div>
    <div class="zaehler">
      <div class="zahl offen"><b>${z.offen}</b><span>zu erledigen</span></div>
      <div class="zahl pruefen"><b>${z.pruefen}</b><span>zu prüfen</span></div>
      <div class="zahl erledigt"><b>${z.erledigt}</b><span>erledigt</span></div>
      <div class="balken">
        <i style="width:${z.erledigt / ges * 100}%;background:var(--erledigt)"></i>
        <i style="width:${z.pruefen / ges * 100}%;background:var(--pruefen)"></i>
        <i style="width:${z.offen / ges * 100}%;background:var(--offen)"></i>
      </div>
    </div>
  </section>

  ${wegBanner()}
  ${pruefungBanner()}

  <div class="hinweis">
    <b>Prüfen und freigeben in drei Schritten</b> (<a href="#/anleitung">ausführlich</a>):
    <div class="ablauf drei">
      <div>Ordner öffnen → bei „Zu prüfen“ auf <b>Entwurf öffnen</b>.</div>
      <div>Die Stichproben unten im Entwurf an den <b>Prüf-Dateien</b> nachsehen.</div>
      <div>Passt alles: <b>Freigeben</b> → auf GitHub <b>Commit changes</b>. Fertig.</div>
    </div>
  </div>

  <h2>Ordner</h2>
  <div class="ordner">
    ${mappe('#/person/gemeinsam', 'Gruppe', 'Gemeinsam', 'Arbeitsplatz, Übungen, Sitzung', D.gemeinsam.aufgaben, 'gemeinsam')}
    ${D.personen.map(p => mappe(`#/person/${p.id}`, `Person ${p.nr}`, p.name, p.funktion, p.aufgaben)).join('')}
  </div>

  <h2>Die Firma</h2>
  <div class="raster2">
    <div class="karte"><h3>Steckbrief</h3><dl class="fakten">${F.fakten.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></div>
    <div class="karte"><h3>Unser Mietvertrag</h3><dl class="fakten">${F.mietvertrag.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></div>
    <div class="karte"><h3>Was wir anbieten</h3><ul class="knapp">${F.angebot.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p style="font-size:.85rem;color:var(--grau)">${esc(F.saetze)}</p></div>
    <div class="karte"><h3>Was wir nicht zusagen</h3><ul class="knapp">${F.nichtAngebot.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
  </div>

  <h2>Mit wem wir zusammenarbeiten</h2>
  <div class="karte scroll"><table>
    <thead><tr><th>Firma</th><th>Rolle für uns</th><th>Ansprechpersonen</th></tr></thead>
    <tbody>${D.partner.map(p => `<tr><td><b>${esc(p.firma)}</b></td><td>${esc(p.rolle)}</td><td>${esc(p.personen)}</td></tr>`).join('')}</tbody>
  </table></div>

  <h2>Wo wir uns intern nicht einig sind</h2>
  <div class="karte scroll"><table><tbody>${F.streit.map(([k, v]) => `<tr><td style="width:180px"><b>${esc(k)}</b></td><td>${esc(v)}</td></tr>`).join('')}</tbody></table></div>`;
}

/* ---------- Anleitung ---------- */
function seiteAnleitung() {
  return `
  <a class="zurueck" href="#/">← Übersicht</a>
  <h1>So prüfst du und gibst frei</h1>
  <div class="karte schritte">
    <ol>
      <li><b>Deinen Ordner öffnen</b> (oben im Menü auf deinen Namen). In der Spalte <b>„Zu prüfen“</b> und unter <b>„Vorbereitet“</b> liegen die Aufgaben, die Claude schon bearbeitet hat.</li>
      <li><b>„Entwurf öffnen“</b> klicken. Du siehst das fertige Ergebnis – jede Zahl hat eine Fundstelle (Datei, Seite, Zeile).</li>
      <li>Oben im Entwurf stehen die <b>Prüf-Dateien</b>. Klick eine an: PDFs öffnen sich im Browser, Excel-Dateien werden heruntergeladen.</li>
      <li>Ganz unten im Entwurf steht <b>„Für die Prüfung“</b> mit 2–4 Stichproben. Schau genau diese Stellen im Original nach. Das ist die eigentliche Prüfung – sie dauert meist nur wenige Minuten.</li>
      <li>Stimmt etwas nicht? Auf <b>„Entwurf auf GitHub bearbeiten“</b> klicken, korrigieren, „Commit changes“ – oder Claude im Chat Bescheid geben.</li>
      <li>Passt alles: <b>„Freigeben“</b> klicken. GitHub öffnet eine fertig ausgefüllte Datei. Du klickst nur unten auf den grünen Knopf <b>„Commit changes“</b> (im Fenster danach noch einmal bestätigen).</li>
      <li>Website neu laden – die Aufgabe steht jetzt unter <b>„Erledigt“</b>, mit deinem Namen und Datum.</li>
    </ol>
  </div>
  <div class="hinweis"><b>Freigabe zurücknehmen:</b> Im Repository die Datei <code>freigabe_…json</code> öffnen, oben rechts „…“ → „Delete file“ → „Commit changes“.</div>
  <h2>Website gemeinsam bearbeiten</h2>
  <div class="karte schritte"><ol>
    <li><b>Ansehen</b> kann jede Person mit dem Link – ohne Konto.</li>
    <li><b>Bearbeiten</b> geht nur mit einem kostenlosen GitHub-Konto (github.com → Sign up). Den Benutzernamen an Ute schicken (ihr gehört das Repository der Website).</li>
    <li>Ute lädt ein: <a href="${GH}/settings/access" target="_blank" rel="noopener">Repository → Settings → Collaborators → Add people</a> → Name eingeben. Die Einladung kommt per Mail und muss angenommen werden.</li>
    <li>Danach: auf der Website bei einem Entwurf <b>„auf GitHub bearbeiten“</b> klicken (oder auf GitHub eine Datei öffnen → Stift-Symbol), ändern, unten <b>„Commit changes“</b>. Nach 1–2 Minuten ist es online.</li>
    <li>Eigene Ergebnisse zur Prüfung und die Zeile für die KI-Tabelle stehen in <a href="${GH}/edit/${BRANCH}/pruefung.json" target="_blank" rel="noopener">pruefung.json</a>. Nur den Text zwischen den Anführungszeichen ändern.</li>
  </ol></div>
  <div class="hinweis warn"><b>Wer darf freigeben?</b> Jede Person, die im Repository Schreibrechte hat (Settings → Collaborators). Ohne Schreibrechte zeigt GitHub statt „Commit changes“ einen Vorschlag („Propose changes“) – dann muss der Besitzer des Repositorys ihn annehmen.</div>`;
}

/* ---------- Aufgabenkarte ---------- */
function quellenListe(q, offen = false) {
  if (!q || !q.length) return '';
  const name = f => f.replace(/^q_/, '').replace(/_/g, ' ');
  return `<details class="quellen" ${offen ? 'open' : ''}><summary>Prüf-Dateien (${q.length})</summary><ul>${q.map(f =>
    `<li><a href="${encodeURI(f)}" target="_blank" rel="noopener">${esc(name(f))}</a></li>`).join('')}</ul></details>`;
}

function aufgabeKarte(a) {
  const st = stOf(a), s = S[a.id];
  const wer = a.wer ? person(a.wer) : null;
  const kannFreigeben = st !== 'erledigt' && a.entwurf;
  return `<div class="aufgabe ${st}">
    ${a.entwurf ? `<div class="agent">● ${a.ruht ? 'vorbereitet vom KI-Agenten (Aufgabe ruht)' : 'Entwurf vom KI-Agenten'}</div>` : ''}
    <div class="titel">${esc(a.titel)}</div>
    <div class="info">${esc(a.info || '')}</div>
    ${st === 'offen' && a.braucht ? `<div class="braucht"><b>Claude braucht:</b> ${esc(a.braucht)}</div>` : ''}
    <div class="zeile">
      ${a.entwurf ? `<a class="knopf ${kannFreigeben ? '' : 'voll'}" href="#/entwurf/${encodeURIComponent(a.entwurf)}">Entwurf öffnen</a>` : ''}
      ${kannFreigeben ? `<a class="knopf voll" href="${freigabeLink(a)}" target="_blank" rel="noopener" title="Öffnet GitHub mit fertig ausgefüllter Freigabe – nur noch Commit changes klicken">✔ Freigeben</a>` : ''}
      ${wer ? `<span>federführend: <a href="#/person/${wer.id}">${esc(wer.name)}</a></span>` : ''}
      ${s && s.von ? `<span class="ok">✔ freigegeben von ${esc(s.von)}${s.datum ? ', ' + esc(s.datum) : ''}</span>` : s && s.zustaendig ? `<span class="ok">✔ Erledigt · zuständig: ${esc(s.zustaendig)}${s.datum ? ', ' + esc(s.datum) : ''}</span>` : ''}
    </div>
    ${pruefHinweis(a)}
    ${quellenListe(a.quellen)}
  </div>`;
}

/* Prüfanleitung an jeder Aufgabe */
function pruefHinweis(a) {
  if (a.pruefen && a.pruefen.length) return `<details class="quellen pruefweg"><summary>So prüfst du diese Aufgabe (${a.pruefen.length} Schritte)</summary><ol>${a.pruefen.map(x => `<li>${esc(x)}</li>`).join('')}</ol></details>`;
  if (a.entwurf) return `<div class="pruefzeile">So prüfst du: Entwurf öffnen → ganz unten <b>„Für die Prüfung“</b> → jede Stichprobe in der Prüf-Datei nachsehen und abhaken.</div>`;
  return '';
}

function seitePerson(id) {
  const istG = id === 'gemeinsam';
  const p = istG ? null : person(id);
  if (!istG && !p) return `<p>Ordner nicht gefunden. <a href="#/">Zur Übersicht</a></p>`;
  const aufgaben = (istG ? D.gemeinsam.aufgaben : p.aufgaben).map(a => ({ ...a, besitzer: istG ? 'gemeinsam' : p.id }));
  const aktuell = aufgaben.filter(a => !(a.ruht && stOf(a) !== 'erledigt'));
  const vorbereitet = aufgaben.filter(a => a.ruht && stOf(a) !== 'erledigt');
  const gruppen = { offen: [], pruefen: [], erledigt: [] }, ruhend = [];
  aktuell.forEach(a => { const st = stOf(a); (gruppen[st] || ruhend).push(a); });
  const spalte = (k, titel) => `<div class="spalte"><h3><span>${titel}</span><span class="anz">${gruppen[k].length}</span></h3>
    ${gruppen[k].length ? gruppen[k].map(aufgabeKarte).join('') : '<div class="leer">Nichts hier.</div>'}</div>`;

  const kopf = istG
    ? `<h1>Gemeinsame Aufgaben</h1><p class="meta">Arbeitsplatz der Gruppe, freiwillige Übungen, nächste Sitzung</p>`
    : `<h1>${esc(p.name)}</h1><p class="meta">Person ${p.nr} · ${esc(p.funktion)} · Kürzel ${esc(p.kuerzel)} · seit ${esc(p.seit)}<br>${esc(p.kontakt)}</p>`;

  let mehr = '';
  if (!istG) {
    const kontakte = p.kontakte.map(k => `<div class="k"><div><b>${esc(k.wer)}</b><small>${esc(k.worum)}</small></div><div>${chip(stOf(k))}</div></div>`).join('');
    mehr = `
    <h2>Mit wem Kontakt aufnehmen</h2>
    <div class="karte kontakte">${kontakte}
      <p style="font-size:.8rem;color:var(--grau);margin:.6rem 0 0">„ruht“ = Lieferung an andere Firmen gilt bis auf Weiteres nicht. Die Nachrichten dafür stehen schon in den vorbereiteten Entwürfen.</p>
    </div>
    <h2>Die Rolle</h2>
    <div class="raster2">
      <div class="karte"><h3>Wer ${esc(p.name.split(' ')[0])} ist</h3><p>${esc(p.profil)}</p></div>
      <div class="karte"><h3>Aktuelle Lage</h3><p>${esc(p.lage)}</p></div>
    </div>
    <div class="karte" style="margin-top:1.2rem"><h3>Entscheidet bis 2.12. (Firmenbriefing Abschn. 19)</h3><p>${esc(p.entscheidung)}</p></div>
    <details class="geheim"><summary>Was nur ${esc(p.name.split(' ')[0])} weiß (Personenbriefing – laut Spielregel nur für diese Figur)</summary><p>${esc(p.geheim)}</p></details>`;
  }

  return `
  <a class="zurueck" href="#/">← Übersicht</a>
  <div class="kopf"><div>${kopf}</div><a class="knopf" href="#/anleitung">So prüfst du</a></div>
  ${apiOk ? '' : '<div class="hinweis warn">Freigaben konnten gerade nicht von GitHub gelesen werden (zu viele Abrufe). In einer Stunde neu laden.</div>'}
  ${istG ? '' : wegBanner(id)}
  <h2>Aktuelle Aufgaben</h2>
  <div class="spalten">${spalte('offen', 'Zu erledigen')}${spalte('pruefen', 'Zu prüfen')}${spalte('erledigt', 'Erledigt')}</div>
  ${ruhend.length ? `<p style="color:var(--grau);font-size:.85rem">Ruhend: ${ruhend.map(a => esc(a.titel)).join(', ')}</p>` : ''}
  ${vorbereitet.length ? `<h2>Vorbereitet – Aufgabenblätter, die noch ruhen</h2>
    <p class="meta">Diese Blätter gelten erst wieder, wenn der Dozent sie freigibt. Claude hat sie schon bearbeitet – du kannst sie jetzt in Ruhe prüfen und freigeben.</p>
    <div class="vorbereitet">${vorbereitet.map(aufgabeKarte).join('')}</div>` : ''}
  ${mehr}`;
}

/* ---------- Entwurf (Markdown) ---------- */
async function seiteEntwurf(datei) {
  datei = decodeURIComponent(datei || '');
  const app = document.getElementById('app');
  if (!/^[\w.-]+\.md$/.test(datei)) { app.innerHTML = '<p>Ungültiger Entwurf.</p>'; return; }
  const a = alleAufgaben().find(x => x.entwurf === datei);
  try {
    const md = await fetch(`entwurf_${datei}?t=${Date.now()}`).then(r => { if (!r.ok) throw 0; return r.text(); });
    const zur = a ? `#/person/${a.besitzer}` : '#/';
    const st = a ? stOf(a) : null;
    app.innerHTML = `
      <a class="zurueck" href="${zur}">← zurück zum Ordner</a>
      <div class="leiste">
        ${a ? chip(st) : ''}
        ${a && st !== 'erledigt' ? `<a class="knopf voll" href="${freigabeLink(a)}" target="_blank" rel="noopener">✔ Freigeben</a>` : ''}
        <a class="knopf" href="${GH}/edit/${BRANCH}/entwurf_${datei}" target="_blank" rel="noopener">Entwurf auf GitHub bearbeiten</a>
      </div>
      ${a ? quellenListe(a.quellen, true) : ''}
      <article class="doc">${markdown(md)}</article>
      ${a && st !== 'erledigt' ? `<div class="leiste"><a class="knopf voll" href="${freigabeLink(a)}" target="_blank" rel="noopener">✔ Alles geprüft – freigeben</a></div>` : ''}`;
  } catch { app.innerHTML = `<p>Entwurf <code>${esc(datei)}</code> nicht gefunden.</p>`; }
}

/* Kleiner Markdown-Umwandler: Überschriften, Absätze, Listen, Checklisten, Tabellen, Zitate, Code, Bilder, fett/kursiv, Links */
function inline(t) {
  return esc(t)
    .replace(/!\[([^\]]*)\]\(([\w.\-]+\.(?:png|jpg|jpeg|svg))\)/g, '<img src="$2" alt="$1" loading="lazy">')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[\s(])\*([^*]+)\*(?=[\s).,:;!?]|$)/g, '$1<em>$2</em>')
    .replace(/(^|[\s(])_([^_]+)_(?=[\s).,:;!?]|$)/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/\[([^\]]+)\]\(([\w.\-]+\.(?:pdf|pptx|xlsx|docx|txt|md)(?:#page=\d+)?)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/\[([^\]]+)\]\((#\/[\w.\-\/]+)\)/g, '<a href="$2">$1</a>');
}
function markdown(src) {
  const z = src.replace(/\r/g, '').split('\n'); let html = '', i = 0;
  const block = /^(#|\||>|```|\s*([-*]|\d+\.)\s)/;
  while (i < z.length) {
    const l = z[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if (l.startsWith('```')) { const c = []; i++; while (i < z.length && !z[i].startsWith('```')) c.push(z[i++]); i++; html += `<pre>${esc(c.join('\n'))}</pre>`; continue; }
    if ((m = l.match(/^(#{1,4})\s+(.*)/))) { const n = m[1].length; html += `<h${n}>${inline(m[2])}</h${n}>`; i++; continue; }
    if (/^---+$/.test(l.trim())) { html += '<hr>'; i++; continue; }
    if (l.startsWith('|')) {
      const rows = []; while (i < z.length && z[i].startsWith('|')) rows.push(z[i++]);
      const cells = r => r.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      const body = rows.filter((r, k) => !(k === 1 && /^\|?\s*:?-+/.test(r)));
      html += '<div class="scroll"><table><thead><tr>' + cells(body[0]).map(c => `<th>${inline(c)}</th>`).join('') + '</tr></thead><tbody>' +
        body.slice(1).map(r => '<tr>' + cells(r).map(c => `<td>${inline(c)}</td>`).join('') + '</tr>').join('') + '</tbody></table></div>';
      continue;
    }
    if (l.startsWith('>')) { const q = []; while (i < z.length && z[i].startsWith('>')) q.push(z[i++].replace(/^>\s?/, '')); html += `<blockquote>${q.map(inline).join('<br>')}</blockquote>`; continue; }
    if (/^\s*([-*]|\d+\.)\s+/.test(l)) {
      const ord = /^\s*\d+\./.test(l); const items = [];
      while (i < z.length && /^\s*([-*]|\d+\.)\s+/.test(z[i])) items.push(z[i++].replace(/^\s*([-*]|\d+\.)\s+/, ''));
      html += `<${ord ? 'ol' : 'ul'}>` + items.map(t => {
        const c = t.match(/^\[( |x)\]\s*(.*)/i);
        return c ? `<li class="check">${c[1].trim() ? '☑' : '☐'} ${inline(c[2])}</li>` : `<li>${inline(t)}</li>`;
      }).join('') + `</${ord ? 'ol' : 'ul'}>`;
      continue;
    }
    const p = []; while (i < z.length && z[i].trim() && !block.test(z[i])) p.push(z[i++]);
    html += `<p>${p.map(inline).join('<br>')}</p>`;
  }
  return html;
}

window.addEventListener('hashchange', route);
laden().catch(e => {
  document.getElementById('app').innerHTML = `<div class="hinweis warn"><b>Die Daten konnten nicht geladen werden.</b><br>
  Wird die Seite direkt als Datei geöffnet (file://), blockiert der Browser das Laden. Online über GitHub Pages funktioniert es. (${esc(e.message || e)})</div>`;
});


/* ---------- Prüfung ---------- */
function tageBis(iso) { return Math.ceil((new Date(iso) - new Date()) / 86400000); }
function pruefungBanner() {
  if (!P) return '';
  const t = tageBis(P.abgabe);
  return `<a class="pbanner" href="#/pruefung">
    <div class="pzahl"><b>${t > 0 ? t : 0}</b><span>${t === 1 ? 'Tag' : 'Tage'} bis zur Abgabe</span></div>
    <div><div class="agent">PRÜFUNGSLEISTUNG – WICHTIGSTE AUFGABE</div>
      <h2 style="margin:.1rem 0 .3rem">${esc(P.titel)}</h2>
      <p style="margin:0">Abgabe <b>17.12.2026, 18:00 Uhr</b> · Vortrag <b>18.12.2026</b> · jede Person einen Teil → <u>Teile, Unterlagen und Prüfanleitung öffnen</u></p></div>
  </a>
  <div class="hinweis">Für die Prüfung brauchst du <b>nur die Unterlagen deines Teils</b> (2–3 Stück) – nicht den ganzen Datenraum. Alles andere findest du bei Bedarf in der <a href="#/dateien">Dateiübersicht mit Suche</a>.</div>`;
}

function unterlageLink(u) {
  if (u.datei) return `<a href="${encodeURI(u.datei)}" target="_blank" rel="noopener">${esc(u.nr)} · ${esc(u.titel)}</a>`;
  return `<span class="fehlt">${esc(u.nr)} · ${esc(u.titel)}</span><br><small>Fehlt im Firmenordner – aus dem Teams-Datenraum holen: <code>${esc(u.pfad || '')}</code></small>`;
}

function seitePruefung(nr) {
  if (!P) return '<p>pruefung.json konnte nicht geladen werden.</p>';
  const teile = P.teile.map(t => {
    const p = person(t.person) || { name: t.person };
    const ki = (P.kiTabelle || []).find(k => k.teil === t.nr) || {};
    return `<section class="karte pteil" id="teil${t.nr}">
      <div class="pkopf"><span class="pnr">Teil ${t.nr}</span><h2>${esc(t.titel)}</h2><span>→ <a href="#/person/${esc(t.person)}">${esc(p.name)}</a></span></div>
      <div class="raster2">
        <div><h3>Was gefragt ist</h3><ol>${t.fragen.map(f => `<li>${esc(f)}</li>`).join('')}</ol>
          <p class="annahme"><b>Vorgabe:</b> ${esc(t.annahmen)}</p>
          <h3>Unterlagen (nur diese!)</h3><ul class="knapp">${t.unterlagen.map(u => `<li>${unterlageLink(u)}</li>`).join('')}</ul></div>
        <div><h3>So prüfst du das Ergebnis der KI</h3><ol class="pruefliste">${t.pruefen.map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>
      </div>
      ${W ? `<a class="pbanner klein weg" href="#/weg/${esc(t.person)}"><div><b>Schritt für Schritt: ${esc(p.name)} →</b><br><span>Gruppenaufgabe, eigener Teil, Zusammenhang, Lösung, Prüfung, Folien – in der richtigen Reihenfolge</span></div></a>` : ''}
      ${t.loesung ? `<a class="pbanner klein" href="#/loesung/${t.nr}"><div><b>Lösung mit Quellen prüfen →</b><br><span>${esc(t.loesung.ergebnis)}</span></div></a>` : ''}
      <div class="pstatus">${t.entwurf
        ? `<b>Stand:</b> Entwurf mit Ergebnis, Rechenweg, Fundstellen, Folienvorschlag und Sprechtext liegt vor – <a class="knopf voll" href="#/entwurf/${encodeURIComponent(t.entwurf)}">Entwurf Teil ${t.nr} öffnen und prüfen</a>`
        : `<b>Stand:</b> bearbeitet ${esc(p.name.split(' ')[0])} selbst. Zahl, Rechenweg und Befund hier eintragen: <a href="${GH}/edit/${BRANCH}/pruefung.json" target="_blank" rel="noopener">auf GitHub bearbeiten</a>.`}
        ${ki.werkzeug ? `<br><b>KI-Tabelle:</b> ${esc(ki.werkzeug)} · ${esc(ki.wofuer)}` : ''}</div>
    </section>`;
  }).join('');

  return `
  <a class="zurueck" href="#/">← Übersicht</a>
  <div class="kopf"><div><h1>${esc(P.titel)}</h1><p class="meta">Ausgabe 02.12.2026 · Abgabe 17.12.2026, 18:00 Uhr · Vortrag 18.12.2026 · <a href="${encodeURI(P.auftrag)}" target="_blank" rel="noopener">Auftrag als PDF</a></p></div>
    <div class="pzahl klein"><b>${Math.max(0, tageBis(P.abgabe))}</b><span>Tage bis zur Abgabe</span></div></div>
  ${(P.einstieg || []).length ? `<details class="karte einstieg" open><summary><b>Worum es geht – einfach erklärt</b> (zum Zuklappen)</summary>
    ${P.einstieg.map(e => `<h3>${esc(e.h)}</h3>${(e.p || []).map(x => `<p>${esc(x)}</p>`).join('')}${e.li ? `<ul class="knapp">${e.li.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}`).join('')}
  </details>` : ''}
  <div class="hinweis"><b>Die Frage:</b> ${esc(P.frage)}<br><small>${esc(P.anlass)}</small></div>
  <div class="hinweis warn"><b>So geht jede Person vor:</b>
    <div class="ablauf drei">
      <div>Auftrag + <b>nur die 2–3 Unterlagen</b> deines Teils in dein KI-Projekt laden. KI: Zahl, Rechenweg, Befund – zu jeder Angabe Unterlage und Seite.</div>
      <div>Jede Unterlage <b>selbst öffnen</b> und die Schritte „So prüfst du“ abarbeiten. Eine Stelle festhalten: Antwort KI · Stelle · Urteil.</div>
      <div>Folien bauen (Name dran, Dokumentnummer + Seite an jeder Zahl), Zeile in der KI-Tabelle ausfüllen, Probevortrag 4 Min.</div>
    </div></div>
  <div class="pnav">${P.teile.map(t => `<a href="#/pruefung" onclick="document.getElementById('teil${t.nr}').scrollIntoView({behavior:'smooth'});return false">Teil ${t.nr}: ${esc((person(t.person) || {}).name || '')}</a>`).join('')}</div>
  ${teile}
  <h2>Fahrplan</h2>
  <div class="karte scroll"><table><tbody>${P.termine.map(([d, w]) => `<tr><td style="width:170px"><b>${esc(d)}</b></td><td>${esc(w)}</td></tr>`).join('')}</tbody></table></div>
  <div class="raster2">
    <div class="karte"><h3>Pflicht für jeden Teil</h3><ul class="knapp">${P.pflicht.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
    <div class="karte"><h3>Bewertung (30 Punkte)</h3><table><tbody>${P.bewertung.map(([pk, k, w]) => `<tr><td><b>${esc(pk)}</b></td><td><b>${esc(k)}</b><br><small>${esc(w)}</small></td></tr>`).join('')}</tbody></table></div>
  </div>
  <h2>Letzte Folie: KI-Tabelle (ab heute mitführen)</h2>
  <div class="karte scroll"><table><thead><tr><th>Wer</th><th>Werkzeug</th><th>Wofür</th><th>Wie geprüft</th></tr></thead><tbody>
    ${(P.kiTabelle || []).map(k => `<tr><td><b>${esc((person(k.person) || {}).name || k.person)}</b>, Teil ${k.teil}</td><td>${esc(k.werkzeug) || '<span class="leer">–</span>'}</td><td>${esc(k.wofuer) || '<span class="leer">–</span>'}</td><td>${esc(k.geprueft) || '<span class="leer">–</span>'}</td></tr>`).join('')}
  </tbody></table>
  <p style="font-size:.85rem;color:var(--grau);margin:.6rem 0 0">Eigene Zeile eintragen: <a href="${GH}/edit/${BRANCH}/pruefung.json" target="_blank" rel="noopener">pruefung.json auf GitHub bearbeiten</a> → ganz unten bei „kiTabelle“ → Commit changes. Beispiel: „ChatGPT, Projekt mit unseren Unterlagen · Rechenweg aufgestellt · jede Zahl in der Unterlage nachgeschlagen“.</p></div>
  <div class="hinweis"><b>Abgabe:</b> höchstens 12 Folien als <code>PL_05_Signalsteg.pdf</code> plus Vortragsdatei (z. B. <code>PL_05_Signalsteg.pptx</code>) in <code>91_Abgabe/Signalsteg_Messtechnik/</code>. Keine Leerzeichen, Umlaute, Daten oder Versionsnummern im Namen, keine anderen Dateien im Ordner. Weichen PDF und PPTX ab, gilt das PDF.</div>`;
}

/* ---------- Dateiübersicht mit Suche ---------- */
async function seiteDateien(q) {
  if (!DAT) {
    try { DAT = await fetch(`dateien.json?t=${Date.now()}`).then(r => r.json()); }
    catch { document.getElementById('app').innerHTML = '<p>dateien.json konnte nicht geladen werden.</p>'; return; }
  }
  const typen = [...new Set(DAT.dateien.map(d => d.typ))].sort();
  document.getElementById('app').innerHTML = `
  <a class="zurueck" href="#/">← Übersicht</a>
  <h1>Dateiübersicht</h1>
  <p class="meta">${DAT.dateien.length} Dateien aus dem Firmenordner, dem Kursordner und dem Datenraum · Stand ${esc(DAT.stand)}. Suche nach Nummer, Name, Datum, Ordner oder Inhalt des Titels.</p>
  <div class="suche">
    <input id="such" type="search" placeholder="z. B. Mietvertrag, 03.11, Übergabe, 2022, Klimalogger …" value="${esc(q)}" autofocus>
    <select id="typ"><option value="">alle Typen</option>${typen.map(t => `<option>${esc(t)}</option>`).join('')}</select>
    <label><input type="checkbox" id="nurpl"> nur Prüfung</label>
    <label><input type="checkbox" id="nursite"> nur auf der Website</label>
  </div>
  <div class="filter">${[1, 2, 3, 4, 5].map(n => `<button data-teil="${n}">Teil ${n}${P ? ' · ' + esc((person(P.teile[n - 1].person) || {}).name?.split(' ')[0] || '') : ''}</button>`).join('')}<button data-teil="">alle</button></div>
  <p id="treffer" class="meta"></p>
  <div class="karte scroll"><table class="dateien"><thead><tr><th>Nr.</th><th>Datum</th><th>Titel / Datei</th><th>Ordner</th><th>Typ</th><th>Prüfung</th><th>Öffnen</th></tr></thead><tbody id="liste"></tbody></table></div>
  <div class="hinweis"><b>Öffnen:</b> Dateien mit Link liegen auf der Website (PDF öffnet im Browser, Excel/Word wird heruntergeladen). Ohne Link: im Teams-Ordner unter dem angegebenen Pfad. <span class="fehlt">Rot</span> = Unterlage der Prüfung, die im Firmenordner fehlt – aus dem Teams-Datenraum holen.</div>`;
  let teil = '';
  const norm = x => String(x || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss');
  const zeichnen = () => {
    const w = norm(document.getElementById('such').value).split(/\s+/).filter(Boolean);
    const ty = document.getElementById('typ').value, pl = document.getElementById('nurpl').checked, si = document.getElementById('nursite').checked;
    const r = DAT.dateien.filter(d => {
      if (ty && d.typ !== ty) return false;
      if (pl && !d.pl.length) return false;
      if (si && !d.s) return false;
      if (teil && !d.pl.includes(+teil)) return false;
      const hay = norm([d.nr, d.d, d.t, d.n, d.o, d.typ].join(' ')).replace(/_/g, ' ');
      return w.every(x => hay.includes(x.replace(/_/g, ' ')));
    }).sort((a, b) => (b.pl.length > 0) - (a.pl.length > 0) || (!!b.fehlt) - (!!a.fehlt));
    document.getElementById('treffer').textContent = `${r.length} Treffer`;
    document.getElementById('liste').innerHTML = r.slice(0, 400).map(d => `<tr class="${d.fehlt ? 'fehltz' : ''}">
      <td class="mono">${esc(d.nr)}</td><td class="mono">${esc(d.d)}</td>
      <td><b>${esc(d.t)}</b>${d.n ? `<br><small>${esc(d.n)}</small>` : ''}</td>
      <td><small>${esc(d.o)}</small></td><td>${esc(d.typ)}</td>
      <td>${d.pl.length ? d.pl.map(n => `<span class="chip pruefen">T${n}</span>`).join(' ') : ''}</td>
      <td>${d.s ? `<a class="knopf" href="${encodeURI(d.s)}" target="_blank" rel="noopener">öffnen</a>` : d.fehlt ? '<span class="fehlt">fehlt</span>' : '<small>Teams</small>'}</td></tr>`).join('');
  };
  ['such', 'typ', 'nurpl', 'nursite'].forEach(id => document.getElementById(id).addEventListener('input', zeichnen));
  document.querySelectorAll('.filter button').forEach(b => b.addEventListener('click', () => {
    teil = b.dataset.teil; document.querySelectorAll('.filter button').forEach(x => x.classList.toggle('aktiv', x === b)); zeichnen();
  }));
  zeichnen();
}


/* ---------- Lösung mit Quelle und Prüfschritt je Aussage ---------- */
function seiteLoesung(nr) {
  const t = P && P.teile.find(x => x.nr === nr);
  if (!t || !t.loesung) return '<p>Für diesen Teil gibt es noch keine Lösung.</p>';
  const L = t.loesung, p = person(t.person) || { name: t.person };
  const zeilen = L.schritte.map((s, i) => `<div class="kette">
      <label class="haken"><input type="checkbox" data-i="${i}"><span>${i + 1}</span></label>
      <div class="kinhalt">
        <div class="kaussage">${esc(s.aussage)}: <b>${esc(s.wert)}</b></div>
        <div class="kquelle">${s.quelle
          ? `<a class="knopf voll" href="${encodeURI(s.quelle)}${/\.pdf$/i.test(s.quelle) ? "#page=" + (s.seite || 1) : ""}" target="_blank" rel="noopener">${s.quelle.startsWith("m_") ? "Quelle öffnen (markiert)" : "Quelle öffnen"}: ${esc(s.stelle)}</a>${s.original ? ` <a class="knopf" href="${encodeURI(s.original)}#page=${s.seite || 1}" target="_blank" rel="noopener">Original ohne Markierung</a>` : ''}`
          : `<span class="chip">${esc(s.stelle)}</span>`}</div>
        <div class="kpruef"><b>So prüfst du:</b> ${esc(s.pruefen)}</div>
      </div></div>`).join('');
  return `
  <a class="zurueck" href="#/pruefung">← Prüfung</a>
  <h1>Teil ${t.nr}: ${esc(t.titel)}</h1>
  <p class="meta">${esc(p.name)} · Lösung von ${esc(L.werkzeug || "Claude")}, Prüfung durch dich · Haken werden nur in deinem Browser gespeichert</p>
  <div class="hinweis warn"><b>Aufgabenstellung kurz:</b><ol style="margin:.3rem 0 .3rem 1.1rem;padding:0">${t.fragen.map(f => `<li>${esc(f)}</li>`).join('')}</ol><small><b>Vorgabe:</b> ${esc(t.annahmen)} · <b>Unterlagen:</b> ${t.unterlagen.map(u => esc(u.nr)).join(', ')} · Abgabe 17.12., 18 Uhr · Vortrag 18.12., ca. 4 Min.</small></div>
  <div class="hinweis"><b>Ergebnis:</b> ${esc(L.ergebnis)}<br><b>Befund:</b> ${esc(L.befund)}</div>
  <p id="lstand" class="meta"></p>
  ${zeilen}
  ${t.folien ? `<div class="hinweis"><b>Fertige Folien:</b> <a class="knopf voll" href="${encodeURI(t.folien)}">${esc(t.folien)} herunterladen</a> <a class="knopf" href="${encodeURI(t.folien.replace(/\.pptx$/, '.pdf'))}" target="_blank" rel="noopener">als PDF ansehen</a></div>` : ''}
  <div class="hinweis warn"><b>Wenn alles abgehakt ist:</b> im <a href="#/entwurf/${encodeURIComponent(t.entwurf)}">Entwurf</a> oben auf „Freigeben“ klicken und in der Vergleichsstelle dein Urteil eintragen. Folie, Sprechtext und Fragen stehen ebenfalls im Entwurf.</div>`;
}
function loesungHaken(nr) {
  const key = 'haken_teil' + nr;
  let st = {}; try { st = JSON.parse(localStorage.getItem(key) || '{}'); } catch {}
  const boxes = [...document.querySelectorAll('.kette input[type=checkbox]')];
  const zaehlen = () => { const n = boxes.filter(b => b.checked).length; const el = document.getElementById('lstand'); if (el) el.textContent = `${n} von ${boxes.length} geprüft`; };
  boxes.forEach(b => { b.checked = !!st[b.dataset.i]; b.closest('.kette').classList.toggle('ok', b.checked);
    b.addEventListener('change', () => { st[b.dataset.i] = b.checked; b.closest('.kette').classList.toggle('ok', b.checked); try { localStorage.setItem(key, JSON.stringify(st)); } catch {} zaehlen(); }); });
  zaehlen();
}


/* ---------- Schritt für Schritt (weg.json + optional weg_<id>.json) – für alle Personen gleich ---------- */
function teilVon(id) { return P ? P.teile.find(t => t.person === id) : null; }
function wegStand(id) {
  let st = {}; try { st = JSON.parse(localStorage.getItem('weg_' + id) || (id === 'ute' ? localStorage.getItem('ute_schritte') : null) || '{}'); } catch {}
  return st;
}
function wegBanner(id) {
  if (!W || !P) return '';
  if (id) {
    const t = teilVon(id); if (!t) return '';
    return `<a class="pbanner weg" href="#/weg/${esc(id)}"><div class="pzahl"><b>${t.nr}</b><span>Teil</span></div>
      <div><div class="agent">SCHRITT FÜR SCHRITT</div><h2 style="margin:.1rem 0 .3rem">Teil ${t.nr} „${esc(t.titel)}“</h2>
      <p style="margin:0">7 Schritte von der Gruppenaufgabe bis zur Abgabe → <u>Anleitung öffnen</u></p></div></a>`;
  }
  return `<div class="pbanner weg ohnelink"><div class="pzahl"><b>7</b><span>Schritte</span></div>
    <div><div class="agent">SCHRITT FÜR SCHRITT DURCH DIE PRÜFUNG</div>
      <p style="margin:.2rem 0 .5rem">Für jede Person gleich aufgebaut. Wähle deine Person:</p>
      <div class="leiste">${P.teile.map(t => { const p = person(t.person) || { name: t.person };
        return `<a class="knopf" href="#/weg/${esc(t.person)}">Teil ${t.nr} · ${esc(p.name.split(' ')[0])}</a>`; }).join('')}</div></div></div>`;
}

function wegBlock(b, ctx) {
  const t = ctx.t;
  switch (b.typ) {
    case 'p': return `<p>${inline(b.t)}</p>`;
    case 'li': return `<ul class="knapp">${b.items.map(x => `<li>${inline(x)}</li>`).join('')}</ul>`;
    case 'ol': return `<ol class="knapp">${b.items.map(x => `<li>${inline(x)}</li>`).join('')}</ol>`;
    case 'kasten': return `<div class="ukasten ${b.warn ? 'warn' : ''} ${b.gross ? 'gross' : ''}">${inline(b.t)}</div>`;
    case 'links': return `<div class="leiste">${b.items.map(([tx, h, voll]) =>
      `<a class="knopf ${voll ? 'voll' : ''}" href="${h.startsWith('#') ? h : encodeURI(h)}" ${h.startsWith('#') ? '' : 'target="_blank" rel="noopener"'}>${esc(tx)}</a>`).join('')}</div>`;
    case 'tabelle': return `<div class="scroll"><table><thead><tr>${b.kopf.map(k => `<th>${esc(k)}</th>`).join('')}</tr></thead><tbody>${b.zeilen.map(z => `<tr>${z.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    case 'fluss': {
      const items = b.items || W.fluss, hi = t.nr <= 3 ? 0 : t.nr === 4 ? 1 : 2;
      return `<div class="fluss">${items.map(([h, x], i) => `<div class="${i === hi ? 'meins' : ''}"><b>${esc(h)}</b><span>${inline(x)}</span></div>`).join('<i>→</i>')}</div>`;
    }
    case 'zeitstrahl': return `<div class="zeitstrahl">${b.punkte.map(([d, x, c]) => `<div class="zp ${c}"><b>${esc(d)}</b><span>${esc(x)}</span></div>`).join('')}</div>`;
    case 'teile': {
      const ein = ((P.einstieg || []).find(e => e.h.startsWith('4.')) || { li: [] }).li;
      return `<div class="scroll"><table><thead><tr><th>Teil</th><th>Wer</th><th>Klärt die Frage</th></tr></thead><tbody>${
        P.teile.map(x => { const q = (ein[x.nr - 1] || x.titel).replace(/^Teil \d, \w+: /, '');
          return `<tr class="${x.nr === t.nr ? 'meinezeile' : ''}"><td><b>${x.nr}</b></td><td><a href="#/weg/${esc(x.person)}">${esc((person(x.person) || {}).name || x.person)}</a></td><td>${esc(q)}</td></tr>`; }).join('')}</tbody></table></div>`;
    }
    case 'fragen': return `<ol class="ufragen">${t.fragen.map(f => `<li>${esc(f)}</li>`).join('')}</ol>`;
    case 'unterlagen': return `<ul class="knapp">${t.unterlagen.map(u => `<li>${unterlageLink(u)}</li>`).join('')}</ul>`;
    default: return '';
  }
}

/* Schritte, die nicht in weg_<id>.json stehen, werden aus pruefung.json gebaut – für alle gleich. */
function wegStandard(id, t, p) {
  const ki = (P.kiTabelle || []).find(k => k.teil === t.nr) || {};
  const prot = alleAufgaben().find(a => a.id === `${id}-protokoll`);
  const L = t.loesung;
  return {
    gruppe: W.gruppe,
    teil: [
      { typ: 'p', t: `**${p.name}** ist bei Signalsteg zuständig für **${p.funktion}** und bearbeitet Teil ${t.nr}.` },
      { typ: 'fragen' },
      { typ: 'kasten', t: `**Vorgabe aus dem Auftrag:** ${t.annahmen}` },
      { typ: 'p', t: '**Du brauchst nur diese Unterlagen:**' },
      { typ: 'unterlagen' }],
    zusammenhang: [{ typ: 'fluss' }, { typ: 'teile' },
      { typ: 'p', t: 'Die Ergebnisse von Teil 1 bis 4 fließen in Teil 5 ein. Alle Teile kommen in **eine** Datei PL_05_Signalsteg (höchstens 12 Folien), und jede Person hat **eine Zeile in der KI-Tabelle** auf der letzten Folie.' }],
    loesung: L ? [
      { typ: 'kasten', gross: 1, t: `**Ergebnis:** ${L.ergebnis}` },
      ...(L.befund ? [{ typ: 'kasten', warn: 1, t: `**Befund:** ${L.befund}` }] : []),
      { typ: 'links', items: [['Lösung mit Quellen öffnen', `#/loesung/${t.nr}`, 1], ...(t.entwurf ? [['Ausführlicher Entwurf', `#/entwurf/${t.entwurf}`, 0]] : [])] }]
      : [{ typ: 'kasten', warn: 1, t: `Für Teil ${t.nr} ist auf der Website noch **keine Lösung eingetragen**. Ergebnis, Rechenweg und Befund mit Fundstellen in pruefung.json eintragen oder im Chat an Claude geben.` },
         { typ: 'links', items: [['pruefung.json auf GitHub bearbeiten', `${GH}/edit/${BRANCH}/pruefung.json`, 0]] }],
    pruefen: [
      { typ: 'p', t: 'Diese Prüfschritte stehen auch auf der Prüfungsseite. Jede Zahl der KI im Original nachsehen und selbst nachrechnen.' },
      { typ: 'ol', items: t.pruefen },
      ...(L ? [{ typ: 'links', items: [[`Lösungsseite Teil ${t.nr} abhaken`, `#/loesung/${t.nr}`, 1]] }] : [])],
    folien: [
      ...(t.folien ? [{ typ: 'links', items: [['Folien herunterladen (PPTX)', t.folien, 1], ['Folien als PDF ansehen', t.folien.replace(/\.pptx$/, '.pdf'), 0]] }]
        : [{ typ: 'kasten', warn: 1, t: 'Noch **keine Folien** hinterlegt. 2 Folien nach Kursvorlage: Ergebnis mit Fundstellen und „KI-Antwort geprüft“.' }]),
      ki.werkzeug ? { typ: 'tabelle', kopf: ['Werkzeug', 'Wofür', 'Wie geprüft'], zeilen: [[ki.werkzeug, ki.wofuer || '', ki.geprueft || '']] }
        : { typ: 'kasten', warn: 1, t: '**Zeile in der KI-Tabelle fehlt noch** (Werkzeug · Wofür · Wie geprüft).' }],
    abgeben: [{ typ: 'ol', items: W.abgeben.map((x, i) => i === 0 && prot && prot.entwurf ? x.replace('(Menü „Lernprotokolle“)', `([öffnen](#/entwurf/${prot.entwurf}))`) : i === 1 && t.entwurf ? x.replace('Den Entwurf deines Teils', `Den [Entwurf Teil ${t.nr}](#/entwurf/${t.entwurf})`) : x) }]
  };
}

function seiteWegAuswahl() {
  if (!W || !P) return '<p>weg.json oder pruefung.json konnte nicht geladen werden.</p>';
  return `
  <a class="zurueck" href="#/">← Übersicht</a>
  <div class="kopf"><div><h1>${esc(W.titel)}</h1><p class="meta">${esc(W.intro)}</p></div>
    <div class="pzahl klein"><b>${Math.max(0, tageBis(P.abgabe))}</b><span>Tage bis zur Abgabe</span></div></div>
  <div class="ordner">${P.teile.map(t => { const p = person(t.person) || { name: t.person, funktion: '' };
    const n = Object.values(wegStand(t.person)).filter(Boolean).length;
    return `<a class="mappe" href="#/weg/${esc(t.person)}"><div class="nr">Teil ${t.nr}</div><h3>${esc(p.name)}</h3><p>${esc(t.titel)}</p>
      <div class="balken"><i style="width:${n / W.schritte.length * 100}%;background:var(--akzent)"></i></div>
      <p style="font-size:.8rem;margin:.3rem 0 0">${n} von ${W.schritte.length} Schritten (in diesem Browser)</p></a>`; }).join('')}</div>`;
}

async function seiteWeg(id) {
  const app = document.getElementById('app');
  const t = teilVon(id), p = person(id);
  if (!W || !t || !p) { app.innerHTML = `<p>Keine Anleitung für „${esc(id)}“. <a href="#/weg">Zur Auswahl</a></p>`; return; }
  if (!(id in WP)) WP[id] = await fetch(`weg_${id}.json?t=${Date.now()}`).then(r => r.ok ? r.json() : null).catch(() => null);
  if (location.hash.replace(/^#\/?/, '') !== `weg/${id}`) return;
  const X = WP[id] || {}, eigen = X.schritte || {}, std = wegStandard(id, t, p);
  const ctx = { t, p };
  const tage = Math.max(0, tageBis(P.abgabe));
  const entw = t.entwurf ? alleAufgaben().find(a => a.entwurf === t.entwurf) : null;
  const titelVon = s => s.h.replace('{nr}', t.nr).replace('{titel}', t.titel);
  const ankern = sid => `document.getElementById('u-${sid}').scrollIntoView({behavior:'smooth'});return false`;
  const schritte = W.schritte.map((s, i) => `
    <section class="uschritt" id="u-${s.id}">
      <div class="ukopf">
        <label class="haken"><input type="checkbox" data-u="${s.id}"><span>${i + 1}</span></label>
        <div><h2>${esc(titelVon(s))}</h2><p class="uziel"><b>Ziel:</b> ${esc(s.ziel)}</p></div>
      </div>
      <div class="uinhalt">${(eigen[s.id] || std[s.id] || []).map(b => wegBlock(b, ctx)).join('')}
        <p class="ufertig">Erledigt? Haken links setzen${i + 1 < W.schritte.length ? ` und weiter mit <a href="#/weg/${id}" onclick="${ankern(W.schritte[i + 1].id)}">Schritt ${i + 2}</a>` : ''}.</p>
      </div>
    </section>`).join('');
  const prot = alleAufgaben().find(a => a.id === `${id}-protokoll`);
  const vorbereitet = [
    ...(t.loesung ? [`<a href="#/loesung/${t.nr}">Lösungsseite Teil ${t.nr} (zum Abhaken)</a>`] : []),
    ...(t.entwurf ? [`<a href="#/entwurf/${encodeURIComponent(t.entwurf)}">Entwurf Teil ${t.nr} (ausführlich)</a>`] : []),
    ...(t.folien ? [`<a href="${encodeURI(t.folien)}">Folien PPTX</a> · <a href="${encodeURI(t.folien.replace(/\.pptx$/, '.pdf'))}" target="_blank" rel="noopener">PDF</a>`] : []),
    ...(X.dateien || []).map(([tx, h]) => `<a href="${encodeURI(h)}" target="_blank" rel="noopener">${esc(tx)}</a>`),
    prot && prot.entwurf ? `<a href="#/entwurf/${encodeURIComponent(prot.entwurf)}">Lernprotokoll</a>` : 'Lernprotokoll: noch kein Entwurf'];
  app.innerHTML = `
  <a class="zurueck" href="#/weg">← Alle Personen</a>
  <div class="kopf"><div><h1>Schritt für Schritt: ${esc(p.name)}</h1><p class="meta">${esc(p.funktion)} · Teil ${t.nr} „${esc(t.titel)}“ · Von oben nach unten durchgehen, jeden Schritt abhaken.</p></div>
    <div class="pzahl klein"><b>${tage}</b><span>Tage bis zur Abgabe</span></div></div>
  <div class="ukasten gross">${inline(X.kurz || `**Teil ${t.nr}:** ${t.fragen[0]}` + (t.loesung ? ` **Ergebnis:** ${t.loesung.ergebnis}` : ''))}</div>
  <div class="karte ufortschritt"><b id="ustand"></b><div class="balken"><i id="ubalken" style="width:0;background:var(--akzent)"></i></div>
    <div class="pnav">${W.schritte.map((s, i) => `<a href="#/weg/${id}" data-z="${s.id}" onclick="${ankern(s.id)}">${i + 1}. ${esc(titelVon(s))}</a>`).join('')}</div>
    <p style="margin:.6rem 0 0;font-size:.85rem;color:var(--grau)">${entw ? `Stand Teil ${t.nr}: ${chip(stOf(entw))} · ` : ''}Haken werden nur in deinem Browser gespeichert.</p></div>
  ${schritte}
  <h2>Alle Dateien für Teil ${t.nr}</h2>
  <div class="raster2">
    <div class="karte"><h3>Originale (für Folie und Vortrag)</h3><ul class="knapp">
      <li><a href="${encodeURI(P.auftrag)}" target="_blank" rel="noopener">Auftrag Prüfungsleistung</a></li>
      ${t.unterlagen.map(u => `<li>${unterlageLink(u)}</li>`).join('')}</ul></div>
    <div class="karte"><h3>Vorbereitet</h3><ul class="knapp">${vorbereitet.map(x => `<li>${x}</li>`).join('')}</ul></div>
  </div>
  <h2>Termine</h2>
  <div class="karte scroll"><table><tbody>${(X.termine || P.termine).map(([d, w]) => `<tr><td style="width:170px"><b>${esc(d)}</b></td><td>${esc(w)}</td></tr>`).join('')}</tbody></table></div>
  <div class="hinweis">Die übrigen Aufgaben von ${esc(p.name.split(' ')[0])} (Aufgabenblätter, Skript, Startfrage) liegen im <a href="#/person/${esc(id)}">Ordner ${esc(p.name.split(' ')[0])}</a>.</div>`;
  wegHaken(id);
}

function wegHaken(id) {
  const st = wegStand(id);
  const boxes = [...document.querySelectorAll('.uschritt input[type=checkbox]')];
  const zeigen = () => {
    const n = boxes.filter(b => b.checked).length;
    const el = document.getElementById('ustand'); if (el) el.textContent = n === boxes.length ? `Alle ${n} Schritte erledigt – gut vorbereitet!` : `${n} von ${boxes.length} Schritten erledigt`;
    const ba = document.getElementById('ubalken'); if (ba) ba.style.width = (n / boxes.length * 100) + '%';
    boxes.forEach(b => { b.closest('.uschritt').classList.toggle('ok', b.checked); const z = document.querySelector(`.ufortschritt a[data-z="${b.dataset.u}"]`); if (z) z.classList.toggle('ok', b.checked); });
  };
  boxes.forEach(b => { b.checked = !!st[b.dataset.u];
    b.addEventListener('change', () => { st[b.dataset.u] = b.checked; try { localStorage.setItem('weg_' + id, JSON.stringify(st)); } catch {} zeigen(); }); });
  zeigen();
}

/* ---------- Lernprotokolle aller Personen ---------- */
function seiteProtokolle() {
  return `
  <a class="zurueck" href="#/">← Übersicht</a>
  <div class="kopf"><div><h1>Lernprotokolle</h1><p class="meta">Ein Protokoll pro Person: Was die KI gemacht hat, was du geprüft hast, was du gelernt hast.</p></div></div>
  <div class="ordner">${D.personen.map(p => { const a = alleAufgaben().find(x => x.id === `${p.id}-protokoll`);
    const href = a && a.entwurf ? `#/entwurf/${encodeURIComponent(a.entwurf)}` : `#/person/${p.id}`;
    return `<a class="mappe" href="${href}"><div class="nr">Person ${p.nr}</div><h3>${esc(p.name)}</h3><p>${esc(p.funktion)}</p>
      <div class="chips">${a ? chip(stOf(a)) : ''}</div><p style="font-size:.8rem;margin:.3rem 0 0">${a && a.entwurf ? 'Protokoll öffnen →' : 'Noch kein Entwurf – im Ordner ansehen →'}</p></a>`; }).join('')}</div>`;
}
