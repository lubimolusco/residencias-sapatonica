// Decide quem recebe qual notificação. Não fala com o Firebase: recebe os dados e devolve a lista.
// As regras aqui espelham as do app (index.html).

export const TZ = 'America/Bahia';
const pad = n => String(n).padStart(2, '0');
export const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
export const iso = d => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const addDays = (d, n) => { const x = new Date(d.getTime()); x.setUTCDate(x.getUTCDate() + n); return x; };
const mondayOf = d => addDays(d, -((d.getUTCDay() + 6) % 7));
const DIA_NOME = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const TURNO = { manha: 'manhã', noite: 'noite' };
const GATOS = { morgana: 'Morgana', chico: 'Chico', zemilton: 'Zé Milton', suki: 'Suki', kaya: 'Kaya', george: 'George' };

export function localNow(date = new Date()) {
  const f = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hour12: false });
  const p = Object.fromEntries(f.formatToParts(date).map(x => [x.type, x.value]));
  return { iso: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) % 24 };
}

const lista = arr => arr.length <= 1 ? (arr[0] || '') : `${arr.slice(0, -1).join(', ')} e ${arr[arr.length - 1]}`;
const nomeTarefa = t => (t.nome || 'tarefa').toLowerCase() + (t.turno ? ` (${TURNO[t.turno]})` : '');

export function makeHelpers(data) {
  const cfg = data.config || {};
  const casais = cfg.casais || {};
  const pessoas = (cfg.ordem || Object.keys(cfg.pessoas || {})).filter(p => cfg.pessoas && cfg.pessoas[p]);
  const nome = p => (cfg.pessoas && cfg.pessoas[p] && cfg.pessoas[p].nome) || 'Alguém';
  const casalDe = p => Object.keys(casais).find(k => (casais[k].pessoas || []).includes(p)) || null;
  const ord = (a, b) => (a.ordem || 0) - (b.ordem || 0);
  const tarefas = data.tarefas || [];
  const feitas = data.feitas || new Map();
  const inicio = cfg.inicio || '0000-00-00';

  function rotate(ref, casal, d) {
    const ks = Object.keys(casais); if (!ref || !ks.length) return null;
    const i = ks.indexOf(casal); if (i < 0) return null;
    const w = Math.round((mondayOf(d) - mondayOf(parse(ref))) / (7 * 864e5));
    return ks[(((i + w) % ks.length) + ks.length) % ks.length];
  }
  function casalDoDia(d) {
    const dow = d.getUTCDay();
    for (const k of Object.keys(casais)) if ((casais[k].dias || []).includes(dow)) return k;
    return cfg.segunda ? rotate(cfg.segunda.ref, cfg.segunda.casal, d) : null;
  }
  const diarias = () => tarefas.filter(t => t.freq === 'diaria').sort(ord);
  function diariasX() {
    const base = diarias(), out = [];
    base.filter(t => !(t.turnos && t.turnos.length)).forEach(t => out.push(t));
    ['manha', 'noite'].forEach(tu => base.filter(t => (t.turnos || []).includes(tu)).forEach(t => out.push({ ...t, id: t.id + '-' + tu, turno: tu })));
    return out;
  }
  function respDia(t, c) {
    const cs = casais[c]; if (!cs) return [];
    const quem = t.turno && cs.turnos && cs.turnos[t.turno];
    return quem && cfg.pessoas[quem] ? [quem] : (cs.pessoas || []);
  }
  const semanais = () => tarefas.filter(t => t.freq === 'semanal' || (!t.freq)).sort(ord);
  const cotas = () => tarefas.filter(t => t.freq === 'cota').sort(ord);
  const respSemanal = (t, mon) => t.alterna ? rotate(t.alterna.ref, t.alterna.casal, mon) : (t.casal || null);
  function metaCota(t, mon) {
    const n = Math.max(1, Math.min(14, Math.round(Number(t.vezes) || 3))), ks = Object.keys(casais), out = {};
    if (ks.length !== 2) { ks.forEach(k => out[k] = Math.ceil(n / Math.max(1, ks.length))); return out; }
    const a = t.alterna || {}, first = ks.includes(a.casal) ? a.casal : ks[0], other = ks.find(k => k !== first);
    const mais = a.ref ? rotate(a.ref, first, mon) : first;
    ks.forEach(k => out[k] = k === mais ? Math.ceil(n / 2) : Math.floor(n / 2)); return out;
  }
  const feitoEm = (id, periodo) => feitas.has(`${id}_${periodo}`);
  const regsCota = (t, mi) => [...feitas.values()].filter(f => f.tarefa === t.id && f.periodo === 's' + mi);
  return { cfg, casais, pessoas, nome, casalDe, casalDoDia, diariasX, respDia, semanais, cotas, respSemanal, metaCota, feitoEm, regsCota, inicio };
}

