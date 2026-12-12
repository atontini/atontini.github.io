# Repository instructions

`AGENTS.md` is the shared source of repository rules. Agent-specific instruction
files import it or direct their agent to read it. Update shared policy here
instead of copying it into each agent's entry point.

## Technical blog writing

Apply these rules when creating or editing technical articles in this repository.

- Write in English, using Andrea Tontini's first-person voice for verified contributions. Keep the prose technical, precise, and readable.
- Explain the original problem, the implemented behavior, and why the design addresses the problem. Include the relevant constraints, preserved invariants, and costs of the decision. Place rationale beside the implementation it explains.
- Ground personal motivations in the author's statements, PR descriptions, commit messages, design documents, or comments. Code can support a technical explanation of a tradeoff, but cannot establish an undocumented personal intention. Label uncertain interpretations as inferences or describe them neutrally as implementation tradeoffs.
- Discuss alternatives when supported by evidence or when a concrete comparison explains the chosen design. Do not invent rejected proposals, historical discussions, or reasons the author never gave.
- Verify authorship, merge status, and the final merged implementation. State the article's cutoff date when covering evolving work. Exclude unmerged features from claims about delivered behavior, and explain superseded designs when necessary.
- Link substantive claims to primary sources, preferably merged PRs and commit-pinned source or documentation. Distinguish the contribution from the surrounding project's existing capabilities and collaborators' work.
- Explain algorithms, ownership, lifetimes, concurrency, configuration precedence, invalidation, and failure behavior where they affect the decision. Define complexity variables and distinguish costs of one phase from the whole operation.
- Report benchmark workload, environment, metric, baseline, and uncertainty relevant to a claim. Keep allocation activity, live memory, RSS, throughput, and latency distinct. Do not turn an optimization's intended benefit into a measured outcome or generalize beyond the evidence.
- State material limitations and incomplete behavior, especially when command names or PR titles suggest broader functionality than the merged code implements.
- Do not cite release version numbers directly in titles, descriptions, or prose. Refer to a release by its date or by what it delivered, and link to its release notes. Keep a version number only when the technical explanation depends on it, such as a dependency requirement, a version-ordering example, or compatibility between release lines.
- Use accurate, minimal examples. Identify configuration fragments that must be merged into existing files. Check commands and options against the implementation being described.
- Organize long contribution histories into coherent articles by technical theme. Avoid repeating a PR inventory where an explanation of interacting decisions is clearer.

## Site conventions and validation

- Maintain the local Klisé adaptation in the shared Liquid templates and `public/css/site.css`. Keep the Pages-supported Jekyll stack and `gh-pages` branch deployment. See `README.md` for the pinned theme revision, MIT notice, and dependency update procedure.
- Keep the homepage focused on dated articles. Maintain the author profile on its dedicated page. Preserve the archive, feed, sitemap, and canonical URLs.
- Prefer post titles under 50 characters. Keep generated HTML titles within 70 characters. Use fenced code with a language. Give tables descriptive captions and scoped headers. Apply `tabindex="0"` to the scroll container itself and keep focus visible in both themes. Avoid inline CSS and Markdown alignment markers.
- Build with `JEKYLL_ENV=production bundle exec jekyll build --safe --trace`, then run `npm run check:html`, `npm run check:links`, and `npm test`. Keep overflow fixtures independent of published articles.

- Follow `README.md` for the Jekyll post format and local validation commands. Use `_posts/YYYY-MM-DD-short-title.md`, real publication dates, descriptive front matter, and body headings beginning at `##`.
- Give each post a descriptive URL slug that names its technical topic. Do not put version numbers, release tags, or dates in slugs. When the filename would produce such a slug, set `slug` in the front matter instead.
- Preserve existing published URLs, filenames, dates, and categories unless the user requests a change with an appropriate redirect plan. Preserve unrelated content.
- Check front matter, fenced examples, links, and whitespace. Run the production Jekyll build and relevant site checks when the dependencies are available. If a check cannot run, report that limitation without claiming rendered output was validated.
- Keep changes local unless committing, pushing, or publishing is authorized by the user.

## Source exploration

- Prefer available TokenSave MCP tools for indexed code exploration: check `tokensave_status` before relying on the graph, start with `tokensave_context`, and use `tokensave_search` for known symbols or literal text.
- Use `tokensave_read` for source inspection and the harness's file-read mechanism for files about to be edited. Discover additional TokenSave tools through `tokensave_more` when needed.
- If an index is missing or stale, disclose that limitation and use read-only source inspection. Do not initialize or update another repository's index unless authorized. Use ordinary filesystem tools for article content and other non-code tasks.

## Blog post accessibility requirements

- Do not use standard Markdown tables.
- Use semantic HTML tables instead.
- Every table must include tabindex="0".
- Every table must include a descriptive caption.
- Column headers must use scope="col".
- Row headers must use scope="row".
- Never use inline CSS.
- Preserve existing accessibility validation rules.

## Mandatory validation before opening a PR

Run:

    bundle exec jekyll build --safe
    npm run check:html
    npm run check:links
    npm test

Do not submit a PR until all checks pass.
