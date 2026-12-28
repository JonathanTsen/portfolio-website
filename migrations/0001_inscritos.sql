-- People who left their contact on /757. One line per e-mail; signing up again updates it.
CREATE TABLE inscritos (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  nome TEXT NOT NULL,
  busca TEXT NOT NULL,
  area TEXT NOT NULL,
  consentimento TEXT NOT NULL,
  criado_em TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  atualizado_em TEXT
);
