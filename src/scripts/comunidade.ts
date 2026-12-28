import { checkPostLink, COMUNIDADE, isEmail, isFullName, type LinkCheck } from '../data/comunidade';

// Set to 'in' once this browser got in, so it goes straight to the group next time. Never what the person wrote.
const KEY = '757';
const LINK_ERRORS: Record<LinkCheck, string> = {
  ok: '',
  empty: 'Cola aqui o link do post.',
  'not-a-post': 'Isso não parece o link de um post do X. Ele é assim: x.com/TsenJonathan/status/...',
  'other-post': 'Esse link é de outro post. É o post do vídeo, o que te trouxe até aqui.',
};

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

function show(focus: boolean) {
  $('gate').hidden = true;
  $('inside').hidden = false;
  $<HTMLAnchorElement>('whatsapp').href = COMUNIDADE.whatsapp;
  if (focus) {
    scrollTo(0, 0);
    $('welcome').focus({ preventScroll: true });
  }
}

const link = $<HTMLInputElement>('link');

function markLink(message: string) {
  $('link-error').textContent = message;
  if (message) link.setAttribute('aria-invalid', 'true');
  else link.removeAttribute('aria-invalid');
}

/** Shows what is wrong with the link, if anything. */
function linkIsRight() {
  const message = LINK_ERRORS[checkPostLink(link.value)];
  markLink(message);
  return !message;
}

const ERRORS = {
  name: 'Escreve o seu nome e sobrenome.',
  email: 'Confere o e-mail: ele é assim, voce@email.com.',
  goals: 'Marca pelo menos um.',
  area: 'Escolhe a sua área. Se não achar, marca "Outra".',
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
  try {
    localStorage.setItem(KEY, 'in');
  } catch {
    // Private mode: the group still opens, the page just asks again next time.
  }
  show(true);
}

signup.addEventListener('input', (event) => {
  const { id, name } = event.target as HTMLInputElement;
  const field = name || id;
  if (field === 'link') markLink('');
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
    consent: $<HTMLInputElement>('consent').checked,
    site: $<HTMLInputElement>('site').value,
  };
  const wrong: Record<Field, boolean> = {
    name: !isFullName(answers.name),
    email: !isEmail(answers.email),
    goals: !answers.goals.length,
    area: !answers.area,
  };
  const fields = Object.keys(wrong) as Field[];
  fields.forEach((field) => mark(field, wrong[field]));
  const first = fields.find((field) => wrong[field]);
  const firstWrong = linkIsRight() ? first && control(first) : link;
  if (firstWrong) {
    firstWrong.focus();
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
    failure.textContent = 'Não consegui salvar agora. Tenta de novo daqui a pouco.';
  } finally {
    send.disabled = false;
    send.textContent = 'Salvar e entrar';
  }
});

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
  if (localStorage.getItem(KEY) === 'in') show(false);
} catch {
  // No storage: show the form.
}
