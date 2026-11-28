// Robô de notificações da casa. Roda no GitHub Actions nos horários do arquivo .github/workflows/notificacoes.yml
import admin from 'firebase-admin';
import { plan, localNow, parse, iso } from './plan.mjs';

const SLOTS_POR_CRON = { '0 11 * * *': 'manha', '0 21 * * *': 'tarde', '0 23 * * *': 'noite', '0 1 * * *': 'dormir', '20 * * * *': 'social' };
const slot = (process.env.SLOT || '').trim() || SLOTS_POR_CRON[process.env.SCHEDULE || ''];
const CASA = (process.env.CASA_ID || '').trim();
const APP_URL = process.env.APP_URL || './';
if (!slot) { console.log('Nada pra fazer agora.'); process.exit(0); }
if (!CASA || !process.env.FIREBASE_SERVICE_ACCOUNT) { console.error('Faltam os segredos CASA_ID e/ou FIREBASE_SERVICE_ACCOUNT no GitHub.'); process.exit(1); }

try { admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) }); }
catch (e) { console.error('O segredo FIREBASE_SERVICE_ACCOUNT não parece o arquivo .json da conta de serviço. Cole o conteúdo inteiro do arquivo.'); process.exit(1); }
const db = admin.firestore();
const C = name => db.collection(`casas/${CASA}/${name}`);
const all = async q => (await q.get()).docs.map(d => ({ id: d.id, ...d.data() }));

const now = localNow();
console.log(`Rodando "${slot}" — ${now.iso} ${now.hour}h (Bahia)`);

const cfgSnap = await db.doc(`casas/${CASA}/casa/config`).get();
if (!cfgSnap.exists) { console.log('A casa ainda não foi criada (ninguém abriu o app).'); process.exit(0); }
const data = { config: cfgSnap.data(), tarefas: await all(C('tarefas')) };

const metaRef = db.doc(`casas/${CASA}/meta/notify`);
let novoMarco = null;
if (slot === 'social') {
  const meta = (await metaRef.get()).data() || {};
  const desde = meta.ultimoSocial || (Date.now() - 60 * 60 * 1000);
  novoMarco = Date.now();
  data.novosComentarios = await all(C('comentarios').where('em', '>', desde));
  data.novasReacoes = await all(C('reacoes').where('em', '>', desde));
  data.alvos = new Map(); data.participantes = new Map();
  const alvos = new Set([...data.novosComentarios, ...data.novasReacoes].map(x => x.alvo));
  for (const k of alvos) {
    const [tipo, ...rest] = String(k).split('-'); const id = rest.join('-');
    const s = await C(tipo === 'f' ? 'feitas' : 'resgates').doc(id).get();
    if (s.exists) data.alvos.set(k, s.data());
    const anteriores = await all(C('comentarios').where('alvo', '==', k));
    data.participantes.set(k, [...new Set(anteriores.map(c => c.por))]);
  }
} else if (slot !== 'teste') {
  const desde = iso(new Date(parse(now.iso).getTime() - 9 * 864e5));
  data.feitas = new Map((await C('feitas').where('dia', '>=', desde).get()).docs.map(d => [d.id, d.data()]));
  data.lembretes = await all(C('lembretes'));
  data.lembFeitos = new Map((await C('lembFeitos').where('mes', '==', now.iso.slice(0, 7)).get()).docs.map(d => [d.id, d.data()]));
}

const msgs = plan(data, now, slot);
const tokens = await all(C('tokens'));
console.log(`${msgs.length} mensagem(ns), ${tokens.length} aparelho(s).`);

let enviadas = 0;
for (const m of msgs) {
  for (const t of tokens.filter(t => t.pessoa === m.pessoa && t.token)) {
    const payload = { title: m.title, body: m.body, link: APP_URL, tag: m.tag || 'casa' };
    try {
      await admin.messaging().send({
        token: t.token,
        data: payload,
        webpush: { headers: { Urgency: 'high', TTL: '21600' }, notification: { title: m.title, body: m.body, icon: APP_URL + 'icons/icon-192.png', tag: payload.tag }, fcmOptions: APP_URL.startsWith('https') ? { link: APP_URL } : undefined }
      });
      enviadas++;
    } catch (e) {
      const code = e && (e.code || (e.errorInfo && e.errorInfo.code));
      console.log(`Falhou pra ${m.pessoa}: ${code}`);
      if (['messaging/registration-token-not-registered', 'messaging/invalid-registration-token', 'messaging/invalid-argument'].includes(code)) await C('tokens').doc(t.id).delete();
    }
  }
}
if (novoMarco) await metaRef.set({ ultimoSocial: novoMarco }, { merge: true });

// Faxina: guarda os pontos de tarefas antigas num total e apaga o histórico velho (mantém o app leve e no plano grátis)
if (slot === 'manha') {
  const corte = iso(new Date(parse(now.iso).getTime() - 40 * 864e5));
  const velhas = (await C('feitas').where('dia', '<', corte).get()).docs;
  for (let i = 0; i < velhas.length; i += 400) {
    const batch = db.batch(), soma = {};
    for (const d of velhas.slice(i, i + 400)) { const f = d.data(); if (f.por) soma[f.por] = (soma[f.por] || 0) + (Number(f.pontos) || 0); batch.delete(d.ref); }
    const upd = {}; for (const [p, v] of Object.entries(soma)) upd[`pontosArquivados.${p}`] = admin.firestore.FieldValue.increment(v);
    if (Object.keys(upd).length) batch.update(db.doc(`casas/${CASA}/casa/config`), upd);
    await batch.commit();
  }
  const corteMs = Date.now() - 60 * 864e5;
  for (const col of ['comentarios', 'reacoes']) {
    const docs = (await C(col).where('em', '<', corteMs).get()).docs;
    for (let i = 0; i < docs.length; i += 400) { const b = db.batch(); docs.slice(i, i + 400).forEach(d => b.delete(d.ref)); await b.commit(); }
  }
  if (velhas.length) console.log(`Faxina: ${velhas.length} tarefas antigas arquivadas.`);
}
console.log(`Enviadas: ${enviadas}. Miau. 🐾`);
