import assert from 'node:assert/strict';
import { access, readdir, readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const home = await read('dist/index.html');
const catalogue = await read('dist/projects/index.html');
const updates = await read('dist/updates/index.html');
const updatesFeed = await read('dist/updates/rss.xml');
const legacy = await read('dist/services/index.html');
const sitemap = await read('dist/sitemap-0.xml');
const copy = JSON.parse(await read('src/data/site/home.json'));
const catalogueCopy = JSON.parse(await read('src/data/site/experiences.json'));

assert(home.includes(copy.text.we_make_experiences), 'Homepage must render editable headline');
assert(home.includes(`/embed/${copy.reel.youtubeId}?`), 'Homepage must render configured reel');
assert(home.includes('Diamond Easy</h2>') && home.includes('Play now</h2>'));
assert(home.indexOf('Diamond Easy</h2>') < home.indexOf('Play now</h2>'), 'Featured project must precede the Play now grid');
assert(!home.includes('What we create') && !home.includes('How FoVR works'));
assert(!catalogue.includes('studio projects</span>'));
assert(home.includes(copy.featured.eyebrow) && copy.featured.eyebrow === 'Out now in Early Access');
assert(!copy.released.slugs.includes('diamond-easy'), 'Do not duplicate the featured game in the homepage grid');
for (const slug of copy.released.slugs) assert(home.includes(`/projects/${slug}`));
const groupStart = (id) => catalogue.indexOf(`id="${id}"`);
for (const group of catalogueCopy.groups.filter(({ id }) => id !== 'in-development')) assert(groupStart(group.id) >= 0);
const developmentStart = groupStart('in-development');
const labsStart = groupStart('labs');
const playNow = catalogue.slice(groupStart('play-now'), developmentStart < 0 ? labsStart : developmentStart);
if (developmentStart >= 0) assert(!catalogue.slice(developmentStart, labsStart).includes('Diamond Easy'));
else assert(!catalogue.includes('#in-development'), 'No links to an empty development section');
assert(playNow.includes('valve-tutorial') && playNow.includes('store.steampowered.com'));
const diamondStore = 'https://www.meta.com/en-gb/experiences/diamond-easy/1007485185105718/';
assert(playNow.includes('Diamond Easy') && playNow.includes(diamondStore), 'Released Diamond Easy card must link to its Meta listing');
const diamond = await read('dist/projects/diamond-easy/index.html');
const press = await read('dist/projects/diamond-easy/press-kit/index.html');
for (const page of [diamond, press]) {
  assert(page.includes('Available now in Early Access') && page.includes(diamondStore));
  assert(!/Early Access (?:is )?coming soon/i.test(page));
}
assert(legacy.includes('noindex') && !sitemap.includes('/services/'));
const contact = await read('dist/contact/index.html');
assert(contact.includes('Player support') && !contact.includes('name="company"') && contact.includes('https://formspree.io/f/xnneraoa'));
const projectRoutes = (await readdir(new URL('../dist/projects/', import.meta.url), { withFileTypes: true }))
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name).filter((slug) => slug !== 'rubiks-cube-mr-solver');
for (const slug of projectRoutes) {
  const page = await read(`dist/projects/${slug}/index.html`);
  assert(page.includes(`href="/contact/?project=${slug}#contact"`), `Missing contextual contact link for ${slug}`);
  assert(page.includes('Get help or share feedback'), `Missing labelled contact link for ${slug}`);
  assert(contact.includes(`data-slug="${slug}"`), `Missing experience option for ${slug}`);
}
assert(contact.includes('name="project"') && contact.includes('Experience (optional)') && contact.includes('General enquiry'));
const rain = await read('dist/projects/while-it-rains/index.html');
const rainPrivacy = await read('dist/projects/while-it-rains/privacy-policy/index.html');
assert(developmentStart >= 0 && catalogue.slice(developmentStart, labsStart).includes('/projects/while-it-rains'), 'While It Rains must appear in the development catalogue');
assert(!playNow.includes('/projects/while-it-rains'), 'Do not present unreleased While It Rains as playable');
assert(rain.includes('Coming soon to Meta Quest') && rain.includes('Z95c_NDscqU') && rain.includes('id="trailer"'));
assert(rain.includes('href="#trailer"') && rain.includes('href="/projects/while-it-rains/privacy-policy/"'));
assert((rain.match(/data-gameplay-loop/g) ?? []).length === 2, 'Both gameplay clips must render');
for (const [, asset] of rain.matchAll(/(?:src|poster)="(\/_astro\/[^"?]+\.(?:mp4|jpg))"/g)) {
  await access(new URL(`../dist${asset}`, import.meta.url));
}
assert(rainPrivacy.includes('While It Rains') && rainPrivacy.includes('id="data-deletion"') && rainPrivacy.includes('free of charge, regardless of where they live'));
assert(rainPrivacy.includes('contact@fovrinteractive.net') && rainPrivacy.includes('href="/projects/while-it-rains/"'));
for (const route of ['/projects/while-it-rains/', '/projects/while-it-rains/privacy-policy/']) {
  assert(sitemap.includes(route), `Missing ${route} from sitemap`);
}
const legacyCube = await read('dist/projects/rubiks-cube-mr-solver/index.html');
const legacyCubePrivacy = await read('dist/projects/rubiks-cube-mr-solver/privacy-policy/index.html');
for (const [page, url] of [[legacyCube, '/projects/3x3-cube-solver/'], [legacyCubePrivacy, '/projects/3x3-cube-solver/privacy-policy/']]) {
  assert(page.includes('http-equiv="refresh"') && page.includes(url) && page.includes('noindex'), 'Old cube links must redirect to canonical pages');
}
assert(!sitemap.includes('/projects/rubiks-cube-mr-solver/'), 'Legacy cube URLs must be excluded from sitemap');
const cube = await read('dist/projects/3x3-cube-solver/index.html');
const cubePrivacy = await read('dist/projects/3x3-cube-solver/privacy-policy/index.html');
assert(developmentStart >= 0 && catalogue.slice(developmentStart, labsStart).includes('/projects/3x3-cube-solver'), '3×3 Cube Solver must appear under In development');
assert(!playNow.includes('/projects/3x3-cube-solver'), 'Do not present an unreleased app as playable');
assert(cube.includes('3×3 Cube Solver') && cube.includes('AETYkB5qiBI') && cube.includes('Coming soon to Meta Quest'));
assert(cube.includes('href="#trailer"') && cube.includes('href="/projects/3x3-cube-solver/privacy-policy/"'));
assert((cube.match(/data-gameplay-loop/g) ?? []).length === 2, 'Both cube gameplay clips must render');
assert((cube.match(/<video[^>]*autoplay[^>]*>/g) ?? []).length === 2, 'Both cube clips must have native autoplay');
for (const [, asset] of cube.matchAll(/(?:src|poster)="(\/_astro\/[^"?]+\.(?:mp4|jpg))"/g)) await access(new URL(`../dist${asset}`, import.meta.url));
assert(cubePrivacy.includes('id="data-deletion"') && cubePrivacy.includes('free of charge, regardless of where they live'));
assert(cubePrivacy.includes('contact@fovrinteractive.net') && cubePrivacy.includes('href="/projects/3x3-cube-solver/"'));
for (const route of ['/projects/3x3-cube-solver/', '/projects/3x3-cube-solver/privacy-policy/']) assert(sitemap.includes(route), `Missing ${route} from sitemap`);
const playerPages = ['diamond-easy', 'smash-room', 'forge-of-elements'].map((slug) => `projects/${slug}/index.html`);
for (const route of playerPages) {
  const page = await read(`dist/${route}`);
  assert(page.includes('href="#trailer"') && page.includes('id="trailer"') && page.includes('View on Meta Quest'));
  const trailer = page.indexOf('id="trailer"');
  const details = page.indexOf('Development details');
  assert(page.indexOf('href="#trailer"') < trailer, 'Trailer CTA must precede its target');
  if (details >= 0) assert(trailer < details, 'Trailer must precede development details when shown');
}
assert(home.includes('href="/updates"'), 'Updates must be reachable from the home page');
assert(updates.includes('href="/updates/rss.xml"') && /\/updates\/?<\/loc>/.test(sitemap), 'Updates must expose a feed and appear in the sitemap');
assert(updatesFeed.includes('FoVR Interactive Updates'), 'Updates feed must have a channel');
for (const output of [updates, updatesFeed, sitemap]) assert(!output.includes('example-update') && !output.includes('Example update'));
await assert.rejects(access(new URL('../dist/updates/example-update/index.html', import.meta.url)), { code: 'ENOENT' });
for (const route of ['updates/index.html', 'index.html', 'about/index.html', 'contact/index.html', 'projects/index.html', 'services/index.html', ...playerPages]) {
  const html = await read(`dist/${route}`);
  assert(!html.includes('"@type":"Service"'));
  for (const [, href] of html.matchAll(/href="(\/[^"?]*)"/g)) {
    if (href.startsWith('//')) continue;
    const [pathname, anchor] = href.split('#');
    let target;
    try { target = await read(`dist${pathname}`); }
    catch { target = await read(`dist${pathname.replace(/\/$/, '')}/index.html`); }
    if (anchor) assert(target.includes(`id="${anchor}"`), `Missing anchor ${href}`);
  }
}
console.log('Content smoke checks passed: editable copy/reel, feature order, release groups, store links, legacy sitemap exclusion, Updates draft visibility, project contact links and internal links.');
