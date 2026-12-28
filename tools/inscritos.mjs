// The people who signed up on /757, as a spreadsheet: node tools/inscritos.mjs [--local] > inscritos.csv
import { execFileSync } from 'node:child_process';

const where = process.argv.includes('--local') ? '--local' : '--remote';
const sql =
  'SELECT nome, email, busca, area, consentimento, criado_em, atualizado_em FROM inscritos ORDER BY id';
const out = execFileSync(
  'npx',
  ['wrangler', 'd1', 'execute', 'comunidade-757', where, '--json', '--command', sql],
  {
    encoding: 'utf8',
    maxBuffer: 1 << 28,
  },
);
const rows = JSON.parse(out.slice(out.indexOf('[')))[0].results;
// A quote in front of = + - @ keeps the spreadsheet from running what somebody typed as a formula.
const cell = (value) =>
  `"${String(value ?? '')
    .replace(/^[=+\-@\t\r]/, "'$&")
    .replaceAll('"', '""')}"`;
const columns = ['nome', 'email', 'busca', 'area', 'consentimento', 'criado_em', 'atualizado_em'];
// The BOM makes Excel read the accents right.
console.log(
  '\uFEFF' +
    [columns, ...rows.map((row) => columns.map((c) => row[c]))].map((r) => r.map(cell).join(',')).join('\n'),
);
const willing = rows.filter((row) => row.consentimento !== 'não').length;
console.error(
  `${rows.length} inscritos, ${willing} aceitam receber e-mail (consentimento diferente de "não")`,
);
