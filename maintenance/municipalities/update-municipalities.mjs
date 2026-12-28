// Rebuilds src/app/shared/municipalities/municipalities.json: the Italian municipalities with their postcodes.
//   node maintenance/municipalities/update-municipalities.mjs [commit]
// See README.md in this folder for the source, its licence and its limits.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Reviewed commit of the source: a new one is an explicit choice, visible in the diff. */
const COMMIT = 'e0df3f548dc8ef94e0d30fba69bb5344858ab26f';

const commit = process.argv[2] ?? COMMIT;
if (!/^[0-9a-f]{40}$/.test(commit)) throw new Error('The commit must be a full SHA.');

const response = await fetch(`https://raw.githubusercontent.com/RP92/comuni-italiani/${commit}/data/comuni.json`);
if (!response.ok) throw new Error(`Download failed: ${response.status}`);
const source = await response.json();

// The data ends up on our pages: accept only what a municipality can look like.
const NAME = /^[\p{L}\p{M}'’ ./-]{2,50}$/u; // 50 = Address.CITY_MAX_LENGTH in the backend
for (const m of source) {
  if (!NAME.test(m.nome)) throw new Error(`Unexpected name: ${m.nome}`);
  // some Slovenian names lost a letter in the source ("So?i"): better without
  if (m.nomeAltraLingua && !NAME.test(m.nomeAltraLingua)) {
    console.log(`Second name dropped: ${m.nome} / ${m.nomeAltraLingua}`);
    m.nomeAltraLingua = null;
  }
  if (!/^[A-Z]{2}$/.test(m.sigla)) throw new Error(`Unexpected province of ${m.nome}: ${m.sigla}`);
  if (!m.cap.every((c) => /^\d{5}$/.test(c))) throw new Error(`Unexpected postcode of ${m.nome}: ${m.cap}`);
}
if (source.length < 7500 || source.length > 8500) throw new Error(`Unexpected number of municipalities: ${source.length}`);

// most populated first: the search keeps this order, so "Rom" offers Roma before Romano di Lombardia
const municipalities = source
  .sort((a, b) => (b.popolazione ?? 0) - (a.popolazione ?? 0) || a.codice.localeCompare(b.codice))
  .map((m) => [m.nome, m.sigla, m.cap.join(' '), ...(m.nomeAltraLingua && m.nomeAltraLingua !== m.nome ? [m.nomeAltraLingua] : [])].join('|'));

const target = fileURLToPath(new URL('../../src/app/shared/municipalities/municipalities.json', import.meta.url));
writeFileSync(target, JSON.stringify({
  source: `https://github.com/RP92/comuni-italiani/tree/${commit}`,
  licence: 'CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Data: ISTAT; postcodes: Garda Informatica. Reduced to name, province, postcodes and second name.',
  municipalities,
}, null, 1) + '\n');
console.log(`${municipalities.length} municipalities, ${source.filter((m) => !m.cap.length).map((m) => m.nome).join(', ') || 'none'} without postcode`);
