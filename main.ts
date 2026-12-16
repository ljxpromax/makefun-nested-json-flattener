import fs from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const NEEDS_QUOTE = /[",\n\r]/;

function esc(s) {
  return NEEDS_QUOTE.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function solve(text) {
  const rows = JSON.parse(text);
  const cols = new Set();
  const flatRows = new Array(rows.length);
  for (let i = 0; i < rows.length; i++) {
    // Null-prototype map: keys like __proto__ and constructor are real columns.
    const flat = Object.create(null);
    const walk = (obj, prefix) => {
      for (const k of Object.keys(obj)) {
        const key = prefix ? prefix + '.' + k : k;
        const v = obj[k];
        if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
          walk(v, key);
        } else {
          // Escape once here so the output pass is a plain join.
          flat[key] = v === null ? '' : esc(typeof v === 'string' ? v : JSON.stringify(v));
          cols.add(key);
        }
      }
    };
    walk(rows[i], '');
    flatRows[i] = flat;
  }
  // Default sort: UTF-16 code-unit order over the whole dotted name.
  const header = [...cols].sort();
  const parts = [header.map(esc).join(','), '\n'];
  for (const flat of flatRows) {
    const cells = new Array(header.length);
    for (let j = 0; j < header.length; j++) {
      const v = flat[header[j]];
      cells[j] = v === undefined ? '' : v;
    }
    parts.push(cells.join(','), '\n');
  }
  return parts.join('');
}

let name = null;
const arg = process.argv[2];
if (arg) {
  name = arg.endsWith('.in') ? arg : arg + '.in';
} else {
  try {
    name = fs.readdirSync(inDir).find((n) => n.endsWith('.in')) || null;
  } catch {}
}
if (name) {
  fs.mkdirSync(outDir, { recursive: true });
  const out = solve(fs.readFileSync(inDir + '/' + name, 'utf8'));
  fs.writeFileSync(outDir + '/' + name.replace(/\.in$/, '.out'), out);
} else {
  process.stdout.write(solve(fs.readFileSync(0, 'utf8')));
}
