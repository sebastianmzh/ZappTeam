import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, detectSessionInUrl: true } });

// ------------------------------------------------------------------ Hilfen
const $app = document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'], WDL = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const DAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const MON = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
const MONL = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today0 = () => { const d = new Date(); d.setHours(12, 0, 0, 0); return d; };
const addD = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const monday = off => { const d = today0(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + 7 * off); return d; };
const pd = s => new Date(s + 'T12:00');
const dShort = d => `${d.getDate()}.${d.getMonth() + 1}.`;
const hm = t => (t || '').slice(0, 5);
const isoWd = d => ((d.getDay() + 6) % 7) + 1; // 1=Mo … 7=So

const LOGO = s => `<span class="logo" style="width:${s}px;height:${s}px;border-radius:${Math.round(s / 4)}px"><svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24"><path d="M8.2 4.6h7.6a4.2 4.2 0 0 1 4.2 4.2v3.6a4.2 4.2 0 0 1-4.2 4.2h-4.4l-3.9 3.9v-3.95A4.2 4.2 0 0 1 4 12.4V8.8a4.2 4.2 0 0 1 4.2-4.2z" fill="#0D1220"/><path d="M13.4 6.4 9.6 11.6h2.5l-0.9 3.9 3.9-5.3h-2.5z" fill="#F7D545"/></svg></span>`;
const TICK = c => `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>`;
const ICY = c => `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>`;
const ICN = c => `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>`;
const PIN = `<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#F7D545" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>`;
const WA = `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0D1220" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z"/></svg>`;
const LOCK = `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#A9B3C9" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>`;
const EMPTY = (t, sub, btns) => `<div class="card" style="background:transparent;border:1.5px dashed var(--line);align-items:flex-start;gap:8px;box-shadow:none"><b style="font-size:16px">${t}</b><p class="small">${sub}</p>${btns || ''}</div>`;

function toast(t) { const el = document.getElementById('toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => el.hidden = true, 2200); }
function fail(e) { console.error(e); toast(e?.message || 'Etwas hat nicht geklappt'); }
const mapUrl = q => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q || '');
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { } } };

// ------------------------------------------------------------------ Zustand
const S = {
  session: null, user: null, profile: null,
  memberships: [], team: null, role: null,
  players: [], links: [], trainings: [], games: [], members: [],
  resp: {}, respLoaded: new Set(),
  myPlayer: null,
  tab: 'woche', wk: null, mo: 0, ev: null,
  login: { mode: 'phone', sent: false, value: '', busy: false },
  join: null, gd: null, tdraft: null, sel: null, addOpen: false, loading: true,
};
const isTrainer = () => S.role === 'haupttrainer' || S.role === 'trainer';

// ------------------------------------------------------------------ Daten laden
async function loadAll() {
  const uid = S.user.id;
  const [{ data: prof }, { data: mem, error }] = await Promise.all([
    sb.from('profiles').select('*').eq('id', uid).maybeSingle(),
    sb.from('team_members').select('role, team:teams(*)').eq('user_id', uid),
  ]);
  if (error) throw error;
  S.profile = prof || { id: uid };
  S.memberships = (mem || []).filter(m => m.team);
  const want = store.get('zt_team');
  const m = S.memberships.find(x => x.team.id === want) || S.memberships[0];
  if (m) await loadTeam(m.team.id); else { S.team = null; S.role = null; }
}

async function loadTeam(teamId) {
  const m = S.memberships.find(x => x.team.id === teamId);
  if (!m) return;
  S.team = m.team; S.role = m.role; store.set('zt_team', teamId);
  const [pl, tr, ga, mem, ln] = await Promise.all([
    sb.from('players').select('*').eq('team_id', teamId).order('name'),
    sb.from('trainings').select('*').eq('team_id', teamId).order('weekday').order('start_time'),
    sb.from('games').select('*').eq('team_id', teamId).gte('game_date', iso(addD(today0(), -14))).order('game_date'),
    sb.from('team_members').select('user_id, role, profile:profiles(display_name)').eq('team_id', teamId),
    sb.from('player_links').select('player_id, user_id').eq('user_id', S.user.id),
  ]);
  for (const r of [pl, tr, ga, mem, ln]) if (r.error) throw r.error;
  S.players = pl.data; S.trainings = tr.data; S.games = ga.data; S.members = mem.data;
  S.links = ln.data.filter(l => S.players.some(p => p.id === l.player_id));
  const mine = S.links.map(l => l.player_id);
  if (!mine.includes(S.myPlayer)) S.myPlayer = mine[0] || null;
  S.resp = {}; S.respLoaded = new Set();
}

async function ensureResponses(keys) {
  const need = keys.filter(k => !S.respLoaded.has(k));
  if (!need.length || !S.team) return;
  need.forEach(k => S.respLoaded.add(k));
  const { data, error } = await sb.from('responses').select('player_id,event_key,status').eq('team_id', S.team.id).in('event_key', need);
  if (error) return fail(error);
  for (const r of data) (S.resp[r.event_key] ||= {})[r.player_id] = r.status;
  render();
}

// ------------------------------------------------------------------ Termine
function eventsIn(from, to) {
  const out = [];
  for (let d = new Date(from); d <= to; d = addD(d, 1)) {
    S.trainings.filter(t => t.weekday === isoWd(d)).forEach(t => out.push({ key: `tr:${t.id}:${iso(d)}`, kind: 'tr', d: new Date(d), title: 'Training', time: `${hm(t.start_time)}–${hm(t.end_time)}`, ort: t.location }));
    S.games.filter(g => g.game_date === iso(d)).forEach(g => out.push({ key: `g:${g.id}`, kind: 'sp', g, d: new Date(d), title: 'Spiel', time: `Anpfiff ${hm(g.kickoff)}`, sub: `gegen ${g.opponent}${g.meet_time ? ' · Besammlung ' + hm(g.meet_time) : ''}`, ort: g.location }));
  }
  return out;
}
const statusOf = (key, pid) => (S.resp[key] || {})[pid] || 'o';
const countOf = (key, v) => S.players.filter(p => statusOf(key, p.id) === v).length;

