#!/usr/bin/env node
/**
 * Turns the static tips/<week>/tipN.html pages into a de-duplicated tip library
 * plus a weekly plan, ready for the WordPress importer.
 *
 *   node wordpress/tools/build-library.js
 *
 * Input:  tips/, assets/img/, tools/data/english.json (texts from the dev branch),
 *         tools/data/english-extra.js (tip names and missing translations)
 *         tools/data/categories.js (category of each tip)
 * Output: tools/data/library.json
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..', '..');
const DATA = path.join(__dirname, 'data');
const readJson = (f, d) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : d);

const plain = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const norm = (h) => plain(h).toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

/** Keep only bold and links; everything else is layout. */
function clean(html) {
  return balance(html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(\/?)(b|strong)(\s[^>]*)?>/gi, '<$1strong>')
    .replace(/<a\s[^>]*?href=(?:"([^"]*)"|([^\s">]+))[^>]*>/gi, (_, q, u) => `<a href="${(q || u).trim()}">`)
    .replace(/<(?!\/?(strong|a)\b)[^>]*>/gi, ' ')
    .replace(/\s+/g, ' ')
    .replace(/<strong>\s*<\/strong>/g, ' ')
    .trim());
}
/** Some pages have stray or missing </b> tags; drop the stray ones and close the open ones. */
function balance(html) {
  const open = [];
  const out = html.replace(/<(\/?)(strong|a)\b[^>]*>/g, (tag, slash, name) => {
    if (!slash) return open.includes(name) ? '' : (open.push(name), tag);
    if (!open.includes(name)) return '';
    let close = '';
    while (open.length) {
      const n = open.pop();
      close += `</${n}>`;
      if (n === name) break;
    }
    return close;
  });
  return out + open.reverse().map((n) => `</${n}>`).join('');
}
const paragraphs = (html) =>
  [...html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => clean(m[1])).filter((p) => plain(p));
const wrap = (ps) => ps.map((p) => `<p>${p}</p>`).join('\n');

/** Monday of an ISO week, as YYYY-MM-DD. */
function isoMonday(year, week) {
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const monday = new Date(jan4);
  monday.setUTCDate(jan4.getUTCDate() - ((jan4.getUTCDay() + 6) % 7) + (week - 1) * 7);
  return monday.toISOString().slice(0, 10);
}

