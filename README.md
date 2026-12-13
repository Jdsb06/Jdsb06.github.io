# Jashan, indexed.

A static personal site for Jashandeep Singh Bedi. The project atlas links work across fields, with a grouped index, an interactive topic map, and a year-by-year timeline. The main archive, project write-ups, and recorded results are available with JavaScript disabled.

## Preview

Use Node.js 24 or later and Python 3.

```sh
npm ci
npm run build
npm run check
npm run preview
```

Open [localhost:8000](http://localhost:8000). Run the build again after editing content.

## Edit the site

| Content | Source |
| --- | --- |
| Bio, current interests, experience, recognition, contact | `content/site.json` |
| Projects and case studies | `content/projects.json` |
| Topic names and descriptions | `content/topics.json` |
| Coursework and project cross-links | `content/education.json` |
| Writing metadata | `content/notes.json` |
| Writing bodies | `content/notes/<slug>.md` |
| Public résumé | `resume.pdf` |
| Page templates, illustrations, and demo markup | `scripts/build.ts`, `scripts/illustrations.ts`, `scripts/demos.ts` |
| Styles, search, and demo behavior | `assets/site.css`, `assets/site.js`, `assets/demos.js` |
| Social sharing image | `assets/social.png` |

Add one project record with a stable lowercase, hyphenated `slug`, a year, a one-line summary, and the relevant `topics`. The first topic determines the project's group in the default index. The other topics add filter and map connections. Describe the role and scope in `kind`, use `details` for headed case-study sections, and link public sources in `links`. Optionally add `related` project slugs, a `question`, `evidence` rows, or a `diagram` and `diagramCaption`. A numbered `feature` and a supported `symbol` put the project on the homepage.

Use `aliases` to preserve URLs when renaming project slugs. If a route is retired entirely, replace it with a redirect or remove its generated directory. The About, Contact, and Writing URLs and the original homepage anchors remain valid.

Each writing entry has a Markdown file and a metadata record linked to a project. Start body headings at level two. `explainer: true` marks a fact-based project note and labels its date as the underlying project date. Historical posts keep their original URLs and text.

The atlas accepts `q`, `topic`, `year`, and `sort=title` (index view). Topic groups also support direct links such as [`/projects/#topic-hpc`](https://jdsb06.github.io/projects/#topic-hpc). On the site, `/` focuses the atlas search or opens site search, and Ctrl/Cmd+K opens site search from any page.

Keep private materials outside this repository. Use public, reviewed links and publish only the project evidence needed to support the description. Label measured results with workloads and units. Model demonstrations should stay visibly identified as conceptual.

## Verify

`npm run check` compares generated files byte-for-byte against fresh output, checks internal destinations and fragments, verifies that the index and timeline each include every project once, and checks the allocator and cache model logic.

The optional browser suite uses Chrome, Playwright Core, and axe-core. Install the QA tools outside the repository so they do not become site dependencies.

```sh
npm install --prefix /tmp/portfolio-qa playwright-core axe-core
PORTFOLIO_QA_MODULES=/tmp/portfolio-qa npm run check:browser
```

Set `PORTFOLIO_CHROME` if Chrome is not at `/usr/bin/google-chrome`. By default screenshots go to `/tmp/jashan-indexed/final`. Override the base directory with `PORTFOLIO_SCREENSHOTS`. Run `npm run check:browser -- --capture-only` to capture the same views without the assertions.

## Deploy to GitHub Pages

Build and check first, then commit the editable sources and generated files together. GitHub Pages serves this repository from the root of `main`, with `.nojekyll` and nested `index.html` files. In Settings → Pages, the source should be **Deploy from a branch**, **main**, **/ (root)**. Push only when ready to publish. Check the home page, a deep project link, a legacy redirect, the résumé, and a missing URL after the Pages deployment finishes.