// slot: manha | tarde | noite | dormir | social | teste
export function plan(data, now, slot) {
  const H = makeHelpers(data);
  const out = [];
  const push = (pessoa, title, body, tag) => out.push({ pessoa, title, body, tag });
  if (slot === 'teste') { H.pessoas.forEach(p => push(p, 'Miau! 🐾', `${H.nome(p)}, as notificações da casa estão funcionando.`, 'teste')); return out; }
  if (slot === 'social') return planSocial(data, H);

  // 22h: se o robô atrasar e passar da meia-noite, ainda conta como o dia anterior
  let hoje = parse(now.iso);
  if (slot === 'dormir' && now.hour < 6) hoje = addDays(hoje, -1);
  const hi = iso(hoje), dow = hoje.getUTCDay(), mon = mondayOf(hoje), mi = iso(mon);
  if (hi < H.inicio) return out;
  const c = H.casalDoDia(hoje);

  for (const p of H.pessoas) {
    const nm = H.nome(p), meu = H.casalDe(p);
    // diárias de hoje
    const pend = H.diariasX().filter(t => H.respDia(t, c).includes(p) && !H.feitoEm(t.id, hi))
      .filter(t => slot === 'manha' || slot === 'tarde' ? t.turno !== 'noite' : true);
    if (pend.length) {
      const g = GATOS[pend[0].fiscal] || 'Morgana', l = lista(pend.map(nomeTarefa));
      if (slot === 'manha') push(p, `Bom dia, ${nm}! ☀️`, `${g} lembra o que é seu hoje: ${l}.`, 'diarias');
      else if (slot === 'tarde') push(p, `${g} tá de olho 👀`, `${nm}, ainda falta: ${l}.`, 'diarias');
      else if (slot === 'noite') push(p, `${g} tá esperando 🌙`, `${nm}, bora: ${l}.`, 'diarias');
      else if (slot === 'dormir') push(p, `Último aviso, ${nm}!`, `${l} ainda não foi. Depois da meia-noite vale só metade dos pontos.`, 'diarias');
    }
    // semanais: sábado de manhã e domingo (manhã pra dia fixo, 22h último aviso)
    const sem = H.semanais().filter(t => H.respSemanal(t, mon) === meu && !H.feitoEm(t.id, 's' + mi));
    let semAviso = [];
    if (slot === 'manha' && dow === 6) semAviso = sem.filter(t => t.diaFixo == null || t.diaFixo === 6);
    if (slot === 'manha' && dow === 0) semAviso = sem.filter(t => t.diaFixo === 0);
    if (slot === 'dormir' && dow === 0) semAviso = sem;
    // varrer (cota): sexta a domingo, se o casal ainda não bateu a meta
    const cotaAviso = (slot === 'manha' && (dow === 5 || dow === 6 || dow === 0)) || (slot === 'dormir' && dow === 0)
      ? H.cotas().filter(t => { const meta = H.metaCota(t, mon)[meu] || 0; return H.regsCota(t, mi).filter(f => H.casalDe(f.por) === meu).length < meta; })
      : [];
    const semTxt = [...semAviso.map(nomeTarefa), ...cotaAviso.map(t => `${(t.nome || '').toLowerCase()} (ainda falta essa semana)`)];
    if (semTxt.length) {
      const g = GATOS[(semAviso[0] || cotaAviso[0]).fiscal] || 'Chico';
      push(p, dow === 0 && slot === 'dormir' ? 'A semana acaba hoje! 🧹' : `Tarefas da semana 🧹`, `${nm}, ${g} lembra: ${lista(semTxt)}.`, 'semanais');
    }
    // contas: só de manhã, até 2 dias antes do vencimento
    if (slot === 'manha') {
      const mk = hi.slice(0, 7), diaHoje = hoje.getUTCDate();
      for (const l of (data.lembretes || []).filter(l => l.tipo === 'mensal' && l.dia)) {
        const faltam = Number(l.dia) - diaHoje; if (faltam > 2 || faltam < -5) continue;
        if (H.inicio.slice(0, 7) === mk && Number(H.inicio.slice(8)) > Number(l.dia)) continue; // venceu antes do app existir
        const quando = faltam < 0 ? `venceu dia ${l.dia}` : faltam === 0 ? 'vence hoje' : faltam === 1 ? 'vence amanhã' : `vence dia ${l.dia}`;
        const lf = data.lembFeitos || new Map();
        if (l.resp === p && !lf.has(`${l.id}_${mk}`)) push(p, `${l.emoji || '📌'} ${l.texto}`, `${nm}, ${quando}, viu? — Morgana, fiscal das contas`, `conta-${l.id}`);
        else if (l.porPessoa && l.resp !== p && !lf.has(`${l.id}_${mk}_${p}`)) push(p, `${l.emoji || '📌'} ${l.texto}`, `${nm}, ${quando}. Cadê teu pix, minha filha? 😾`, `pix-${l.id}`);
      }
    }
  }
  return out;
}

