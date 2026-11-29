# Andrea Tontini’s website

Andrea Tontini’s technical blog and personal site at <https://atontini.github.io/>. Built with Jekyll 3.10 and the GitHub Pages gem, Liquid, plain CSS, and a small theme preference script. No runtime framework, web fonts, or third-party scripts.

## Development

Install Ruby **3.3**, its development headers, a C compiler, and Bundler. A Ruby version manager is recommended. Native gems may require platform development libraries (for example, OpenSSL and zlib headers).

```sh
gem install bundler -v 4.0.10
bundle install
bundle exec jekyll serve
```

Open <http://localhost:4000>. The theme follows the operating system by default. The header selector saves an explicit light or dark choice locally. Selecting System clears the saved override. Without JavaScript, system themes and all content/navigation remain available.

## Structure

- `index.html` lists articles newest first. The Pages-supported `jekyll-paginate` plugin creates `/page/2/` and subsequent pages when there are more than ten articles.
- `archive.html` groups articles by year. `tags.html` indexes post tags. `blog.html` retains the published `/blog/` route.
- `about.html` and `projects.html` hold the profile and selected projects. Edit navigation, social links, and project entries in `_data/`.
- `_config.yml`, `_layouts/`, and `_includes/` define site metadata and shared Liquid templates.
- `public/css/site.css` contains the Klisé palette, reading column, reusable post rows, and responsive styles. `public/js/script.js` handles explicit theme preferences.
- `assets/` contains the favicon, social preview, and local copy of the [author’s GitHub avatar](https://github.com/atontini). `imgs/` keeps existing public SVG URLs.
- `scripts/` contains post-build checks. Jekyll excludes it from publication.

The site uses a local adaptation of [Klisé at revision 35f18a3](https://github.com/piharpi/jekyll-klise/tree/35f18a3bdf1250273968c617cb01dae2ba3cff8c). Its centered author block, narrow reading column, dated list rows, year archive, and tag index are adapted to the Pages-supported Jekyll 3.10 stack. Upstream targets Jekyll 4.4 and includes optional tooling. The local adaptation uses system fonts, a wrapping navigation bar, and an accessible native theme selector. See [LICENSE-KLISE.md](LICENSE-KLISE.md) for the MIT notice.

## Build and validate

```sh
JEKYLL_ENV=production bundle exec jekyll build --safe --trace
# Node 24 LTS and Python 3 are required.
# With nvm installed, use the same Node major as CI:
nvm install
nvm use
npm ci --legacy-peer-deps
npx --no-install playwright install --with-deps chromium
npm run check:html
npm run check:links
npm test
```

The Python check validates local links, fragment targets, metadata, feed/sitemap XML, preserved public URLs, and development-file exclusions. On Windows, use `npx --no-install playwright install chromium` for the browser installation. Browser checks start and stop their own local server. They cover four viewport widths, light/dark accessibility with axe, theme persistence, keyboard use, reduced motion, long code/tables, disabled JavaScript, and blocked storage. Automated checks supplement manual review; they do not establish complete WCAG conformance or real-world Core Web Vitals.

CI uses Node 24 LTS from `.nvmrc` and an explicit `ubuntu-24.04` runner.
Playwright 1.56.1 supports that Ubuntu release; the moving `ubuntu-latest`
label can select Ubuntu 26.04, where this pinned Playwright version cannot
install Chromium. Review Playwright's platform support before changing the
runner OS. Browser installation uses the locally installed, lockfile-pinned
Playwright CLI after `npm ci`.

## Content

### Coding agent instructions

`AGENTS.md` holds the shared writing and repository rules. Edit shared policy
there; the following entry points import it or direct the agent to read it.

| Agent | Instruction file |
| --- | --- |
| Codex and agents supporting AGENTS.md | `AGENTS.md` |
| Claude Code | `CLAUDE.md` |
| Gemini CLI | `GEMINI.md` |
| GitHub Copilot | `.github/copilot-instructions.md` |
| Cursor | `.cursor/rules/repository.mdc` |
| Windsurf Cascade | `.windsurf/rules/repository.md` |
| Cline | `.clinerules/repository.md` |

Claude Code and Gemini CLI use documented `@` imports. The remaining adapters
explicitly ask the agent to read the shared file; their Markdown links are
references, not automatic imports. Cursor uses `alwaysApply: true` and Windsurf
uses `trigger: always_on`. These files are excluded from the Jekyll site.

File conventions follow the official documentation for
[Claude Code](https://code.claude.com/docs/en/memory),
[Gemini CLI](https://google-gemini.github.io/gemini-cli/docs/cli/gemini-md.html),
[GitHub Copilot](https://code.visualstudio.com/docs/agent-customization/custom-instructions),
[Cursor](https://prod.cursor.com/docs/rules),
[Windsurf Cascade](https://docs.windsurf.com/windsurf/cascade/memories), and
[Cline](https://github.com/cline/cline/blob/main/docs/customization/cline-rules.mdx).

### Publishing articles

Add featured projects in `_data/projects.yml` with `name`, `category`, `description`, `technologies` (a list), and `url`. Verify each public repository before describing it. Identify forks and attribute contributions accurately.

Create `_posts/YYYY-MM-DD-short-title.md`:

```yaml
---
title: A descriptive article title
description: A short, accurate summary for search and sharing.
date: 2026-10-18 12:00:00 +0200
categories: [embedded, linux]
tags: [firmware]
---
```

Start body headings at `##`. Prefer article titles under 50 characters and keep rendered HTML titles at 70 characters or fewer. Set a real publication date and a short description. Future-dated posts are excluded. Use descriptive alt text and explicit dimensions for content images. The optional `image` field overrides the default social preview.

Use fenced code blocks with a language for Rouge highlighting. The article layout makes standard rendered code blocks keyboard-focusable. For tables, use HTML with `tabindex="0"` on the table, a descriptive `caption`, and `scope` on header cells. Avoid Markdown table alignment and inline CSS.

For long articles, add a collapsible contents list using the Kramdown template demonstrated in the TokenSave post. Start the generated list with `- Contents` and apply `{:toc}` on the next line inside `<details markdown="1">` after its summary.

Posts use root-level URLs such as `/short-title/`. Jekyll takes the slug from the filename by default. Set `slug` in the front matter to override it. Keep slugs unique and add a redirect when changing a published slug. `/blog/`, `/atom.xml`, `/sitemap.xml`, `/404.html`, and existing asset URLs remain available.

## Deployment

Validate locally before publishing through `gh-pages`. GitHub Pages builds the branch using its supported Jekyll plugins; `.github/workflows/check.yml` independently checks the build, HTML, links, accessibility, and browser behavior with read-only permissions. It does not replace the existing Pages deployment or change its settings. `CNAME` is preserved. Check the repository’s Pages deployment status after pushing.

The `github-pages` dependency pins the supported Jekyll/plugin family. Run `bundle update` deliberately, review compatibility and the lockfile, then repeat the checks. `Gemfile.lock` pins the Ruby dependencies. `jekyll-paginate` is already in the Pages bundle. `package-lock.json` pins the validation tools. Use `npm ci --legacy-peer-deps` to install them.

The original site used Poole/Lanyon by Mark Otto; its MIT notice is retained in `LICENSE.md`.

Dependency audit (18 October 2026): `bundler-audit` reports [CVE-2026-85396 in rubyzip](https://github.com/advisories/GHSA-47m2-wp7j-p9vc). The supported Pages dependency set brings in `jekyll-remote-theme`, which requires rubyzip below 3.0; the advisory requires 3.4 or later. That constraint prevents a compatible lockfile-only fix. This site uses local layouts and does not configure a remote theme or accept uploaded archives. Recheck when GitHub Pages updates its dependency set.