function evRow(e) {
  const sp = e.kind === 'sp';
  const dt = `<div class="dt ${sp ? 'sp' : ''}"><span>${WD[e.d.getDay()].toUpperCase()}</span><b>${e.d.getDate()}</b><span>${MON[e.d.getMonth()]}</span></div>`;
  let extra = e.sub ? `<p class="small" style="font-size:13px">${esc(e.sub)}</p>` : (e.ort ? `<p class="small" style="font-size:13px">${esc(e.ort)}</p>` : '');
  if (sp && e.g.signup_deadline) extra += `<span class="pill">Anmelden bis ${dShort(pd(e.g.signup_deadline))}</span>`;
  if (sp && e.ort) extra += `<a href="${mapUrl(e.ort)}" target="_blank" rel="noopener" style="font-size:14px;font-weight:600;text-decoration:none;display:flex;align-items:center;gap:5px">${PIN}Route</a>`;
  let right = '';
  if (!isTrainer()) {
    if (S.myPlayer) {
      const v = statusOf(e.key, S.myPlayer);
      right = `<div class="evr"><button class="ab y ${v === 'yes' ? 'on' : ''}" aria-label="Zusage" aria-pressed="${v === 'yes'}" data-a="ans" data-k="${e.key}" data-v="yes">${ICY(v === 'yes' ? '#fff' : '#8A94A8')}</button><button class="ab n ${v === 'no' ? 'on' : ''}" aria-label="Absage" aria-pressed="${v === 'no'}" data-a="ans" data-k="${e.key}" data-v="no">${ICN(v === 'no' ? '#fff' : '#8A94A8')}</button></div>`;
    }
  } else if (S.players.length) {
    right = `<button class="cnt2" style="background:none;border:0;cursor:pointer;font-family:inherit" data-a="show-ev" data-k="${e.key}"><span style="color:var(--ok)">${countOf(e.key, 'yes')} dabei</span><span style="color:var(--no)">${countOf(e.key, 'no')} abgesagt</span><span style="color:var(--mut2)">${countOf(e.key, 'o')} offen</span></button>`;
    if (sp) extra += `<button class="link" style="color:var(--y);font-weight:600;font-size:14px;padding:2px 0" data-a="aufgebot" data-id="${e.g.id}">Aufgebot teilen ›</button>`;
  }
  return `<div class="ev">${dt}<div class="evb"><p class="evt">${esc(e.title)}</p><p class="evm">${esc(e.time)}</p>${extra}</div>${right}</div>`;
}

function calView() {
  const tab = S.tab;
  const tabs = `<div class="tabs" role="group" aria-label="Ansicht">${[['woche', 'Woche'], ['monat', 'Monat'], ['spiele', 'Spiele']].map(([k, l]) => `<button type="button" data-a="tab" data-t="${k}" aria-pressed="${tab === k}">${l}</button>`).join('')}</div>`;
  let body = '', evs = [];
  if (tab === 'woche') {
    if (S.wk == null) S.wk = today0().getDay() === 0 ? 1 : 0;
    const m = monday(S.wk), su = addD(m, 6); evs = eventsIn(m, su);
    const lbl = m.getMonth() === su.getMonth() ? `${m.getDate()}.–${su.getDate()}. ${MON[su.getMonth()]}.` : `${m.getDate()}. ${MON[m.getMonth()]}. – ${su.getDate()}. ${MON[su.getMonth()]}.`;
    const t0 = iso(today0());
    const days = [0, 1, 2, 3, 4, 5, 6].map(i => {
      const d = addD(m, i), de = evs.filter(e => iso(e.d) === iso(d));
      const dot = isTrainer() ? de.length > 0 : de.some(e => S.myPlayer && statusOf(e.key, S.myPlayer) === 'yes');
      return `<div class="d ${iso(d) === t0 ? 'today' : ''}"><span>${DAYS[i]}</span><b>${d.getDate()}</b><i class="${dot ? 'on' : ''}"></i></div>`;
    }).join('');
    body = `<p style="text-align:center;font-family:'Space Grotesk',sans-serif;font-size:20px;font-weight:600">${lbl}</p>
<div class="wk"><button class="arr" aria-label="Vorherige Woche" data-a="wk" data-v="-1">‹</button>${days}<button class="arr" aria-label="Nächste Woche" data-a="wk" data-v="1">›</button></div>
${evs.length ? evs.map(evRow).join('') : `<p class="small" style="text-align:center;padding:16px 0">Diese Woche keine Termine.</p>`}`;
  } else if (tab === 'monat') {
    const b = today0(); b.setDate(1); b.setMonth(b.getMonth() + S.mo);
    const e = new Date(b.getFullYear(), b.getMonth() + 1, 0, 12);
    evs = eventsIn(b, e).filter(x => x.d >= addD(today0(), -1));
    body = `<div style="display:flex;align-items:center;justify-content:space-between"><button class="btn ghost" style="width:44px;height:44px" aria-label="Vorheriger Monat" data-a="mo" data-v="-1">‹</button><p style="font-family:'Space Grotesk',sans-serif;font-size:20px;font-weight:600">${MONL[b.getMonth()]} ${b.getFullYear()}</p><button class="btn ghost" style="width:44px;height:44px" aria-label="Nächster Monat" data-a="mo" data-v="1">›</button></div>
${evs.length ? evs.map(evRow).join('') : `<p class="small" style="text-align:center;padding:16px 0">Keine Termine in diesem Monat.</p>`}`;
  } else {
    evs = S.games.filter(g => g.game_date >= iso(today0())).flatMap(g => eventsIn(pd(g.game_date), pd(g.game_date)).filter(x => x.key === `g:${g.id}`));
    body = evs.length ? evs.map(evRow).join('') : `<p class="small" style="text-align:center;padding:16px 0">Noch keine Spiele eingetragen.</p>`;
  }
  queueMicrotask(() => ensureResponses(evs.map(e => e.key)));
  return tabs + body;
}

// ------------------------------------------------------------------ Bausteine
function nav(cur) {
  const L = isTrainer() ? [['termine', 'Termine'], ['team', 'Team'], ['mehr', 'Mehr']] : [['termine', 'Termine'], ['elternteam', 'Team'], ['profil', 'Profil']];
  const IC = { Termine: '<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>', Team: '<circle cx="9" cy="8" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="17" cy="9" r="2.3"/><path d="M15.5 14.2A4.5 4.5 0 0 1 21 18.5"/>', Mehr: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>', Profil: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>' };
  return `<nav class="nav" aria-label="Hauptmenü">${L.map(([r, l]) => { const on = r === cur; return `<button type="button" data-go="${r}" ${on ? 'aria-current="page"' : ''}><span class="ti"><svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="${on ? '#0D1220' : '#D6DCEA'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IC[l]}</svg></span>${l}</button>`; }).join('')}</nav>`;
}
const head = () => `<div class="head">${LOGO(32)}<span>${esc([S.team?.club, S.team?.name].filter(Boolean).join(' · '))}</span></div>`;
const trainerNames = () => S.members.filter(m => m.role !== 'mitglied').map(m => ({ name: m.user_id === S.user.id ? 'Du' : (m.profile?.display_name || 'Trainer'), role: m.role === 'haupttrainer' ? 'Haupttrainer' : 'Trainer' }));
const inviteUrl = code => `${location.origin}/#join/${code}`;
const myName = () => S.players.find(p => p.id === S.myPlayer)?.name || '';

// ------------------------------------------------------------------ Bildschirme
const V = {};