function parseTip(file) {
  const src = fs.readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const main = src.slice(src.indexOf('<main'), src.indexOf('</main'));
  const split = main.search(/<div class="site-section/i);
  const head = split < 0 ? main : main.slice(0, split);
  const body = split < 0 ? '' : main.slice(split);

  const tip = { content: wrap(paragraphs(head.replace(/<h2[\s\S]*?<\/h2>/i, ''))), min1: '', min5: '', min15: '', practice: '', ps: '' };
  const block = (body.match(/<div class="mb-5">([\s\S]*?)<\/div>/i) || [])[1] || '';
  const rest = [];
  const ps = [];
  const after = block ? body.slice(body.indexOf(block) + block.length) : body;
  const isSupport = (p) => /Vše, co tu vidíš/.test(plain(p));
  // A few pages keep the 1/5/15 texts in the PS area, so both places are searched.
  const all = [
    ...paragraphs(block).map((p) => [p, rest]),
    ...paragraphs(after).filter((p) => !isSupport(p) && !/^Pokud máš:?$/.test(plain(p))).map((p) => [p, ps]),
  ];
  for (const [p, target] of all) {
    const m = p.match(/^(?:<strong>)?\s*(15|5|1)\s*minut\p{L}*\s*:?\s*(?:<\/strong>)?\s*:?\s*/iu);
    if (m) tip['min' + m[1]] = tip['min' + m[1]] || balance(p.slice(m[0].length).trim());
    else if (/^PS\b/i.test(plain(p)) || target === ps) ps.push(p);
    else target.push(p);
  }
  tip.practice = wrap(rest);

  const psClean = ps
    .map((p) => p.replace(/^(<strong>)?\s*PS\s*:?\s*(<\/strong>)?\s*:?\s*/i, '$1$2').replace(/^<strong><\/strong>\s*/, ''))
    .filter((p) => plain(p));
  tip.ps = wrap([...new Set(psClean)]);
  tip.image = (body.match(/<img[^>]+src="([^"]+)"/i) || [])[1] || '';
  return tip;
}

function imageFile(src) {
  for (const c of [src, src.replace('_big.', '.')]) if (c && fs.existsSync(path.join(ROOT, c))) return c.replace(/^\//, '');
  return '';
}

const en = new Map(readJson(path.join(DATA, 'english.json'), []).map((e) => [e.id, e]));
const extra = require('./data/english-extra.js');
const categories = require('./data/categories.js');
const baseName = (title) => title.split(/:|(?<=\?) /)[0];
const categoryOf = (title) => categories.find((c) => c.tips.includes(baseName(title)))?.slug || '';
/** The dev translations invented a different English hashtag every time; the brand is #nekaslinasebe. */
const fixTag = (h) => h.replace(/#(?:tak(?:e|ing)|be|self|focus|don)(?:[\w'’]*)/gi, '#nekaslinasebe');
/** *bold* and [text](n), where n is the n-th link in the Czech text. */
function markup(text, csHtml, block, where) {
  const links = [...csHtml.matchAll(/<a href="([^"]*)"/g)].map((m) => m[1]);
  const html = text
    .replace(/&/g, '&amp;')
    .replace(/\[([^\]]+)\]\((\d+)\)/g, (_, label, n) => {
      if (!links[n - 1]) throw new Error(`${where}: link ${n} does not exist in the Czech text`);
      return `<a href="${links[n - 1]}">${label}</a>`;
    })
    .replace(/\*([^*]+)\*/g, '<strong>$1</strong>');
  return block ? wrap(html.split(/\n\n+/)) : html;
}
const groups = new Map();
const weeks = [];
const problems = [];
let placeholders = 0;

const dirs = fs.readdirSync(path.join(ROOT, 'tips')).filter((d) => /^\d\d-\d\d$/.test(d)).sort();
for (const id of dirs) {
  const [y, w] = id.split('-').map(Number);
  const week = { id, start: isoMonday(2000 + y, w), slots: [] };
  for (let n = 1; n <= 6; n++) {
    const file = path.join(ROOT, 'tips', id, `tip${n}.html`);
    const tip = fs.existsSync(file) ? parseTip(file) : null;
    const placeholder = tip && /^tiptadyještěnení/.test(norm(tip.content));
    if (!tip || placeholder || !norm(tip.content)) {
      if (placeholder) placeholders++;
      else problems.push(`${id}/tip${n}: ${tip ? 'no text' : 'no file'}`);
      week.slots.push(null);
      continue;
    }
    const k = norm(tip.content);
    const key = 'tip-' + crypto.createHash('sha1').update(k).digest('hex').slice(0, 8);
    if (!groups.has(key)) groups.set(key, { key, uses: [], versions: new Map() });
    const g = groups.get(key);
    g.uses.push(`${id}/${n}`);
    g.latest = tip; // weeks are sorted, so the newest version wins
    g.versions.set(norm(tip.min1 + tip.min5 + tip.min15 + tip.practice), `${id}/${n}`);
    if (imageFile(tip.image)) g.image = imageFile(tip.image);
    week.slots.push(key);
  }
  weeks.push(week);
}

const FIELDS = ['content', 'min1', 'min5', 'min15', 'practice', 'ps'];
const tips = [...groups.values()].map((g) => {
  const cs = Object.fromEntries(FIELDS.map((f) => [f, g.latest[f]]));
  const out = Object.fromEntries(FIELDS.map((f) => [f, '']));
  for (const use of [...g.uses].reverse()) {
    const e = en.get(use);
    if (e) for (const f of FIELDS) if (!out[f] && e[f] && cs[f]) out[f] = fixTag(e[f]);
  }
  const x = extra[g.key] || {};
  for (const f of FIELDS) if (x[f] && cs[f]) out[f] = markup(x[f], cs[f], !f.startsWith('min'), `${g.key}.${f}`);
  return {
    key: g.key, title: x.title_cs || '', title_en: x.title || '', category: categoryOf(x.title_cs || ''), image: g.image || '', cs, en: out,
    uses: g.uses, otherVersions: [...g.versions.values()].slice(0, -1),
    missingEnglish: FIELDS.filter((f) => cs[f] && !out[f]),
  };
});

fs.writeFileSync(path.join(DATA, 'library.json'), JSON.stringify({ categories: categories.map(({ tips: _, ...c }) => c), tips, weeks }, null, 1) + '\n');
console.log(`${weeks.length} weeks, ${dirs.length * 6 - problems.length - placeholders} pages -> ${tips.length} tips`);
console.log(`no image: ${tips.filter((t) => !t.image).length}, no practice text: ${tips.filter((t) => !t.cs.min1 && !t.cs.min5 && !t.cs.min15 && !t.cs.practice).length}`);
console.log(`tips with missing English: ${tips.filter((t) => t.missingEnglish.length).length}, several versions: ${tips.filter((t) => t.otherVersions.length).length}`);
console.log(`placeholder pages ("Tip tady ještě není"): ${placeholders}`);
const names = tips.map((t) => t.title);
console.log(`unnamed: ${names.filter((n) => !n).length}, duplicate names: ${names.length - new Set(names).size}, unused extras: ${Object.keys(extra).filter((k) => !groups.has(k)).join(' ') || 'none'}`);
console.log(`without category: ${tips.filter((t) => !t.category).map((t) => t.title).join(', ') || 'none'}, category names matching no tip: ${categories.flatMap((c) => c.tips).filter((n) => !names.some((t) => baseName(t) === n)).join(', ') || 'none'}`);
if (problems.length) console.log('skipped:', problems.join(', '));
