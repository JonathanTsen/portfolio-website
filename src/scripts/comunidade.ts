import { checkPostLink, COMUNIDADE, isEmail, isFullName, type LinkCheck } from '../data/comunidade';

// What this browser already did: 'link' (pasted the post's link) or 'in' (signed up, or chose not to).
// Never what the person wrote.
const KEY = '757';
const MESSAGES: Record<Exclude<LinkCheck, 'ok'>, string> = {
  empty: 'Cola o link do post aqui em cima.',
  'not-a-post': 'Isso não parece o link de um post do X. Ele é assim: x.com/TsenJonathan/status/...',
  'other-post': 'Esse link é de outro post. É o post do vídeo, o que te trouxe até aqui.',
};

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const input = $<HTMLInputElement>('link');
const message = $('message');

function remember(step: 'link' | 'in') {
  try {
    localStorage.setItem(KEY, step);
  } catch {
    // Private mode: the page still opens, it just asks again next time.
  }
}

function show(step: 'about' | 'inside', focus: boolean) {
  for (const id of ['gate', 'about', 'inside']) $(id).hidden = id !== step;
  if (step === 'inside') $<HTMLAnchorElement>('whatsapp').href = COMUNIDADE.whatsapp;
  if (focus) {
    scrollTo(0, 0);
    $(step === 'about' ? 'hello' : 'welcome').focus({ preventScroll: true });
  }
}

function check() {
  const result = checkPostLink(input.value);
  if (result === 'ok') {
    remember('link');
    show('about', true);
    return;
  }
  message.textContent = MESSAGES[result];
  input.setAttribute('aria-invalid', 'true');
  input.focus();
}

$('form').addEventListener('submit', (event) => {
  event.preventDefault();
  check();
});
input.addEventListener('input', () => {
  message.textContent = '';
  input.removeAttribute('aria-invalid');
});

const ERRORS = {
  name: 'Escreve o seu nome e sobrenome.',
  email: 'Confere o e-mail: ele é assim, voce@email.com.',
  goals: 'Marca pelo menos um.',
  area: 'Escolhe a sua área. Se não achar, marca "Outra".',
  consent: 'Marca aqui pra eu poder te escrever. Se não quiser, toca em "Agora não".',
};
type Field = keyof typeof ERRORS;
const signup = $<HTMLFormElement>('signup');
const send = $<HTMLButtonElement>('send');
const failure = $('signup-error');
const control = (field: Field) =>
  signup.querySelector<HTMLInputElement>(
    field === 'goals' || field === 'area' ? `[name=${field}]` : `#${field}`,
  )!;

function mark(field: Field, wrong: boolean) {
  $(`${field}-error`).textContent = wrong ? ERRORS[field] : '';
  if (wrong) control(field).setAttribute('aria-invalid', 'true');
  else control(field).removeAttribute('aria-invalid');
}

function enter() {
  remember('in');
  show('inside', true);
}

signup.addEventListener('input', (event) => {
  const { id, name } = event.target as HTMLInputElement;
  const field = name || id;
  if (field in ERRORS) mark(field as Field, false);
  failure.textContent = '';
});

signup.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (send.disabled) return;
  const data = new FormData(signup);
  const answers = {
    name: control('name').value.trim(),
    email: control('email').value.trim(),
    goals: data.getAll('goals'),
    area: data.get('area'),
    consent: control('consent').checked,
    site: $<HTMLInputElement>('site').value,
  };
  const wrong: Record<Field, boolean> = {
    name: !isFullName(answers.name),
    email: !isEmail(answers.email),
    goals: !answers.goals.length,
    area: !answers.area,
    consent: !answers.consent,
  };
  const fields = Object.keys(wrong) as Field[];
  fields.forEach((field) => mark(field, wrong[field]));
  const first = fields.find((field) => wrong[field]);
  if (first) {
    control(first).focus();
    return;
  }

  send.disabled = true;
  send.textContent = 'Salvando...';
  try {
    const response = await fetch('/api/757', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(answers),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(String(response.status));
    enter();
  } catch {
    failure.textContent =
      'Não consegui salvar agora. Tenta de novo, ou toca em "Agora não" pra entrar no grupo.';
  } finally {
    send.disabled = false;
    send.textContent = 'Salvar e entrar';
  }
});
$('skip').addEventListener('click', enter);

$('copy').addEventListener('click', async () => {
  const button = $('copy');
  try {
    await navigator.clipboard.writeText($('prompt').textContent!.trim());
    button.textContent = 'Copiado';
  } catch {
    getSelection()?.selectAllChildren($('prompt'));
    button.textContent = 'Selecionado, agora copia';
  }
  setTimeout(() => (button.textContent = 'Copiar'), 2500);
});

try {
  const step = localStorage.getItem(KEY);
  if (step) show(step === 'in' ? 'inside' : 'about', false);
} catch {
  // No storage: show the first step.
}