V.willkommen = () => {
  const it = (bg, ic, t, d) => `<div style="display:flex;gap:14px;align-items:flex-start"><span style="width:44px;height:44px;border-radius:12px;background:${bg};display:flex;align-items:center;justify-content:center;flex-shrink:0">${ic}</span><div><b style="font-size:17px">${t}</b><p class="small" style="margin-top:2px">${d}</p></div></div>`;
  const icP = `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0D1220" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><path d="M16 11.5l1.8 1.8L21 10"/></svg>`;
  return `<div class="scr" style="padding-top:36px;gap:14px">
<div style="display:flex;align-items:center;gap:12px">${LOGO(48)}<span style="font-family:'Space Grotesk',sans-serif;font-size:26px;font-weight:700">Zapp<span style="color:var(--y)">Team</span></span></div>
<span style="align-self:flex-start;margin-top:10px;padding:8px 14px;border-radius:999px;background:var(--card);color:var(--y);font-size:14px;font-weight:600">Für Trainer, Eltern und Spieler</span>
<h1 style="font-size:36px;line-height:1.08">Wer kommt? Ein Tipp, und du weisst es.</h1>
<div style="display:flex;flex-direction:column;gap:14px;margin:6px 0 4px">
${it('var(--y)', ICY('#0D1220'), 'Zusage', 'Eltern und Spieler antworten mit einem Tipp.')}
${it('var(--card)', ICN('#F7D545'), 'Absage', 'Kurzfristig? Ein Tipp genügt, der Trainer sieht es sofort.')}
${it('var(--y)', icP, 'Präsenz', 'Du siehst auf einen Blick, wer dabei ist.')}
</div>
<div style="flex:1;min-height:8px"></div>
<button class="btn" data-a="want-create">Team anlegen</button>
<button class="btn ghost" data-a="want-login">Ich habe schon ein Konto</button>
<p class="small" style="text-align:center">Eingeladen? Öffne einfach den Link, den du bekommen hast.</p>
<p class="swiss">Gratis für ein Team · Gemacht von einem Trainer, für Vereine.</p></div>`;
};

V.login = () => {
  const L = S.login, ph = L.mode === 'phone';
  const j = S.join;
  return `<div class="scr"><button class="link" data-a="login-back">← Zurück</button>${LOGO(48)}
<h1>${j ? `${esc(j.team_name)}${j.club ? ' · ' + esc(j.club) : ''}` : 'Anmelden'}</h1>
<p class="mut">${j ? (j.as_trainer ? 'Du wurdest als Trainer eingeladen. Melde dich an, um beizutreten.' : 'Du wurdest eingeladen. Melde dich in einer Minute an.') : 'Wir schicken dir einen Code, kein Passwort nötig.'}</p>
<form data-f="${L.sent ? 'verify' : 'send'}" style="display:flex;flex-direction:column;gap:12px">
<div class="f"><label for="lv">${ph ? 'Handynummer' : 'E-Mail'}</label><input class="in" id="lv" ${ph ? 'type="tel" inputmode="tel" autocomplete="tel" placeholder="079 123 45 67"' : 'type="email" autocomplete="email" placeholder="name@beispiel.ch"'} value="${esc(L.value)}" ${L.sent ? 'readonly' : ''} required></div>
${L.sent ? `<div class="f"><label for="lc">Code aus ${ph ? 'der SMS' : 'der E-Mail'}</label><input class="in" id="lc" inputmode="numeric" autocomplete="one-time-code" placeholder="6-stelliger Code" required></div>` : ''}
<button class="btn" type="submit" ${L.busy ? 'disabled' : ''}>${L.busy ? 'Bitte warten …' : L.sent ? 'Anmelden' : 'Code senden'}</button>
</form>
${L.sent ? `<button class="link" style="align-self:center" data-a="login-reset">Andere ${ph ? 'Nummer' : 'Adresse'} / Code nochmals senden</button>` : `<button class="link" style="align-self:center" data-a="login-mode">${ph ? 'Lieber mit E-Mail anmelden' : 'Lieber mit Handynummer anmelden'}</button>`}
</div>`;
};

V.name = () => `<div class="scr">${LOGO(48)}<h1>Wie heisst du?</h1><p class="mut">So sehen dich die anderen im Team, zum Beispiel als Trainer.</p>
<form data-f="name" style="display:flex;flex-direction:column;gap:12px"><div class="f"><label for="nm">Dein Name</label><input class="in" id="nm" autocomplete="name" placeholder="Vor- und Nachname" value="${esc(S.profile?.display_name || '')}" required></div>
<button class="btn" type="submit">Weiter</button></form></div>`;

V.joinname = () => `<div class="scr">${LOGO(48)}<h1>Fast geschafft</h1><p class="mut">Für welchen Spieler bzw. welche Spielerin meldest du dich an?</p>
<form data-f="joinname" style="display:flex;flex-direction:column;gap:12px"><div class="f"><label for="jn">Name des Spielers oder der Spielerin</label><input class="in" id="jn" placeholder="Vor- und Nachname" required><p class="small" style="font-size:13px">Eltern: Name des Kindes. Spieler mit eigenem Handy: dein eigener Name.</p></div>
<button class="btn" type="submit">Beitreten</button></form></div>`;

