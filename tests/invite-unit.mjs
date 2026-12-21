import fs from 'fs';
const src = fs.readFileSync(new URL('../renderer/app.js', import.meta.url), 'utf8');
const fn = src.match(/function parseCode\(s\) \{[\s\S]*?\n\}/)[0];
const parseCode = new Function(fn + '; return parseCode;')();
const K = '3BXQFMMUTJ9EQ6XVQB2S', code = 'RPGZITOS-3BXQ-FMMU-TJ9E-Q6XV-QB2S';
let bad = 0; const eq = (a, b, m) => { if (a !== b) { bad++; console.log('FALHOU', m, a); } };
for (const v of [code, code.toLowerCase(), ' ' + code + '\n', 'https://zhitos.github.io/rpgzitos-app/#' + code, 'https://zhitos.github.io/rpgzitos-app/#' + code + '\n', '#' + code, 'rpgzitos://join/' + code, 'rpgzitos://join/' + code + '/', code.replace(/-/g, ''), 'TOCA-3BXQ-FMMU-TJ9E-Q6XV-QB2S', '3BXQ-FMMU-TJ9E-Q6XV-QB2S', '3bxq fmmu tj9e q6xv qb2s']) eq(parseCode(v), K, v);
eq(parseCode(''), null, 'vazio'); eq(parseCode('abc'), null, 'curto'); eq(parseCode('RPGZITOS-' + 'A'.repeat(40)), null, 'longo demais');
console.log(bad ? 'FALHOU ' + bad : 'TUDO CERTO');
