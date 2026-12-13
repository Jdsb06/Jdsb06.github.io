# Jashandeep Singh Bedi’s portfolio

The site uses static HTML, CSS and browser JavaScript. A small TypeScript build turns the editable content into pages that GitHub Pages can serve directly from the repository root.

## Edit the content

| What to change | Where to edit |
| --- | --- |
| Name, bio, photo, social links, email, experience and awards | `content/site.json` |
| Project descriptions, technologies, evidence and links | `content/projects.json` |
| Post titles, dates and summaries | `content/notes.json` |
| Full blog posts | `content/notes/<slug>.md` |
| Public résumé | Replace `resume.pdf` with a public copy |
| Layout, visual styles and interactions | `scripts/build.ts`, `assets/site.css`, `assets/site.js` |

Projects are shown in file order. Set `featured` to `true` to include a project on the homepage. The optional `visual` values `query`, `ledger`, and `network` select illustrations made for those three projects. For other projects, skip that field. Project `links` are optional.

For a new post, add an entry to `content/notes.json` and create the Markdown file with the same slug. Write headings in the body starting at `##` because the page supplies the title. Use lowercase letters, digits, and hyphens for slugs. Keep existing slugs to preserve URLs. A renamed project can list its old slug in `aliases`. When removing a project or post, also delete its generated route directory.

## Preview and publish

Use Node.js 24 or newer and Python 3 for the local preview.

```sh
npm ci
npm run build
npm run check
npm run preview
```

Open [localhost:8000](http://localhost:8000). Run the build again and reload after changing content. Commit the editable files and generated pages together. The build writes publishable pages to the repository root, so a branch-based GitHub Pages deployment needs no separate build step. The Pages source is `main` at the repository root. Push to `main` to publish.
