// "Deploy Jonathan": the launch button runs a simulated `terraform apply` in the terminal, and it does what the
// name says: it terraforms. An island rises out of the sea, then each place I worked at is built
// on it. Skip (or reduced motion) goes straight to the finished page.
import { PROFILE } from '../data/resume';
import { $, REDUCED, sleep } from './dom';
import type { Island, Part } from '../island/island';
import { attach, deliver } from './route';
import { PS, clear, initPrompt, line, lockPrompt, type } from './terminal';

const root = document.documentElement;
const main = $('#main');
const launch = $('#launch');
const launchName = $('#launchName');
const rail = $('#rail');
const narrow = matchMedia('(max-width: 900px)');
const FLAKY = new URLSearchParams(location.search).has('flaky');

// ---------- state ----------
// `state` is the deploy itself; the st-* class on <html> is the screen (launch, cinematic, page).
let state: 'idle' | 'running' | 'deployed' = 'idle';
const setScreen = (s: 'idle' | 'running' | 'deployed') => {
  root.classList.remove('st-idle', 'st-running', 'st-deployed');
  root.classList.add(`st-${s}`);
  $<HTMLMetaElement>('meta[name=theme-color]').content = s === 'deployed' ? '#0f4a5e' : '#07080a';
};

/** Bumped by skip() and every new run, so a stale timeline stops at its next wait. */
let run = 0;
class Aborted extends Error {}
async function wait(ms: number, id: number) {
  await sleep(ms);
  if (id !== run) throw new Aborted();
}

// ---------- the island ----------
let island: Island | null = null;
/** Null when WebGL is not available: the page then keeps the still picture. */
const loading = import('../island/island')
  .then(({ createIsland }) => {
    island = createIsland($('#map'), REDUCED);
    attach(island);
    return island;
  })
  .catch((e: unknown) => {
    console.warn('No 3D island, showing the picture instead.', e);
    return null;
  });

/** What the terminal lists, in the order it is created. `gap` is the wait before the next one starts. */
const RESOURCES: { res: string; id: string; parts: Part[]; ms: number; gap: number }[] = [
  { res: 'terraform_island.career', id: 'island', parts: ['terrain'], ms: 1500, gap: 1250 },
  { res: 'terraform_road.route', id: 'road', parts: ['road', 'forest'], ms: 1100, gap: 420 },
  { res: 'module.labrynth', id: 'labrynth', parts: ['nuclear', 'permits'], ms: 600, gap: 230 },
  { res: 'module.ceia', id: 'ceia', parts: ['ceia'], ms: 600, gap: 200 },
  { res: 'module.advent', id: 'advent', parts: ['advent'], ms: 600, gap: 200 },
  { res: 'module.zyte', id: 'zyte', parts: ['zyte'], ms: 600, gap: 200 },
  { res: 'module.ita', id: 'ita', parts: ['ita'], ms: 600, gap: 200 },
  { res: 'module.uchicago', id: 'uchicago', parts: ['uchicago'], ms: 600, gap: 200 },
  { res: 'module.fiu', id: 'fiu', parts: ['fiu'], ms: 600, gap: 200 },
  { res: 'module.carino', id: 'carino', parts: ['carino', 'school'], ms: 600, gap: 200 },
  { res: 'output.contact', id: 'lighthouse', parts: ['lighthouse'], ms: 600, gap: 200 },
  { res: 'aws_engineer.jonathan', id: 'jonathan-tsen', parts: ['bus'], ms: 600, gap: 200 },
];
const build = (r: (typeof RESOURCES)[number], ms = r.ms) => r.parts.forEach((p) => island?.set(p, 1, ms));
const buildAll = () => RESOURCES.forEach((r) => build(r, 0));

