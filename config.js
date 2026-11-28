// ⚙️ Configuração do app da casa.
// Os valores de "firebase" e "vapidKey" vêm do console do Firebase (veja o LEIA-ME).
// Eles podem ficar públicos: quem protege os dados é o código secreto da casa + as regras do Firestore.

export const CONFIG = {
  firebase: {
    apiKey: "AIzaSyAGaU61gcNCx4sNKW2ZezA-A32_BbyBNKA",
    authDomain: "casa-3731e.firebaseapp.com",
    projectId: "casa-3731e",
    storageBucket: "casa-3731e.firebasestorage.app",
    messagingSenderId: "21273988258",
    appId: "1:21273988258:web:111372d4b54e92129e1bfb"
  },
  vapidKey: "BAwJcwgsH_SXlaNN-zRvIR11WJAAFVg90i09fc93GgmhkXGD-kWHWTzYgdZ27Fewx-0uxwWq98k8YsB4LQR7hko",

  // Dados iniciais: usados só na primeira vez que alguém abre o app.
  seed: {
    config: {
      pessoas: {
        luiza:  { nome: "Luiza",  cor: "#FAD4E3", texto: "#7A2450" },
        lis:    { nome: "Lis",    cor: "#CDEFDB", texto: "#1F5A3C" },
        iana:   { nome: "Iana",   cor: "#D3E6FA", texto: "#1D4A7A" },
        yasmim: { nome: "Yasmim", cor: "#E3D7F8", texto: "#43297A" }
      },
      ordem: ["luiza", "lis", "iana", "yasmim"],
      casais: {
        A: { nome: "Luiza & Lis",   pessoas: ["luiza", "lis"],    dias: [2, 4, 6], turnos: { manha: "luiza", noite: "lis" } },
        B: { nome: "Iana & Yasmim", pessoas: ["iana", "yasmim"],  dias: [3, 5, 0] }
      },
      segunda: { ref: "2026-11-30", casal: "B" }
    },
    colecoes: {
      tarefas: {
        caixa:    { nome: "Limpar caixa dos gatos", icone: "caixa",    fiscal: "morgana",  freq: "diaria",  pontos: 5,  turnos: ["manha", "noite"], ordem: 1 },
        comida:   { nome: "Dar comida dos gatos",   icone: "comida",   fiscal: "zemilton", freq: "diaria",  pontos: 3,  turnos: ["manha", "noite"], ordem: 2 },
        lixo:     { nome: "Tirar lixo",             icone: "lixo",     fiscal: "george",   freq: "diaria",  pontos: 3,  ordem: 3 },
        varrer:   { nome: "Varrer a casa",          icone: "vassoura", fiscal: "kaya",     freq: "cota",    pontos: 8,  vezes: 3, alterna: { ref: "2026-11-30", casal: "A" }, ordem: 4 },
        fogao:    { nome: "Limpar fogão",           icone: "fogao",    fiscal: "kaya",     freq: "semanal", pontos: 10, alterna: { ref: "2026-11-23", casal: "A" }, diaFixo: null, ordem: 5 },
        cama:     { nome: "Varrer a cama dos gatos",icone: "cama",     fiscal: "suki",     freq: "semanal", pontos: 8,  alterna: { ref: "2026-11-23", casal: "B" }, diaFixo: 0, ordem: 6 },
        banheiro: { nome: "Lavar o banheiro",       icone: "banheiro", fiscal: "chico",    freq: "semanal", pontos: 15, alterna: { ref: "2026-11-23", casal: "A" }, diaFixo: null, ordem: 7 },
        pano:     { nome: "Passar pano",            icone: "pano",     fiscal: "chico",    freq: "semanal", pontos: 12, alterna: null, casal: null, diaFixo: null, ordem: 8 }
      },
      recompensas: {
        filme:    { emoji: "🎬", nome: "Escolher o filme ou série da noite", custo: 40,  ordem: 1 },
        delivery: { emoji: "🍕", nome: "Escolher o delivery",                custo: 60,  ordem: 2 },
        folga:    { emoji: "😴", nome: "Folga de uma diária (alguém cobre)", custo: 100, ordem: 3 }
      },
      lembretes: {
        luz:      { emoji: "⚡", texto: "Pagar luz",      tipo: "mensal", dia: null, resp: null,    porPessoa: false, feito: null, ordem: 1 },
        internet: { emoji: "🌐", texto: "Pagar internet", tipo: "mensal", dia: 15,   resp: "luiza", porPessoa: true,  feito: null, ordem: 2 },
        lampada:  { emoji: "💡", texto: "Trocar luz da cozinha", tipo: "unico", dia: null, resp: null, porPessoa: false, feito: null, ordem: 3 },
        seulindo: { emoji: "🧰", texto: "Chamar Seu Lindo pra ver máquina e fogão", tipo: "unico", dia: null, resp: null, porPessoa: false, feito: null, ordem: 4 }
      }
    }
  }
};
