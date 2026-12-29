// Traz para o app a página do Tenebra feita pelo Guilherme (um index.html único) e a pasta m3d dela.
//   node scripts/importar-tenebra.mjs caminho/da/pasta/tenebra
// Separa estilo e código em arquivos (o app não roda código dentro do HTML), troca os endereços de fora pelos arquivos
// que vão junto com o app e liga a página à mesa (ponte.js). Rode de novo quando a página mudar: se um trecho que
// precisa ser trocado não existir mais, o script para e diz qual.
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const de = process.argv[2];
if (!de) throw new Error('diga a pasta da página');
const OUT = 'renderer/rpg-tenebra';
let s = readFileSync(`${de}/index.html`, 'utf8').replace(/\r\n/g, '\n');
const troca = (a, b, todas = false) => {
  if (!s.includes(a)) throw new Error('a página mudou, não achei: ' + a.slice(0, 90));
  s = todas ? s.split(a).join(b) : s.replace(a, () => b);
};
// troca tudo entre dois trechos (o primeiro sai, o segundo fica)
const entre = (a, z, b) => {
  const i = s.indexOf(a), j = s.indexOf(z, i + a.length);
  if (i < 0 || j < 0) throw new Error('a página mudou, não achei: ' + a.slice(0, 90));
  s = s.slice(0, i) + b + s.slice(j);
};

// arquivos que vão junto com o app
const THREE = 'https://cdn.jsdelivr.net/npm/three@0.128.0/';
troca(THREE + 'build/three.min.js', '../vendor/three128/three.min.js', true);
troca(THREE + 'examples/js/controls/OrbitControls.js', '../vendor/three128/OrbitControls.js', true);
troca(THREE + 'examples/js/loaders/GLTFLoader.js', '../vendor/three128/GLTFLoader.js', true);

// gravações adiadas: a mesa consegue salvar na hora se for fechada antes
troca('q.t=setTimeout(()=>{const data=fn();', 'q.t=tnbAdiar(path,fn,()=>{const data=fn();');
troca('timers[f.id]=setTimeout(()=>{const data=limpa(f);', 'timers[f.id]=tnbAdiar(path,()=>limpa(f),()=>{const data=limpa(f);');
troca('timers[c.id]=setTimeout(()=>{const data=JSON.parse(JSON.stringify(c));', "timers[c.id]=tnbAdiar('data/users/'+uid+'/'+c.id,()=>c,()=>{const data=JSON.parse(JSON.stringify(c));");
// o Mestre pode não deixar os jogadores criarem fichas
// a página repetia a abertura sempre que o aparelho travava por uns segundos (carregar o 3D já basta). Na mesa ela
// toca ao entrar e no botão "rever abertura"
troca('startIntro();watchReopen();', 'startIntro();');
troca('function reopenCheck(){if(offAt&&Date.now()-offAt>3000&&!$(\'#intro\'))replayIntro();offAt=0}', 'function reopenCheck(){offAt=0}');
troca('function novo(f){', 'function novo(f){if(!tnbPodeCriar())return;');
troca(' gerar(){const n=', ' gerar(){if(!tnbPodeCriar())return;const n=');
troca(' hdup(f,e){const x=', " hdup(f,e){if(!tnbPodeCriar())return 'x';const x=");

// Mesa do Mestre: o bloco "Mostrar para os jogadores" (ponte.js) logo abaixo do título
troca(' ${M.length?`<div class="mesagrid">${M.map(mcardHTML)', ' ${tnbMestreHTML()}\n ${M.length?`<div class="mesagrid">${M.map(mcardHTML)');

// "Suas músicas" também na trilha do tabuleiro. Uma música de cada vez: ligar a da página para a do Mestre, e o contrário
troca(' ${musCardHTML(true)}', ' ${musCardHTML(true)}${tnbTrilhaHTML()}');
troca('else{somMesa.mus={k,', 'else{tnbCalar();somMesa.mus={k,');
troca('v_mudo(){', 'v_mudo(){tnbCalar();');
troca('let somPrim=true;', 'let somPrim=true;\nwindow.tnbSemMusica=()=>{if(somMesa.mus){somMesa.mus=null;somSalvar();musSync();render()}};');