// comentários e reações desde a última rodada
export function planSocial(data, H) {
  const out = [];
  const porPessoa = {};
  const add = (p, linha) => { (porPessoa[p] = porPessoa[p] || []).push(linha); };
  const alvoInfo = k => {
    const [tipo, ...rest] = String(k).split('-'); const id = rest.join('-');
    if (tipo === 'f') { const f = data.alvos.get(k); if (!f) return null; const t = (data.tarefas || []).find(x => x.id === f.tarefa); return { dono: f.por, nome: t ? (t.nome || '').toLowerCase() : 'tarefa' }; }
    if (tipo === 'r') { const r = data.alvos.get(k); if (!r) return null; return { dono: r.por, nome: `resgate de ${r.nome || 'prêmio'}` }; }
    return null;
  };
  for (const c of data.novosComentarios || []) {
    const info = alvoInfo(c.alvo); if (!info) continue;
    const quem = new Set([info.dono, ...(data.participantes.get(c.alvo) || [])]); quem.delete(c.por);
    const txt = String(c.texto || '').slice(0, 80);
    for (const p of quem) if (H.cfg.pessoas[p]) add(p, { tipo: 'c', t: `💬 ${H.nome(c.por)} comentou`, b: p === info.dono ? `"${txt}" — na sua tarefa: ${info.nome}` : `"${txt}" — na tarefa de ${H.nome(info.dono)}: ${info.nome}` });
  }
  for (const r of data.novasReacoes || []) {
    const info = alvoInfo(r.alvo); if (!info || info.dono === r.por || !H.cfg.pessoas[info.dono]) continue;
    add(info.dono, { tipo: 'r', t: `${r.emoji} ${H.nome(r.por)} reagiu`, b: `na sua tarefa: ${info.nome}` });
  }
  for (const [p, itens] of Object.entries(porPessoa)) {
    if (itens.length <= 2) itens.forEach(i => out.push({ pessoa: p, title: i.t, body: i.b, tag: 'mural-' + Math.random().toString(36).slice(2, 7) }));
    else out.push({ pessoa: p, title: '💬 Movimento no mural', body: `${H.nome(p)}, você tem ${itens.length} comentários e reações novos.`, tag: 'mural' });
  }
  return out;
}
