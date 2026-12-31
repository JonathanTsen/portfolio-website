# portfolio-website

My portfolio as a plasticine island: **[portfolio-website.jonathantsen.workers.dev](https://portfolio-website.jonathantsen.workers.dev)**

![A plasticine island with a road running down it past every place I worked at](src/assets/island.webp)

The first screen is my name and a `terraform apply` button. Press it and the island rises out of the sea, with
every place I worked or studied at built on it. Scroll, and a school bus drives down the road from today's job to
the first one.

Everything on the island is modelled in code with [three.js](https://threejs.org): no model files, no texture
downloads. The page around it is a static [Astro](https://astro.build) site with hand-written CSS.

## Run it

Needs Node 22.23.4+ and pnpm.

```bash
pnpm install
pnpm dev        # http://localhost:4321
pnpm check      # type check
pnpm lint       # formatting (prettier)
pnpm build      # static output in dist/
pnpm serve      # build, then serve on the Cloudflare runtime with the real headers and 404
```

## Where things are

```
src/
  data/resume.ts     profile, experience, skills, publications; also the shape of /resume.json
  data/stops.ts      what each stop of the bus says, and which place the camera shows
  island/            places.ts    where everything stands
                     terrain.ts   heights and the road
                     clay.ts      land, sea and light
                     kit.ts       basic parts and the plasticine material
                     models.ts    the buildings (foliage.ts: trees, signs.ts: company signs)
                     island.ts    scene, camera, building and destroying
  scripts/           deploy.ts    the launch: timeline, skip, destroy
                     route.ts     scroll position to camera position
                     fly.ts       the scraps of paper thrown from the island
                     terminal.ts  the terminal and its commands
  components/        the page, section by section
  pages/             index, 404, resume.json, og.jpg (link preview), robots.txt
worker/index.ts      saved the sign-ups of /757 in a D1 database (migrations/); the page stopped asking for them on 2026-12-31
tools/inscritos.mjs  the sign-ups as a spreadsheet
public/_headers      security headers and caching on Cloudflare
```

## Good to know

- **The terminal works.** Open it from the header and type `help`. `terraform destroy` takes the island apart. A few
  commands are hidden, and `?flaky` in the URL makes a test fail on the way up.
- **Without WebGL or JavaScript** the page shows a still picture of the island and all of the text. With reduced
  motion the camera cuts instead of travelling. `src/assets/island.webp` is a screenshot, so retake it when the
  island changes.
- **The CSP is `script-src 'self'`**, which is why Astro's script inlining is off and `boot.js` is its own file.

## Deploy

Pushing to `main` runs lint, type check and build, then `wrangler deploy` (`.github/workflows/ci.yml`). The deploy
step needs the repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`; without them it is skipped.
`pnpm run deploy` does the same from a machine logged in to Wrangler, and `pnpm wrangler rollback` goes back one
version.

To host your own copy, change `name` in `wrangler.toml`, `site` in `astro.config.mjs` and everything in `src/data/`.

## License

The code is [MIT](LICENSE). My photo, resume, texts and research poster are not part of that license, and the
company and university logos belong to their owners. Please replace them if you reuse the site.
