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
const TICK = c => `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" style="stroke:${c}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>`;
const ICY = c => `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>`;
const ICN = c => `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>`;
const WA = `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0C0A15" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z"/></svg>`;

// Vereinsfarben: [aussen, Mitte, Übergang?]. null = ZappTeam-Farben.
// Die Maskenbilder enthalten pro Farbkanal, wie stark dort welche Farbe leuchtet; der SVG-Filter in index.html mischt daraus das Band.
let FARBEN = null;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const hex = c => '#' + c.map(v => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const hell = c => { const [r, g, b] = c.map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const heben = (c, min) => { let t = 0, x = c; while (hell(x) < min && t < 1) { t += 0.04; x = mix(c, [1, 1, 1], t); } return x; }; // dunkle Farben aufhellen, sonst leuchtet nichts
const pruefen = f => Array.isArray(f) && f.length >= 2 && f.length <= 3 && f.every(x => /^#[0-9a-f]{6}$/i.test(x)) ? f : null;
function farbenSetzen(f) {
  FARBEN = pruefen(f);
  const st = document.documentElement.style, set = (k, v) => v ? st.setProperty(k, v) : st.removeProperty(k);
  if (!FARBEN) { ['--c1', '--c2', '--c3', '--y', '--vio', '--no', '--sp', '--spt'].forEach(k => set(k)); return; }
  const a = heben(rgb(FARBEN[0]), 0.07), m = heben(rgb(FARBEN[1]), 0.12), u = FARBEN[2] ? heben(rgb(FARBEN[2]), 0.09) : mix(a, m, 0.5);
  set('--c1', hex(a)); set('--c2', hex(m)); set('--c3', hex(u)); set('--y', hex(heben(m, 0.22))); const sp = hell(heben(m, 0.22)) > 0.75 && Math.min(...m) > 0.7 ? a : heben(m, 0.22); set('--sp', hex(sp)); set('--spt', hell(sp) > 0.18 ? '#0C0A15' : '#FFFFFF'); // Spiele bleiben auch bei weisser Mitte von Trainings unterscheidbar
  set('--vio', '#5D5784'); set('--no', '#C9C3E6');
  const BG = [12 / 255, 10 / 255, 21 / 255];
  document.getElementById('farbmatrix').setAttribute('values', [0, 1, 2].map(i => `${a[i]} ${u[i]} ${m[i]} 0 ${BG[i]}`).join(' ') + ' 0 0 0 0 1');
}

// Lichtband: grosses Band (Einstieg, Termine), kleines Band (übrige Bildschirme), Linie unter dem Termin
const BAND = art => `<div class="band ${art}${FARBEN ? ' verein' : ''}" aria-hidden="true"><img src="band-${art}${FARBEN ? '-maske' : ''}.webp" alt=""></div>`;
const BEAM = (kind, share) => `<i class="beam ${kind}" style="--w:${Math.round(share * 100)}%"></i>`;
const LOADER = t => `<div class="spin" role="status"><svg aria-hidden="true" width="96" height="112" viewBox="0 0 96 112" fill="none" stroke-width="13" stroke-linejoin="bevel"><defs><linearGradient id="lb" x1="80" y1="14" x2="16" y2="98" gradientUnits="userSpaceOnUse"><stop style="stop-color:var(--c1)"/><stop offset=".3" style="stop-color:var(--c3)"/><stop offset=".5" style="stop-color:var(--c2)"/><stop offset=".7" style="stop-color:var(--c3)"/><stop offset="1" style="stop-color:var(--c1)"/></linearGradient></defs><path pathLength="100" stroke="url(#lb)" d="M6 16H80L16 96H90"/></svg><span>${t}</span></div>`;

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
  wk: null, mo: 0, cd: null, cf: '', q: '', ev: null, tk: null,
  login: { mode: 'phone', sent: false, value: '', busy: false },
  join: null, gd: null, tdraft: null, sel: null, addOpen: false, loading: true, just: null,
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
  farbenSetzen(m.team.band_colors); store.set('zt_farben', FARBEN && JSON.stringify(FARBEN));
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

// ---- Aufbau wie in der SC-Zollikon-App: Start, Kalender, Team, Leitung bzw. Profil
const ICON = {
  home: '<path d="M4 10.8 12 4l8 6.8V17.5a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5z"/><circle cx="12" cy="14.2" r="2.2" fill="currentColor" stroke="none"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/><circle cx="15.5" cy="15.2" r="2" fill="currentColor" stroke="none"/>',
  team: '<circle cx="12" cy="7.2" r="3.2" fill="currentColor" stroke="none"/><circle cx="4.6" cy="9.6" r="2.2" fill="currentColor" stroke="none"/><circle cx="19.4" cy="9.6" r="2.2" fill="currentColor" stroke="none"/><path d="M6.6 20v-1.2a5.4 5.4 0 0 1 10.8 0V20M1.8 18.4a3.6 3.6 0 0 1 2.4-3.6M22.2 18.4a3.6 3.6 0 0 0-2.4-3.6"/>',
  liste: '<rect x="5" y="4.5" width="14" height="16.5" rx="3"/><path d="M10 3.5h4v2.5h-4z" fill="currentColor"/><path d="M12 11h3.5M12 16h3.5"/><circle cx="8.8" cy="11" r="1.3" fill="currentColor" stroke="none"/><circle cx="8.8" cy="16" r="1.3" fill="currentColor" stroke="none"/>',
  user: '<circle cx="12" cy="7.6" r="4" fill="currentColor" stroke="none"/><path d="M4.5 20.5v-.5a7.5 6 0 0 1 15 0v.5"/>',
  shirt: '<path d="M8.5 4l-5 3 1.8 4.3 2.7-1V20h8v-9.7l2.7 1L20.5 7l-5-3a3.5 3.5 0 0 1-7 0z"/><circle cx="13.4" cy="13.6" r="1.4" fill="currentColor" stroke="none"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
  cup: '<path d="M7 4h10v5.5a5 5 0 0 1-10 0zM7 6H4v1.5A3.5 3.5 0 0 0 7.3 11M17 6h3v1.5a3.5 3.5 0 0 1-3.3 3.5M12 14.5v6M8 20.5h8"/><circle cx="12" cy="8.6" r="1.9" fill="currentColor" stroke="none"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  band: '<path d="M4 5h15L6 19h14"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.4" fill="currentColor" stroke="none"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2.5"/><circle cx="12" cy="17.6" r="1.1" fill="currentColor" stroke="none"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', chev: '<path d="m9 18 6-6-6-6"/>', back: '<path d="m15 18-6-6 6-6"/>',
};
const svg = (k, s = 24) => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>`;
const evByKey = k => {
  const p = (k || '').split(':');
  if (p[0] === 'g') { const g = S.games.find(x => x.id === p[1]); return g ? eventsIn(pd(g.game_date), pd(g.game_date)).find(e => e.key === k) : null; }
  return p[0] === 'tr' && p[2] ? eventsIn(pd(p[2]), pd(p[2])).find(e => e.key === k) || null : null;
};
const isHeute = d => iso(d) === iso(today0());
const evTitle = e => e.kind === 'sp' ? `${e.g.is_home ? 'Heim' : 'Auswärts'} · ${e.g.opponent}` : 'Training';
const dayTile = (e, mon) => `<span class="dt ${e.kind === 'sp' ? 'sp' : ''}"><small>${WD[e.d.getDay()]}</small><b>${e.d.getDate()}</b>${mon ? `<small>${MON[e.d.getMonth()]}</small>` : ''}</span>`;
const ansBtns = (e, w) => {
  const v = statusOf(e.key, S.myPlayer);
  return `<div class="evr"><button class="ab y ${v === 'yes' ? 'on' : ''}" aria-label="Zusage ${w}" aria-pressed="${v === 'yes'}" data-a="ans" data-k="${e.key}" data-v="yes">${ICY('currentColor')}</button><button class="ab n ${v === 'no' ? 'on' : ''}" aria-label="Absage ${w}" aria-pressed="${v === 'no'}" data-a="ans" data-k="${e.key}" data-v="no">${ICN('currentColor')}</button></div>`;
};
const ring = key => {
  const n = S.players.length, y = countOf(key, 'yes'), C = 2 * Math.PI * 15, l = y ? Math.max(3, y / n * C) : 0;
  return `<span class="rr"><span><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15"/>${l ? `<circle class="v" cx="18" cy="18" r="15" stroke-dasharray="${l.toFixed(1)} ${C.toFixed(1)}"/>` : ''}</svg><b>${y}</b></span><small>dabei</small></span>`;
};

function evRow(e, mon) {
  const sp = e.kind === 'sp', w = `${WD[e.d.getDay()]} ${dShort(e.d)}`, tr = isTrainer();
  const time = sp ? `Anpfiff ${hm(e.g.kickoff)}` : e.time;
  const due = sp && e.g.signup_deadline && e.g.signup_deadline >= iso(today0()) ? `<span class="due">Anmelden bis ${WD[pd(e.g.signup_deadline).getDay()]} ${dShort(pd(e.g.signup_deadline))}</span>` : '';
  let right = '', beam = '', lab = '';
  if (tr) { if (S.players.length) { right = ring(e.key); lab = `, ${countOf(e.key, 'yes')} von ${S.players.length} dabei`; } }
  else if (S.myPlayer) { right = ansBtns(e, w); const v = statusOf(e.key, S.myPlayer); if (v !== 'o') beam = BEAM(v + (S.just === e.key ? ' just' : ''), 1); }
  return `<div class="ev"><button type="button" class="evo" data-a="termin" data-k="${e.key}" aria-label="${w} ${esc(evTitle(e))}, ${esc(time)}${lab}. Details">${dayTile(e, mon)}<span class="evb">${isHeute(e.d) ? '<span class="heute">Heute</span>' : ''}<strong>${esc(evTitle(e))}</strong><span>${esc(time)}</span>${due}</span>${tr ? right + `<span class="go">${svg('chev', 18)}</span>` : ''}</button>${tr ? '' : right}${beam}</div>`;
}

// Woche mit Terminen suchen, ab Woche w in Richtung dir (leere Wochen werden übersprungen)
function wocheMit(w, dir) {
  for (let i = w; i >= 0 && i <= 40; i += dir) { const evs = eventsIn(i ? monday(i) : today0(), addD(monday(i), 6)); if (evs.length) return { w: i, evs }; }
  return null;
}
function wocheTile() {
  const first = wocheMit(0, 1);
  if (!first) return `<section class="tile"><p class="nix">Noch keine Termine.</p></section>`;
  let cur = S.wk == null ? first : wocheMit(S.wk, 1) || first;
  const prev = cur.w > first.w ? wocheMit(cur.w - 1, -1) : null, next = wocheMit(cur.w + 1, 1);
  queueMicrotask(() => ensureResponses(cur.evs.map(e => e.key)));
  const arr = (x, l, ic) => x ? `<button class="arr" aria-label="${l}" data-a="wk" data-v="${x.w}">${svg(ic, 22)}</button>` : '';
  const m = cur.evs[0].d, m2 = cur.evs.at(-1).d;
  return `<section class="tile"><header class="th"><h2>${MONL[m.getMonth()]}${m2.getMonth() !== m.getMonth() ? ' / ' + MONL[m2.getMonth()] : ''}</h2>${arr(prev, 'Vorherige Termine', 'back')}${arr(next, 'Nächste Termine', 'chev')}</header>${cur.evs.map(e => evRow(e)).join('')}</section>`;
}

// ------------------------------------------------------------------ Bausteine
function nav(cur) {
  const L = [['termine', 'Start', 'home'], ['kalender', 'Kalender', 'cal'], ['team', 'Team', 'team'], isTrainer() ? ['leitung', 'Leitung', 'liste'] : ['profil', 'Profil', 'user']];
  return `<nav class="nav" aria-label="Hauptmenü">${L.map(([r, l, ic]) => `<button type="button" data-go="${r}" ${r === cur ? 'aria-current="page"' : ''}><span class="ti">${svg(ic)}</span>${l}</button>`).join('')}</nav>`;
}
const teamTitel = m => [m?.club, m?.name].filter(Boolean).join(' · ');
const head = () => `<div class="head">${LOGO(32)}<span>${esc(teamTitel(S.team))}</span>${S.memberships.length > 1 ? `<button class="wechsel" data-a="teams">Wechseln</button>` : ''}</div>`;
// Kopf einer Seite: Pfeil zurück (to = Ziel, 'back' = eine Seite zurück, leer = Hauptseite), Titel, Unterzeile, Knopf rechts
const headOf = (t, sub, to, right) => `<div class="ht">${to ? `<button class="bk" aria-label="Zurück" ${to === 'back' ? 'data-a="back"' : to === 'farben' ? 'data-a="farben-back"' : `data-go="${to}"`}>${svg('back')}</button>` : ''}<div><h1>${t}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${right || ''}</div>`;
const hub = (ic, t, sub, attr) => `<button type="button" class="hub" ${attr}><span class="hic">${svg(ic)}</span><span class="hb"><strong>${t}</strong>${sub ? `<small>${sub}</small>` : ''}</span><span class="go">${svg('chev', 18)}</span></button>`;
const knopf = (ic, t, attr) => `<button type="button" class="kn" ${attr}><span class="hic">${svg(ic)}</span><span>${t}</span></button>`;
const trainerNames = () => S.members.filter(m => m.role !== 'mitglied').map(m => ({ name: m.user_id === S.user.id ? (m.profile?.display_name ? m.profile.display_name + ' (du)' : 'Du') : (m.profile?.display_name || 'Trainer'), role: m.role === 'haupttrainer' ? 'Haupttrainer' : 'Trainer' }));
const inviteUrl = code => `${location.origin}/#join/${code}`;
const myName = () => S.players.find(p => p.id === S.myPlayer)?.name || '';
const gruss = () => { const h = new Date().getHours(), n = (S.profile?.display_name || '').split(' ')[0]; return `${h >= 5 && h < 11 ? 'Guten Morgen' : h >= 5 && h < 19 ? 'Hoi' : 'Guten Abend'}${n ? ' ' + esc(n) : ''}`; };
const kidsSeg = () => { const kids = S.links.map(l => S.players.find(p => p.id === l.player_id)).filter(Boolean); return !isTrainer() && kids.length > 1 ? `<div class="seg" role="group" aria-label="Für wen">${kids.map(k => `<button type="button" data-a="kid" data-id="${k.id}" aria-pressed="${k.id === S.myPlayer}">${esc(k.name.split(' ')[0])}</button>`).join('')}</div>` : ''; };

// ------------------------------------------------------------------ Bildschirme
const V = {};

V.willkommen = () => `<div class="scr start">${BAND('start')}
<div class="sp1"></div>
<h1 class="wm">ZappTeam</h1><p class="claim">just a click</p>
<p class="lead">Wer kommt? Ein Tipp, und du weisst es.</p>
<button class="btn" data-a="want-login">Anmelden</button>
<button class="btn ghost" data-a="want-create">Team anlegen</button>
<p class="small ctr">Eingeladen? Öffne einfach den Link, den du bekommen hast.</p></div>`;

V.login = () => {
  const L = S.login, ph = L.mode === 'phone';
  const j = S.join;
  return `<div class="scr entry">${BAND('dash')}<button class="link" data-a="login-back">← Zurück</button><div class="sp1"></div>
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

V.name = () => `<div class="scr entry">${BAND('dash')}<div class="sp1"></div><h1>Wie heisst du?</h1><p class="mut">So sehen dich die anderen im Team, zum Beispiel als Trainer.</p>
<form data-f="name" style="display:flex;flex-direction:column;gap:12px"><div class="f"><label for="nm">Dein Name</label><input class="in" id="nm" autocomplete="name" placeholder="Vor- und Nachname" value="${esc(S.profile?.display_name || '')}" required></div>
<button class="btn" type="submit">Weiter</button></form></div>`;

V.joinname = () => `<div class="scr entry">${BAND('dash')}<div class="sp1"></div><h1>Fast geschafft</h1><p class="mut">Für welchen Spieler bzw. welche Spielerin meldest du dich an?</p>
<form data-f="joinname" style="display:flex;flex-direction:column;gap:12px"><div class="f"><label for="jn">Name des Spielers oder der Spielerin</label><input class="in" id="jn" placeholder="Vor- und Nachname" required><p class="small" style="font-size:13px">Eltern: Name des Kindes. Spieler mit eigenem Handy: dein eigener Name.</p></div>
<button class="btn" type="submit">Beitreten</button></form></div>`;

V.anlegen = () => {
  const d = S.tdraft ||= { name: '', club: '', sport: 'Fussball', days: [], von: '18:00', bis: '19:30', ort: '' };
  return `<div class="scr sub">${BAND('kopf')}${headOf('Team anlegen', 'Schritt 1 von 2', S.memberships.length ? 'termine' : '')}
<form class="tile fo" data-f="create">
<div class="f"><label for="iTeam">Teamname</label><input class="in" id="iTeam" data-d="name" value="${esc(d.name)}" placeholder="z. B. Junioren E" required maxlength="80"></div>
<div class="f"><label for="iClub">Verein (freiwillig)</label><input class="in" id="iClub" data-d="club" value="${esc(d.club)}" placeholder="z. B. FC Muster" maxlength="80"></div>
<div class="f"><label for="iSport">Sportart</label><select class="in" id="iSport" data-d="sport">${['Fussball', 'Handball', 'Unihockey', 'Volleyball', 'Basketball', 'Eishockey', 'Andere'].map(x => `<option ${x === d.sport ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
<div class="f"><span style="font-size:14px;color:var(--mut)">Trainingstage</span><div class="g7">${DAYS.map((n, i) => `<button type="button" class="chip" data-a="day" data-d="${i + 1}" aria-pressed="${d.days.includes(i + 1)}">${n}</button>`).join('')}</div></div>
<div class="g2"><div class="f"><label for="iVon">Trainingszeit von</label><input class="in" type="time" id="iVon" data-d="von" value="${d.von}"></div><div class="f"><label for="iBis">bis</label><input class="in" type="time" id="iBis" data-d="bis" value="${d.bis}"></div></div>
<div class="f"><label for="iOrt">Ort</label><input class="in" id="iOrt" data-d="ort" value="${esc(d.ort)}" placeholder="z. B. Sportanlage Muster"></div>
<button class="btn" type="submit">Weiter</button></form>
${S.memberships.length ? `<button class="link" style="align-self:center" data-go="termine">Abbrechen</button>` : `<button class="link" style="align-self:center" data-a="logout">Abmelden</button>`}</div>`;
};

V.einladen = () => {
  const link = inviteUrl(S.team.invite_code);
  const msg = `Hallo zusammen! ${S.team.name} ist jetzt auf ZappTeam. Hier anmelden und bei Trainings und Spielen zu- oder absagen: ${link}`;
  return `<div class="scr sub">${BAND('kopf')}${headOf('Spieler einladen', 'Schick den Link in deinen Team-Chat', 'termine')}
<div class="card"><p class="small">Einladungslink</p><p style="font-size:17px;font-weight:600;color:var(--y);overflow-wrap:anywhere">${esc(link)}</p></div>
<a class="btn" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">${WA}Per WhatsApp teilen</a>
<button class="btn ghost" data-a="copy" data-t="${esc(link)}">Link kopieren</button>
<div class="card"><b style="font-size:16px">So geht die Anmeldung</b><p class="small">Link antippen, Handynummer eingeben, Code bestätigen, Name des Spielers oder der Spielerin eingeben. Fertig.</p><p class="small"><b style="color:var(--txt)">Eltern</b> geben den Namen ihres Kindes ein, <b style="color:var(--txt)">Spieler mit eigenem Handy</b> ihren eigenen.</p></div>
<button class="btn ghost" data-go="termine">Zu meinem Team</button></div>`;
};

V.termine = () => {
  if (!S.team) return V.anlegen();
  const tr = isTrainer(), leer = !S.trainings.length && !S.games.length;
  // Offene Antworten der angezeigten Woche; Trainer: fehlende Antworten beim nächsten Termin
  const first = wocheMit(0, 1), wk = S.wk == null ? first : wocheMit(S.wk, 1) || first;
  let pille = '';
  if (wk && tr && S.players.length) { const e = first.evs[0], n = countOf(e.key, 'o'); if (n && S.respLoaded.has(e.key)) pille = `<button class="offen" data-a="termin" data-k="${e.key}">${isHeute(e.d) ? 'Heute' : WD[e.d.getDay()]}: ${n} Antwort${n > 1 ? 'en' : ''} offen</button>`; }
  if (wk && !tr && S.myPlayer) { const n = wk.evs.filter(e => S.respLoaded.has(e.key) && statusOf(e.key, S.myPlayer) === 'o').length; if (n) pille = `<span class="offen">${n} Antwort${n > 1 ? 'en' : ''} offen</span>`; }
  const start = tr && leer && !S.players.length ? `<section class="tile"><header class="th"><h2>Dein Team ist bereit</h2></header><p class="small">So geht es weiter:</p><div class="hubs">${hub('clock', 'Trainingszeiten eintragen', '', 'data-a="tr-edit"')}${hub('link', 'Spieler einladen', '', 'data-go="einladen"')}${hub('cup', 'Erstes Spiel eintragen', '', 'data-a="game-new"')}</div></section>` : '';
  return `<div class="scr dash">${BAND('dash')}${head()}<div class="hoi"><h1>${gruss()}</h1>${pille}</div>
${kidsSeg()}${!tr && !S.myPlayer ? `<p class="small">Du bist mit keinem Spieler verknüpft.</p>` : ''}
${start || (leer && !tr ? `<section class="tile"><p class="nix">Sobald der Trainer Trainings oder Spiele einträgt, erscheinen sie hier.</p></section>` : wocheTile())}
${tr && !start && !S.players.length ? hub('link', 'Spieler einladen', 'Noch niemand im Team', 'data-go="einladen"') : ''}
</div>${nav('termine')}`;
};

V.kalender = () => {
  const b = today0(); b.setDate(1); b.setMonth(b.getMonth() + S.mo);
  const e = new Date(b.getFullYear(), b.getMonth() + 1, 0, 12), all = eventsIn(b, e), t0 = iso(today0());
  const vor = (b.getDay() + 6) % 7, zellen = Array.from({ length: vor }, () => '<i></i>');
  for (let d = new Date(b); d <= e; d = addD(d, 1)) {
    const k = iso(d), de = all.filter(x => iso(x.d) === k), dots = [...new Set(de.map(x => x.kind))].map(x => `<u class="${x}"></u>`).join('');
    const cls = `${k === t0 ? 'heut' : ''} ${k < t0 ? 'alt' : ''} ${S.cd === k ? 'an' : ''}`;
    zellen.push(de.length ? `<button type="button" class="${cls}" data-a="tag" data-d="${k}" aria-pressed="${S.cd === k}" aria-label="${d.getDate()}. ${MONL[d.getMonth()]}, ${de.map(evTitle).map(esc).join(', ')}">${d.getDate()}<span>${dots}</span></button>` : `<b class="${cls}">${d.getDate()}</b>`);
  }
  const nurSp = S.cf === 'sp', list = all.filter(x => S.cd ? iso(x.d) === S.cd : iso(x.d) >= t0).filter(x => !nurSp || x.kind === 'sp');
  queueMicrotask(() => ensureResponses(list.map(x => x.key)));
  return `<div class="scr sub">${BAND('kopf')}${headOf('Kalender')}
<section class="tile"><header class="mh"><button class="arr" aria-label="Vorheriger Monat" data-a="mo" data-v="-1" ${S.mo <= 0 ? 'disabled' : ''}>${svg('back', 22)}</button><h2>${MONL[b.getMonth()]} ${b.getFullYear()}</h2><button class="arr" aria-label="Nächster Monat" data-a="mo" data-v="1">${svg('chev', 22)}</button></header>
<div class="mg">${DAYS.map(d => `<small>${d}</small>`).join('')}${zellen.join('')}</div><p class="leg"><span><u class="tr"></u>Training</span><span><u class="sp"></u>Spiel</span></p></section>
<div class="seg" role="group" aria-label="Filter"><button type="button" data-a="filter" data-v="" aria-pressed="${!nurSp}">Alle</button><button type="button" data-a="filter" data-v="sp" aria-pressed="${nurSp}">Spiele</button></div>
${kidsSeg()}<section class="tile">${list.length ? list.map(x => evRow(x)).join('') : `<p class="nix">${nurSp ? 'Keine Spiele' : 'Keine Termine'} ${S.cd ? 'an diesem Tag' : 'in diesem Monat'}.</p>`}</section>
${isTrainer() ? `<div class="g2">${knopf('clock', 'Training', 'data-a="tr-edit" aria-label="Trainingszeiten bearbeiten"')}${knopf('plus', 'Spiel', 'data-a="game-new" aria-label="Spiel eintragen"')}</div>` : ''}
</div>${nav('kalender')}`;
};

// Ein Termin: Angaben, eigene Antwort, für Trainer die Liste
V.termin = () => {
  const e = evByKey(S.tk);
  if (!e) { location.hash = 'termine'; return ''; }
  const sp = e.kind === 'sp', g = e.g, tr = isTrainer(), w = `${WDL[e.d.getDay()]}, ${e.d.getDate()}. ${MONL[e.d.getMonth()]}`;
  queueMicrotask(() => ensureResponses([e.key]));
  const z = (ic, t, sub, x) => `<div class="inf"><span class="hic">${svg(ic)}</span><span class="hb"><strong>${t}</strong>${sub ? `<small>${sub}</small>` : ''}</span>${x || ''}</div>`;
  const info = [
    z('clock', sp ? `Anpfiff ${hm(g.kickoff)}` : e.time, sp && g.meet_time ? `Besammlung ${hm(g.meet_time)}` : ''),
    e.ort ? z('pin', esc(e.ort), '', `<a class="mini" href="${mapUrl(e.ort)}" target="_blank" rel="noopener">Karte</a>`) : '',
    sp && g.signup_deadline ? z('cal', `Anmelden bis ${WD[pd(g.signup_deadline).getDay()]} ${dShort(pd(g.signup_deadline))}`) : '',
  ].join('');
  let mitte = '';
  if (!tr && S.myPlayer) {
    const v = statusOf(e.key, S.myPlayer);
    mitte = `${kidsSeg()}<section class="tile"><div class="ev"><span class="evb"><strong>${esc(myName().split(' ')[0])}</strong><span>${{ yes: 'Dabei', no: 'Abgesagt', o: 'Noch keine Antwort' }[v]}</span></span>${ansBtns(e, w)}${v !== 'o' ? BEAM(v + (S.just === e.key ? ' just' : ''), 1) : ''}</div></section>`;
  }
  if (tr) {
    const n = v => countOf(e.key, v), o = { o: 0, no: 1, yes: 2 }, L = { yes: 'Dabei', no: 'Abgesagt', o: 'Offen' };
    mitte = S.players.length ? `<section class="tile stats"><div><b class="y">${n('yes')}</b><span>dabei</span></div><div><b class="n">${n('no')}</b><span>abgesagt</span></div><div><b>${n('o')}</b><span>offen</span></div>${n('yes') ? BEAM('yes', n('yes') / S.players.length) : ''}</section>
${sp ? `<button class="btn" data-a="aufgebot" data-id="${g.id}">Aufgebot teilen</button>` : ''}
<section class="tile"><header class="th"><h2>Spieler</h2><span class="small">Antippen zum Ändern</span></header>${S.players.slice().sort((a, b) => o[statusOf(e.key, a.id)] - o[statusOf(e.key, b.id)] || a.name.localeCompare(b.name)).map(p => { const s = statusOf(e.key, p.id); return `<button type="button" class="li" data-a="player" data-ev="${e.key}" data-id="${p.id}"><span>${esc(p.name)}</span><span class="stt ${s}">${L[s]}</span></button>`; }).join('')}</section>`
      : hub('link', 'Spieler einladen', 'Noch niemand im Team', 'data-go="einladen"');
  }
  return `<div class="scr sub">${BAND('kopf')}${headOf(esc(evTitle(e)), w, 'back')}<section class="tile infs">${info}</section>${mitte}
${tr ? `<button class="btn ghost" ${sp ? `data-a="game-edit" data-id="${g.id}"` : 'data-a="tr-edit"'}>${sp ? 'Spiel ändern' : 'Trainingszeiten ändern'}</button>` : ''}</div>${nav('termine')}`;
};

V.team = () => {
  const tn = trainerNames(), n = S.players.length, next = S.games.filter(g => g.game_date >= iso(today0())), evs = next.map(g => evByKey('g:' + g.id)).filter(Boolean);
  queueMicrotask(() => ensureResponses(evs.map(e => e.key)));
  const tage = [...new Set(S.trainings.map(t => WD[t.weekday % 7]))].join(', ');
  return `<div class="scr sub">${BAND('kopf')}${headOf('Team', esc(teamTitel(S.team)))}
<div class="hubs">${hub('team', 'Kader', n ? `${n} Spieler` : 'Noch keine Spieler', 'data-go="kader"')}${hub('user', 'Trainer', tn.map(t => esc(t.name.replace(' (du)', '').split(' ')[0])).join(', '), 'data-go="trainer"')}${hub('clock', 'Trainingszeiten', tage || 'Noch nicht eingetragen', isTrainer() ? 'data-a="tr-edit"' : 'data-go="zeiten"')}</div>
<section class="tile"><header class="th"><h2>Zukünftige Spiele</h2><span class="small">${evs.length ? evs.length + (evs.length > 1 ? ' Spiele' : ' Spiel') : ''}</span></header>${evs.length ? evs.map(e => evRow(e, true)).join('') : `<p class="nix">Noch keine Spiele eingetragen.</p>`}</section>
${isTrainer() ? `<button class="btn ghost" data-a="game-new">+ Spiel</button>` : ''}</div>${nav('team')}`;
};
V.elternteam = () => V.team();

V.kader = () => {
  const tr = isTrainer(), n = S.players.length;
  const addForm = S.addOpen ? `<form class="tile fo" data-f="add"><div class="f"><label for="iNeu">Vor- und Nachname</label><input class="in" id="iNeu" placeholder="z. B. Lena Meier" autocomplete="off" maxlength="80" required></div><div class="g2"><button type="button" class="btn ghost sm" data-a="add-close">Abbrechen</button><button type="submit" class="btn sm">Hinzufügen</button></div><p class="small">Meldet sich später jemand mit genau diesem Namen an, wird er automatisch mit diesem Spieler verknüpft.</p></form>` : '';
  const li = p => tr ? `<button type="button" class="li" data-a="player" data-id="${p.id}" data-n="${esc(p.name.toLowerCase())}"><span>${esc(p.name)}</span>${p.added_by_hand ? '<span class="small">von Hand erfasst</span>' : `<span class="go">${svg('chev', 18)}</span>`}</button>` : `<div class="li" data-n="${esc(p.name.toLowerCase())}"><span>${esc(p.name)}</span></div>`;
  return `<div class="scr sub">${BAND('kopf')}${headOf('Kader', `${n} Spieler`, 'team')}
${tr ? `<div class="g2">${knopf('link', 'Einladen', 'data-go="einladen"')}${knopf('plus', 'Von Hand', 'data-a="add-open"')}</div>${addForm}` : ''}
${n > 9 ? `<input class="in" id="suche" type="search" placeholder="Name suchen" aria-label="Name suchen" autocomplete="off" value="${esc(S.q || '')}">` : ''}
<section class="tile">${n ? S.players.map(li).join('') : `<p class="nix">${tr ? 'Teile den Einladungslink im Team-Chat. Wer ihn antippt, erscheint hier.' : 'Noch keine Spieler.'}</p>`}</section></div>${nav('team')}`;
};

V.trainer = () => {
  const tn = trainerNames();
  return `<div class="scr sub">${BAND('kopf')}${headOf('Trainer', isTrainer() && S.team.plan === 'free' ? `${tn.length} von 3` : '', 'team')}
<section class="tile">${tn.map(t => `<div class="li"><span>${esc(t.name)}</span><span class="small">${t.role}</span></div>`).join('')}</section>
${isTrainer() ? `<button class="btn ghost" data-a="inv-trainer">+ Trainer einladen</button>` : ''}</div>${nav('team')}`;
};

V.zeiten = () => `<div class="scr sub">${BAND('kopf')}${headOf('Trainingszeiten', 'Jede Woche', 'team')}
<section class="tile">${S.trainings.map(t => `<div class="li"><span>${WDL[t.weekday % 7]}<small>${esc(t.location || '')}</small></span><span class="num">${hm(t.start_time)}–${hm(t.end_time)}</span></div>`).join('') || '<p class="nix">Noch keine Trainings eingetragen.</p>'}</section></div>${nav('team')}`;

V.spiel = () => {
  const g = S.gd;
  if (!g) { location.hash = 'termine'; return ''; }
  return `<div class="scr sub">${BAND('kopf')}${headOf(g.id ? 'Spiel ändern' : 'Spiel eintragen', '', 'back')}
<form class="tile fo" data-f="game">
<div class="f"><label for="gG">Gegner</label><input class="in" id="gG" data-g="opponent" value="${esc(g.opponent)}" placeholder="z. B. FC Beispiel" required maxlength="80"></div>
<div class="seg" role="group" aria-label="Ort des Spiels"><button type="button" data-a="heim" data-v="1" aria-pressed="${g.is_home}">Heimspiel</button><button type="button" data-a="heim" data-v="0" aria-pressed="${!g.is_home}">Auswärts</button></div>
<div class="f"><label for="gD">Datum</label><input class="in" type="date" id="gD" data-g="game_date" value="${esc(g.game_date)}" required></div>
<div class="g2"><div class="f"><label for="gB">Besammlung</label><input class="in" type="time" id="gB" data-g="meet_time" value="${hm(g.meet_time)}"></div><div class="f"><label for="gA">Anpfiff</label><input class="in" type="time" id="gA" data-g="kickoff" value="${hm(g.kickoff)}" required></div></div>
<div class="f"><label for="gF">Anmelden bis (freiwillig)</label><input class="in" type="date" id="gF" data-g="signup_deadline" value="${esc(g.signup_deadline || '')}"></div>
<div class="f"><label for="gO">Ort (Adresse)</label><input class="in" id="gO" data-g="location" value="${esc(g.location || '')}" placeholder="Adresse oder Sportanlage"><p class="small">Daraus wird automatisch ein Kartenlink.</p></div>
<button class="btn" type="submit">Spiel speichern</button></form>
${g.id ? `<button class="btn ghost del" data-a="game-del">Spiel löschen</button>` : ''}</div>`;
};

V.training = () => {
  const rows = S.trd?.rows;
  if (!rows) { location.hash = 'team'; return ''; }
  return `<div class="scr sub">${BAND('kopf')}${headOf('Trainingszeiten', 'Gilt jede Woche', 'back')}
${rows.map((t, i) => `<section class="tile fo"><div class="zw"><select class="in" aria-label="Wochentag" data-r="${i}" data-rk="weekday">${[1, 2, 3, 4, 5, 6, 7].map(d => `<option value="${d}" ${d === +t.weekday ? 'selected' : ''}>${WDL[d % 7]}</option>`).join('')}</select><button class="link del" data-a="tr-del" data-i="${i}">Entfernen</button></div>
<div class="g2"><input class="in" type="time" aria-label="Von" data-r="${i}" data-rk="start_time" value="${hm(t.start_time)}"><input class="in" type="time" aria-label="Bis" data-r="${i}" data-rk="end_time" value="${hm(t.end_time)}"></div>
<input class="in" aria-label="Ort" placeholder="Ort" data-r="${i}" data-rk="location" value="${esc(t.location || '')}"></section>`).join('')}
${rows.length < 3 || S.team.plan !== 'free' ? `<button class="btn ghost" data-a="tr-add">+ Training</button>` : `<p class="small ctr">Gratis: bis 3 Trainings pro Woche.</p>`}
<button class="btn" data-a="tr-save">Speichern</button></div>`;
};

V.aufgebot = () => {
  const g = S.games.find(x => x.id === S.sel?.game);
  if (!g) { location.hash = 'termine'; return ''; }
  const key = `g:${g.id}`;
  if (!S.sel.picked) { if (!S.respLoaded.has(key)) { ensureResponses([key]).then(() => { S.sel.picked = null; render(); }); } S.sel.picked = Object.fromEntries(S.players.map(p => [p.id, statusOf(key, p.id) === 'yes'])); }
  const L = { yes: 'Dabei', o: 'Offen', no: 'Abgesagt' };
  const ord = { yes: 0, o: 1, no: 2 };
  const list = S.players.slice().sort((a, b) => ord[statusOf(key, a.id)] - ord[statusOf(key, b.id)]);
  const names = list.filter(p => S.sel.picked[p.id]).map(p => p.name.split(' ')[0]);
  const d = pd(g.game_date);
  const msg = `Aufgebot ${S.team.name}\n${WDL[d.getDay()]}, ${dShort(d)} gegen ${g.opponent} (${g.is_home ? 'Heimspiel' : 'Auswärts'})\n${g.meet_time ? 'Besammlung ' + hm(g.meet_time) + ', ' : ''}Anpfiff ${hm(g.kickoff)}${g.location ? `\nOrt: ${g.location}\nKarte: ${mapUrl(g.location)}` : ''}\n\nAufgeboten: ${names.join(', ') || '–'}\n\nBei Absage bitte direkt in der App abmelden.`;
  S.sel.msg = msg;
  return `<div class="scr sub">${BAND('kopf')}${headOf('Aufgebot', `${WD[d.getDay()]} ${dShort(d)} ${hm(g.kickoff)} · gegen ${esc(g.opponent)}`, 'back')}
<section class="tile"><header class="th"><h2>Aufgeboten</h2><b class="num">${names.length}</b></header><p class="small">Alle mit Zusage sind schon angehakt.</p>
${list.map(p => { const on = !!S.sel.picked[p.id], st = statusOf(key, p.id); return `<button type="button" class="li pick ${on ? 'on' : ''}" aria-pressed="${on}" data-a="sel" data-id="${p.id}"><span>${esc(p.name)}</span><span class="pr"><span class="stt ${st}">${L[st]}</span><span class="check">${on ? TICK('#0C0A15') : ''}</span></span></button>`; }).join('')}</section>
<h2 class="ab2">So sieht die Nachricht aus</h2><div class="wa">${esc(msg)}</div>
<a class="btn" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">${WA}Per WhatsApp teilen</a>
<button class="btn ghost sm" data-a="copy-msg">Text kopieren</button></div>`;
};

const PRESETS = [['ZappTeam', null], ['Blau, Gelb, Rot', ['#0071B9', '#FFDD00', '#DC002E']], ['Blau, Weiss', ['#1457C8', '#FFFFFF']], ['Rot, Weiss', ['#D50A1E', '#FFFFFF']], ['Grün, Weiss', ['#0B8A3E', '#FFFFFF']], ['Schwarz, Gelb', ['#3A3A44', '#FFD400']], ['Blau, Rot', ['#0B3FA8', '#F0142E']], ['Grün, Gelb', ['#0A7A3C', '#FFE000']]];
const ZAPP = ['#4A1CFF', '#FFD60A', '#FF5A14'];
V.farben = () => {
  if (!isTrainer()) { location.hash = 'termine'; return ''; }
  if (S.fd === undefined) S.fd = pruefen(S.team.band_colors);
  farbenSetzen(S.fd);
  const f = S.fd || ZAPP, same = p => JSON.stringify(p) === JSON.stringify(S.fd);
  const sw = p => { const c = p || ZAPP; return `<span class="sw" style="background:linear-gradient(100deg,${c[0]} 22%,${c[2] || c[1]} 40%,${c[1]} 50%,${c[2] || c[1]} 60%,${c[0]} 78%)"></span>`; };
  const pick = (i, l, v) => `<label class="cp"><input type="color" data-farbe="${i}" value="${v}"><span>${l}</span></label>`;
  return `<div class="scr entry">${BAND('dash')}${headOf('Vereinsfarben', '', 'farben')}<div class="sp1"></div><p class="mut">Das Lichtband leuchtet für alle in ${esc(S.team.name)} in euren Farben.</p>
<section class="tile"><div class="ev"><span class="evo">${dayTile({ kind: 'tr', d: new Date(2027, 0, 5) })}<span class="evb"><strong>Training</strong><span>18:00–19:30</span></span></span><div class="evr" aria-hidden="true"><span class="ab y on">${ICY('currentColor')}</span><span class="ab n">${ICN('currentColor')}</span></div>${BEAM('yes', 1)}</div>
<div class="ev"><span class="evo">${dayTile({ kind: 'sp', d: new Date(2027, 0, 9) })}<span class="evb"><strong>Heim · FC Beispiel</strong><span>Anpfiff 10:30</span></span></span></div></section>
<h2 class="ab2">Vorschläge</h2><div class="pre">${PRESETS.map(([n, p], i) => `<button type="button" data-a="farben-pre" data-i="${i}" aria-pressed="${same(p)}">${sw(p)}<span>${n}</span></button>`).join('')}</div>
<h2 class="ab2">Eigene Farben</h2><div class="cps">${pick(0, 'Aussen', f[0])}${pick(2, 'Übergang', f[2] || hex(mix(rgb(f[0]), rgb(f[1]), 0.5)))}${pick(1, 'Mitte', f[1])}</div>
<p class="small">Dunkle Farben hellen wir etwas auf, damit sie auf dem dunklen Grund leuchten.</p>
<button class="btn" data-a="farben-save">Speichern</button></div>`;
};

V.leitung = () => {
  if (!isTrainer()) return V.profil();
  return `<div class="scr sub">${BAND('kopf')}${headOf('Leitung', esc(teamTitel(S.team)))}
<h2 class="ab2">Einladen</h2><div class="g2">${knopf('team', 'Spieler', 'data-go="einladen" aria-label="Spieler einladen"')}${knopf('user', 'Trainer', 'data-a="inv-trainer" aria-label="Trainer einladen"')}</div>
<h2 class="ab2">Eintragen</h2><div class="g2">${knopf('clock', 'Training', 'data-a="tr-edit" aria-label="Trainingszeiten eintragen"')}${knopf('cup', 'Spiel', 'data-a="game-new" aria-label="Spiel eintragen"')}</div>
<h2 class="ab2">App</h2><div class="g2">${knopf('band', 'Vereinsfarben', 'data-a="farben"')}${knopf('user', 'Profil', 'data-go="profil"')}</div>
<h2 class="ab2">Plan</h2><section class="tile"><div class="li"><span>Gratis<small>1 Team, 3 Trainer, 3 Trainings pro Woche</small></span><span class="offen">Dein Plan</span></div><div class="li"><span>Zapp Plus<small>Spielerprofile, Statistiken, Chat, News, Erinnerungen</small></span><span class="small">bald</span></div></section></div>${nav('leitung')}`;
};
V.mehr = () => V.leitung();

V.profil = () => {
  const n = S.profile?.display_name || '', kids = S.links.map(l => S.players.find(p => p.id === l.player_id)).filter(Boolean);
  const zeile = (ic, t, sub) => `<div class="inf"><span class="hic">${svg(ic)}</span><span class="hb"><strong>${t}</strong>${sub ? `<small>${sub}</small>` : ''}</span></div>`;
  return `<div class="scr sub">${BAND('kopf')}${headOf('Profil', '', isTrainer() ? 'leitung' : '')}
<section class="tile infs"><button type="button" class="inf" data-go="name"><span class="ava">${esc((n[0] || '?').toUpperCase())}</span><span class="hb"><strong>${esc(n || 'Name eintragen')}</strong><small>${isTrainer() ? (S.role === 'haupttrainer' ? 'Haupttrainer' : 'Trainer') : 'Mitglied'}</small></span><span class="go">${svg('chev', 18)}</span></button>
${kids.length ? zeile('shirt', esc(kids.map(k => k.name).join(', ')), 'Angemeldet für') : ''}
${zeile('phone', esc(S.user.phone ? '+' + S.user.phone : S.user.email || ''), 'Angemeldet mit')}
${S.memberships.length > 1 ? `<button type="button" class="inf" data-a="teams"><span class="hic">${svg('team')}</span><span class="hb"><strong>Team wechseln</strong><small>${esc(teamTitel(S.team))}</small></span><span class="go">${svg('chev', 18)}</span></button>` : ''}
<button type="button" class="inf" data-a="new-team"><span class="hic">${svg('plus')}</span><span class="hb"><strong>Weiteres Team anlegen</strong></span><span class="go">${svg('chev', 18)}</span></button></section>
<button class="btn ghost" data-a="logout">Abmelden</button><p class="swiss">ZappTeam · Gemacht von einem Trainer, für Vereine.</p></div>${nav(isTrainer() ? 'leitung' : 'profil')}`;
};

// ------------------------------------------------------------------ Rendern
function route() { return location.hash.slice(1) || ''; }
function go(r) { if (location.hash.slice(1) === r) render(); else location.hash = r; window.scrollTo(0, 0); }

function render() {
  const r = route();
  let html;
  if (S.loading) html = LOADER('Lädt …');
  else if (!S.user) html = (r === 'login' || S.join) ? V.login() : V.willkommen();
  else if (S.join) html = S.join.as_trainer ? LOADER('Beitreten …') : V.joinname();
  else if (r === 'name' || !S.profile?.display_name) html = V.name();
  else if (!S.team || r === 'anlegen') html = V.anlegen();
  else html = (V[r] || V.termine)();
  const alt = $app.querySelector('.band');
  $app.innerHTML = html;
  const neu = $app.querySelector('.band'); // gleiches Band behalten, damit es beim Antippen nicht flackert
  if (S.q) suchen();
  if (alt && neu && alt.outerHTML === neu.outerHTML) neu.replaceWith(alt);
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
  S.just = nv ? key : null; render(); S.just = null;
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
  else if (a === 'logout') { await sb.auth.signOut(); store.set('zt_team', null); store.set('zt_farben', null); location.hash = ''; location.reload(); }
  else if (a === 'day') { const d = +b.dataset.d, L = S.tdraft.days, i = L.indexOf(d); if (i >= 0) L.splice(i, 1); else if (L.length < 3) L.push(d); else toast('Gratis: bis 3 Trainings pro Woche'); L.sort(); render(); }
  else if (a === 'wk') { S.wk = +b.dataset.v; render(); }
  else if (a === 'mo') { S.mo = Math.max(0, S.mo + +b.dataset.v); S.cd = null; render(); }
  else if (a === 'tag') { S.cd = S.cd === b.dataset.d ? null : b.dataset.d; render(); }
  else if (a === 'filter') { S.cf = b.dataset.v; render(); }
  else if (a === 'termin') { S.tk = b.dataset.k; go('termin'); }
  else if (a === 'teams') sheet(`<h2>Team wechseln</h2><div>${S.memberships.map(m => `<button type="button" class="li" data-a="team-wahl" data-id="${m.team.id}"><span>${esc(teamTitel(m.team))}</span>${m.team.id === S.team.id ? TICK('var(--y)') : ''}</button>`).join('')}</div><button class="link" style="align-self:center" data-a="sheet-x">Schliessen</button>`);
  else if (a === 'team-wahl') { closeSheet(); if (b.dataset.id === S.team.id) return; S.loading = true; render(); try { await loadTeam(b.dataset.id); } catch (x) { fail(x); } S.wk = S.cd = S.tk = null; S.mo = 0; S.loading = false; go('termine'); }
  else if (a === 'kid') { S.myPlayer = b.dataset.id; render(); }
  else if (a === 'ans') { answer(b.dataset.k, b.dataset.v); }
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
    S.ev = b.dataset.ev || null;
    sheet(`<h2>${esc(p.name)}</h2>${S.ev ? `<p class="small">Antwort für diesen Termin setzen, zum Beispiel wenn sich jemand direkt bei dir gemeldet hat:</p><div class="g2"><button class="btn sm" data-a="set-st" data-id="${p.id}" data-v="yes">Dabei</button><button class="btn ghost sm" data-a="set-st" data-id="${p.id}" data-v="no">Abgesagt</button></div>` : ''}<button class="btn ghost sm" style="color:var(--del);border-color:var(--del)" data-a="player-del" data-id="${p.id}">Aus dem Team entfernen</button><button class="link" style="align-self:center" data-a="sheet-x">Schliessen</button>`);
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
  else if (a === 'farben') { S.fd = undefined; go('farben'); }
  else if (a === 'farben-pre') { S.fd = PRESETS[+b.dataset.i][1]; render(); }
  else if (a === 'farben-back') { S.fd = undefined; farbenSetzen(S.team.band_colors); go('leitung'); }
  else if (a === 'farben-save') {
    const r = await sb.from('teams').update({ band_colors: S.fd }).eq('id', S.team.id);
    if (r.error) return fail(r.error);
    S.team.band_colors = S.fd; S.fd = undefined; farbenSetzen(S.team.band_colors); store.set('zt_farben', FARBEN && JSON.stringify(FARBEN));
    toast('Vereinsfarben gespeichert'); go('leitung');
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

const suchen = () => { const q = (S.q || '').trim().toLowerCase(); document.querySelectorAll('[data-n]').forEach(x => { x.hidden = !x.dataset.n.includes(q); }); };
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.d && S.tdraft && !t.dataset.r) S.tdraft[t.dataset.d] = t.value;
  else if (t.id === 'suche') { S.q = t.value; suchen(); }
  else if (t.dataset.g && S.gd) S.gd[t.dataset.g] = t.value;
  else if (t.dataset.r && S.trd?.rows) S.trd.rows[+t.dataset.r][t.dataset.rk] = t.value;
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.dataset.farbe) { const f = (S.fd || ZAPP).slice(); if (t.dataset.farbe === '2' || f[2]) f[2] ||= f[1]; f[+t.dataset.farbe] = t.value; S.fd = f; render(); return; }
  if (t.tagName === 'SELECT' && t.dataset.d && S.tdraft) S.tdraft[t.dataset.d] = t.value;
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
  if (S.fd !== undefined && route() !== 'farben') { S.fd = undefined; farbenSetzen(S.team?.band_colors); }
  if (route() !== 'kader') { S.q = ''; S.addOpen = false; }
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
    S.join = { code, ...data[0] }; farbenSetzen(data[0].band_colors); store.set('zt_join', code);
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
  try { farbenSetzen(JSON.parse(store.get('zt_farben'))); } catch { }
  render();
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