// entregar uma ficha: no RPGzitos é tocar no nome da pessoa, sem e-mail
troca("function entregarHTML(f){if(papel!=='mestre'||!f||f._dono)return '';const ids=Object.keys(jogDocs);", "function entregarHTML(f){if(papel!=='mestre'||!f||f._dono)return '';const ids=tnbJogadores(Object.keys(jogDocs));");
entre('<p class="small">Digite o e-mail da conta do Claude do jogador.', '</details>`}\nfunction entPendHTML', `<p class="small">Toque em quem vai jogar com ela. A ficha sai da sua lista e passa a ser dessa pessoa, e você continua vendo e editando pela Mesa.</p>
  \${ids.length?\`<div class="entchips">\${ids.map(pid=>\`<button data-a="en_pid" data-pid="\${esc(pid)}"><span class="av">\${esc(iniciais(jnome(pid)))}</span>\${esc(jnome(pid))}</button>\`).join('')}</div>\`:'<p class="small">Ninguém além de você apareceu neste servidor ainda.</p>'}
 `);
troca("||nomes[pid]||'Jogador'", "||nomes[pid]||tnbNome(pid)||'Jogador'");
troca('Ela já está na conta dele.', 'Ela já aparece para essa pessoa.');
entre('<li>No topo do Claude,', '</ol></details>', `<li>Abra a campanha para os jogadores no botão de acesso, no alto da mesa do RPGzitos.</li>
    <li>Cada jogador entra na mesa de RPG do servidor, abre esta campanha e cria ou importa as fichas.</li>
    <li>As fichas aparecem aqui sozinhas, ao vivo, com o nome de quem jogou. O que você mudar nelas (dano na Mesa, por exemplo) aparece para o jogador.</li>
    <li>Quer dar uma ficha pronta? Abra a ficha e use <b>Entregar esta ficha a um jogador</b>.</li>`);
troca('Suas fichas ficam salvas na sua conta e o mestre acompanha tudo ao vivo.', 'Suas fichas ficam salvas na campanha e o mestre acompanha tudo ao vivo.');
entre('${emailConta?`<p class="small"', "</div>`;\n if(papel==='visitante')", '');
troca('Salvo na sua conta', 'Salvo na campanha', true);
troca('Falha ao salvar na conta: guardado neste navegador', 'Não consegui salvar agora');
troca('Ao vivo: todo mundo com o link vê o mesmo tabuleiro.', 'Ao vivo: todo mundo na mesa vê o mesmo tabuleiro.');

// separa o arquivo único
const css = [], js = [];
s = s.replace(/<style>([\s\S]*?)<\/style>\n?/g, (_, c, i) => (i < s.indexOf('<body') ? (css.push(c), '') : _));
const corpo = s.indexOf('<body');
s = s.slice(0, corpo) + s.slice(corpo).replace(/<script>([\s\S]*?)<\/script>\n?/g, (_, c) => (js.push(c), `<script src="${js.length === 1 ? 'som' : 'tenebra'}.js"></script>\n`));
if (css.length !== 1 || js.length !== 2) throw new Error(`esperava 1 estilo e 2 códigos, achei ${css.length} e ${js.length}`);
s = s.replace(/<head>[\s\S]*?<\/head>/, `<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' blob: 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob: data:; connect-src 'self' blob: data:; font-src 'self'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Tenebra</title>
<link rel="stylesheet" href="tenebra.css">
<link rel="stylesheet" href="mesa.css">
<script src="ponte.js"></script>
</head>`);
mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}/index.html`, s);
writeFileSync(`${OUT}/tenebra.css`, css[0].trimStart());
writeFileSync(`${OUT}/som.js`, js[0].trimStart());
writeFileSync(`${OUT}/tenebra.js`, js[1].trimStart());
cpSync(`${de}/m3d`, `${OUT}/m3d`, { recursive: true });
console.log('Tenebra em ' + OUT);
