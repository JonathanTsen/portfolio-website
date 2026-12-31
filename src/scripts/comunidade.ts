import { checkLink, COMUNIDADE, type LinkCheck } from '../data/comunidade';

// Set to 'in' once this browser got in, so it goes straight to the skill next time. The link is never kept.
const KEY = '757';
const ERRORS: Record<LinkCheck, string> = {
  ok: '',
  empty: 'Cola aqui o link do post ou do vídeo.',
  'not-a-link': 'Isso não parece o link de um post do X nem de um vídeo do YouTube.',
  other: 'Esse link é de outra pessoa ou de outro vídeo. É o que te trouxe até aqui.',
};

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const link = $<HTMLInputElement>('link');

function show(focus: boolean) {
  $('gate').hidden = true;
  $('inside').hidden = false;
  $<HTMLAnchorElement>('whatsapp').href = COMUNIDADE.whatsapp;
  if (focus) {
    scrollTo(0, 0);
    $('welcome').focus({ preventScroll: true });
  }
}

function mark(message: string) {
  $('link-error').textContent = message;
  if (message) link.setAttribute('aria-invalid', 'true');
  else link.removeAttribute('aria-invalid');
}

link.addEventListener('input', () => mark(''));

$('open').addEventListener('submit', (event) => {
  event.preventDefault();
  const message = ERRORS[checkLink(link.value)];
  mark(message);
  if (message) {
    link.focus();
    return;
  }
  try {
    localStorage.setItem(KEY, 'in');
  } catch {
    // Private mode: the skill still opens, the page just asks again next time.
  }
  show(true);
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
  // No storage: ask for the link.
}
