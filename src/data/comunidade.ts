// The invite page of Comunidade 757 (/757).

export const COMUNIDADE = {
  /** Turn on after the post on X is out: the home page then links to /757. */
  onHome: false,
  /** Any post by this account opens the page, and so does the link of one of these YouTube videos. */
  handle: 'TsenJonathan',
  videos: ['WqqEdVZ8pcQ', '0qAhQnCt8xI', '_GFrzo6uMcE'],
  whatsapp: 'https://chat.whatsapp.com/Epu7Ob8bIPB4tV1IRZcpGJ',
  skill: 'https://github.com/JonathanTsen/summer-job-finder',
} as const;

/** From the sign-up form the page had until 2026-12-31. The Worker still knows them; the page no longer asks. */
export const GOALS = ['Estágio', 'Bolsa', 'Mestrado', 'Doutorado', 'Trabalho'] as const;
export const AREAS = [
  'Saúde',
  'Biológicas',
  'Exatas',
  'Engenharia',
  'Computação',
  'Humanas',
  'Negócios',
  'Outra',
] as const;

/** Kept with each sign-up: which version of the consent text the person agreed to. Change it with the text. */
export const CONSENT_VERSION = '2026-12-28';
/** Kept instead when the person did not tick the box: do not write to them. */
export const NO_CONSENT = 'não';

export const isEmail = (value: string) =>
  value.length <= 254 && /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@.,;<>"]{2,}$/.test(value);
/** At least a first name and a surname. */
export const isFullName = (value: string) =>
  value.length <= 120 && !/[<>\d@\p{Cc}]/u.test(value) && /\p{L}\S*\s+\S*\p{L}/u.test(value);

export type LinkCheck = 'ok' | 'empty' | 'not-a-link' | 'other';

/** Is this the link that brought the person here? Accepts every shape X and YouTube hand out. */
export function checkLink(text: string): LinkCheck {
  const value = text.trim();
  if (!value) return 'empty';
  const post = value.match(
    /(?:^|\s|\/\/)(?:www\.|mobile\.)?(?:x|twitter)\.com\/(\w+)(?:\/web)?\/status(?:es)?\/(\d+)/i,
  );
  // The X app also hands out x.com/i/status/<number>, without the name of the account.
  if (post) return [COMUNIDADE.handle.toLowerCase(), 'i'].includes(post[1]!.toLowerCase()) ? 'ok' : 'other';
  const video = value.match(
    /(?:^|\s|\/\/)(?:(?:www\.|m\.)?youtube\.com\/(?:watch\?(?:\S*&)?v=|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/i,
  );
  if (video) return (COMUNIDADE.videos as readonly string[]).includes(video[1]!) ? 'ok' : 'other';
  return 'not-a-link';
}
