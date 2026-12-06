// The "Acasă" tab: one screen with today, birthdays, chores, the car, Crook, the morning routine and monthly bills.
// Shared data lives in spaces/{sid}/dash/{chores|dog|car|bills|routine}, one document each. Items are kept in maps
// keyed by id and written with merge, so two people editing different items never overwrite each other.
// Until a document is first edited, its defaults below are shown (nothing is written just by looking).

const DAY = 864e5;
const WD = ['L','Ma','Mi','J','V','S','D'];
const WDL = ['luni','marți','miercuri','joi','vineri','sâmbătă','duminică'];
const MON = ['ian','feb','mar','apr','mai','iun','iul','aug','sep','oct','nov','dec'];
const MON_L = ['ianuarie','februarie','martie','aprilie','mai','iunie','iulie','august','septembrie','octombrie','noiembrie','decembrie'];
const PICS = [['crook1','center 75%'],['crook2','center 35%'],['crook3','right 40%'],['crook4','center 78%'],['crook5','center 28%']];

const pad = n => String(n).padStart(2, '0');
const isoOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today0 = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
const addD = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const addM = (d, n) => { const last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate(); return new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), last)); };
const diff = (a, b) => Math.round((b - a) / DAY);
const dow = d => (d.getDay() + 6) % 7;
const fmt = d => `${d.getDate()} ${MON[d.getMonth()]}`;
const fmtY = d => `${fmt(d)} ${d.getFullYear()}`;
const deZile = n => n === 1 ? '1 zi' : (n % 100 >= 20 || (n % 100 === 0 && n)) ? `${n} de zile` : `${n} zile`;
const kmTxt = n => Math.round(n).toLocaleString('ro-RO');
const nid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const sorted = m => Object.entries(m || {}).map(([id, v]) => ({ ...v, id })).sort((a, b) => (a.ord || 0) - (b.ord || 0));
const clampP = p => Math.max(3, Math.min(100, Math.round(p)));
const DEL = { del:true };

const RT = { wake:'07:00', steps:[
  { id:'s1', e:'💧', name:'Trezire + un pahar cu apă', min:2 }, { id:'s2', e:'🚿', name:'Duș', min:15 },
  { id:'s3', e:'👕', name:'Îmbrăcat', min:10 }, { id:'s4', e:'☕', name:'Cafea + mic dejun', min:15 },
  { id:'s5', e:'🔑', name:'Chei · portofel · telefon', min:5 } ] };

const DEF = {
  chores:{ items:{
    trash:{ e:'🗑️', name:'Gunoiul', days:[6], min:5, note:'dimineața', ord:1 },
    wash:{ e:'🧺', name:'Spălat → uscător', days:[6], min:10, note:'mașina de spălat, apoi uscătorul', ord:2 },
    dust:{ e:'🪶', name:'Praf', days:[2], min:15, note:'după lucru · o cameră', rooms:['Dormitor','Sufragerie','Bucătărie','Baie'], cur:0, ord:3 } } },
  dog:{ profile:{ name:'Crook', breed:'Husky', born:'2021-06-28', weight:24, weightAt:null },
    weights:{},
    sup:{ kibble:{ e:'🦴', name:'Boabe Royal Canin 10 kg', short:'Boabe', unit:'%', total:100, bought:null, left:100, leftAt:null, buffer:7, ord:1 },
          cans:{ e:'🥫', name:'Conserve', short:'Conserve', unit:'buc', total:12, bought:null, left:12, leftAt:null, buffer:2, ord:2 } },
    care:{ salon:{ e:'🛁', name:'Baie la salon', last:null, every:30, max:60, note:'ideal lunar, neapărat la ~2 luni', ord:1 },
           pill:{ e:'💊', name:'Antiparazitar (pastilă)', last:null, every:90, note:'de verificat intervalul', ord:2 },
           vaccine:{ e:'💉', name:'Vaccin anual', last:null, every:365, ord:3 } },
    vet:{},
    buy:{ harness:{ e:'🦺', name:'Ham nou', note:'', ord:1 }, kong:{ e:'🔴', name:'Kong', note:'', ord:2 },
          crate:{ e:'📦', name:'Cușcă transport mașină', note:'', ord:3 } } },
  car:{ profile:{ model:'VW Passat B5.5', year:2005, color:'negru', engine:'', plate:'', km:null, kmAt:null },
    docs:{ vig:{ e:'🛣️', name:'Rovinietă', due:null, months:12, ord:1 }, park:{ e:'🅿️', name:'Parcare de reședință', due:null, months:12, ord:2 },
           rca:{ e:'🛡️', name:'RCA', due:null, months:12, ord:3 }, itp:{ e:'🔧', name:'ITP', due:null, months:12, ord:4 },
           tax:{ e:'💰', name:'Impozit auto', due:null, months:12, note:'până pe 31 martie', ord:5 } },
    kit:{ aid:{ e:'🩹', name:'Trusă medicală', exp:null, ord:1 }, ext:{ e:'🧯', name:'Extinctor', exp:null, ord:2 },
          tri:{ e:'🔺', name:'Triunghiuri', exp:null, ord:3 }, vest:{ e:'🦺', name:'Vestă reflectorizantă', exp:null, ord:4 } },
    maint:{ oil:{ e:'🛢️', name:'Ulei + filtre', km:10000, months:12, lastKm:null, last:null, ord:1 },
            belt:{ e:'⚙️', name:'Kit distribuție + pompă apă', km:90000, months:60, lastKm:null, last:null, ord:2 } },
    todo:{ wheels:{ e:'❄️', name:'Cumpără jante + anvelope de iarnă', note:'', done:false, ord:1 } },
    tyres:{ on:null, winter:11, summer:4 } },
  bills:{ items:{} },
  routine:{},
};

