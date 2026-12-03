# Control Tower Workspace

**English** · [Tiếng Việt](README.vi.md)

A shipment coordination web app for Trustana's logistics CX team. This is currently a **UI test build**: every shipment, rate, document and display name is public sample data. There is no sign-in, no SharePoint connection, and it is not used for real shipments yet.

## Open the app

- Online: <https://toan-chu.github.io/control-tower-workspace/>
- Locally: from the repo root run `python -m http.server 8080`, then open `http://localhost:8080/`. There is no build step.
- Guide for the test team (Vietnamese): [docs/HUONG-DAN-TEST.md](docs/HUONG-DAN-TEST.md).

## Page addresses

Opening the app without an address shows the Dashboard on a laptop and the phone layout on a phone. Old addresses such as `#/GopY` still open and are rewritten to the new ones.

| Page | Laptop | Phone |
|---|---|---|
| Dashboard | `#/dashboard` | `#/m` |
| Shipments | `#/shipments` | `#/m/shipments` |
| Shipment detail | `#/shipment` | `#/m/shipment` |
| New request | `#/new-request` | `#/m/new-request` |
| Follow-up | `#/follow-up` | `#/m/follow-up` |
| Contacts | `#/contacts` | `#/m/contacts` |
| Cases | `#/cases` | `#/m/cases` |
| Admin | `#/admin` | `#/m/admin` |
| Price sheet | `#/price-sheet` | `#/m/price-sheet` |
| Feedback | `#/feedback` | — |

The **Test build – sample data** band at the bottom has **Reset sample data** (clears changes saved on that device) and **Export feedback** (downloads a JSON file with the feedback, to send back to Ryan). Business actions only illustrate the workflow; the WIN box and the "SharePoint" labels do not create real shipments or folders.

## How it works

The UI is designed and approved in Claude Design (an artifact). The web app runs **those design files themselves**; nobody redraws them in code, so the app always matches the approved design.

```
Claude Design (artifact)  ──copied as-is──►  ui/*.dc.html  ──►  runtime/ reads and draws  ──►  browser
   review and comments                         design files       (small reader + Preact)
```

How a UI change is made:
1. Ryan comments on the artifact.
2. Claude fixes the artifact; Ryan reviews and approves.
3. Claude copies the files into `ui/`, runs the tests and compares screenshots with the artifact (threshold ≤ 1.5 %), and only then publishes to the web.

Why this approach: in ticket CW-09 the UI was rewritten by hand from the mockup and ended up far from the approved design. Running the design files directly removes the rewrite step, so there is nothing left to drift.

Speed (measured in Chrome on a network with 150 ms latency): the first page appears after about 1 second; the app then loads the other pages in the background while idle, so switching pages takes under 0.1 second. Each page file is 50–80 KB, and GitHub Pages compresses it to about a third when sending.

Limits, and how we keep it maintainable:
- **The file format belongs to Claude Design.** If Claude Design later changes how it writes files, the files already in `ui/` keep working, because the reader and the files live in this repo and do not depend on Claude Design at run time. Only newly copied files might need a reader update, and the tests and screenshot comparison fail immediately when that happens.
- **Some logic lives inside the design files.** Business rules are being moved into `logic/` and `data/` (with tests) so the design files hold only the UI.
- **Size.** Each page file repeats the shared CSS and carries sample data. Before connecting SharePoint we will share the common CSS, move the data out, and add size and load-time checks to the test suite.

## Folders

| Folder | Contents |
|---|---|
| `ui/` | One `.dc.html` file per page, copied as-is from the artifact (file names match the artifact). Do not edit here. |
| `runtime/` | The reader: `main.js` reads and draws pages, `routes.js` maps addresses to pages, `store.js` keeps test-build changes in the browser, plus base CSS and fonts. |
| `vendor/` | Preact 10.27.2 (MIT) and htm 3.1.1 (Apache-2.0), stored locally, about 13 KB. Nothing is loaded from external sites. |
| `logic/` | Business rules written separately from the UI (lessons, milestone templates, follow-up, contacts, price sheet, feedback) and VI/EN text. |
| `data/` | Initial sample data. No customer data. |
| `assets/` | Montserrat and Quicksand fonts and map data. |
| `tests/` | Test suite; `tests/ref/` holds reference captures from the artifact. Generated screenshots go to `tests/output/` (not committed). |
| `docs/` | User guides. |
| `handoff/` | Work tickets and the working rules between Claude and Codex. |

Rules: do not touch `AOG_` lists; never commit customer data, tokens, `.local/` or Excel files. The old Graph version is kept at tag `cw08-graph-baseline`. Microsoft sign-in and SharePoint come after the team approves the UI.

## Tests

With the server running on port 8080:

```text
node --test tests/runtime.test.mjs      # reader, addresses, all 27 page files
node --test tests/logic.test.mjs        # business rules
node tests/e2e/interactions.mjs         # 17 groups of click-through checks
node tests/e2e/capture.mjs              # capture the app and the references
python tests/compare.py                 # compare screenshots, threshold ≤ 1.5 %
```

How screenshots are compared and the threshold: see [tests/ref/README.md](tests/ref/README.md).
