// The invite page of Comunidade 757 (/757).

export const COMUNIDADE = {
  /**
   * The number at the end of the X post's link (x.com/TsenJonathan/status/<this>). Only that post opens the
   * group. While it is empty, any post by the handle below does, so the page can go live before the post,
   * and the home page does not link to it yet.
   */
  postId: '',
  handle: 'TsenJonathan',
  whatsapp: 'https://chat.whatsapp.com/Epu7Ob8bIPB4tV1IRZcpGJ',
  skill: 'https://github.com/JonathanTsen/summer-job-finder',
} as const;

/** What people can choose in the form. The Worker accepts nothing else. */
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

export type LinkCheck = 'ok' | 'empty' | 'not-a-post' | 'other-post';

/** Is this the link of the post? Accepts every shape X hands out: ?s=20, twitter.com, mobile., /i/status/. */
export function checkPostLink(text: string, postId: string = COMUNIDADE.postId): LinkCheck {
  const value = text.trim();
  if (!value) return 'empty';
  const match = value.match(
    /(?:^|\s|\/\/)(?:www\.|mobile\.)?(?:x|twitter)\.com\/(\w+)(?:\/web)?\/status(?:es)?\/(\d+)/i,
  );
  if (!match) return 'not-a-post';
  const [, handle, id] = match;
  if (postId) return id === postId ? 'ok' : 'other-post';
  return handle!.toLowerCase() === COMUNIDADE.handle.toLowerCase() ? 'ok' : 'other-post';
}