V.anlegen = () => {
  const d = S.tdraft ||= { name: '', club: '', sport: 'Fussball', days: [], von: '18:00', bis: '19:30', ort: '' };
  return `<div class="scr"><p class="kick">SCHRITT 1 VON 2</p><h1>Team anlegen</h1>
<form data-f="create" style="display:flex;flex-direction:column;gap:12px">
<div class="f"><label for="iTeam">Teamname</label><input class="in" id="iTeam" data-d="name" value="${esc(d.name)}" placeholder="z. B. Junioren E" required maxlength="80"></div>
<div class="f"><label for="iClub">Verein (freiwillig)</label><input class="in" id="iClub" data-d="club" value="${esc(d.club)}" placeholder="z. B. FC Muster" maxlength="80"></div>
<div class="f"><label for="iSport">Sportart</label><select class="in" id="iSport" data-d="sport">${['Fussball', 'Handball', 'Unihockey', 'Volleyball', 'Basketball', 'Eishockey', 'Andere'].map(x => `<option ${x === d.sport ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
<div class="f"><span style="font-size:14px;color:var(--mut)">Trainingstage</span><div class="g7">${DAYS.map((n, i) => `<button type="button" class="chip" data-a="day" data-d="${i + 1}" aria-pressed="${d.days.includes(i + 1)}">${n}</button>`).join('')}</div></div>
<div class="g2"><div class="f"><label for="iVon">Trainingszeit von</label><input class="in" type="time" id="iVon" data-d="von" value="${d.von}"></div><div class="f"><label for="iBis">bis</label><input class="in" type="time" id="iBis" data-d="bis" value="${d.bis}"></div></div>
<div class="f"><label for="iOrt">Ort</label><input class="in" id="iOrt" data-d="ort" value="${esc(d.ort)}" placeholder="z. B. Sportanlage Muster"></div>
<div style="height:8px"></div><button class="btn" type="submit">Weiter</button></form>
${S.memberships.length ? `<button class="link" style="align-self:center" data-go="termine">Abbrechen</button>` : `<button class="link" style="align-self:center" data-a="logout">Abmelden</button>`}</div>`;
};

V.einladen = () => {
  const link = inviteUrl(S.team.invite_code);
  const msg = `Hallo zusammen! ${S.team.name} ist jetzt auf ZappTeam. Hier anmelden und bei Trainings und Spielen zu- oder absagen: ${link}`;
  return `<div class="scr"><p class="kick">EINLADEN</p><h1>Dein Team steht. Jetzt einladen.</h1>
<p class="mut" style="color:var(--mut2)">Schick den Link in deinen Team-Chat. Wer ihn antippt, ist in einer Minute dabei.</p>
<div class="card"><p class="lab" style="margin:0">EINLADUNGSLINK</p><p style="font-family:'Space Grotesk',sans-serif;font-size:17px;font-weight:600;color:var(--y);overflow-wrap:anywhere">${esc(link)}</p></div>
<a class="btn" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">${WA}Per WhatsApp teilen</a>
<button class="btn ghost" data-a="copy" data-t="${esc(link)}">Link kopieren</button>
<div class="card" style="background:transparent;border:1.5px solid var(--line2);box-shadow:none"><b style="font-size:15px">So geht die Anmeldung</b><p class="small">Link antippen, Handynummer eingeben, Code bestätigen, Name des Spielers oder der Spielerin eingeben. Fertig.</p><p class="small"><b style="color:var(--txt)">Eltern</b> geben den Namen ihres Kindes ein, <b style="color:var(--txt)">Spieler mit eigenem Handy</b> ihren eigenen.</p></div>
<div style="flex:1"></div><button class="btn white" data-go="termine">Zu meinem Team</button></div>`;
};

V.termine = () => {
  if (!S.team) return V.anlegen();
  if (!isTrainer()) {
    const kids = S.links.map(l => S.players.find(p => p.id === l.player_id)).filter(Boolean);
    return `<div class="scr">${head()}
${kids.length > 1 ? `<div class="tabs" style="grid-template-columns:repeat(${kids.length},minmax(0,1fr))">${kids.map(k => `<button type="button" data-a="kid" data-id="${k.id}" aria-pressed="${k.id === S.myPlayer}">${esc(k.name.split(' ')[0])}</button>`).join('')}</div>` : `<p class="mut" style="margin-top:-4px">${S.myPlayer ? 'Termine von ' + esc(myName().split(' ')[0]) : 'Du bist mit keinem Spieler verknüpft.'}</p>`}
${!S.trainings.length && !S.games.length ? EMPTY('Noch keine Termine', 'Sobald der Trainer Trainings oder Spiele einträgt, erscheinen sie hier.', '') : calView()}
</div>${nav('termine')}`;
  }
  const noT = !S.trainings.length, noG = !S.games.length;
  return `<div class="scr">${head()}
${noT && noG && !S.players.length ? `<div class="card" style="gap:10px"><b style="font-size:17px">Willkommen, dein Team ist bereit!</b><p class="small">So geht es weiter:</p><ol style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:6px;color:var(--mut2);font-size:15px"><li>Trainingszeiten eintragen</li><li>Spieler einladen</li><li>Erstes Spiel eintragen</li></ol><div class="g2" style="margin-top:4px"><button class="btn sm" data-a="tr-edit">+ Training</button><button class="btn ghost sm" data-go="einladen">Einladen</button></div></div>` : ''}
${calView()}
${S.players.length ? '' : `<p class="small" style="text-align:center">Noch keine Spieler im Team. <button class="link" style="color:var(--y);font-weight:600;padding:0;display:inline" data-go="einladen">Jetzt einladen</button></p>`}
<div class="g2"><button class="btn dash" data-a="tr-edit">+ Training</button><button class="btn dash" data-a="game-new">+ Spiel</button></div>
</div>${nav('termine')}`;
};

V.team = () => {
  if (!isTrainer()) return V.elterntem();
  const nextTr = eventsIn(today0(), addD(today0(), 13)).find(e => e.kind === 'tr');
  const nextG = eventsIn(today0(), addD(today0(), 120)).find(e => e.kind === 'sp');
  const opts = [nextTr && ['tr', nextTr], nextG && ['sp', nextG]].filter(Boolean);
  if (!S.ev || !opts.some(o => o[1].key === S.ev)) S.ev = opts[0]?.[1].key || null;
  if (S.ev) queueMicrotask(() => ensureResponses(opts.map(o => o[1].key)));
  const o = { o: 0, no: 1, yes: 2 }, L = { yes: ['Dabei', 'var(--ok)'], no: ['Abgemeldet', 'var(--no)'], o: ['Offen', 'var(--mut2)'] };
  const linked = new Set(); // Spieler mit App-Konto erkennen wir nur über eigene Links; Hinweis über added_by_hand
  const list = S.players.slice().sort((a, b) => S.ev ? o[statusOf(S.ev, a.id)] - o[statusOf(S.ev, b.id)] : a.name.localeCompare(b.name));
  const addForm = S.addOpen ? `<form class="card" data-f="add"><label for="iNeu" class="small">Vor- und Nachname</label><input class="in" id="iNeu" style="background:var(--bg)" placeholder="z. B. Lena Meier" autocomplete="off" maxlength="80" required><div class="g2"><button type="button" class="btn ghost sm" data-a="add-close">Abbrechen</button><button type="submit" class="btn sm">Hinzufügen</button></div><p class="small" style="font-size:13px">Meldet sich später jemand mit genau diesem Namen an, wird er automatisch mit diesem Spieler verknüpft.</p></form>` : '';
  const btns = `<div class="g2"><button class="btn ghost sm" style="font-weight:600" data-go="einladen">Link teilen</button><button class="btn ghost sm" style="font-weight:600" data-a="add-open">+ Von Hand</button></div>`;
  const tn = trainerNames();
  return `<div class="scr">${head()}<h1>Team</h1>
<div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px"><p class="lab" style="margin:0">TRAINER · ${tn.length} VON 3</p><button class="btn ghost" style="height:36px;width:auto;padding:0 12px;font-size:14px;font-weight:600;border-radius:10px" data-a="inv-trainer">+ Trainer einladen</button></div>
${tn.map(t => `<div class="row"><b>${esc(t.name)}</b><span class="tag" style="color:var(--y)">${t.role}</span></div>`).join('')}
<p class="lab">TRAININGSZEITEN</p>
${S.trainings.length ? S.trainings.map(t => { const d = eventsIn(today0(), addD(today0(), 6)).find(e => e.key.startsWith('tr:' + t.id)); return `<div class="row"><div><b>${WDL[t.weekday % 7]} · ${hm(t.start_time)}–${hm(t.end_time)}</b><p class="small">${esc(t.location || 'Ort fehlt')}${d ? ' · nächstes: ' + dShort(d.d) : ''}</p></div><button class="link" style="color:var(--y);font-weight:600" data-a="tr-edit">Ändern</button></div>`; }).join('') : `<p class="small">Noch keine Trainingszeiten eingetragen.</p>`}
<button class="btn dash" data-a="tr-edit">${S.trainings.length ? 'Trainingszeiten bearbeiten' : '+ Training hinzufügen'}</button>
<p class="lab">SPIELE</p>
${S.games.filter(g => g.game_date >= iso(today0())).map(g => `<div class="row"><div><b>${WD[pd(g.game_date).getDay()]} ${dShort(pd(g.game_date))} ${hm(g.kickoff)} · gegen ${esc(g.opponent)}</b><p class="small">${g.is_home ? 'Heimspiel' : 'Auswärts'}${g.meet_time ? ' · Besammlung ' + hm(g.meet_time) : ''}</p>${g.location ? `<a href="${mapUrl(g.location)}" target="_blank" rel="noopener" style="font-size:14px;font-weight:600;text-decoration:none">Karte öffnen ↗</a>` : ''}</div><button class="link" style="color:var(--y);font-weight:600" data-a="game-edit" data-id="${g.id}">Ändern</button></div>`).join('') || `<p class="small">Noch kein Spiel eingetragen.</p>`}
<button class="btn sm" data-a="game-new">+ Spiel eintragen</button>
<p class="lab">SPIELER · ${S.players.length}</p>
${S.players.length ? `${opts.length ? `<div class="g2" ${opts.length === 1 ? 'style="grid-template-columns:1fr"' : ''}>${opts.map(([k, e]) => `<button class="chip" data-a="ev" data-k="${e.key}" aria-pressed="${S.ev === e.key}" style="font-size:14px">${k === 'tr' ? 'Training' : 'Spiel'} ${WD[e.d.getDay()]} ${dShort(e.d)}</button>`).join('')}</div>
<div class="card stats"><div><span style="color:var(--ok)">${countOf(S.ev, 'yes')}</span><span>angemeldet</span></div><div><span style="color:var(--no)">${countOf(S.ev, 'no')}</span><span>abgemeldet</span></div><div><span>${countOf(S.ev, 'o')}</span><span>nicht gemeldet</span></div></div>` : ''}
${btns}${addForm}
${list.map(p => { const st = S.ev ? statusOf(S.ev, p.id) : null; return `<button type="button" class="row pick" style="border:0;text-align:left" data-a="player" data-id="${p.id}"><div><span style="font-size:16px;font-weight:500">${esc(p.name)}</span>${p.added_by_hand ? `<p class="small" style="font-size:12px">Von Hand erfasst</p>` : ''}</div>${st ? `<span class="tag" style="color:${L[st][1]}">${L[st][0]}</span>` : ''}</button>`; }).join('')}`
      : `${EMPTY('Noch keine Spieler', 'Teile den Einladungslink im Team-Chat. Wer ihn antippt, erscheint hier. Spieler ohne Handy kannst du von Hand erfassen.', '')}${btns}${addForm}`}
</div>${nav('team')}`;
};

V.elternteam = () => `<div class="scr">${head()}<h1>Team</h1><p class="lab">TRAINER</p>
${trainerNames().map(t => `<div class="row"><b>${esc(t.name)}</b><span class="tag" style="color:var(--y)">${t.role}</span></div>`).join('')}
<p class="lab">TRAININGS</p>${S.trainings.map(t => `<div class="row"><b>${WDL[t.weekday % 7]} · ${hm(t.start_time)}–${hm(t.end_time)}</b><span class="small">${esc(t.location || '')}</span></div>`).join('') || '<p class="small">Noch keine Trainings.</p>'}
<p class="lab">SPIELER · ${S.players.length}</p>${S.players.map(p => `<div class="row"><span style="font-size:16px">${esc(p.name)}</span></div>`).join('')}</div>${nav('elternteam')}`;
V.elterntem = V.elternteam;

V.spiel = () => {
  const g = S.gd;
  if (!g) { location.hash = 'termine'; return ''; }
  return `<div class="scr"><button class="link" data-a="back">← Zurück</button><h1>${g.id ? 'Spiel ändern' : 'Spiel eintragen'}</h1>
<form data-f="game" style="display:flex;flex-direction:column;gap:12px">
<div class="f"><label for="gG">Gegner</label><input class="in" id="gG" data-g="opponent" value="${esc(g.opponent)}" placeholder="z. B. FC Beispiel" required maxlength="80"></div>
<div class="g2"><button type="button" class="chip" data-a="heim" data-v="1" aria-pressed="${g.is_home}">Heimspiel</button><button type="button" class="chip" data-a="heim" data-v="0" aria-pressed="${!g.is_home}">Auswärts</button></div>
<div class="f"><label for="gD">Datum</label><input class="in" type="date" id="gD" data-g="game_date" value="${esc(g.game_date)}" required></div>
<div class="g2"><div class="f"><label for="gB">Besammlung</label><input class="in" type="time" id="gB" data-g="meet_time" value="${hm(g.meet_time)}"></div><div class="f"><label for="gA">Anpfiff</label><input class="in" type="time" id="gA" data-g="kickoff" value="${hm(g.kickoff)}" required></div></div>
<div class="f"><label for="gF">Anmelden bis (freiwillig)</label><input class="in" type="date" id="gF" data-g="signup_deadline" value="${esc(g.signup_deadline || '')}"></div>
<div class="f"><label for="gO">Ort (Adresse)</label><input class="in" id="gO" data-g="location" value="${esc(g.location || '')}" placeholder="Adresse oder Sportanlage"></div>
<div class="row" style="justify-content:flex-start">${PIN}<span class="small" style="color:var(--mut2)">Aus der Adresse wird automatisch ein Kartenlink.</span></div>
<button class="btn" type="submit">Spiel speichern</button></form>
${g.id ? `<button class="btn ghost sm" style="color:var(--no);border-color:var(--no)" data-a="game-del">Spiel löschen</button>` : ''}</div>`;
};

V.training = () => {
  const rows = S.trd?.rows;
  if (!rows) { location.hash = 'team'; return ''; }
  return `<div class="scr"><button class="link" data-a="back">← Zurück</button><h1>Trainingszeiten</h1><p class="small">Gilt jede Woche. Jeder Tag kann eine eigene Zeit und einen eigenen Ort haben.</p>
${rows.map((t, i) => `<div class="card" style="gap:10px"><div style="display:flex;justify-content:space-between;align-items:center"><select class="in" style="width:auto;height:40px;background:var(--bg);font-weight:600;font-size:16px" aria-label="Wochentag" data-r="${i}" data-rk="weekday">${[1, 2, 3, 4, 5, 6, 7].map(d => `<option value="${d}" ${d === +t.weekday ? 'selected' : ''}>${WDL[d % 7]}</option>`).join('')}</select><button class="link" style="color:var(--no);font-weight:600;padding:8px" data-a="tr-del" data-i="${i}">Entfernen</button></div>
<div class="g2"><input class="in" style="background:var(--bg)" type="time" aria-label="Von" data-r="${i}" data-rk="start_time" value="${hm(t.start_time)}"><input class="in" style="background:var(--bg)" type="time" aria-label="Bis" data-r="${i}" data-rk="end_time" value="${hm(t.end_time)}"></div>
<input class="in" style="background:var(--bg)" aria-label="Ort" placeholder="Ort" data-r="${i}" data-rk="location" value="${esc(t.location || '')}"></div>`).join('')}
${rows.length < 3 || S.team.plan !== 'free' ? `<button class="btn dash" data-a="tr-add">+ Training hinzufügen</button>` : `<p class="small">Gratis: bis 3 Trainings pro Woche.</p>`}
<div style="flex:1"></div><button class="btn" data-a="tr-save">Speichern</button></div>`;
};

V.aufgebot = () => {
  const g = S.games.find(x => x.id === S.sel?.game);
  if (!g) { location.hash = 'termine'; return ''; }
  const key = `g:${g.id}`;
  if (!S.sel.picked) { if (!S.respLoaded.has(key)) { ensureResponses([key]).then(() => { S.sel.picked = null; render(); }); } S.sel.picked = Object.fromEntries(S.players.map(p => [p.id, statusOf(key, p.id) === 'yes'])); }
  const L = { yes: ['Zugesagt', 'var(--ok)'], o: ['Offen', 'var(--mut2)'], no: ['Abgemeldet', 'var(--no)'] };
  const ord = { yes: 0, o: 1, no: 2 };
  const list = S.players.slice().sort((a, b) => ord[statusOf(key, a.id)] - ord[statusOf(key, b.id)]);
  const names = list.filter(p => S.sel.picked[p.id]).map(p => p.name.split(' ')[0]);
  const d = pd(g.game_date);
  const msg = `Aufgebot ${S.team.name}\n${WDL[d.getDay()]}, ${dShort(d)} gegen ${g.opponent} (${g.is_home ? 'Heimspiel' : 'Auswärts'})\n${g.meet_time ? 'Besammlung ' + hm(g.meet_time) + ', ' : ''}Anpfiff ${hm(g.kickoff)}${g.location ? `\nOrt: ${g.location}\nKarte: ${mapUrl(g.location)}` : ''}\n\nAufgeboten: ${names.join(', ') || '–'}\n\nBei Absage bitte direkt in der App abmelden.`;
  S.sel.msg = msg;
  return `<div class="scr"><button class="link" data-a="back">← Zurück</button><h1>Aufgebot</h1><p class="mut">${WD[d.getDay()]} ${dShort(d)} ${hm(g.kickoff)} · gegen ${esc(g.opponent)}</p>
<p class="lab">AUFGEBOTEN · ${names.length}</p><p class="small">Alle mit Zusage sind schon angehakt. Tippe einen Namen an, um ihn heraus- oder hineinzunehmen.</p>
${list.map(p => { const on = !!S.sel.picked[p.id], st = statusOf(key, p.id); return `<button type="button" class="row pick ${on ? 'on' : ''}" aria-pressed="${on}" data-a="sel" data-id="${p.id}"><span>${esc(p.name)}</span><span style="display:flex;align-items:center;gap:10px"><span class="tag" style="color:${L[st][1]}">${L[st][0]}</span><span class="check">${on ? TICK('#0D1220') : ''}</span></span></button>`; }).join('')}
<p class="lab">SO SIEHT DIE NACHRICHT AUS</p><div class="wa">${esc(msg)}</div>
<a class="btn" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">${WA}Per WhatsApp teilen</a>
<button class="btn ghost sm" data-a="copy-msg">Text kopieren</button></div>`;
};

V.mehr = () => `<div class="scr"><h1>Mehr</h1>
<div class="card"><div style="display:flex;justify-content:space-between"><p class="kick" style="color:var(--ok)">DEIN PLAN: GRATIS</p><span class="small">1 Team</span></div><ul class="ul">${['Zusage und Absage', 'Trainings und Spiele', 'Einladungslink fürs Team', 'Aufgebot per WhatsApp', 'Bis 3 Trainer'].map(x => `<li style="font-size:15px;color:var(--txt)">${TICK('#4ADE80')}${x}</li>`).join('')}</ul></div>
<div class="card" style="background:transparent;border:1.5px solid var(--y);box-shadow:none"><div style="display:flex;justify-content:space-between"><p class="kick">ZAPP PLUS</p><b style="font-size:15px">bald</b></div><ul class="ul">${['Spielerprofile', 'Statistiken: Tore, Assists, Präsenz', 'Aufgebote mit Chat in der App', 'News ans Team', 'Erinnerung bei offener Antwort'].map(x => `<li style="font-size:15px">${LOCK}${x}</li>`).join('')}</ul></div>
${profileBlock()}</div>${nav('mehr')}`;

V.profil = () => `<div class="scr"><h1>Profil</h1>
${S.myPlayer ? `<div class="card"><p class="small">Angemeldet für</p><b style="font-size:18px">${esc(myName())}</b><p class="small">${esc([S.team.club, S.team.name].filter(Boolean).join(' · '))}</p></div>` : ''}
${profileBlock()}</div>${nav('profil')}`;

function profileBlock() {
  return `<div class="row"><span>Dein Name</span><button class="link" style="color:var(--y);font-weight:600" data-go="name">${esc(S.profile?.display_name || 'eintragen')}</button></div>
<div class="row"><span>Angemeldet mit</span><span class="small">${esc(S.user.phone ? '+' + S.user.phone : S.user.email || '')}</span></div>
${S.memberships.length > 1 ? `<div class="f"><label for="sw" class="small">Team wechseln</label><select class="in" id="sw" data-a="switch">${S.memberships.map(m => `<option value="${m.team.id}" ${m.team.id === S.team.id ? 'selected' : ''}>${esc([m.team.club, m.team.name].filter(Boolean).join(' · '))}</option>`).join('')}</select></div>` : ''}
<button class="btn ghost sm" data-a="new-team">+ Weiteres Team anlegen</button>
<button class="btn ghost sm" data-a="logout">Abmelden</button>
<p class="swiss">ZappTeam · Gemacht von einem Trainer, für Vereine.</p>`;
}

// ------------------------------------------------------------------ Rendern
function route() { return location.hash.slice(1) || ''; }
function go(r) { if (location.hash.slice(1) === r) render(); else location.hash = r; window.scrollTo(0, 0); }

function render() {
  const r = route();
  let html;
  if (S.loading) html = `<div class="spin">Lädt …</div>`;
  else if (!S.user) html = (r === 'login' || S.join) ? V.login() : V.willkommen();
  else if (S.join) html = S.join.as_trainer ? `<div class="spin">Beitreten …</div>` : V.joinname();
  else if (r === 'name' || !S.profile?.display_name) html = V.name();
  else if (!S.team || r === 'anlegen') html = V.anlegen();
  else html = (V[r] || V.termine)();
  $app.innerHTML = html;
}

// ------------------------------------------------------------------ Aktionen
async function sendCode(value) {
  const L = S.login;
  L.busy = true; render();
  try {
    let res;
    if (L.mode === 'phone') {
      let p = value.replace(/[\s\-()]/g, '');
      if (p.startsWith('00')) p = '+' + p.slice(2);
      if (p.startsWith('0')) p = '+41' + p.slice(1);
      if (!p.startsWith('+')) p = '+' + p;
      L.value = p;
      res = await sb.auth.signInWithOtp({ phone: p });
    } else {
      L.value = value.trim();
      res = await sb.auth.signInWithOtp({ email: L.value, options: { emailRedirectTo: location.origin + '/' + location.hash } });
    }
    if (res.error) throw res.error;
    L.sent = true; toast('Code gesendet');
  } catch (e) { fail(e); } finally { L.busy = false; render(); document.getElementById(L.sent ? 'lc' : 'lv')?.focus(); }
}

async function verifyCode(token) {
  const L = S.login;
  L.busy = true; render();
  try {
    const res = L.mode === 'phone'
      ? await sb.auth.verifyOtp({ phone: L.value, token: token.trim(), type: 'sms' })
      : await sb.auth.verifyOtp({ email: L.value, token: token.trim(), type: 'email' });
    if (res.error) throw res.error;
    L.sent = false;
  } catch (e) { fail(e); } finally { L.busy = false; render(); }
}

async function afterLogin() {
  S.loading = true; render();
  try {
    await loadAll();
    if (S.join?.as_trainer) await doJoin(null);
  } catch (e) { fail(e); }
  S.loading = false;
  if (!S.join && store.get('zt_want') === 'create' && !S.memberships.length) { store.set('zt_want', null); location.hash = 'anlegen'; }
  render();
}

async function doJoin(name) {
  try {
    const { data, error } = await sb.rpc('join_team', { code: S.join.code, player_name: name });
    if (error) throw error;
    store.set('zt_team', data); S.join = null; store.set('zt_join', null);
    await loadAll(); toast('Willkommen im Team!'); location.hash = 'termine';
  } catch (e) { fail(e); if (S.join?.as_trainer) { S.join = null; store.set('zt_join', null); } }
  render();
}

async function createTeam() {
  const d = S.tdraft;
  if (!d.name.trim()) return toast('Bitte Teamname eingeben');
  try {
    const { data: tid, error } = await sb.rpc('create_team', { team_name: d.name, club_name: d.club, sport_name: d.sport });
    if (error) throw error;
    if (d.days.length) {
      const rows = d.days.slice(0, 3).map(w => ({ team_id: tid, weekday: w, start_time: d.von || '18:00', end_time: d.bis || '19:30', location: d.ort || null }));
      const r = await sb.from('trainings').insert(rows); if (r.error) throw r.error;
    }
    store.set('zt_team', tid); S.tdraft = null;
    await loadAll(); location.hash = 'einladen';
  } catch (e) { fail(e); }
}

async function saveGame() {
  const g = S.gd;
  if (!g.opponent?.trim() || !g.game_date || !g.kickoff) return toast('Bitte Gegner, Datum und Anpfiff eintragen');
  const row = { team_id: S.team.id, opponent: g.opponent.trim(), is_home: !!g.is_home, game_date: g.game_date, meet_time: g.meet_time || null, kickoff: g.kickoff, location: g.location || null, signup_deadline: g.signup_deadline || null };
  try {
    const r = g.id ? await sb.from('games').update(row).eq('id', g.id) : await sb.from('games').insert(row);
    if (r.error) throw r.error;
    S.gd = null; await loadTeam(S.team.id); toast('Spiel gespeichert'); history.back();
  } catch (e) { fail(e); }
}

async function saveTrainings() {
  const rows = S.trd.rows, before = S.trainings;
  try {
    const keep = rows.filter(r => r.id).map(r => r.id);
    const del = before.filter(t => !keep.includes(t.id)).map(t => t.id);
    if (del.length) { const r = await sb.from('trainings').delete().in('id', del); if (r.error) throw r.error; }
    for (const t of rows.filter(r => r.id)) {
      const r = await sb.from('trainings').update({ weekday: +t.weekday, start_time: t.start_time, end_time: t.end_time, location: t.location || null }).eq('id', t.id); if (r.error) throw r.error;
    }
    const ins = rows.filter(r => !r.id).map(t => ({ team_id: S.team.id, weekday: +t.weekday, start_time: t.start_time, end_time: t.end_time, location: t.location || null }));
    if (ins.length) { const r = await sb.from('trainings').insert(ins); if (r.error) throw r.error; }
    S.trd = null; await loadTeam(S.team.id); toast('Trainingszeiten gespeichert'); history.back();
  } catch (e) { fail(e); }
}

async function answer(key, v) {
  const pid = S.myPlayer; if (!pid) return;
  const cur = statusOf(key, pid), nv = cur === v ? null : v;
  (S.resp[key] ||= {});
  const prev = S.resp[key][pid];
  if (nv) S.resp[key][pid] = nv; else delete S.resp[key][pid];
  render();
  const r = nv
    ? await sb.from('responses').upsert({ team_id: S.team.id, player_id: pid, event_key: key, status: nv, updated_by: S.user.id, updated_at: new Date().toISOString() }, { onConflict: 'player_id,event_key' })
    : await sb.from('responses').delete().eq('player_id', pid).eq('event_key', key);
  if (r.error) { if (prev) S.resp[key][pid] = prev; else delete S.resp[key][pid]; render(); return fail(r.error); }
  toast(nv === 'yes' ? 'Zugesagt' : nv === 'no' ? 'Abgesagt' : 'Antwort zurückgenommen');
}

function sheet(html) { document.getElementById('modal').innerHTML = `<div class="modal" data-a="sheet-close"><div class="sheet" role="dialog" aria-modal="true">${html}</div></div>`; }
const closeSheet = () => document.getElementById('modal').innerHTML = '';

async function copy(t) { try { await navigator.clipboard.writeText(t); toast('Kopiert'); } catch { toast('Kopieren nicht möglich'); } }

document.addEventListener('click', async e => {
  const g = e.target.closest('[data-go]'); if (g) { go(g.dataset.go); return; }
  const b = e.target.closest('[data-a]'); if (!b) return;
  const a = b.dataset.a;
  if (a === 'sheet-close') { if (e.target === b) closeSheet(); return; }
  if (a === 'want-create') { store.set('zt_want', 'create'); go('login'); }
  else if (a === 'want-login') { store.set('zt_want', null); go('login'); }
  else if (a === 'login-back') { S.join = null; store.set('zt_join', null); S.login.sent = false; go(''); }
  else if (a === 'login-mode') { S.login.mode = S.login.mode === 'phone' ? 'email' : 'phone'; S.login.value = ''; render(); }
  else if (a === 'login-reset') { S.login.sent = false; render(); }
  else if (a === 'logout') { await sb.auth.signOut(); store.set('zt_team', null); location.hash = ''; location.reload(); }
  else if (a === 'day') { const d = +b.dataset.d, L = S.tdraft.days, i = L.indexOf(d); if (i >= 0) L.splice(i, 1); else if (L.length < 3) L.push(d); else toast('Gratis: bis 3 Trainings pro Woche'); L.sort(); render(); }
  else if (a === 'tab') { S.tab = b.dataset.t; render(); }
  else if (a === 'wk') { S.wk += +b.dataset.v; render(); }
  else if (a === 'mo') { S.mo += +b.dataset.v; render(); }
  else if (a === 'kid') { S.myPlayer = b.dataset.id; render(); }
  else if (a === 'ans') { answer(b.dataset.k, b.dataset.v); }
  else if (a === 'ev') { S.ev = b.dataset.k; render(); }
  else if (a === 'show-ev') { S.ev = b.dataset.k; go('team'); }
  else if (a === 'add-open') { S.addOpen = true; render(); document.getElementById('iNeu')?.focus(); }
  else if (a === 'add-close') { S.addOpen = false; render(); }
  else if (a === 'inv-trainer') {
    const tn = trainerNames().length;
    if (tn >= 3 && S.team.plan === 'free') return toast('Gratis: bis 3 Trainer');
    const link = inviteUrl(S.team.trainer_code);
    const msg = `Hallo! Ich lade dich als Trainer für ${S.team.name} auf ZappTeam ein: ${link}`;
    sheet(`<h2>Trainer einladen</h2><p class="small">Schick diesen Link nur an Trainer. Wer ihn öffnet, bekommt Trainer-Rechte für dieses Team.</p><div class="card"><p style="color:var(--y);font-weight:600;overflow-wrap:anywhere">${esc(link)}</p></div><a class="btn" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">${WA}Per WhatsApp teilen</a><button class="btn ghost sm" data-a="copy" data-t="${esc(link)}">Link kopieren</button><button class="link" style="align-self:center" data-a="sheet-x">Schliessen</button>`);
  }
  else if (a === 'sheet-x') closeSheet();
  else if (a === 'player') {
    const p = S.players.find(x => x.id === b.dataset.id); if (!p) return;
    sheet(`<h2>${esc(p.name)}</h2>${S.ev ? `<p class="small">Antwort für den gewählten Termin setzen (z. B. wenn sich jemand beim Trainer gemeldet hat):</p><div class="g2"><button class="btn sm" data-a="set-st" data-id="${p.id}" data-v="yes">Dabei</button><button class="btn ghost sm" data-a="set-st" data-id="${p.id}" data-v="no">Abgemeldet</button></div>` : ''}<button class="btn ghost sm" style="color:var(--no);border-color:var(--no)" data-a="player-del" data-id="${p.id}">Aus dem Team entfernen</button><button class="link" style="align-self:center" data-a="sheet-x">Schliessen</button>`);
  }
  else if (a === 'set-st') {
    const pid = b.dataset.id, key = S.ev, v = b.dataset.v; closeSheet();
    const r = await sb.from('responses').upsert({ team_id: S.team.id, player_id: pid, event_key: key, status: v, updated_by: S.user.id, updated_at: new Date().toISOString() }, { onConflict: 'player_id,event_key' });
    if (r.error) return fail(r.error); (S.resp[key] ||= {})[pid] = v; render();
  }
  else if (a === 'player-del') {
    const id = b.dataset.id;
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Wirklich entfernen? Nochmals tippen'; return; }
    closeSheet(); const r = await sb.from('players').delete().eq('id', id); if (r.error) return fail(r.error);
    await loadTeam(S.team.id); toast('Spieler entfernt'); render();
  }
  else if (a === 'game-new') { S.gd = { opponent: '', is_home: true, game_date: '', meet_time: '', kickoff: '', location: '', signup_deadline: '' }; go('spiel'); }
  else if (a === 'game-edit') { const g = S.games.find(x => x.id === b.dataset.id); if (g) { S.gd = { ...g }; go('spiel'); } }
  else if (a === 'heim') { S.gd.is_home = b.dataset.v === '1'; render(); }
  else if (a === 'game-del') {
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Wirklich löschen? Nochmals tippen'; return; }
    const r = await sb.from('games').delete().eq('id', S.gd.id); if (r.error) return fail(r.error);
    S.gd = null; await loadTeam(S.team.id); toast('Spiel gelöscht'); history.back();
  }
  else if (a === 'back') { history.length > 1 ? history.back() : go('termine'); }
  else if (a === 'tr-edit') { S.trd = { rows: S.trainings.map(t => ({ ...t })) }; if (!S.trd.rows.length) S.trd.rows.push({ weekday: 2, start_time: '18:00', end_time: '19:30', location: '' }); go('training'); }
  else if (a === 'tr-add') { const used = S.trd.rows.map(r => +r.weekday); const w = [2, 4, 3, 1, 5, 6, 7].find(d => !used.includes(d)) || 1; const last = S.trd.rows.at(-1); S.trd.rows.push({ weekday: w, start_time: hm(last?.start_time) || '18:00', end_time: hm(last?.end_time) || '19:30', location: last?.location || '' }); render(); }
  else if (a === 'tr-del') { S.trd.rows.splice(+b.dataset.i, 1); render(); }
  else if (a === 'tr-save') saveTrainings();
  else if (a === 'aufgebot') { S.sel = { game: b.dataset.id }; go('aufgebot'); }
  else if (a === 'sel') { S.sel.picked[b.dataset.id] = !S.sel.picked[b.dataset.id]; render(); }
  else if (a === 'copy') copy(b.dataset.t);
  else if (a === 'copy-msg') copy(S.sel?.msg || '');
  else if (a === 'new-team') { S.tdraft = null; go('anlegen'); }
});

