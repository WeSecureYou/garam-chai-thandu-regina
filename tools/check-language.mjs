// Check literal UI pairs without running the browser or loading game assets.
import { readFileSync, readdirSync } from 'node:fs';
import { parseAst } from 'vite';

const files = process.argv.slice(2);
if (!files.length) for (const file of readdirSync('src', { recursive: true })) {
  if (file.endsWith('.js')) files.push('src/' + file);
}
const literal = n => n?.type === 'TemplateLiteral' || typeof n?.value === 'string';
const empty = n => !n || n.type === 'Literal' && (n.value == null || typeof n.value === 'string' && !n.value.trim());
let pairs = 0, errors = 0;
for (const file of files) {
  const source = readFileSync(file, 'utf8');
  function visit(node) {
    if (!node || typeof node !== 'object') return;
    let label, gu, en;
    if (node.type === 'ObjectExpression' && !node.properties.some(p => p.type === 'SpreadElement')) {
      const props = node.properties.filter(p => !p.computed && p.type === 'Property');
      const value = key => props.find(p => (p.key.name ?? p.key.value) === key)?.value;
      gu = value('gu'); en = value('en');
      // Radio credits use t/gu. Painted shop signs split Gujarati into gu1/gu2.
      if ((literal(gu) || literal(en)) && !(value('by') && value('t')) && !value('gu1')) label = 'object';
    } else if (node.type === 'CallExpression' && node.callee.name === 'X' && (literal(node.arguments[0]) || literal(node.arguments[1]))) {
      label = 'X'; [gu, en] = node.arguments;
    }
    if (label) {
      pairs++;
      if (empty(gu) || empty(en)) {
        errors++;
        console.error(file + ':' + source.slice(0, node.start).split('\n').length, label, 'missing', empty(gu) ? 'Gujarati' : 'English', source.slice(node.start,node.start+48).replace(/\s+/g,' '));
      }
    }
    for (const value of Object.values(node)) if (typeof value === 'object') visit(value);
  }
  visit(parseAst(source));
}
console.log(pairs, 'pairs checked in', files.length, 'files,', errors, 'errors');
if (errors) process.exitCode = 1;
