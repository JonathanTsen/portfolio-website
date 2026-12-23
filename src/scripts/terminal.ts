// The terminal in the rail: output helpers and the interactive commands.
import { EXPERIENCE, PROFILE, PUBLICATIONS, RESUME, SKILLS } from '../data/resume';
import { $, REDUCED, esc, parse, setHTML } from './dom';

const term = $('#term');
const scroll = () => {
  term.scrollTop = term.scrollHeight;
};

export function line(html = '', cls = '') {
  const d = document.createElement('div');
  d.className = `ln in ${cls}`;
  setHTML(d, html);
  term.appendChild(d);
  scroll();
  return d;
}

export async function type(html: string, cps = 45) {
  const text = parse(html).textContent ?? '';
  const d = line('');
  if (!REDUCED) {
    for (let i = 1; i <= text.length; i++) {
      d.textContent = text.slice(0, i);
      scroll();
      await new Promise((r) => setTimeout(r, 1000 / cps));
    }
  }
  setHTML(d, html);
  scroll();
  return d;
}

export const clear = () => term.replaceChildren();

export const PS =
  '<span class="p">jonathan@prod</span><span class="d">:</span><span class="c">~/infra</span><span class="d">$</span> ';

const promptForm = $<HTMLFormElement>('#promptForm');
export const lockPrompt = (on: boolean) => promptForm.classList.toggle('off', on);

// ---------- commands ----------
const jsonLine = (l: string) =>
  esc(l)
    .replace(/^(\s*)(&quot;[^&]+&quot;)(:)/, '$1<span class="c">$2</span>$3')
    .replace(/: (&quot;.*&quot;)(,?)$/, ': <span class="a">$1</span>$2');

const COMMANDS: Record<string, () => string[]> = {
  help: () => [
    '<span class="w">available commands</span>',
    '  <span class="p">whoami</span>              who is this guy',
    '  <span class="p">ls</span>                  list files',
    '  <span class="p">cat resume.json</span>     print the resume',
    '  <span class="p">cat skills.tf</span>       the stack, as code',
    '  <span class="p">experience</span>          where I\'ve shipped things',
    '  <span class="p">terraform apply</span>     deploy me',
    '  <span class="p">terraform destroy</span>   take the island apart',
    '  <span class="p">sudo hire jonathan</span>  you know you want to',
    '  <span class="p">clear</span>               clear the screen',
    '<span class="d">  (a few commands are hidden)</span>',
  ],
  whoami: () => [
    `<span class="w">${PROFILE.name}</span>, ${PROFILE.title} @ Labrynth.`,
    'I build AI agents, RAG/GraphRAG and the serverless infra they run on.',
    '<span class="d">MSc Data Science @ ITA · ex-Zyte, CEIA, Advent · Brazil, UTC-3</span>',
  ],
  ls: () => [
    '<span class="c">experience/</span>  <span class="c">publications/</span>  resume.pdf  resume.json  skills.tf  <span class="d">.coffee</span>',
  ],
  experience: () => [
    ...EXPERIENCE.filter((r) => r.tag !== 'education').map(
      (r) =>
        `  <span class="p">▸</span> <span class="w">${esc(r.company)}</span> <span class="d">·</span> ${esc(r.role)} <span class="d">· ${esc(r.when)}</span>`,
    ),
    '<a href="#labrynth">→ take the bus from the top of the island</a>',
  ],
  'ls publications': () =>
    PUBLICATIONS.map(
      (p) => `  <span class="p">▸</span> <span class="w">${esc(p.venue)}</span> · ${esc(p.title)}`,
    ),
  'cat resume.json': () => JSON.stringify(RESUME, null, 2).split('\n').map(jsonLine),
  'cat skills.tf': () => [
    '<span class="v">module</span> <span class="c">"skills"</span> {',
    ...Object.entries(SKILLS).map(
      ([k, v]) => `  ${k.padEnd(7)} = [${v.map((s) => `<span class="a">"${esc(s)}"</span>`).join(', ')}]`,
    ),
    '}',
  ],
  'cat .coffee': () => ['<span class="r">Error:</span> coffee is <span class="v">(known after apply)</span>'],
  fish: () => [
    '<span class="c">  ><((°>    ><((°></span>',
    'one fish, two fish. counted <span class="w">2</span> fish <span class="d">(they live in the</span> <a href="#uchicago">lake</a><span class="d">)</span>',
  ],
  'sudo hire jonathan': () => [
    '<span class="d">[sudo] password for recruiter:</span> ••••••••',
    `<span class="g">Access granted.</span> → <a href="mailto:${PROFILE.email}?subject=Let%27s%20talk">send Jonathan an email</a>`,
  ],
  'rm -rf /': () => [
    '<span class="r">nice try.</span> <span class="d">this incident has been reported to the on-call engineer (me).</span>',
  ],
};
COMMANDS['ls experience'] = COMMANDS.experience!;
COMMANDS['ls -a'] = COMMANDS.ls!;
COMMANDS.coffee = COMMANDS['cat .coffee']!;

type State = 'idle' | 'running' | 'deployed';

/** Hooks the prompt up to the deploy: `terraform apply/plan/destroy` depend on its state. */
export function initPrompt(deploy: {
  resources: number;
  state: () => State;
  apply: () => void;
  destroy: () => void;
}) {
  const cmdInput = $<HTMLInputElement>('#cmd');
  const history: string[] = [];
  let hIdx = 0;

  promptForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const raw = cmdInput.value.trim();
    cmdInput.value = '';
    const state = deploy.state();
    if (!raw || state === 'running') return;
    history.push(raw);
    hIdx = history.length;
    const cmd = raw.toLowerCase().replace(/\s+/g, ' ');

    if ((cmd === 'terraform apply' || cmd === 'deploy') && state === 'idle') {
      deploy.apply();
      return;
    }

    const last = term.lastElementChild;
    if (last?.querySelector('.cursor')) last.remove();
    line(`${PS}${esc(raw)}`);

    if (cmd === 'clear') {
      clear();
      return;
    }
    if (cmd === 'terraform apply' || cmd === 'deploy' || cmd === 'terraform plan') {
      line(
        state === 'deployed'
          ? '<span class="g">No changes.</span> Your infrastructure matches the configuration.'
          : `<span class="plus">Plan: ${deploy.resources} to add</span>, 0 to change, 0 to destroy. Run <span class="p">terraform apply</span>.`,
      );
      return;
    }
    if (cmd === 'terraform destroy') {
      if (state !== 'deployed') {
        line(
          '<span class="d">Nothing to destroy. Try</span> <span class="p">terraform apply</span> <span class="d">first.</span>',
        );
        return;
      }
      deploy.destroy();
      return;
    }
    const fn = COMMANDS[cmd];
    if (fn) fn().forEach((l) => line(l));
    else
      line(
        `<span class="r">zsh: command not found:</span> ${esc(raw.split(' ')[0])} <span class="d">· try</span> <span class="p">help</span>`,
      );
  });

  cmdInput.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' && hIdx > 0) {
      e.preventDefault();
      cmdInput.value = history[--hIdx] ?? '';
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      hIdx = Math.min(history.length, hIdx + 1);
      cmdInput.value = history[hIdx] ?? '';
    }
  });
}