document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.d && S.tdraft && !t.dataset.r) S.tdraft[t.dataset.d] = t.value;
  else if (t.dataset.g && S.gd) S.gd[t.dataset.g] = t.value;
  else if (t.dataset.r && S.trd?.rows) S.trd.rows[+t.dataset.r][t.dataset.rk] = t.value;
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.dataset.a === 'switch') { S.loading = true; render(); try { await loadTeam(t.value); } catch (x) { fail(x); } S.loading = false; go('termine'); }
  else if (t.tagName === 'SELECT' && t.dataset.d && S.tdraft) S.tdraft[t.dataset.d] = t.value;
  else if (t.tagName === 'SELECT' && t.dataset.r && S.trd?.rows) S.trd.rows[+t.dataset.r][t.dataset.rk] = t.value;
});
document.addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target.dataset.f;
  if (f === 'send') sendCode(document.getElementById('lv').value);
  else if (f === 'verify') verifyCode(document.getElementById('lc').value);
  else if (f === 'name') {
    const n = document.getElementById('nm').value.trim(); if (!n) return;
    const r = await sb.from('profiles').upsert({ id: S.user.id, display_name: n }); if (r.error) return fail(r.error);
    S.profile = { ...(S.profile || {}), display_name: n };
    if (S.team) { const m = S.members.find(x => x.user_id === S.user.id); if (m) m.profile = { display_name: n }; }
    go(S.team ? 'termine' : 'anlegen');
  }
  else if (f === 'joinname') doJoin(document.getElementById('jn').value.trim());
  else if (f === 'create') createTeam();
  else if (f === 'game') saveGame();
  else if (f === 'add') {
    const v = document.getElementById('iNeu').value.trim(); if (!v) return;
    const r = await sb.from('players').insert({ team_id: S.team.id, name: v, added_by_hand: true }); if (r.error) return fail(r.error);
    S.addOpen = false; await loadTeam(S.team.id); toast(v + ' hinzugefügt'); render();
  }
});