// ---------- rail: stages, timer, open/minimized ----------
type Stage = 'lint' | 'test' | 'plan' | 'apply' | 'outputs';
const stages = [...document.querySelectorAll<HTMLElement>('.stage')];
function setStage(name: Stage, st: 'active' | 'done' | 'fail' | null) {
  const s = stages.find((x) => x.dataset.s === name)!;
  s.classList.remove('active', 'done', 'fail');
  if (st) s.classList.add(st);
  $('.ic', s).textContent = st === 'done' ? '✓' : st === 'fail' ? '✕' : '';
}
const progress = (p: number) => {
  $('#progress').style.width = `${p * 100}%`;
};
function resetStages() {
  stages.forEach((s) => setStage(s.dataset.s as Stage, null));
  progress(0);
}

const timer = $('#timer');
let t0 = 0;
let ticking = false;
const fmt = (ms: number) => {
  const s = ms / 1000;
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${(s % 60).toFixed(1).padStart(4, '0')}`;
};
function startTimer() {
  t0 = performance.now();
  ticking = true;
  const tick = () => {
    if (!ticking) return;
    timer.textContent = fmt(performance.now() - t0);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
function stopTimer() {
  ticking = false;
  const ms = performance.now() - t0;
  timer.textContent = fmt(ms);
  return (ms / 1000).toFixed(1);
}
/** The last line of the footer. */
const setStatus = (text: string) => {
  $('#status').textContent = text;
};

const openRail = (on: boolean) => root.classList.toggle('rail-open', on);
function closeRail() {
  openRail(false);
  opener?.focus({ preventScroll: true });
}
$('#railMin').addEventListener('click', closeRail);
let opener: HTMLElement | null = null;
for (const b of document.querySelectorAll<HTMLElement>('[data-terminal]')) {
  b.addEventListener('click', () => {
    opener = b;
    rail.classList.add('float');
    openRail(true);
    $<HTMLInputElement>('#cmd').focus({ preventScroll: true });
  });
}
$('#railSkip').addEventListener('click', () => skip());

// ---------- launch screen ----------
/** The name shrinks to the top of the sea, clear of the terminal (transform-origin is its top left). */
function nameToTitle() {
  const r = launchName.getBoundingClientRect();
  // Offset, not the bounding box: the rail is still sliding in.
  const left = narrow.matches ? 20 : rail.offsetLeft + rail.offsetWidth + 40;
  const right = innerWidth - (narrow.matches ? 20 : 40);
  const s = Math.min(54 / r.height, (right - left) / r.width);
  const dx = (left + right - r.width * s) / 2 - r.left;
  launchName.animate([{ transform: `translate(${dx}px, ${28 - r.top}px) scale(${s})`, color: '#fff' }], {
    duration: 700,
    easing: 'cubic-bezier(.7,0,.2,1)',
    fill: 'forwards',
  });
}
/** ...and at the end into the header brand. The launch screen is fixed at 0,0, so offsets are viewport. */
async function nameToBrand() {
  const b = $('#brand').getBoundingClientRect();
  const dx = b.left - launchName.offsetLeft;
  const dy = b.top - launchName.offsetTop;
  await launchName.animate(
    [
      { transform: getComputedStyle(launchName).transform, opacity: 1, color: '#fff', offset: 0 },
      { transform: `translate(${dx}px, ${dy}px) scale(${b.height / launchName.offsetHeight})`, opacity: 0 },
    ],
    { duration: 650, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' },
  ).finished;
}

// ---------- the deploy ----------
async function apply(cinematic: boolean) {
  if (state === 'running') return;
  if (cinematic && REDUCED) return skip();
  const id = ++run;
  try {
    await timeline(id, cinematic);
  } catch (e) {
    if (!(e instanceof Aborted)) throw e;
  }
}

async function timeline(id: number, cinematic: boolean) {
  state = 'running';
  lockPrompt(true);
  clear();
  resetStages();
  startTimer();
  setStatus('');
  openRail(true);
  if (cinematic) {
    rail.classList.remove('float');
    scrollTo(0, 0);
    setScreen('running');
    main.inert = true;
    nameToTitle();
    void loading.then((i) => i?.run(true));
  }

  await type(`${PS}terraform apply -auto-approve`, 140);
  await wait(80, id);

  // lint
  setStage('lint', 'active');
  progress(0.05);
  line('<span class="d">▸ ruff check . && mypy --strict src/</span>');
  await wait(150, id);
  line('  <span class="g">✓</span> ruff: all checks passed <span class="d">(247 files)</span>');
  await wait(80, id);
  line('  <span class="g">✓</span> mypy: success, no issues found');
  setStage('lint', 'done');
  progress(0.12);

  // test
  setStage('test', 'active');
  line('<span class="d">▸ pytest -q --cov=src</span>');
  const dots = line('  ');
  for (let i = 0; i < 36; i++) {
    const fail = FLAKY && i === 27;
    const s = document.createElement('span');
    s.className = fail ? 'r' : 'g';
    s.textContent = fail ? 'F' : '.';
    dots.appendChild(s);
    await wait(6, id);
  }
  if (FLAKY) {
    setStage('test', 'fail');
    rail.classList.add('failing');
    line(
      '  <span class="r">✕ test_agents.py::test_qa_redraft</span> <span class="d">TimeoutError (3.2s > 3.0s)</span>',
    );
    await wait(800, id);
    line('  <span class="a">↻ flaky test detected, retrying (1/2)…</span>');
    await wait(900, id);
    rail.classList.remove('failing');
    setStage('test', 'active');
    line(
      '  <span class="g">✓</span> test_qa_redraft <span class="g">PASSED</span> <span class="d">(1.9s)</span>',
    );
  }
  line('  <span class="g">✓</span> 312 passed <span class="d">·</span> coverage <span class="w">91%</span>');
  setStage('test', 'done');
  progress(0.24);
  await wait(60, id);

  setStage('plan', 'active');
  line('');
  line('<span class="d">Terraform will perform the following actions:</span>');
  for (const r of RESOURCES) {
    line(`  <span class="plus">+</span> <span class="d">${r.res}</span>`);
    await wait(28, id);
  }
  line(
    `<span class="w">Plan:</span> <span class="plus">${RESOURCES.length} to add</span>, 0 to change, 0 to destroy.`,
  );
  setStage('plan', 'done');
  progress(0.36);
  await loading;
  await wait(120, id);

  // apply: the island first, then what stands on it, several at once
  setStage('apply', 'active');
  line('');
  const finishing: Promise<void>[] = [];
  for (const [i, r] of RESOURCES.entries()) {
    line(`<span class="w">${r.res}</span>: Creating...`);
    build(r);
    finishing.push(
      sleep(r.ms).then(() => {
        if (id !== run) return;
        line(
          `<span class="w">${r.res}</span>: <span class="g">Creation complete after ${1 + ((i * 7) % 9)}s</span> <span class="d">[id=${r.id}]</span>`,
        );
        progress(0.36 + (0.56 * (i + 1)) / RESOURCES.length);
      }),
    );
    await wait(r.gap, id);
  }
  await Promise.all(finishing);
  if (id !== run) throw new Aborted();
  setStage('apply', 'done');

  // outputs
  setStage('outputs', 'active');
  outputs();
  setStage('outputs', 'done');
  progress(1);
  const took = stopTimer();
  await wait(cinematic ? 350 : 0, id);
  await done(cinematic, took);
}

function outputs() {
  line('');
  line(
    `<span class="g">Apply complete!</span> Resources: <span class="w">${RESOURCES.length} added</span>, 0 changed, 0 destroyed.`,
  );
  line('');
  line('<span class="g">Outputs:</span>');
  line(`resume_pdf  = <span class="a">"${PROFILE.resumePdfName}"</span>`);
  line(`linkedin    = <span class="a">"${PROFILE.linkedinLabel}"</span>`);
  line(`github      = <span class="a">"${PROFILE.githubLabel}"</span>`);
  line(`email       = <span class="a">"${PROFILE.email}"</span>`);
  line('');
  line('<span class="d">Type</span> <span class="p">help</span> <span class="d">to keep exploring.</span>');
}

async function done(cinematic: boolean, took: string) {
  state = 'deployed';
  lockPrompt(false);
  setStatus(`Terraform raised this island for you in ${took} seconds.`);
  if (!cinematic) return;
  launch.classList.add('leaving');
  setScreen('deployed');
  main.inert = false;
  openRail(false);
  // The sheet slides in first (deploy.css), then the papers come flying.
  void sleep(500).then(deliver);
  await nameToBrand();
  launch.classList.remove('leaving');
  launchName.getAnimations().forEach((a) => a.cancel());
}

/** Straight to the deployed page, from the launch screen or mid-deploy. */
function skip() {
  if (state === 'deployed') return;
  run++;
  const wasRunning = state === 'running';
  state = 'deployed';
  ticking = false;
  buildAll();
  void loading.then((i) => {
    if (!i) return;
    buildAll();
    i.run(true);
  });
  stages.forEach((s) => setStage(s.dataset.s as Stage, 'done'));
  progress(1);
  rail.classList.remove('failing');
  if (!wasRunning) {
    clear();
    line(`${PS}terraform apply -auto-approve`);
  }
  outputs();
  timer.textContent = 'skipped';
  setStatus('');
  lockPrompt(false);
  openRail(false);
  launchName.getAnimations().forEach((a) => a.cancel());
  setScreen('deployed');
  main.inert = false;
  scrollTo(0, 0);
  // Papers need an island to fly from, but the text does not wait long for it.
  void Promise.race([loading, sleep(1500)]).then(deliver);
}

async function destroy() {
  const id = ++run;
  state = 'running';
  lockPrompt(true);
  resetStages();
  startTimer();
  setStatus('');
  line('');
  line(
    `<span class="w">Plan:</span> 0 to add, 0 to change, <span class="r">${RESOURCES.length} to destroy</span>.`,
  );
  line('');
  try {
    scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' });
    // Last created, first destroyed; except the engineer, who gets the last word.
    const order = [...RESOURCES.slice(0, -1).reverse(), RESOURCES.at(-1)!];
    for (const r of order) {
      line(`<span class="w">${r.res}</span>: Destroying... <span class="d">[id=${r.id}]</span>`);
      if (r.res === 'aws_engineer.jonathan') {
        line('<span class="r">Error:</span> Instance cannot be destroyed');
        line('<span class="d">  on main.tf line 42: lifecycle { prevent_destroy = true }</span>');
        line('<span class="d">  Some engineers are protected resources.</span>');
        await wait(900, id);
        continue;
      }
      r.parts.forEach((p) => island?.set(p, 0, REDUCED ? 0 : r.ms));
      await wait(r.res === 'terraform_island.career' ? 1500 : 200, id);
      line(`<span class="w">${r.res}</span>: <span class="r">Destruction complete</span>`);
    }
  } catch (e) {
    if (!(e instanceof Aborted)) throw e;
    return;
  }
  line('');
  line(
    `<span class="w">Destroy complete!</span> Resources: ${RESOURCES.length - 1} destroyed, <span class="g">1 protected</span>.`,
  );
  line(
    '<span class="d">Run</span> <span class="p">terraform apply</span> <span class="d">to bring it all back.</span>',
  );
  stopTimer();
  setStatus('The island is gone. The engineer is fine.');
  state = 'idle';
  lockPrompt(false);
}

// ---------- wiring ----------
initPrompt({
  resources: RESOURCES.length,
  state: () => state,
  apply: () => void apply(false),
  destroy: () => void destroy(),
});

const applyBtn = $<HTMLButtonElement>('#applyBtn');
applyBtn.addEventListener('click', () => void apply(true));
$('#skipBtn').addEventListener('click', () => skip());
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (root.classList.contains('st-running')) skip();
  else if (root.classList.contains('rail-open')) closeRail();
});

if (root.classList.contains('st-idle')) {
  applyBtn.focus({ preventScroll: true });
} else {
  // Deep link or no launch screen: the page is already deployed, the terminal just shows the outputs.
  skip();
}
