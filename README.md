<h1><img src="icons/icon.svg" width="44" align="top" alt=""> Control Tower Workspace</h1>

**English** · [Tiếng Việt](README.vi.md)

A shipment coordination workspace for Trustana's logistics CX team.

> 🧪 **Test build.** Every shipment, rate, document and name is sample data. No sign-in, no SharePoint, not used for real shipments yet.

- [👤 Part 1 — For users](#-part-1--for-users)
- [🛠️ Part 2 — For developers](#️-part-2--for-developers)

---

## 👤 Part 1 — For users

### 🌐 Open the app

👉 **<https://toan-chu.github.io/control-tower-workspace/>**

Works in Chrome or Edge, on a laptop or a phone. A laptop opens the Dashboard; a phone opens the lite phone layout (dashboard, shipments, follow-up, contacts, new request).

### 🧭 Pages

| | Page | What it is for | Laptop | Phone |
|---|---|---|---|---|
| 📊 | Dashboard | Today at a glance: shipments, due soon, map | `#/dashboard` | `#/m` |
| 📦 | Shipments | All shipments, filters | `#/shipments` | `#/m/shipments` |
| 🔎 | Shipment detail | Milestones, documents, lessons for one shipment | `#/shipment` | `#/m/shipment` |
| ➕ | New request | Create a request, quote, WIN check | `#/new-request` | `#/m/new-request` |
| 📌 | Follow-up | Board of open jobs, drag and drop, Undo | `#/follow-up` | `#/m/follow-up` |
| 📇 | Contacts | Carriers, agents, files | `#/contacts` | `#/m/contacts` |
| 📚 | Cases | Lessons learned from past shipments | `#/cases` | — |
| ⚙️ | Admin | Milestone templates, users | `#/admin` | — |
| 🧮 | Price sheet | OBC price calculation | `#/price-sheet` | — |
| 💬 | Feedback | Send comments about the app | `#/feedback` | — |

### ✨ Tips

- 🌏 **VI / EN** in the header switches language; the choice stays when you change pages.
- 🌙 The light/dark switch in the header (next to VI/EN on a phone) changes every page.
- ↩️ **Ctrl+Z** undoes the last change on a page, **Ctrl+Y** redoes it.
- ❓ Turn on **?** and hover over any block to read what it does.
- ↩️ On Follow-up, a card moved by mistake can be dragged back or undone.

### 💬 Send feedback

1. Write your comments on the **Feedback** page (they are saved in your browser).
2. Click **Export feedback** in the band at the bottom of the page.
3. Send the downloaded file to Ryan.

**Reset sample data** clears everything you changed on that device.

---

## 🛠️ Part 2 — For developers

### 🧩 How it works

```
Claude Design (artifact)  ──copy as-is──►  ui/*.dc.html  ──►  runtime/  ──►  HTML in the browser
   design, review, comments                  design files       reader         (drawn at run time)
                                           ╰───────────── all inside this repo ─────────────╯
```

The UI is designed and approved in Claude Design. Each page is saved as a `.dc.html` file and copied unchanged into `ui/`. A small reader in `runtime/` (~200 lines, plus Preact) reads those files in the browser and draws the page. Nobody re-types the design into code, so the app always matches what was approved.

A `.dc.html` file is HTML with a few extra tags. A browser cannot show it on its own (you would see `{{...}}`); the reader fills it in:

```html
<x-dc>
  <sc-for list="{{rows}}" as="r">          <!-- repeat -->
    <tr><td>{{r.job}}</td></tr>            <!-- fill in a value -->
  </sc-for>
  <sc-if value="{{open}}">…</sc-if>        <!-- show or hide -->
  <dc-import name="Header"></dc-import>    <!-- reuse another file -->
</x-dc>
<script data-dc-script>
  class Component extends DCLogic { renderVals(){ return {rows:…, open:…}; } }
</script>
```

**Why not hand-written HTML?** We tried (ticket CW-09): rewriting 27 designed screens by hand lost hundreds of small details (spacing, motion, states) and drifted far from the design. Running the design files directly removes that step.

### 📁 Folders

| Folder | Contents |
|---|---|
| `ui/` | One `.dc.html` per page, copied from the artifact; names match the artifact. Change them in Claude Design, not here. |
| `runtime/` | `main.js` reader, `routes.js` address → page table, `store.js` test-build storage in the browser, base CSS and fonts. |
| `vendor/` | Preact 10.27.2 (MIT) and htm 3.1.1 (Apache-2.0), stored locally (~13 KB). |
| `logic/` | Business rules separated from the UI, with tests, and VI/EN text. |
| `data/` | Sample data. No customer data. |
| `assets/` | Fonts and map data. |
| `tests/` | Tests. `tests/ref/` = reference captures from the artifact; `tests/output/` = generated screenshots (not committed). |
| `tools/` | `design-build/`: sources Claude uses to edit the Claude Design artifact; `checks/`: reference capture and audits. Not used by the web app. |
| `handoff/` | Tickets and working rules between Claude and Codex; `handoff/MAP.md` is the code map. |

### ▶️ Run and test

```text
python -m http.server 8080              # then open http://localhost:8080/
node --test tests/runtime.test.mjs      # reader, addresses, all 24 page files
node --test tests/logic.test.mjs        # business rules
node tests/e2e/interactions.mjs         # 20 click-through checks
node tests/e2e/capture.mjs              # capture app + references
python tests/compare.py                 # screenshot diff, must be ≤ 1.5 % per page
```

Changing the UI: comment on the artifact → fix in Claude Design → copy files into `ui/` → all tests and the screenshot diff pass → push. To add a page, add one line to `runtime/routes.js`. Old addresses (`#/GopY`) still work and are rewritten.

### 📈 Speed and capacity

- First page about 1 s on a 150 ms-latency network; other pages load in the background, so switching takes under 0.1 s.
- The site is static files on GitHub Pages; each visitor's browser does the work, so 10–15 internal users is far below the limits ([GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits): 1 GB site, 100 GB/month soft bandwidth; one full visit is about 1 MB).

### 🔒 Long-term risks

- **Claude Design changes its file format.** Nothing breaks: the files and the reader in this repo are fixed versions and do not call Claude Design at run time. Only newly copied files might use new syntax; the tests fail at copy time and the reader is updated (usually a small change).
- **Logic inside design files.** Being moved to `logic/` and `data/` with tests.
- **Size.** Shared CSS and sample data are repeated per page; to be split out before SharePoint.
- **Public repo.** The code is public by design: no secrets, no customer data, no tokens are ever committed. Real data will sit behind Microsoft sign-in.

### 🤝 Continuing the work

Anyone who knows HTML and JavaScript can maintain this: `ui/` files are readable HTML, the reader is short (about 200 lines), and Preact is a common library. Without Claude Design access, a developer can edit `ui/` directly; the only cost is that the artifact is no longer the source of truth for that page. Rules: never touch `AOG_` lists; never commit customer data, tokens, `.local/` or Excel files. The old Graph version is kept at tag `cw08-graph-baseline`.