addEventListener('hashchange', () => {
  const m = location.hash.match(/^#join\/([a-z0-9]+)/i);
  if (m) return startJoin(m[1]);
  render();
});
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState === 'visible' && S.user && S.team) { try { await loadTeam(S.team.id); render(); } catch { } }
});

async function startJoin(code) {
  try {
    const { data, error } = await sb.rpc('team_preview', { code });
    if (error) throw error;
    if (!data?.length) { toast('Dieser Einladungslink ist ungültig'); location.hash = ''; return; }
    S.join = { code, ...data[0] }; store.set('zt_join', code);
    history.replaceState(null, '', location.pathname + '#login');
    if (S.user) {
      if (S.memberships.some(m => m.team.invite_code === code || m.team.trainer_code === code)) { S.join = null; store.set('zt_join', null); toast('Du bist schon in diesem Team'); location.hash = 'termine'; return; }
      if (S.join.as_trainer) await doJoin(null);
    }
  } catch (e) { fail(e); }
  render();
}

// ------------------------------------------------------------------ Start
(async () => {
  const { data } = await sb.auth.getSession();
  S.session = data.session; S.user = data.session?.user || null;
  const m = location.hash.match(/^#join\/([a-z0-9]+)/i) || [null, store.get('zt_join')];
  if (S.user) { try { await loadAll(); } catch (e) { fail(e); } }
  S.loading = false;
  if (m[1]) await startJoin(m[1]); else render();
  sb.auth.onAuthStateChange((ev, session) => {
    const had = !!S.user;
    S.session = session; S.user = session?.user || null;
    if (!had && S.user) setTimeout(afterLogin, 0);
    if (had && !S.user) render();
  });
})();