export function createHome(x){
  const { st, esc } = x;
  const D = name => st.dash[name] || DEF[name];
  const pic = (() => { const i = ((+x.lsGet('cal.pic', 0) || 0) + 1) % PICS.length; x.lsSet('cal.pic', i); return PICS[i]; })();
  const $b = q => x.body.querySelector(q);

  /* ---------- Writes ---------- */
  const merge = (t, p) => {
    for (const [k, v] of Object.entries(p)){
      if (v === DEL) delete t[k];
      else if (v && typeof v === 'object' && !Array.isArray(v) && t[k] && typeof t[k] === 'object' && !Array.isArray(t[k])) merge(t[k], v);
      else t[k] = v;
    }
    return t;
  };
  const toFs = p => Object.fromEntries(Object.entries(p).map(([k, v]) =>
    [k, v === DEL ? x.deleteField() : v && typeof v === 'object' && !Array.isArray(v) ? toFs(v) : v]));
  // Strip DEL markers from a patch that becomes a whole new document.
  const save = (name, patch) => st.dash[name]
    ? x.writeDash(name, toFs(patch), true)
    : x.writeDash(name, merge(structuredClone(DEF[name]), patch), false);

  /* ---------- Shared bits ---------- */
  const ring = o => `<div class="rg ${o.st}"><div class="ring" style="--p:${o.p};--c:var(--${o.st})"><b>${o.big}<small>${o.small}</small></b></div>
    <div class="l">${esc(o.label)}</div><div class="s">${o.sub}</div></div>`;
  const pill = (st0, t) => `<span class="pill t-${st0}">${t}</span>`;
  const tile = t => `<button class="cat${t.bad ? ' bad' : ''}" data-h="go" data-s="${t.sec}">
    <div class="r1"><span class="ic" style="background:var(--${t.bg}-soft)">${t.ic}</span><span class="n">${t.n}</span></div>
    <div class="lb">${t.lb}</div>${t.sev ? `<div class="sev">${t.sev}</div>` : `<div class="cs">${t.sub}</div>`}</button>`;
  const sevChips = (bad, warn, extra = '') => `${bad ? `<span class="t-bad">${bad} urgent${bad > 1 ? 'e' : ''}</span>` : ''}${warn ? `<span class="t-warn">${warn} curând</span>` : ''}${extra}`;
  const rel = d => { const n = diff(today0(), d); return n === 0 ? 'azi' : n === 1 ? 'mâine' : `${WDL[dow(d)]}, ${fmt(d)}`; };
  const ib = (h, ds, title, ic, dis = false) => `<button class="ib" data-h="${h}" ${Object.entries(ds).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ')} title="${title}" aria-label="${title}"${dis ? ' disabled' : ''}>${ic}</button>`;
  const editBtns = (f, id) => ib('edit', { f, id }, 'Modifică', '✎') + ib('del', { f, id }, 'Șterge', '🗑');
  const none = t => `<div class="none">${t}</div>`;

  /* ---------- Today ---------- */
  function secToday(){
    const n = new Date(), t0 = today0(), t1 = addD(t0, 1), ti = isoOf(t0), mi = isoOf(t1), all = x.events();
    const evT = x.expand(all, ti, ti), evM = x.expand(all, mi, mi);
    const live = evT.find(e => x.evStart(e) <= n && x.evEnd(e) > n), next = evT.find(e => x.evStart(e) > n);
    const leave = e => e.owner === x.me() && e.travel ? x.minToHm(Math.max(0, x.toMin(e.start) - e.travel)) : null;
    let now;
    if (live) now = ['⏳', `Acum: ${esc(live.emoji || '📌')} ${esc(live.title)}`, `până la ${live.end}${next ? ` · apoi ${esc(next.title)} la ${next.start}` : ''}`];
    else if (next) now = ['☕', 'Liber acum', `Următorul: ${esc(next.emoji || '')} ${esc(next.title)} la ${next.start}${leave(next) ? ` · pleci la ${leave(next)}` : ''}`];
    else now = ['🌿', 'Liber tot restul zilei', evM[0] ? `Mâine: ${esc(evM[0].emoji || '')} ${esc(evM[0].title)} la ${evM[0].start}` : 'Nimic programat nici mâine.'];
    const evRow = e => {
      const mine = e.owner === x.me(), past = x.evEnd(e) <= n, lv = leave(e);
      return `<div class="ev${past ? ' past' : ''}" data-act="open" data-id="${e.id}" data-date="${e.date}"><time>${e.start}</time>
        <i class="ebar" style="background:${x.COLOR[x.keyOf(e.owner)]}"></i>
        <div><b>${esc(e.emoji || '📌')} ${esc(e.title)}</b><small>${mine ? 'Al tău' : esc(x.nm(e.owner))} · ${x.fmtDur(x.evEnd(e) - x.evStart(e))}${lv ? ` · pleci la ${lv}` : ''}</small></div>
        ${e.shared ? (e.repeat ? pill('mute', '🔁') : '<span></span>') : pill('mute', '🔒 privat')}</div>`;
    };
    const choreRow = (c, d) => `<div class="ev"><time>${esc(c.note && /dimineat/.test(c.note) ? 'dimineața' : 'oricând')}</time><i class="ebar" style="background:var(--acc)"></i>
      <div><b>${esc(c.e)} ${esc(choreName(c))}</b><small>~${c.min} min · Casă</small></div>${ib('choreDone', { id:c.id, d:isoOf(d) }, 'Făcut', '✓')}</div>`;
    const bdRow = o => `<div class="ev" data-h="bd" data-id="${o.b.id}"><time>toată ziua</time><i class="ebar" style="background:var(--pink)"></i>
      <div><b>🎂 ${esc(o.b.name)}${o.age ? ` împlinește ${x.ageTxt(o.age)}` : ''}</b><small>zi de naștere${(o.b.ideas || []).length ? ` · ${o.b.ideas.length} idei de cadou` : ''}</small></div><span></span></div>`;
    const day = (evs, d) => {
      let h = '', end = null;
      for (const e of evs){
        const s = x.evStart(e);
        if (end && s - end >= 30 * 6e4 && s > n) h += `<div class="free">liber ${x.fmtDur(s - Math.max(end, n))}</div>`;
        h += evRow(e); end = Math.max(end || 0, x.evEnd(e));
      }
      return x.birthdaysIn(isoOf(d), isoOf(d)).map(bdRow).join('') + h + choresOn(d).map(c => choreRow(c, d)).join('');
    };
    const todayH = day(evT, t0), tomH = day(evM, t1);
    const left = evT.filter(e => x.evEnd(e) > n).length + choresOn(t0).length + x.birthdaysIn(ti, ti).length;
    return {
      summary:`${left ? `${left} ${left === 1 ? 'lucru' : 'lucruri'} azi` : 'Nimic azi'}${next ? ` · următorul la ${next.start}` : ''}`,
      tile:tile({ sec:'s-today', ic:'📅', bg:'acc', n:left, lb:'Azi', sub:live ? `acum: ${esc(live.title)}` : next ? `${esc(next.emoji || '')} ${esc(next.title)} · ${next.start}` : 'zi liberă' }),
      html:`<section class="hc c5" id="s-today"><div class="hd"><h2>Azi și mâine</h2><button class="go" data-act="tab" data-arg="week" title="Calendar">›</button></div>
        <div class="now"><div class="big">${now[0]}</div><div><b>${now[1]}</b><span>${now[2]}</span></div></div>
        ${todayH || none('Nimic programat azi. 🌿')}
        <div class="daysep">Mâine · ${WDL[dow(t1)]}</div>${tomH || none('Nimic programat.')}</section>`,
    };
  }

  /* ---------- Birthdays ---------- */
  const bdNext = b => { const date = x.nextBirthday(b); return { b, date, days:x.daysUntil(date), age:b.year ? +date.slice(0, 4) - b.year : null }; };
  const bdRing = (days, size = '') => `<div class="ring" style="--p:${clampP(100 - days * 100 / 60)};--c:var(--pink)${size}"><b>${days === 0 ? '🎉' : days}</b></div>`;
  function secBdays(){
    const list = st.birthdays.map(bdNext).filter(o => o.days <= 60).sort((a, b) => a.days - b.days || a.b.name.localeCompare(b.b.name));
    const row = o => {
      const d = parse(o.date), ideas = o.b.ideas || [];
      return `<button class="bd" data-h="bd" data-id="${o.b.id}">${bdRing(o.days)}<div class="n"><b>${esc(o.b.name)}</b>
        <span>${WDL[dow(d)]}, ${fmt(d)}${o.age ? ` · face ${x.ageTxt(o.age)}` : ''}</span>
        ${ideas.length ? `<div class="gifts">${ideas.slice(0, 2).map(i => `<span>🎁 ${esc(i.t)}</span>`).join('')}${ideas.length > 2 ? `<span>+${ideas.length - 2}</span>` : ''}</div>` : ''}</div>
        <div class="d">${o.days === 0 ? '<b>azi</b>' : o.days === 1 ? '<b>mâine</b>' : `<b>${o.days}</b>${o.days % 100 >= 20 ? 'de zile' : 'zile'}`}</div></button>`;
    };
    const soon = list.filter(o => o.days <= 30), first = list[0];
    return {
      tile:tile({ sec:'s-bday', ic:'🎂', bg:'pink', n:soon.length, lb:'Zile de naștere',
        sub:first ? `${esc(first.b.name)} · ${first.days === 0 ? 'azi 🎉' : first.days === 1 ? 'mâine' : `peste ${deZile(first.days)}`}` : 'nimic în 60 de zile' }),
      html:`<section class="hc c4" id="s-bday"><div class="hd"><h2>Zile de naștere</h2><span class="hmeta">următoarele 60 de zile</span>
        <button class="go" data-act="tab" data-arg="bday" title="Toate">›</button></div>
        ${list.slice(0, 6).map(row).join('') || none('Nicio zi de naștere în următoarele 60 de zile.')}
        ${list.length > 6 ? `<div class="none">și încă ${list.length - 6}…</div>` : ''}</section>`,
    };
  }

  /* ---------- Casă ---------- */
  const chores = () => sorted(D('chores').items);
  const choreName = c => c.rooms?.length ? `${c.name}: ${c.rooms[(c.cur || 0) % c.rooms.length]}` : c.name;
  const isDone = (c, di) => (c.done || []).includes(di);
  const nextOcc = c => { for (let i = 0; i < 7; i++){ const d = addD(today0(), i); if (c.days?.includes(dow(d)) && !isDone(c, isoOf(d))) return d; } return null; };
  const choresOn = d => chores().filter(c => c.days?.includes(dow(d)) && !isDone(c, isoOf(d)));
  function secChores(){
    const t0 = today0(), mon = addD(t0, -dow(t0)), list = chores();
    let week = 0;
    const strip = WD.map((w, i) => {
      const tot = list.filter(c => c.days?.includes(i)).reduce((a, c) => a + (+c.min || 0), 0); week += tot;
      return `<div class="hwd${i === dow(t0) ? ' today' : ''}">${w}<b>${addD(mon, i).getDate()}</b><em>${tot ? tot + '′' : ''}</em></div>`;
    }).join('');
    const up = list.map(c => ({ c, d:nextOcc(c) })).filter(o => o.d).sort((a, b) => a.d - b.d);
    const rows = up.map(({ c, d }) => {
      const rot = c.rooms?.length ? `<div class="rot">${c.rooms.map((r, k) => `<span class="${k === (c.cur || 0) % c.rooms.length ? 'on' : ''}">${esc(r)}</span>`).join('')}</div>` : '';
      return `<div class="task"><div class="ic">${esc(c.e)}</div><div><b>${esc(choreName(c))}</b><span>${esc(c.note || '')}</span>${rot}</div>
        <div class="when"><span class="dur">⏱ ${c.min} min</span>${rel(d)}${ib('choreDone', { id:c.id, d:isoOf(d) }, 'Făcut', '✓')}</div></div>`;
    }).join('');
    const f = up[0];
    return {
      tile:tile({ sec:'s-home', ic:'🏠', bg:'blue', n:up.length, lb:'Casă', sub:f ? `${rel(f.d)} · ~${f.c.min} min` : 'nimic de făcut' }),
      html:`<section class="hc c3" id="s-home"><div class="hd"><h2>Casă</h2><span class="hmeta">${week} min / săpt.</span>
        <button class="go" data-h="sheet" data-k="chores" title="Editează sarcinile">✎</button></div>
        <div class="week">${strip}</div>${rows || none('Nimic de făcut săptămâna asta. Apasă ✎ ca să adaugi sarcini.')}</section>`,
    };
  }

  /* ---------- Crook ---------- */
  function supplyView(s){
    const o = { label:`${s.e} ${s.short || s.name}`, p:0 }, unit = s.unit === '%' ? '%' : ' buc';
    if (!s.bought) return { ...o, st:'mute', big:'—', small:'', sub:'când l-ai luat?', rank:900, tag:'nesetat',
      txt:'apasă „Am luat azi” sau alege data, apoi mută din când în când cursorul' };
    const leftAt = s.leftAt || s.bought, used = s.total - s.left, d = diff(parse(s.bought), parse(leftAt));
    o.p = clampP(used / s.total * 100);
    if (s.left <= 0) return { ...o, p:100, st:'bad', big:'0', small:'rămas', sub:'cumpără acum', rank:-99, txt:'s-a terminat', tag:'cumpără acum' };
    if (d <= 0 || used <= 0) return { ...o, st:'ok', big:s.left + unit.trim(), small:'rămas', sub:`luat ${fmt(parse(s.bought))}`, rank:99,
      txt:'mută cursorul peste câteva zile și estimez când se termină', tag:'prea devreme' };
    const end = new Date(parse(leftAt).getTime() + s.left / (used / d) * DAY), buyBy = addD(end, -(s.buffer || 0)), days = diff(today0(), buyBy);
    const st0 = days < 0 ? 'bad' : days <= 5 ? 'warn' : 'ok';
    return { ...o, st:st0, big:days < 0 ? '!' : days, small:days < 0 ? 'acum' : days === 1 ? 'zi' : 'zile', rank:days,
      sub:days < 0 ? 'cumpără acum' : `cumpără până ~${fmt(buyBy)}`,
      txt:`se termină pe la ${fmt(end)} (±1 săpt.) · cumpără până pe ~${fmt(buyBy)}`, tag:days < 0 ? 'cumpără acum' : `în ~${deZile(days)}` };
  }
  const everyTxt = n => n % 365 === 0 ? (n === 365 ? 'anual' : `la ${n / 365} ani`) : n % 30 === 0 ? (n === 30 ? 'lunar' : `la ${n / 30} luni`) : n % 7 === 0 ? `la ${n / 7} săpt.` : `la ${n} zile`;
  function careView(c){
    const label = `${c.e} ${c.name.split(' (')[0]}`;
    if (!c.last) return { label, st:'mute', p:0, rank:800, big:'—', small:'', sub:'când a fost ultima dată?', tag:'nesetat' };
    const el = diff(parse(c.last), today0()), left = c.every - el;
    const st0 = c.max && el > c.max ? 'bad' : left < 0 ? (c.max ? 'warn' : 'bad') : left <= Math.max(3, Math.round(c.every * .15)) ? 'warn' : 'ok';
    return { label, p:clampP(el / c.every * 100), st:st0, rank:left, big:Math.abs(left), small:left >= 0 ? (left === 1 ? 'zi' : 'zile') : 'întârziere',
      sub:`ultima ${fmt(parse(c.last))}`, tag:left >= 0 ? `în ${deZile(left)}` : `întârziat ${deZile(-left)}` };
  }
  // Born: a date (older data may hold just the year).
  const bornDate = p => !p.born ? null : typeof p.born === 'number' ? new Date(p.born, 0, 1) : parse(p.born);
  const ageOf = p => { const b = bornDate(p), t = today0(); if (!b) return null;
    return t.getFullYear() - b.getFullYear() - (t < new Date(t.getFullYear(), b.getMonth(), b.getDate()) ? 1 : 0); };
  const kg = n => `${String(n).replace('.', ',')} kg`;
  const dogLine = p => [p.breed, ageOf(p) != null ? x.ageTxt(ageOf(p)) : '', p.weight ? kg(p.weight) : ''].filter(Boolean).join(' · ');
  // Days until the dog's next birthday (null if the birth date isn't known exactly).
  const dogBday = p => { if (typeof p.born !== 'string') return null; const b = parse(p.born), t = today0();
    let n = new Date(t.getFullYear(), b.getMonth(), b.getDate()); if (n < t) n = new Date(t.getFullYear() + 1, b.getMonth(), b.getDate());
    return { days:diff(t, n), age:n.getFullYear() - b.getFullYear() }; };
  function secDog(){
    const dog = D('dog'), p = dog.profile || {}, sups = sorted(dog.sup), cares = sorted(dog.care);
    const sup = sups.map(supplyView), care = cares.map(careView);
    const top = [...care].sort((a, b) => a.rank - b.rank).slice(0, Math.max(2, 4 - sup.length));
    const open = sorted(dog.buy).filter(b => !b.done);
    const v = sorted(dog.vet).sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];
    const all = [...sup, ...care], bad = all.filter(o => o.st === 'bad').length, warn = all.filter(o => o.st === 'warn').length;
    return {
      tile:tile({ sec:'s-dog', ic:'🐺', bg:'dog', n:bad + warn + open.length, lb:esc(p.name || 'Crook'), bad,
        sev:sevChips(bad, warn, open.length ? `<span class="t-dog">${open.length} de cumpărat</span>` : '') || '<span class="t-ok">totul ok</span>' }),
      html:`<section class="hc c8" id="s-dog"><div class="hd"><h2>${esc(p.name || 'Crook')}</h2><button class="go" data-h="sheet" data-k="dog" title="Fișa completă">›</button></div>
        <div class="two-col"><div>
          <div class="ph dogh" data-h="sheet" data-k="dog"><h3>${esc(p.name || 'Crook')}</h3><p>${esc(dogLine(p))}${(bd => bd && bd.days <= 30
              ? ` · 🎂 ${bd.days === 0 ? `azi face ${x.ageTxt(bd.age)}! 🎉` : `face ${x.ageTxt(bd.age)} peste ${deZile(bd.days)}`}` : '')(dogBday(p))}</p>
            <img class="dogimg" src="img/${pic[0]}.webp" style="object-position:${pic[1]}" alt="${esc(p.name || 'Crook')}">
            <div class="km">apasă pentru fișa completă ›</div></div>
          <div class="vet" data-h="sheet" data-k="dog">${v ? `<div class="vh"><b>🩺 Ultima vizită la veterinar</b>${pill('mute', `${fmt(parse(v.date))} · acum ${deZile(diff(parse(v.date), today0()))}`)}</div>
            <p>${esc(v.title)}</p>${v.note ? `<div class="note">📝 ${esc(v.note)}</div>` : ''}` : '<b>🩺 Nicio vizită la veterinar notată</b><p>Le adaugi din fișă.</p>'}</div>
        </div><div>
          <div class="rings">${[...sup, ...top].map(ring).join('')}</div>
          <div class="sect">De cumpărat pentru el</div>
          <div class="buy">${open.map(b => `<span>${esc(b.e)} ${esc(b.name)}${b.note ? ` <small>${esc(b.note)}</small>` : ''}</span>`).join('') || '<span class="none">Nimic de cumpărat 🎉</span>'}</div>
        </div></div></section>`,
    };
  }

  /* ---------- Car ---------- */
  const car = () => D('car');
  function docView(d){
    const label = `${d.e} ${d.name.split(' (')[0]}`;
    if (!d.due) return { label, st:'mute', p:0, big:'—', small:'', sub:'setează data', rank:9e6, tag:'nesetat' };
    const left = diff(today0(), parse(d.due)), period = (d.months || 12) * 30.4;
    const st0 = left < 0 ? 'bad' : left <= 30 ? 'warn' : 'ok';
    return { label, st:st0, p:clampP(100 - left / period * 100), big:left < 0 ? '!' : left, small:left < 0 ? 'expirat' : left === 1 ? 'zi' : 'zile',
      sub:fmt(parse(d.due)), rank:left, tag:left < 0 ? `expirat de ${deZile(-left)}` : left === 0 ? 'expiră azi' : deZile(left) };
  }
  function kitView(k){
    if (!k.exp) return { st:'ok', tag:'✓', rank:9e6 };
    const left = diff(today0(), parse(k.exp)), d = parse(k.exp);
    return { st:left < 0 ? 'bad' : left <= 60 ? 'warn' : 'ok', rank:left,
      tag:left < 0 ? 'expirat' : left <= 60 ? `expiră în ${deZile(left)}` : `până în ${MON[d.getMonth()]} ${d.getFullYear()}` };
  }
  function maintView(m){
    const P = car().profile || {};
    const kmLeft = m.km && m.lastKm != null && P.km != null ? m.lastKm + m.km - P.km : null;
    const dLeft = m.months && m.last ? diff(today0(), addM(parse(m.last), m.months)) : null;
    const every = [m.km ? `${kmTxt(m.km)} km` : '', m.months ? `${m.months} luni` : ''].filter(Boolean).join(' sau ');
    const lastT = [m.lastKm != null ? `${kmTxt(m.lastKm)} km` : '', m.last ? fmtY(parse(m.last)) : ''].filter(Boolean).join(', ');
    const sub = `${every ? `la fiecare ${every}` : ''}${lastT ? ` · ultima: ${lastT}` : ' · notează când s-a făcut ultima dată'}`;
    if (kmLeft == null && dLeft == null) return { st:'mute', tag:'nesetat', rank:9e6, sub };
    const bad = (kmLeft != null && kmLeft < 0) || (dLeft != null && dLeft < 0);
    const warn = (kmLeft != null && kmLeft <= 1000) || (dLeft != null && dLeft <= 30);
    const parts = [kmLeft != null ? (kmLeft < 0 ? `depășit cu ${kmTxt(-kmLeft)} km` : `~${kmTxt(kmLeft)} km`) : '',
      dLeft != null && (kmLeft == null || dLeft <= 60) ? (dLeft < 0 ? `întârziat ${deZile(-dLeft)}` : `în ${deZile(dLeft)}`) : ''].filter(Boolean);
    return { st:bad ? 'bad' : warn ? 'warn' : 'ok', tag:parts.join(' · '), rank:Math.min(kmLeft ?? 9e6, (dLeft ?? 9e6) * 30), sub };
  }
  const SEASON = { winter:['❄️','iarnă','Iarnă'], summer:['☀️','vară','Vară'] };
  // Tyre change windows: the 2nd–3rd week (days 8–21) of the chosen month, before the queues start.
  function tyreView(){
    const t = car().tyres || {}, t0 = today0(), y = t0.getFullYear(), mon = { winter:t.winter || 11, summer:t.summer || 4 };
    const startIn = (s, yy) => new Date(yy, mon[s] - 1, 8);
    const lastStart = s => startIn(s, y) <= t0 ? startIn(s, y) : startIn(s, y - 1);
    const cur = lastStart('winter') > lastStart('summer') ? 'winter' : 'summer', other = cur === 'winter' ? 'summer' : 'winter';
    const cS = lastStart(cur), cE = addD(cS, 13), nS = startIn(other, y) > t0 ? startIn(other, y) : startIn(other, y + 1), nE = addD(nS, 13);
    const nDays = diff(t0, nS), range = (a, b) => `${a.getDate()}–${b.getDate()} ${MON_L[b.getMonth()]}`;
    let now;
    if (t.on === cur) now = { st:'ok', p:100, big:'✓', title:`${SEASON[cur][2]} — montate`, sub:`de schimbat pe ${SEASON[other][1]} pe ${range(nS, nE)}` };
    else if (t0 <= cE) now = { st:'warn', p:clampP(diff(cS, t0) / 14 * 100), big:diff(t0, cE), title:`${SEASON[cur][2]} — e fereastra de schimb`,
      sub:`${range(cS, cE)} · mai ai ${deZile(diff(t0, cE))}` };
    else now = { st:'bad', p:100, big:'!', title:`${SEASON[cur][2]} — încă nemontate`, sub:`fereastra a fost ${range(cS, cE)} · ${deZile(diff(cE, t0))} întârziere` };
    const next = { st:nDays <= 14 ? 'warn' : 'ok', p:clampP(100 - nDays / 182 * 100), big:nDays, title:`${SEASON[other][2]} — ${range(nS, nE)}`, sub:`peste ${deZile(nDays)}` };
    const doy = d => (d - new Date(d.getFullYear(), 0, 1)) / DAY / 365 * 100;
    const wS = doy(startIn('winter', y)), sS = doy(startIn('summer', y));
    const winterFirst = wS < sS;   // usual case: summer window in spring, winter in autumn
    const seg = winterFirst ? [['s', wS], ['w', sS - wS], ['s', 100 - sS]] : [['w', sS], ['s', wS - sS], ['w', 100 - wS]];
    return { t, cur, other, now, next, nS, nE, mounted:t.on === cur,
      bar:`<div class="yr">${seg.map(([c, w]) => `<div class="${c}" style="width:${w}%"></div>`).join('')}
        <div class="win sw" style="left:${sS}%;width:3.8%"></div><div class="win" style="left:${wS}%;width:3.8%"></div>
        <div class="todaymk" style="left:${doy(t0)}%"></div></div>
        <div class="months">${MON.map(m => `<span>${m}</span>`).join('')}</div>` };
  }
  const seasonRow = o => `<div class="season"><div class="ring" style="--p:${o.p};--c:var(--${o.st})"><b>${o.big}</b></div><div><b>${o.title}</b><span>${o.sub}</span></div></div>`;
  function secCar(){
    const c = car(), P = c.profile || {}, docs = sorted(c.docs).map(d => ({ d, v:docView(d) }));
    const kit = sorted(c.kit).map(k => ({ k, v:kitView(k) })), maint = sorted(c.maint).map(m => ({ m, v:maintView(m) }));
    const todos = sorted(c.todo).filter(t => !t.done), T = tyreView();
    const issues = [...docs, ...kit, ...maint].map(o => o.v.st).concat(T.now.st, T.next.st === 'warn' ? 'warn' : 'ok');
    const bad = issues.filter(s => s === 'bad').length, warn = issues.filter(s => s === 'warn').length;
    const ringsH = [...docs].sort((a, b) => a.v.rank - b.v.rank).slice(0, 4).map(o => ring(o.v)).join('');
    const rows = [
      ...todos.map(t => `<div class="trow"><span>${esc(t.e)} ${esc(t.name)}</span>${t.due ? pill(diff(today0(), parse(t.due)) < 0 ? 'bad' : 'mute', `până pe ${fmt(parse(t.due))}`) : ''}${ib('todoDone', { id:t.id }, 'Făcut', '✓')}</div>`),
      ...maint.filter(o => o.v.st === 'bad' || o.v.st === 'warn').map(o => `<div class="trow"><span>${esc(o.m.e)} ${esc(o.m.name)}</span>${pill(o.v.st, o.v.tag)}</div>`),
      ...kit.filter(o => o.v.st !== 'ok').map(o => `<div class="trow"><span>${esc(o.k.e)} ${esc(o.k.name)}</span>${pill(o.v.st, o.v.tag)}</div>`),
    ];
    const kmLine = P.km != null ? `Kilometraj <b>${kmTxt(P.km)} km</b>${P.kmAt ? ` · actualizat ${diff(parse(P.kmAt), today0()) === 0 ? 'azi' : `acum ${deZile(diff(parse(P.kmAt), today0()))}`}` : ''}` : 'Kilometraj: apasă ca să-l notezi';
    return {
      tile:tile({ sec:'s-car', ic:'🚗', bg:'warn', n:bad + warn + todos.length, lb:'Mașina', bad,
        sev:sevChips(bad, warn, todos.length ? `<span class="t-mute">${todos.length} de făcut</span>` : '') || '<span class="t-ok">totul ok</span>' }),
      html:`<section class="hc c8" id="s-car"><div class="hd"><h2>Mașina</h2><button class="go" data-h="sheet" data-k="car" title="Fișa mașinii">›</button></div>
        <div class="two-col"><div class="ph carh" data-h="sheet" data-k="car"><h3>${esc(P.model || 'Mașina')}</h3>
            <p>${esc([P.year, P.color, P.plate].filter(Boolean).join(' · '))}</p>
            <img class="carimg" src="img/car.webp" alt=""><div class="km">${kmLine}</div></div>
          <div><div class="rings">${ringsH}</div><div class="todo">${rows.join('') || none('Nimic de făcut. 🚗')}</div></div></div>
        <div class="tyre"><div class="tyh"><b>🛞 Anvelope</b>
            ${T.mounted ? pill('blue', `următorul schimb: ${SEASON[T.other][1]} · ${T.nS.getDate()}–${T.nE.getDate()} ${MON_L[T.nE.getMonth()]}`)
              : `<button class="hb sm" data-h="tyreOn" data-v="${T.cur}">✓ Am montat roțile de ${SEASON[T.cur][1]}</button>`}</div>
          <div class="tyre-bar">${T.bar}<div class="tleg"><span>▨ fereastra de schimb (săpt. 2–3, fără coadă)</span><span style="color:var(--blue)">■ iarnă</span><span style="color:var(--ok)">■ vară</span><span>▍ azi</span></div></div>
          <div class="tyre-phone">${seasonRow(T.now)}${seasonRow(T.next)}</div></div></section>`,
    };
  }

  /* ---------- Routine ---------- */
  const toMinS = t => { const [h, m] = (t || '07:00').split(':').map(Number); return h * 60 + m; };
  const hm = m => `${Math.floor(m / 60) % 24}:${pad(m % 60)}`;
  const members = () => st.space?.members || [x.me()];
  const rtWho = () => { const w = x.lsGet('cal.rtwho', ''); return members().includes(w) ? w : x.me(); };
  const routineOf = uid => D('routine')[uid] || RT;
  const whoSeg = (id) => members().length > 1 ? `<div class="who" id="${id}">${members().map(u =>
    `<button data-h="who" data-p="${u}" class="${u === rtWho() ? 'on' : ''}">${esc(x.nm(u))}</button>`).join('')}</div>` : '';
  function secRoutine(){
    const r = routineOf(rtWho()), now = new Date(), nowM = now.getHours() * 60 + now.getMinutes();
    let t = toMinS(r.wake);
    const steps = (r.steps || []).map(s => { const start = t; t += +s.min || 0;
      return `<div class="rs${nowM >= start && nowM < t ? ' cur' : ''}"><time>${hm(start)}</time><span class="e">${esc(s.e)}</span><b>${esc(s.name)}</b><small>${s.min} min</small></div>`; }).join('');
    return { html:`<section class="hc c4" id="s-routine"><div class="hd"><h2>Rutina de dimineață</h2>${whoSeg('rtWho')}
        <button class="go" data-h="sheet" data-k="routine" title="Editează rutina">✎</button></div>
      ${steps || none('Niciun pas. Apasă ✎ ca să adaugi.')}
      <div class="leave"><div><small>dacă te trezești la ${hm(toMinS(r.wake))}</small><br>ieși pe ușă la</div><b>${hm(t)}</b></div></section>` };
  }

  /* ---------- Bills ---------- */
  const monthKey = () => isoOf(today0()).slice(0, 7);
  function billView(b){
    if (b.paid === monthKey()) return { st:'ok', tag:'✓ plătit', rank:99 };
    const t0 = today0(), last = new Date(t0.getFullYear(), t0.getMonth() + 1, 0).getDate();
    const due = new Date(t0.getFullYear(), t0.getMonth(), Math.min(b.day, last)), n = diff(t0, due);
    if (n < 0) return { st:'bad', tag:`întârziat ${deZile(-n)}`, rank:n, due };
    return { st:n <= 3 ? 'warn' : 'mute', tag:n === 0 ? 'azi' : `în ${deZile(n)}`, rank:n, due };
  }
  const billSub = b => `pe ${b.day} ale lunii${b.amount ? ` · ${b.amount} lei` : ''}${b.note ? ' · ' + esc(b.note) : ''}`;
  function secBills(){
    const list = sorted(D('bills').items).map(b => ({ b, v:billView(b) })).sort((p, q) => p.b.day - q.b.day);
    const sum = list.reduce((a, o) => a + (+o.b.amount || 0), 0);
    const open = list.filter(o => o.v.st !== 'ok').sort((p, q) => p.v.rank - q.v.rank), bad = open.filter(o => o.v.st === 'bad').length;
    return {
      tile:tile({ sec:'s-bills', ic:'💳', bg:'ok', n:open.length, lb:'Plăți', bad,
        sev:bad ? `<span class="t-bad">${bad} întârziat${bad > 1 ? 'e' : ''}</span>` : '',
        sub:open[0] ? `${esc(open[0].b.e)} ${esc(open[0].b.name)} · ${fmt(open[0].v.due)}` : list.length ? 'totul plătit ✓' : 'adaugă plățile' }),
      html:`<section class="hc c4" id="s-bills"><div class="hd"><h2>Plăți lunare</h2><span class="hmeta">${MON_L[today0().getMonth()]}${sum ? ` · ${sum} lei` : ''}</span>
        <button class="go" data-h="sheet" data-k="bills" title="Editează plățile">✎</button></div>
        ${list.map(({ b, v }) => `<div class="mini"><div class="ic">${esc(b.e)}</div><div class="n"><b>${esc(b.name)}</b><span>${billSub(b)}</span></div>
          ${pill(v.st, v.tag)}${ib('billPaid', { id:b.id }, v.st === 'ok' ? 'Anulează' : 'Am plătit', v.st === 'ok' ? '↺' : '✓')}</div>`).join('')
          || none('Nicio plată. Apasă ✎ ca să adaugi chiria, curentul, abonamentele…')}</section>`,
    };
  }

  /* ---------- The tab ---------- */
  function render(){
    const n = new Date(), h = n.getHours();
    const S = [secToday(), secBdays(), secChores(), secCar(), secRoutine(), secDog(), secBills()];
    const [T, B, C, K, R, G, P] = S;
    x.main.innerHTML = `<div class="home">
      <div class="htop"><div><small>${WDL[dow(n)].replace(/^./, c => c.toUpperCase())}, ${n.getDate()} ${MON_L[n.getMonth()]}</small>
        <h1>${h < 11 ? 'Bună dimineața' : h < 18 ? 'Bună ziua' : 'Bună seara'}, ${esc(x.nm(x.me()))}.</h1><small>${T.summary}</small></div>
        <div class="clock">${pad(h)}:${pad(n.getMinutes())}</div></div>
      ${st.denied.has('dash') ? `<div class="warn">⚠️ Firebase nu dă încă acces la datele din Acasă (mașina, Crook, casa, plățile, rutina).
        Publică regulile noi din firestore.rules în Firestore → Rules. Până atunci vezi exemplele. Reîncerc automat.</div>` : ''}
      <div class="cats">${[T, B, K, C, G, P].map(o => o.tile).join('')}</div>
      <div class="grid">${[T, B, C, K, R, G, P].map(o => o.html).join('')}</div></div>`;
  }

  /* ---------- Forms (generic add / edit) ---------- */
  // Field: [key, type, opts]. A nested array is one row of fields.
  const FORMS = {
    chore:{ doc:'chores', map:'items', fields:[['e','emo',{ def:'🧹' }], ['name','text',{ ph:'Ce trebuie făcut, ex. Aspirat', req:true }], ['days','days'],
        [['min','num',{ label:'⏱ durează', unit:'min', def:10, min:1 }]], ['note','text',{ ph:'Notiță, ex. după lucru' }],
        ['rooms','list',{ ph:'Pe rând (opțional): Dormitor, Sufragerie, Baie' }]],
      check:v => v.days.length ? '' : 'Alege cel puțin o zi.', open:true,
      out:(v, old) => ({ ...v, min:v.min || 10, cur:old ? Math.min(old.cur || 0, Math.max(0, v.rooms.length - 1)) : 0 }) },
    care:{ doc:'dog', map:'care', fields:[['e','emo',{ def:'🐾' }], ['name','text',{ ph:'Ce, ex. Baie la salon', req:true }], [['last','date',{ label:'Ultima dată' }]],
        [['every','period',{ label:'Ideal la', def:1, unit:30 }], ['max','period',{ label:'limită', unit:30 }]], ['note','text',{ ph:'Notiță (opțional)' }]],
      out:v => ({ ...v, every:v.every || 30 }) },
    vet:{ doc:'dog', map:'vet', sum:'＋ Adaugă o vizită', fields:[[['date','date',{ label:'Data', today:true }]], ['title','text',{ ph:'Ce s-a făcut, ex. Control', req:true }],
        ['note','text',{ ph:'Ce merită ținut minte (opțional)' }]], out:v => ({ ...v, date:v.date || isoOf(today0()) }), add:'＋ Adaugă vizita' },
    buy:{ doc:'dog', map:'buy', fields:[['e','emo',{ def:'🛍️' }], ['name','text',{ ph:'Ce, ex. Os de ros', req:true }], ['note','text',{ ph:'Detalii (opțional), ex. mărime L' }]],
      out:(v, old) => ({ ...v, done:old?.done || false }) },
    sup:{ doc:'dog', map:'sup', sum:'＋ Alt tip de mâncare', fields:[['e','emo',{ def:'🦴' }], ['name','text',{ ph:'Ce, ex. Boabe 10 kg', req:true }], ['short','text',{ ph:'Nume scurt pentru cerc, ex. Boabe' }],
        [['unit','sel',{ label:'Măsor în', opts:[['%','% din sac'],['buc','bucăți']] }], ['total','num',{ label:'cât iei o dată', def:100, min:1 }]],
        [['buffer','num',{ label:'cumpără cu', unit:'zile înainte', def:7, min:0 }]]],
      out:(v, old) => ({ ...v, total:v.unit === '%' ? 100 : v.total || 1, left:old ? Math.min(old.left, v.unit === '%' ? 100 : v.total || 1) : (v.unit === '%' ? 100 : v.total || 1),
        bought:old?.bought || null, leftAt:old?.leftAt || null, buffer:v.buffer ?? 7 }) },
    doc:{ doc:'car', map:'docs', fields:[['e','emo',{ def:'📄' }], ['name','text',{ ph:'Ce, ex. Rovinietă', req:true }],
        [['due','date',{ label:'Expiră pe' }], ['months','num',{ label:'valabil', unit:'luni', def:12, min:1 }]], ['note','text',{ ph:'Notiță (opțional)' }]],
      out:v => ({ ...v, months:v.months || 12 }) },
    kit:{ doc:'car', map:'kit', fields:[['e','emo',{ def:'🧰' }], ['name','text',{ ph:'Ce, ex. Trusă medicală', req:true }], [['exp','date',{ label:'Expiră (opțional)' }]]] },
    maint:{ doc:'car', map:'maint', fields:[['e','emo',{ def:'🔧' }], ['name','text',{ ph:'Ce, ex. Ulei + filtre', req:true }],
        [['km','num',{ label:'la fiecare', unit:'km', min:0 }], ['months','num',{ label:'sau', unit:'luni', min:0 }]],
        [['lastKm','num',{ label:'ultima dată la', unit:'km', min:0 }], ['last','date',{ label:'pe' }]]] },
    todo:{ doc:'car', map:'todo', fields:[['e','emo',{ def:'📝' }], ['name','text',{ ph:'Ce, ex. Spălătorie', req:true }], [['due','date',{ label:'Până pe (opțional)' }]]],
      out:(v, old) => ({ ...v, done:old?.done || false }) },
    bill:{ doc:'bills', map:'items', fields:[['e','emo',{ def:'💳' }], ['name','text',{ ph:'Ce, ex. Gaze', req:true }],
        [['day','num',{ label:'în fiecare lună, pe', def:15, min:1, max:31 }], ['amount','num',{ label:'sumă (opțional)', unit:'lei', min:0 }]],
        ['note','text',{ ph:'Notiță (opțional), ex. plată automată' }]],
      out:v => ({ ...v, day:Math.min(31, Math.max(1, v.day || 1)) }), open:true },
    step:{ fields:[['e','emo',{ def:'✨' }], ['name','text',{ ph:'Pas nou, ex. Hrănit pe Crook', req:true }], [['min','num',{ label:'⏱ durează', unit:'min', def:5, min:1 }]]],
      add:'＋ Adaugă la final', open:true,
      get:id => routineOf(rtWho()).steps.find(s => s.id === id),
      save:(v, id) => { const r = structuredClone(routineOf(rtWho())), data = { e:v.e, name:v.name, min:v.min || 5 };
        if (id) Object.assign(r.steps.find(s => s.id === id), data); else r.steps.push({ id:nid(), ...data });
        save('routine', { [rtWho()]:{ wake:r.wake, steps:r.steps } }); },
      del:id => { const r = routineOf(rtWho()); save('routine', { [rtWho()]:{ wake:r.wake, steps:r.steps.filter(s => s.id !== id) } }); } },
    dogProfile:{ fields:[['name','text',{ ph:'Nume', req:true }], ['breed','text',{ ph:'Rasa' }],
        [['born','date',{ label:'născut pe' }]]],
      add:'✓ Salvează', keep:true, get:() => D('dog').profile, save:v => save('dog', { profile:v }) },
    carProfile:{ fields:[['model','text',{ ph:'Model', req:true }], [['year','num',{ label:'an', min:1950, max:2100 }], ['color','text',{ ph:'Culoare' }]],
        [['plate','text',{ ph:'Număr de înmatriculare' }], ['engine','text',{ ph:'Motor, ex. 1.9 TDI' }]]],
      add:'✓ Salvează', keep:true, get:() => car().profile, save:v => save('car', { profile:v }) },
  };
  const flat = spec => spec.fields.flatMap(f => Array.isArray(f[0]) ? f : [f]);
  const UNITS = [[1,'zile'],[7,'săpt.'],[30,'luni'],[365,'ani']];
  function fieldH([k, type, o = {}]){
    const lbl = o.label ? `<span class="lbl">${o.label}</span>` : '', unit = o.unit && type !== 'period' ? `<span class="lbl">${o.unit}</span>` : '';
    const lim = `${o.min != null ? ` min="${o.min}"` : ''}${o.max != null ? ` max="${o.max}"` : ''}${o.step ? ` step="${o.step}"` : ''}`;
    if (type === 'emo') return `<input name="${k}" class="emo" maxlength="8" aria-label="Emoji">`;
    if (type === 'text' || type === 'list') return `<input name="${k}" placeholder="${o.ph || ''}" maxlength="120"${o.req ? ' aria-required="true"' : ''}>`;
    if (type === 'num') return `${lbl}<input name="${k}" type="number" inputmode="decimal" class="num"${lim}>${unit}`;
    if (type === 'date') return `${lbl}<input name="${k}" type="date">`;
    if (type === 'sel') return `${lbl}<select name="${k}">${o.opts.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select>`;
    if (type === 'period') return `${lbl}<input name="${k}" type="number" class="num" min="1"><select name="${k}_u" class="unit">${UNITS.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select>`;
    if (type === 'days') return `<div class="days">${WD.map((w, i) => `<button type="button" data-h="dayTog" data-i="${i}">${w}</button>`).join('')}</div>`;
    return '';
  }
  const formH = (f, extra = '') => {
    const spec = FORMS[f], rows = [];
    for (let i = 0; i < spec.fields.length; i++){
      const fd = spec.fields[i];
      if (Array.isArray(fd[0])) rows.push(`<div class="r">${fd.map(fieldH).join('')}</div>`);
      else if (fd[1] === 'emo'){ rows.push(`<div class="r">${fieldH(fd)}${fieldH(spec.fields[++i])}</div>`); }
      else rows.push(fd[1] === 'days' ? fieldH(fd) : `<div class="r">${fieldH(fd)}</div>`);
    }
    const form = `<form class="frm" data-h="save" data-f="${f}"${extra}>${rows.join('')}
      <div class="r"><button class="hb">${spec.add || '＋ Adaugă'}</button>${spec.keep ? '' : '<button type="button" class="hb ghost" data-h="formReset">Anulează</button>'}</div></form>`;
    // Add forms stay folded until needed (or until ✎ fills one in); profile forms are always open.
    return spec.keep || spec.open ? form : `<details class="more-f"><summary>${spec.sum || spec.add || '＋ Adaugă'}</summary>${form}</details>`;
  };
  function formFill(form, item){
    const spec = FORMS[form.dataset.f], E = form.elements;
    for (const [k, type, o = {}] of flat(spec)){
      const v = item ? item[k] : undefined;
      if (type === 'days') form.querySelectorAll('[data-i]').forEach(b => b.classList.toggle('on', (v || []).includes(+b.dataset.i)));
      else if (type === 'list') E[k].value = (v || []).join(', ');
      else if (type === 'period'){
        const u = v ? (UNITS.map(u => u[0]).reverse().find(u => v % u === 0) || 1) : (o.unit || 30);
        E[k].value = v ? v / u : (o.def ?? ''); E[k + '_u'].value = u;
      }
      else if (type === 'date') E[k].value = v || (o.today && !item ? isoOf(today0()) : '');
      else if (type === 'sel') E[k].value = v ?? o.opts[0][0];
      else E[k].value = v ?? (item ? '' : o.def ?? '');
    }
  }
  function formRead(form){
    const spec = FORMS[form.dataset.f], E = form.elements, v = {};
    for (const [k, type] of flat(spec)){
      if (type === 'days') v[k] = [...form.querySelectorAll('[data-i].on')].map(b => +b.dataset.i);
      else if (type === 'list') v[k] = E[k].value.split(',').map(s => s.trim()).filter(Boolean);
      else if (type === 'num') v[k] = E[k].value === '' ? null : +E[k].value;
      else if (type === 'period') v[k] = E[k].value === '' || !+E[k].value ? null : Math.round(+E[k].value * +E[k + '_u'].value);
      else if (type === 'date') v[k] = E[k].value || null;
      else v[k] = E[k].value.trim();
    }
    return v;
  }
  function formReset(form){
    const spec = FORMS[form.dataset.f];
    delete form.dataset.edit; form.classList.remove('editing');
    formFill(form, spec.keep ? spec.get() : null);
    form.querySelector('.hb').textContent = spec.add || '＋ Adaugă';
  }
  const formCancel = form => { formReset(form); form.closest('details')?.removeAttribute('open'); };
  const getItem = (f, id) => { const s = FORMS[f]; return s.get ? s.get(id) : D(s.doc)[s.map]?.[id]; };

  /* ---------- Sheets (detail dialogs) ---------- */
  let sheet = null;
  const live = (k, h) => { const el = $b(`[data-live="${k}"]`); if (el) el.innerHTML = h; };
  const panel = (title, k, extra = '', style = '') => `<div class="panel"${style}><h4>${title}</h4><div data-live="${k}"></div>${extra}</div>`;
  const head = (logo, k, x2 = '') => `<div class="head">${logo}<div data-live="${k}"></div>${x2}<button class="x" data-h="close" aria-label="Închide">✕</button></div>`;

  const SHEETS = {
    bd:{
      html:() => `${head('<div data-live="bdRing"></div>', 'bdHead')}
        <div class="panel"><h4>Îi place</h4><div class="gifts" data-live="likes"></div>
          <form class="add" data-h="likeAdd"><input name="t" placeholder="ex. cafea bună, grădinărit" maxlength="60"><button>＋</button></form></div>
        <div class="panel"><h4>Idei de cadou</h4><div data-live="ideas"></div>
          <form class="add" data-h="ideaAdd"><input name="t" placeholder="Idee nouă, ex. carte de rețete" maxlength="120"><button>＋</button></form></div>
        <div class="panel"><h4>Ce i-am luat</h4><div data-live="gifts"></div>
          <form class="add" data-h="giftAdd"><input name="t" placeholder="ex. fular de lână" maxlength="120"><input name="y" type="number" class="yy" value="${today0().getFullYear()}" aria-label="Anul"><button>＋</button></form></div>`,
      paint:id => {
        const b = st.birthdays.find(z => z.id === id);
        if (!b){ x.dlg.close(); return; }
        const o = bdNext(b), d = parse(o.date);
        live('bdRing', bdRing(o.days, ';width:60px;height:60px'));
        live('bdHead', `<h2>${esc(b.name)}</h2><p>${d.getDate()} ${MON_L[d.getMonth()]}${o.age ? ` · face ${x.ageTxt(o.age)}` : ''} · ${o.days === 0 ? 'azi! 🎉' : o.days === 1 ? 'mâine' : `peste ${deZile(o.days)}`}</p>`);
        live('likes', (b.likes || []).map((t, i) => `<span>${esc(t)}<button class="xs" data-h="likeDel" data-i="${i}" aria-label="Șterge">×</button></span>`).join('') || '<span class="none">Nimic notat încă.</span>');
        live('ideas', (b.ideas || []).map(i => `<div class="chk"><span>💡</span><div><b>${esc(i.t)}</b><small>${i.by ? esc(x.nm(i.by)) : ''}${i.at ? ` · ${fmt(parse(i.at))}` : ''}</small></div>
          <span class="acts">${ib('ideaGot', { id:i.id }, 'I-am luat-o', '🎁')}${ib('ideaDel', { id:i.id }, 'Șterge', '🗑')}</span></div>`).join('') || none('Nicio idee încă. Notați aici ce aud că și-ar dori.'));
        live('gifts', [...(b.gifts || [])].sort((p, q) => q.y - p.y).map(g => `<div class="chk done"><span>🎁</span><div><b>${esc(g.t)}</b><small>${g.y}</small></div>
          <span class="acts">${ib('giftDel', { id:g.id }, 'Șterge', '🗑')}</span></div>`).join('') || none('Nimic notat.'));
      },
    },
    chores:{
      html:() => `${head('', 'chHead')}<div class="panel"><div data-live="chList"></div></div>${formH('chore')}`,
      paint:() => {
        live('chHead', '<h2>Sarcini de casă</h2><p>Ce, în ce zile și cât durează</p>');
        live('chList', chores().map(c => `<div class="chk"><span>${esc(c.e)}</span><div><b>${esc(c.name)}</b>
          <small>${(c.days || []).map(i => WDL[i]).join(', ')} · ⏱ ${c.min} min${c.rooms?.length ? ' · pe rând: ' + esc(c.rooms.join(', ')) : ''}${c.note ? ' · ' + esc(c.note) : ''}</small></div>
          <span class="acts">${editBtns('chore', c.id)}</span></div>`).join('') || none('Nicio sarcină încă.'));
      },
    },
    routine:{
      html:() => `${head('', 'rtHead')}
        <div class="field" data-live="rdWho"></div>
        <div class="frm" style="margin:0 0 12px"><div class="r"><span class="lbl">⏰ Mă trezesc la</span><input data-hc="wake" type="time" style="flex:0 0 120px"><span class="lbl" data-live="rdLeave"></span></div></div>
        <div class="panel"><div data-live="rdList"></div></div>${formH('step')}`,
      paint:() => {
        const r = routineOf(rtWho()), steps = r.steps || [];
        live('rtHead', `<h2>Rutina de dimineață${members().length > 1 ? ` · ${esc(x.nm(rtWho()))}` : ''}</h2><p>Pașii, în ordine, și cât durează fiecare</p>`);
        live('rdWho', whoSeg('rdWho'));
        const w = $b('[data-hc="wake"]'); if (w && document.activeElement !== w) w.value = r.wake;
        const total = steps.reduce((a, s) => a + (+s.min || 0), 0);
        live('rdLeave', `→ ieși la ${hm(toMinS(r.wake) + total)} (${total} min)`);
        live('rdList', steps.map((s, i) => `<div class="chk"><span>${esc(s.e)}</span><div><b>${esc(s.name)}</b><small>${s.min} min</small></div>
          <span class="acts">${ib('stepMove', { id:s.id, d:-1 }, 'Mută sus', '↑', !i)}${ib('stepMove', { id:s.id, d:1 }, 'Mută jos', '↓', i === steps.length - 1)}${editBtns('step', s.id)}</span></div>`).join('')
          || none('Niciun pas încă.'));
      },
    },
    bills:{
      html:() => `${head('', 'blHead')}<div class="panel"><div data-live="blList"></div></div>${formH('bill')}`,
      paint:() => {
        live('blHead', '<h2>Plăți lunare</h2><p>Ce plătiți în fiecare lună și în ce zi</p>');
        live('blList', sorted(D('bills').items).sort((p, q) => p.day - q.day).map(b => `<div class="chk"><span>${esc(b.e)}</span><div><b>${esc(b.name)}</b>
          <small>${billSub(b)}</small></div><span class="acts">${editBtns('bill', b.id)}</span></div>`).join('') || none('Nicio plată încă.'));
      },
    },
    dog:{
      html:() => `${head(`<div class="hlogo av" style="background:var(--dog-soft)"><img src="img/${pic[0]}.webp" alt=""></div>`, 'dgHead')}
        <div class="dgrid"><div>
          ${panel('Mâncare', 'dSup', formH('sup'))}
          ${panel('Îngrijire', 'dCare', formH('care'), ' style="margin-top:14px"')}
        </div><div>
          ${panel('Istoric veterinar', 'dVet', formH('vet'))}
          ${panel('De cumpărat', 'dBuy', formH('buy'), ' style="margin-top:14px"')}
          <div class="panel" style="margin-top:14px"><h4>Greutate</h4><div data-live="dKg"></div>
            <form class="add" data-h="kgSave"><input name="kg" inputmode="decimal" autocomplete="off" placeholder="⚖️ Cântărit azi, ex. 24,5"><span class="lbl" style="align-self:center">kg</span><button>Salvează</button></form></div>
          <div class="panel" style="margin-top:14px"><h4>Profil</h4>${formH('dogProfile')}</div>
        </div></div>`,
      paint:() => {
        const dog = D('dog'), p = dog.profile || {};
        const bd = dogBday(p), born = bornDate(p);
        live('dgHead', `<h2>${esc(p.name || 'Crook')}</h2><p>${esc(dogLine(p))}${born && typeof p.born === 'string' ? ` · născut pe ${born.getDate()} ${MON_L[born.getMonth()]} ${born.getFullYear()}` : ''}${bd && bd.days <= 30 ? ` · 🎂 ${bd.days === 0 ? 'azi!' : `peste ${deZile(bd.days)}`}` : ''}</p>`);
        const ws = sorted(dog.weights).sort((a, b) => b.date.localeCompare(a.date));
        live('dKg', `<div class="ln"><span>⚖️</span><div><b>${p.weight ? kg(p.weight) : 'necântărit'}</b><span>${p.weightAt ? `cântărit pe ${fmtY(parse(p.weightAt))}` : 'notează greutatea când îl cântărești (acasă sau la veterinar)'}</span></div><span></span></div>
          ${ws.length > 1 ? `<div class="kgh">${ws.slice(0, 6).map(w => `<span>${fmt(parse(w.date))} ${w.date.slice(0, 4)}: <b>${kg(w.kg)}</b>${ib('kgDel', { id:w.id }, 'Șterge', '×')}</span>`).join('')}</div>` : ''}`);
        live('dSup', sorted(dog.sup).map(s => { const o = supplyView(s), step = s.unit === '%' ? 5 : 1, u = s.unit === '%' ? '%' : ' buc';
          return `<div class="sup"><div class="ln"><span>${esc(s.e)}</span><div><b>${esc(s.name)}</b><span>${o.txt}</span></div>${pill(o.st, o.tag)}</div>
            <div class="slide"><label>Cât a mai rămas</label><input type="range" min="0" max="${s.total}" step="${step}" value="${s.left}" data-hc="supLeft" data-id="${s.id}"${s.bought ? '' : ' disabled'}><output>${s.left}${u}</output></div>
            <div class="slide"><label>Luat pe</label><input type="date" value="${s.bought || ''}" data-hc="supBought" data-id="${s.id}" style="flex:0 1 160px">
              <button class="hb ghost sm" data-h="supNew" data-id="${s.id}">🛒 Am luat ${s.unit === '%' ? 'un sac nou' : 'altele'} azi</button>
              <span class="acts">${editBtns('sup', s.id)}</span></div></div>`; }).join('') || none('Nimic urmărit.'));
        live('dCare', sorted(dog.care).map(c => { const o = careView(c);
          return `<div class="chk"><span>${esc(c.e)}</span><div><b>${esc(c.name)}</b><small>${c.last ? `ultima ${fmt(parse(c.last))}` : 'ultima dată: nesetat'} · ${everyTxt(c.every)}${c.max ? `, max ${everyTxt(c.max).replace('la ', '')}` : ''}${c.note ? ' · ' + esc(c.note) : ''}</small></div>
            <span class="acts">${c.last ? pill(o.st, o.tag) : `<input type="date" class="idate" data-hc="setDate" data-doc="dog" data-map="care" data-k="last" data-id="${c.id}" aria-label="Ultima dată">`}${ib('careDone', { id:c.id }, 'Făcut azi', '✓')}${editBtns('care', c.id)}</span></div>`; }).join('') || none('Nimic urmărit.'));
        live('dVet', sorted(dog.vet).sort((a, b) => (b.date || '').localeCompare(a.date || '')).map(v => `<div class="chk"><span>🩺</span><div><b>${fmtY(parse(v.date))} — ${esc(v.title)}</b><small>${esc(v.note || '')}</small></div>
          <span class="acts">${editBtns('vet', v.id)}</span></div>`).join('') || none('Nicio vizită notată.'));
        live('dBuy', sorted(dog.buy).map(b => `<div class="chk${b.done ? ' done' : ''}"><span>${esc(b.e)}</span><div><b>${esc(b.name)}</b><small>${b.done ? 'cumpărat ✓' : esc(b.note || '')}</small></div>
          <span class="acts">${ib('buyDone', { id:b.id }, b.done ? 'Încă nu' : 'Cumpărat', b.done ? '↺' : '✓')}${editBtns('buy', b.id)}</span></div>`).join('') || none('Lista e goală.'));
      },
    },
    car:{
      html:() => `${head('<div class="hlogo av carav"><img src="img/car.webp" alt=""></div>', 'crHead')}
        <div class="dgrid"><div>
          ${panel('Acte și termene', 'cDocs', formH('doc'))}
          ${panel('În portbagaj', 'cKit', formH('kit'), ' style="margin-top:14px"')}
          <div class="panel" style="margin-top:14px"><h4>Profil</h4>${formH('carProfile')}</div>
        </div><div>
          <div class="panel"><h4 data-live="cMaintH"></h4>
            <form class="add" data-h="kmSave"><input name="km" type="number" inputmode="numeric" min="0" placeholder="Kilometraj nou, ex. 242150"><button>Salvează</button></form>
            <div data-live="cMaint"></div>${formH('maint')}</div>
          ${panel('De făcut', 'cTodo', formH('todo'), ' style="margin-top:14px"')}
          ${panel('Anvelope', 'cTyre', '', ' style="margin-top:14px"')}
        </div></div>`,
      paint:() => {
        const c = car(), P = c.profile || {}, T = tyreView();
        live('crHead', `<h2>${esc(P.model || 'Mașina')}</h2><p>${esc([P.year, P.engine, P.color, P.plate].filter(Boolean).join(' · '))}</p>`);
        live('cDocs', sorted(c.docs).map(d => { const o = docView(d);
          return `<div class="chk"><span>${esc(d.e)}</span><div><b>${esc(d.name)}</b><small>${d.due ? `expiră ${fmtY(parse(d.due))}` : 'setează data de expirare'} · valabil ${d.months || 12} luni${d.note ? ' · ' + esc(d.note) : ''}</small></div>
            <span class="acts">${d.due ? pill(o.st, o.tag) + ib('docRenew', { id:d.id }, `Reînnoit: +${d.months || 12} luni`, '↻')
              : `<input type="date" class="idate" data-hc="setDate" data-doc="car" data-map="docs" data-k="due" data-id="${d.id}" aria-label="Expiră pe">`}${editBtns('doc', d.id)}</span></div>`; }).join('') || none('Nimic urmărit.'));
        live('cKit', sorted(c.kit).map(k => { const o = kitView(k);
          return `<div class="chk"><span>${esc(k.e)}</span><div><b>${esc(k.name)}</b><small>${k.exp ? `expiră ${fmtY(parse(k.exp))}` : 'fără dată de expirare'}</small></div>
            <span class="acts">${pill(o.st, o.tag)}${editBtns('kit', k.id)}</span></div>`; }).join('') || none('Nimic notat.'));
        live('cMaintH', `Întreținere${P.km != null ? ` · ${kmTxt(P.km)} km` : ''}`);
        live('cMaint', sorted(c.maint).map(m => { const o = maintView(m);
          return `<div class="chk"><span>${esc(m.e)}</span><div><b>${esc(m.name)}</b><small>${o.sub}</small></div>
            <span class="acts">${pill(o.st, o.tag)}${ib('maintDone', { id:m.id }, 'Făcut acum', '✓')}${editBtns('maint', m.id)}</span></div>`; }).join('') || none('Nimic urmărit.'));
        live('cTodo', sorted(c.todo).map(t => `<div class="chk${t.done ? ' done' : ''}"><span>${esc(t.e)}</span><div><b>${esc(t.name)}</b><small>${t.done ? 'făcut ✓' : t.due ? `până pe ${fmtY(parse(t.due))}` : ''}</small></div>
          <span class="acts">${ib('todoDone', { id:t.id }, t.done ? 'Încă nu' : 'Făcut', t.done ? '↺' : '✓')}${editBtns('todo', t.id)}</span></div>`).join('') || none('Nimic de făcut.'));
        live('cTyre', `${seasonRow(T.now)}${seasonRow(T.next)}
          <div class="field" style="margin:12px 0 0"><label>Pe mașină acum sunt</label><div class="seg">${[['winter','❄️ Iarnă'],['summer','☀️ Vară'],['','Nu știu']].map(([v, l]) =>
            `<button data-h="tyreOn" data-v="${v}" class="${(T.t.on || '') === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>
          <div class="frm" style="margin-top:12px"><div class="r"><span class="lbl">Schimb pe iarnă în</span><select data-hc="tyreMonth" data-k="winter">${MON_L.map((m, i) => `<option value="${i + 1}"${i + 1 === (T.t.winter || 11) ? ' selected' : ''}>${m}</option>`).join('')}</select></div>
            <div class="r"><span class="lbl">Schimb pe vară în</span><select data-hc="tyreMonth" data-k="summer">${MON_L.map((m, i) => `<option value="${i + 1}"${i + 1 === (T.t.summer || 4) ? ' selected' : ''}>${m}</option>`).join('')}</select></div>
            <div class="lbl">Fereastra: săptămânile 2–3 ale lunii (zilele 8–21), înainte de cozi.</div></div>`);
      },
    },
  };
  function openSheet(kind, id){
    sheet = { kind, id };
    x.body.innerHTML = `<div class="sheet">${SHEETS[kind].html(id)}</div>`;
    x.body.querySelectorAll('form.frm').forEach(formReset);
    SHEETS[kind].paint(id);
    x.openDlg(kind === 'dog' || kind === 'car' ? 'wide' : 'mid');
  }
  // Called after every data change: repaint only the lists of the open sheet, so forms being filled in stay as they are.
  const refresh = () => { if (sheet && x.dlg.open) SHEETS[sheet.kind].paint(sheet.id); };
  const closed = () => { sheet = null; };

  /* ---------- Actions ---------- */
  const today = () => isoOf(today0());
  const bdUpdate = (id, fn) => { const b = st.birthdays.find(z => z.id === id); if (b) x.updateBirthday(id, fn(b)); };
  const H = {
    go:({ s }) => document.getElementById(s)?.scrollIntoView({ behavior:'smooth', block:'start' }),
    sheet:({ k, id }) => openSheet(k, id),
    bd:({ id }) => openSheet('bd', id),
    close:() => x.dlg.close(),
    who:({ p }) => { x.lsSet('cal.rtwho', p); if (sheet) SHEETS.routine.paint(); x.rerender(); },
    dayTog:(_, el) => el.classList.toggle('on'),
    formReset:(_, el) => formCancel(el.closest('form')),
    edit:({ f, id }) => {
      const form = $b(`form[data-f="${f}"]`), item = getItem(f, id); if (!form || !item) return;
      formFill(form, item); form.dataset.edit = id; form.classList.add('editing');
      form.querySelector('.hb').textContent = '✓ Salvează';
      form.closest('details')?.setAttribute('open', '');
      form.scrollIntoView({ block:'nearest', behavior:'smooth' });
      form.querySelector('input:not(.emo)')?.focus({ preventScroll:true });
    },
    del:({ f, id }) => {
      const s = FORMS[f], item = getItem(f, id);
      if (!item || !confirm(`Ștergi „${item.name || item.title}”?`)) return;
      if (s.del) s.del(id); else save(s.doc, { [s.map]:{ [id]:DEL } });
      const form = $b(`form[data-f="${f}"]`); if (form?.dataset.edit === id) formReset(form);
    },
    save:(_, form) => {
      const s = FORMS[form.dataset.f], v = formRead(form), id = form.dataset.edit || null;
      const missing = flat(s).find(([k, , o]) => o?.req && !v[k]);
      if (missing) return form.elements[missing[0]].focus();
      const msg = s.check?.(v); if (msg) return x.toast({ html:esc(msg) });
      if (s.save) s.save(v, id);
      else {
        const old = id ? getItem(form.dataset.f, id) : null, data = s.out ? s.out(v, old) : v;
        save(s.doc, { [s.map]:{ [id || nid()]:id ? data : { ...data, ord:Date.now() } } });
      }
      if (s.keep) x.toast({ html:'✓ Salvat' });
      formReset(form);
      document.activeElement?.blur?.();
    },
    choreDone:({ id, d }) => {
      const c = D('chores').items[id]; if (!c) return;
      const done = [...(c.done || []).filter(z => z >= isoOf(addD(today0(), -21))), d];
      const cur = c.rooms?.length ? ((c.cur || 0) + 1) % c.rooms.length : c.cur || 0;
      save('chores', { items:{ [id]:{ done, cur } } });
      x.toast({ html:`✓ Bravo! ${esc(c.e)} ${esc(choreName(c))}`, actions:[['Anulează', () => save('chores', { items:{ [id]:{ done:c.done || [], cur:c.cur || 0 } } })]] });
    },
    careDone:({ id }) => save('dog', { care:{ [id]:{ last:today() } } }),
    supNew:({ id }) => {
      const s = D('dog').sup[id]; let total = s.total;
      if (s.unit !== '%'){ const n = prompt('Câte ai luat?', s.total); if (n === null) return; total = Math.max(1, Math.round(+n) || s.total); }
      save('dog', { sup:{ [id]:{ bought:today(), leftAt:today(), total, left:total } } });
    },
    buyDone:({ id }) => save('dog', { buy:{ [id]:{ done:!D('dog').buy[id]?.done } } }),
    todoDone:({ id }) => save('car', { todo:{ [id]:{ done:!car().todo[id]?.done } } }),
    docRenew:({ id }) => { const d = car().docs[id]; if (d?.due && confirm(`${d.name}: reînnoit până pe ${fmtY(addM(parse(d.due), d.months || 12))}?`))
      save('car', { docs:{ [id]:{ due:isoOf(addM(parse(d.due), d.months || 12)) } } }); },
    maintDone:({ id }) => { const m = car().maint[id], km = car().profile?.km;
      if (confirm(`${m.name}: făcut azi${km != null ? `, la ${kmTxt(km)} km` : ''}?`)) save('car', { maint:{ [id]:{ last:today(), lastKm:km ?? m.lastKm ?? null } } }); },
    kmSave:(_, form) => { const km = Math.round(+form.elements.km.value); if (!km) return form.elements.km.focus();
      save('car', { profile:{ km, kmAt:today() } }); form.reset(); x.toast({ html:`🚗 Kilometraj: ${kmTxt(km)} km` }); },
    kgSave:(_, form) => { const v = Math.round(+String(form.elements.kg.value).replace(',', '.') * 10) / 10; if (!v) return form.elements.kg.focus();
      save('dog', { profile:{ weight:v, weightAt:today() }, weights:{ [nid()]:{ date:today(), kg:v } } }); form.reset(); x.toast({ html:`⚖️ ${esc(D('dog').profile?.name || 'Crook')}: ${kg(v)}` }); },
    kgDel:({ id }) => {
      const ws = sorted(D('dog').weights).filter(w => w.id !== id).sort((a, b) => b.date.localeCompare(a.date)), last = ws[0];
      save('dog', { weights:{ [id]:DEL }, ...(last ? { profile:{ weight:last.kg, weightAt:last.date } } : {}) }); },
    tyreOn:({ v }) => save('car', { tyres:{ on:v || null, onAt:today() } }),
    billPaid:({ id }) => { const b = D('bills').items[id]; save('bills', { items:{ [id]:{ paid:b?.paid === monthKey() ? null : monthKey() } } }); },
    stepMove:({ id, d }) => { const r = structuredClone(routineOf(rtWho())), l = r.steps, i = l.findIndex(s => s.id === id), j = i + +d;
      if (i < 0 || j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; save('routine', { [rtWho()]:{ wake:r.wake, steps:l } }); },
    likeAdd:(_, form) => { const t = form.elements.t.value.trim(); if (!t) return; bdUpdate(sheet.id, b => ({ likes:[...(b.likes || []), t] })); form.reset(); },
    likeDel:({ i }) => bdUpdate(sheet.id, b => ({ likes:(b.likes || []).filter((_, k) => k !== +i) })),
    ideaAdd:(_, form) => { const t = form.elements.t.value.trim(); if (!t) return;
      bdUpdate(sheet.id, b => ({ ideas:[...(b.ideas || []), { id:nid(), t, by:x.me(), at:today() }] })); form.reset(); },
    ideaDel:({ id }) => bdUpdate(sheet.id, b => ({ ideas:(b.ideas || []).filter(i => i.id !== id) })),
    ideaGot:({ id }) => bdUpdate(sheet.id, b => { const i = (b.ideas || []).find(z => z.id === id);
      return { ideas:(b.ideas || []).filter(z => z.id !== id), gifts:[...(b.gifts || []), { id:nid(), t:i.t, y:+bdNext(b).date.slice(0, 4) }] }; }),
    giftAdd:(_, form) => { const t = form.elements.t.value.trim(); if (!t) return;
      bdUpdate(sheet.id, b => ({ gifts:[...(b.gifts || []), { id:nid(), t, y:+form.elements.y.value || today0().getFullYear() }] })); form.elements.t.value = ''; },
    giftDel:({ id }) => bdUpdate(sheet.id, b => ({ gifts:(b.gifts || []).filter(g => g.id !== id) })),
  };
  const C = {   // change handlers for inputs that save on their own
    supLeft:(el) => save('dog', { sup:{ [el.dataset.id]:{ left:+el.value, leftAt:today() } } }),
    supBought:(el) => { if (!el.value) return; const s = D('dog').sup[el.dataset.id];
      save('dog', { sup:{ [el.dataset.id]:!s.leftAt || el.value > s.leftAt || !s.bought ? { bought:el.value, leftAt:el.value, left:s.total } : { bought:el.value } } }); },
    wake:(el) => { const r = routineOf(rtWho()); save('routine', { [rtWho()]:{ wake:el.value || '07:00', steps:r.steps } }); },
    tyreMonth:(el) => save('car', { tyres:{ [el.dataset.k]:+el.value } }),
    setDate:(el) => { if (el.value) save(el.dataset.doc, { [el.dataset.map]:{ [el.dataset.id]:{ [el.dataset.k]:el.value } } }); },
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-h]');
    if (!b || b.tagName === 'FORM' || !H[b.dataset.h]) return;
    if (b.tagName === 'BUTTON' || b.tagName === 'A') e.preventDefault();
    e.stopPropagation();
    H[b.dataset.h]({ ...b.dataset }, b);
  });
  document.addEventListener('submit', e => {
    const f = e.target.closest('form[data-h]'); if (!f || !H[f.dataset.h]) return;
    e.preventDefault(); H[f.dataset.h]({ ...f.dataset }, f);
  });
  document.addEventListener('change', e => { const el = e.target.closest('[data-hc]'); if (el && C[el.dataset.hc]) C[el.dataset.hc](el); });
  document.addEventListener('input', e => {
    const el = e.target.closest('[data-hc="supLeft"]'); if (!el) return;
    el.nextElementSibling.textContent = el.value + (D('dog').sup[el.dataset.id]?.unit === '%' ? '%' : ' buc');
  });

  return { render, refresh, closed, openSheet };
}
