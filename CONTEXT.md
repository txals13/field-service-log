# Field Service Log — Project Context for Claude Code

## What this is
A single-file PWA (Progressive Web App) for field technicians to log incidents during
technical service visits. Built as a standalone HTML file, deployed via GitHub Pages.

**Live URL:** https://txals13.github.io/field-service-log/
**Repository:** https://github.com/txals13/field-service-log
**Main file:** index.html (single file, everything inline — except, since
2026-11-15, the manifest and the icon: `manifest.webmanifest`, `icon-192.png`,
`icon-512.png`, `icon-maskable-512.png`, beside it; see "Installing both on
the computer")

---

## Google Cloud credentials (in the app, except the Gemini one)
- CLIENT_ID: `514772123815-ncjsebgvc01t8arftqp8bo43jr4fgneb.apps.googleusercontent.com`
- PICKER_KEY: in `index.html` — not repeated here. It has to ship in the page,
  but a second copy in the notes is one more thing for a scanner to find and
  one more place to forget when it is rotated.
- PICKER_APP: `514772123815`
- Project ID: `field-service-log-500615`
- OAuth scope: `https://www.googleapis.com/auth/drive.file` (minimum required)
- Auth method: Google Identity Services implicit token flow (no redirect URI needed)
- **The OAuth client only accepts `https://txals13.github.io` as a JavaScript
  origin.** Signing in from `http://localhost:8420` (the local preview, root or
  `nou/`) stops at "Access blocked: Authorization Error — Error 400:
  origin_mismatch" (checked 2026-11-15: the same request with the github.io
  origin reaches the sign-in page). To use Drive locally, add
  `http://localhost:8420` under Clients → the web client → Authorised
  JavaScript origins; otherwise Drive is tried from the published URL.
- Status: **In production** since 2026-10-10 (Google Auth Platform → Audience).
  Branding carries the home page, `privacy.html`, `terms.html` and the
  authorised domain `txals13.github.io`. No verification needed: no logo, one
  domain, and `drive.file` is a non-sensitive scope — adding a logo or a
  sensitive scope would trigger it. Out of Testing, sign-ins no longer expire
  after 7 days, and any Google account can sign in (each one only ever sees
  its own Drive). Unverified apps keep a 100-user lifetime cap. No cost.
- **Two API credentials, and they are not interchangeable:**
  - `PICKER_KEY` — the classic `AIza…` Cloud key, for the Drive Picker.
  - The Gemini key — an **AI Studio auth key** (`AQ.…`), which does both the
    report translations and the ✓ Corregeix button. The Gemini API stopped
    accepting classic keys in September 2026, and an auth key is scoped to
    Gemini alone, so one key cannot do both jobs. Created at
    aistudio.google.com/apikey against project field-service-log-500615, with
    billing set up there (AI Studio → Projects → Billing Tier) so calls run on
    the **paid tier** — `usageMetadata.serviceTier: "standard"` in a reply
    confirms it.
  - Cloud Translation is no longer used at all.
- **PICKER_KEY is public on purpose, and restricted so that doesn't matter.**
  A browser key ships in the page to every visitor; hiding it from GitHub would
  change nothing. What makes a copy of it worthless is the restrictions, set on
  2026-09-27: **Websites** (`https://txals13.github.io/*` and
  `http://localhost:8420/*`) and **one API**, Google Picker. Cloud Translation
  was removed the same day — it was still allowed months after the app stopped
  using it, and it bills.
  - GitGuardian mails an alert on every push because it cannot see the
    restrictions. The answer is not to rotate: a new key would be in the next
    push's page too. The restrictions are the defence, not the secrecy.
  - **It was being probed.** When the restrictions were saved, the console
    listed detected usage for `geocoding-backend.googleapis.com` — an API this
    app has never called in any commit, ever. Somebody harvested the key off
    GitHub and tried it against a billable API. It was refused, because the key
    was already API-restricted. That is the whole argument for restricting a
    key you cannot hide.
- **The Gemini key is NOT in index.html, and must never be put there.** This
  repo is public. `PICKER_KEY` can live in the source because Cloud Console pins
  a browser key to a domain, so a copy of it is worth nothing anywhere else; an
  AI Studio key cannot be pinned that way, and whoever reads it spends on the
  billing account. It is typed once per browser in 🔑 **Clau de Gemini**
  (sidebar, under Manuals de recanvis) and kept in `localStorage` under
  `fsl_v6_gem` — deliberately outside `LS_DATA`, so it never reaches Drive, a
  ZIP or a backup. `gemKey()` reads it on every call; `gemAsk` throws
  `GEM_NOKEY` before fetching when it's empty, and the two callers turn that
  into the key dialog rather than an error: ✓ Corregeix opens it outright, and
  an export that needs translating asks first, so cancelling still gets you the
  report with the originals. The real fix for distribution is the Worker — see
  "Distribution" — which is where this key belongs once the app is shared.

---

## Languages
- **The interface speaks ca / es / en** (2026-11-05), picked with the 🌐
  selector in the sidebar and kept per device in `fsl_v6_uilang`. The report's
  language is the CLIENT's, chosen per visit; this one is the technician's,
  chosen once.
  - **The Catalan string IS the key**: `UI.es["Nova visita"]="Nueva visita"`.
    No invented identifiers. The source still reads as what the button says, a
    string with no translation falls back to Catalan by simply not being found,
    and **the markup needed no edits at all** — which is the only reason this
    was safe to do to an 800 KB single file in one pass.
  - `uiApply(root)` walks the text nodes and the title / placeholder /
    aria-label attributes of a part of the page and swaps what it finds in the
    table. A string that is not in the table is left alone, so it is safe to
    run over anything; it never writes to a session, only to the screen. It
    also sets `<html lang>`. In Catalan it returns at once and costs nothing.
  - It runs **at boot over the shell**, inside `renderAll` (the sidebar and the
    content pane are rebuilt from code, and put the same strings back), and in
    `openNewModal`, which rewrites its own title and button. Any new place that
    redraws labels needs the same call.
  - `t(s)` is the same lookup for strings built in code. **The dialogs are
    done too** (2026-11-05): every `alert` and `confirm` literal was found by
    scanning the argument expression — a small state machine, not a regex,
    because those calls run over several lines and concatenate variables — and
    wrapped **by file position, backwards**, each span checked against the text
    it was found with before anything was written. 130 literals, 117 distinct
    strings, translated into es and en.
    - **29 were deliberately left alone.** They are mid-sentence fragments
      glued to a variable (`"Vols enviar «"` + name + `"» a la paperera?"`).
      Translating a fragment on its own gives broken word order in any
      language whose clauses do not fall in the Catalan order, so these need
      their call sites rewritten around a single string with a placeholder.
      That is a code change, not a translation, and it is the next pass.
    - Note the keys are the **decoded** strings: the source says
      `"llic\u00e8ncia"`, what `t()` is handed is `llicència`.
  - **The generated HTML went in through the screen, not the source**
    (2026-11-05). Scanning the code for it gave 1.872 candidates that were
    mostly URLs, CSS and selectors — useless. So instead the app was driven in
    the browser with a visit and an entry in it, every main screen opened, and
    the text nodes collected: 185 strings, the ones a user actually sees.
    Switching the picker to **English** and collecting again named the
    untranslated ones exactly — Spanish is no good for this, since half the
    words are identical and show up as false alarms. 68 real ones, now
    translated; what is left after that is 12 strings that are the same word in
    English anyway, plus the language names.
    - **None of it needed a code change.** `uiApply` already runs inside
      `renderAll`, so a string only has to be in the table.
    - The exception is anything drawn **outside** `renderAll` — the pass has
      been and gone by then. Two were found this way: the sign-in line in
      `driveInfo`, wrapped in `uiT()`, and the whole **⋮ Més menu of the new
      layout** (`openM2More`), which is built when it opens and now ends with
      `uiApply(list)`. Any new code that writes text after a render needs one
      or the other.
    - **How the Més menu was missed in the first place:** the collection pass
      was run with the new layout switched OFF, so that whole screen never
      appeared. When checking a translation, turn on every optional thing
      first — the new layout, the expenses module — or a third of the app is
      invisible to the sweep.

### The second sweep — `nou/` only (2026-11-15, version `nou · 2026-11-15 · 3`)

The user, with the app in English, sent the drawing viewer still in Catalan
("Pàg.", "Toca un número de posició…", "Conjunt sencer:") and asked for every
text to be gone over. What turned up was not three strings but **about 455**:

- **Whole windows had never been translated** — manuals, the drawing viewer,
  the folder, the archive, the expenses, the licence, the Gemini key, the
  sync and upload statuses. The first sweep collected what the SCREEN showed,
  and those need Drive, so they never appeared in front of it.
- **The redesign had broken dozens that worked.** A key is the Catalan string,
  glyph and all (`"► Nova visita de servei"`), and the new design drew the
  same labels without their glyphs.
- **Text glued to a value** (`"Pàg. "+n`) is never a whole text node, so the
  pass over the page could not match it: ~225 places.

What changed, all in `nou/index.html`:

- **One lookup, `uiFind(lang,s)`**, used by `uiT`, `nvT` and `uiApply`: the
  string whole (the app's table, then `NV_T`), then by its **core** — what is
  left without the glyphs/spaces in front and the punctuation behind
  (`UI_CORE_RE`; "✓ Desat" and "Desat." both find "Desat"). A label can now
  gain or lose an icon and keep its translation. The index is built once per
  language (`uiCoreIdx`) and reset after each of the new design's word lists.
- **`uiApply` reads `NV_T` too.** It only read the app's table, so the new
  design's words in the static markup ("Idioma de l'app", the back button's
  title) stayed in Catalan.
- **`uiWatch` watches the whole page**, not only `.modal-back`: any text or
  title/placeholder/aria-label that appears anywhere is looked up. Nothing
  new has to remember to call `uiApply`. `uiDone` (a WeakMap) keeps the pass
  from looking twice at what it has just written.
- **`data-noui`** on an element fences it off (the machine-history preview,
  `#mhBody`, which is drawn in the REPORT's language on purpose).
- **~225 literals wrapped in `uiT()`**, by position, with
  `tools/i18n_check.py`: fragments glued to a value, the branches of a
  ternary inside a glued sentence, and what goes straight into `alert` /
  `confirm` / `prompt` / `new Error`. **This goes against "never fragments"
  above, knowingly**: rewriting 225 call sites around placeholders by hand
  was not going to be finished, and a fragment translated as a fragment reads
  right in the three languages for the shapes found (a label in front, a unit
  behind, "Pos. 12 is not in this drawing's parts list"). Where the order
  did matter it was rewritten: `pl(n,"prova de producció",…)`,
  `uiT("de {n} fitxers")`, and the language name now comes from
  `langIntoUI` ("into Catalan"), not from the Catalan column.
- **~430 translations added** to `UI.en` and ~415 to `UI.es` (at the top of
  each block). They are keyed by the CORE, so they serve every variant.

Left in Catalan on purpose: what is DATA (file names "Tiquet …jpg", the
default test name "Prova 1", the revision note "Primera emissió", the
placeholder text of a media-only entry), the Drive queries, the prompts sent
to Gemini, and **the blocks drawn with the report's own labels** — the
summary of the counters ("Des de la visita anterior…") and the results table
and stop types of a production test. Those follow the visit's REPORT
language, as before.

**`tools/i18n_check.py <index.html> scan out.json`** lists what the code
writes to the screen without a translation (it tokenises the script —
strings, comments, regexes — splits each literal into tags and text, and
looks every piece up, whole and by core). `apply tr.txt` wraps the glued
pieces and adds translations from a file of `català @@ english @@ español`
lines. Run `scan` after adding screens: 32 keys are left and are meant to be
(same word in the other language, data, queries).

**Verified in the preview, in English:** every screen and window that opens
without Drive, at desktop and phone width — home, visits, machines, settings
and each tool, a visit, the composer, an entry, the Més menu and each of its
windows, counters, timesheet, summary, production tests, expenses (list and
one expense), revisions — collecting every text node and keeping what is not
an English value: only data and the report-language blocks are left. Texts
of the windows that need Drive were put into the page by hand and came out
translated. Spanish and Catalan load and read right. No console errors.
**NOT verified:** the Drive windows themselves (manuals, viewer, folder,
archive) with real content; every `alert` actually firing; and **the root
app has none of this** — it still has the first sweep's gaps.

### The reports were checked against all this (2026-11-06)

The interface's language and the report's are two separate systems, and the
whole point is that they stay separate: a Catalan technician writes a report
for a German client. After translating the interface, the reports were gone
over to make sure nothing had leaked.

- **No `uiT` and no `pl` inside any report builder** — `buildReportHTML`,
  `buildDocxDocument`, `buildPdfBlob`, `buildTimesheetBlob`, `exportXLSX`,
  `buildHistoryHTML`. The five `uiT` calls that a first scan seemed to find
  inside `buildPdfBlob` are `alert`s to the technician ("the Arabic font could
  not be loaded"), which belong in the interface's language; a brace-matcher
  that over-ran had attributed the rest to the wrong function.
- **`revNo()` is interface-only.** All ten of its uses are the visit header,
  the ⋮ menu, the signature preview and the revisions modal. The reports
  print their own revision label from `RPT[lang]`.
- **The signature preview renders the report inside an `iframe`**, and a
  MutationObserver on the main document does not reach into another document,
  so `uiWatch` cannot touch report content. **If a preview is ever rendered
  straight into a modal instead of an iframe, the pass WILL translate it** —
  that is the one way this could break, and it is worth remembering.
- **Checked end to end** with the interface in English and the report in
  Catalan: the HTML comes out `lang="ca"`, titled "Informe de servei tècnic",
  with Hora / Gravetat / Etiqueta / Descripció / Adjunts as its columns, and
  the Word file reads "Informe de servei tècnic · Posada en marxa · Rev. 01 ·
  CLIENT · PERSONA DE CONTACTE · UBICACIÓ · EQUIP". Not one English word in
  either.

### The sweep, and the three things it turned up (2026-11-05)

Every screen behind the ⋮ menu was opened in turn, with the new layout and
the expenses module ON, and the text collected. It found three faults, each
of which had been hiding the next:

1. **The pass was in the wrong place.** `renderContent` is called from eleven
   places and `renderSidebar` from five; only one of each is `renderAll`,
   where the call sat. The other fifteen redrew their text in Catalan behind
   it. Both functions are now **wrapped** so the pass runs whoever calls them.
2. **Windows are filled after they are shown**, long after any render, so each
   would have needed its own call — a rule that would be forgotten by the
   third new modal. A `MutationObserver` (`uiWatch`) translates whatever
   changes inside a `.modal-back` instead. It coalesces with **`setTimeout`,
   not `requestAnimationFrame`**: a page in a background tab never gets a
   frame, and the window would sit untranslated until it came to the front —
   which cost an hour of looking in the wrong place. `uiApply` also stopped
   writing nodes whose text would not change, or the write would trip the
   observer that called it and the two would chase each other for ever.
3. **"Looks Catalan" is not a test.** Filtering collected text by accents and
   Catalan function words kept missing short labels — Dia, Pausa, Arribada,
   Sortida, Ara, Visites. The check that works is collecting every screen in
   Catalan, again in English, and keeping what came out **the same**.

After that: the timesheet columns, the counters, the production-test and
history screens, the sidebar's licence line and `Rev. 01`. What is left the
same in both is meant to be: product codes, `OEE`, `PDF`, file formats, and
the machine-history preview, which is drawn in the REPORT's language on
purpose, not the interface's.
  - **The strings with data inside them, done too** (2026-11-05). They cannot
    be keys, because the key would change with the number, so:
    - `pl(n,one,many)` now translates the word it picks. One change, **27 call
      sites**, plurals and all: "2 entrades" / "2 entradas" / "2 entries".
    - the rest became **one string with a placeholder**:
      `uiT("Vols enviar «{x}» a la paperera?").replace("{x}", name)`. Never
      fragments glued to a value — the word order is not the same in every
      language, and a sentence that is half Catalan and half English is worse
      than one in the wrong language.
    - the weekday of each day heading follows the interface
      (`toLocaleDateString(uiLang())`); the report keeps its own.
    - A checker looks for any `alert`/`confirm` where one literal is wrapped
      and another is not — exactly those half-and-half sentences. It is down to
      two, and both are false positives (a `"err"` compared against, and pl()
      arguments, which pl translates itself).
  - **`t()` is called `uiT()`** (2026-11-05). A one-letter name in a file this
    size was asking for it: `var t=langNative(lang)` shadowed the translator
    inside `ensureLabels`, and `t("…")` there was a TypeError waiting for the
    first person to export a report in a new language. Renaming removed the
    whole class of bug instead of that one instance.
  - **The language names come from the browser** (`langIntoUI`, 2026-11-05).
    `Intl.DisplayNames` knows every language's name in every language, so the
    29 × 2 columns of translation that `LANGS` would have needed were never
    written, and the 26 languages nobody has picked yet are right anyway.
    **Catalan keeps its hand-written column**: there the preposition changes
    with the word — "al català" but "a l'anglès" — and only a table gets that
    right. Spanish takes "al" for every language name and English takes
    "into", so for those the browser's list is enough. That freed the five
    dialogs about translating a report, and `EX_MISS` freed the two about a
    missing receipt.
  - **Not exercised end to end:** those five dialogs need a real export into a
    new language with no Gemini key, and the expense ones a real ticket. The
    edits are mechanical and the app runs clean, but they have not been seen
    on screen — worth a look on the device.
  - 299 translations each for es and en, hand-written. Eight strings are
    deliberately absent (brand names, `u/min`, `EUR`, `FSL1.…`): absent means
    Catalan, which for those is right.
  - The other 26 report languages are **not** offered for the interface yet.
    When they are, it should be the report-labels trick (`ensureLabels`):
    translate once with Gemini, check the shape, cache, let it be reviewed —
    but chunked, because 307 strings will not come back in one reply, and with
    a fallback that can never leave a button blank.
- **Reports go out in any of 29 languages** (`LANGS`), chosen in the ↓ Informe
  menu — chips for CA · ES · EN, a dropdown for the other 26 — and remembered
  per session as `session.reportLang` (default ca).
  - **Latin, Greek and Cyrillic only, and that is the PDF's limit, not the
    translator's.** The model would do Arabic or Japanese perfectly well. A
    report in Arabic or Hebrew needs the whole page mirrored — today Arabic
    survives only as a field inside an otherwise left-to-right page — and CJK
    needs a font measured in megabytes and a line-breaker that works without
    spaces. Both are their own job.
  - **The labels of the other 26 are translated once and kept** (`ensureLabels`,
    `labelsFetch`, IndexedDB key `reportLabels`). 80 report labels plus 26
    timesheet ones is not a table to type out, and a language nobody picks
    costs nothing until they do. `ca`/`es`/`en` stay hand-written and are never
    shadowed by a cached table.
    - The reply is checked against `RPT.en`'s **shape** — same keys, same
      nesting, same list lengths, every leaf a non-empty string — and thrown
      away whole if it doesn't match. English labels make a report in the wrong
      language, which you can see; a table with a key missing makes a report
      with holes, which you may not.
    - The file-name fragments (`pre.report`, `pre.parts`, `TSL.file`) are
      rebuilt by `fileSafe` rather than trusted: they land on a disk and in a
      Drive folder.
    - **↓ Informe › Revisa les etiquetes** (`openLabels`) lists all of them with
      the English beside each, editable, plus "torna-les a traduir". A wrong
      sentence is wrong once; a wrong column heading is wrong in every row of
      every page of something a client signs.
  - **The timesheet has a language of its own and gets the same two things**
    (`localizeTimesheet`, and `ensureLabels` in `exportTimesheet` and in the
    ZIP). The report can go to head office in English while the sheet is signed
    on site in Polish, so `T.lang` is picked separately — from the same 29-line
    table, not the three it used to offer — and both the labels and the words
    the technician typed into it are translated at export.
    - **Remarks and the per-day notes go through the translator; the
      destination does not.** A destination is a place name, for the same
      reason the client and the machine aren't translated.
    - Nothing is cached: a sheet is exported once or twice, and the frozen copy
      has to keep the words it was signed with rather than a translation of
      them.
    - The modal's preview is drawn with whatever labels the app already has,
      which for a new language means English, and it says so under the picker.
      Asking Gemini for a table because a dropdown moved would be a charge
      nobody asked for.
  - **The PDF swaps its font when it has to** (`needsUni`, `pdfUniFont`). Noto
    Sans — Latin Extended, Greek and Cyrillic in one 550 KB file — is fetched
    on demand and **registered under the name "helvetica"**, so all 28 existing
    `setFont` calls and every autoTable style block pick it up untouched. That
    reads like a trick and is one; the alternative was threading a font name
    through all of them and getting one wrong, which is a row of mojibake
    nobody notices until a client has it. Arabic still gets Amiri by name.
    Verified by rendering: Łódź, řešení, şanzıman, țeavă, árvíztűrő,
    Αντικατάσταση, Замена — head, body, parts table and captions.
  Changing it does NOT bump `updatedAt` — it's a preference, and bumping would
  make the delete dialog call the last project ZIP stale.
- Fixed report labels live in `RPT[lang]` (HTML, PDF, DOCX, XLSX, parts table,
  file-name prefixes `informe_/recanvis_`, `informe_/recambios_`,
  `report_/spare_parts_`). File names end in `_<lang>`.
- **The technician's own words are machine-translated**: entry descriptions and
  the session's general notes, **by Gemini** (`gTranslate` → `txBatch`), not by
  Cloud Translation. ~20× cheaper per character, and the rules the old path had
  to trick the translator into are one sentence of instructions here. The
  manual's data — part names, references — is never translated; neither are
  client/machine/location names, tags or file names.
  - **The guard is the point.** A model can paraphrase, drop or embellish, and
    this is a document a client signs. So: temperature 0, a JSON array in and
    out, batches of at most 25 texts (a batch that comes back wrong costs every
    text in it), and a check that **as many strings come back as went in**.
    Anything else throws, and `reportSession` falls back to asking whether to
    export with the texts as written. Verified: 3 sent, 2 returned → the report
    went out with the three originals intact.
  - What it cannot catch is a wrong translation of the right shape. That is the
    trade for the price and the instructions.
  - **A report in the language it was written in is never sent anywhere**
    (`writeLang`, the first line of `localizeSession`). It used to go out and
    come back identical — which worked, but paid for the round trip and, once
    the key moved to localStorage, stopped such an export dead on a browser
    with no key. ✓ Corregeix corrects in place without moving the language, so
    a corrected entry is still what the session declares.
    - **Which language that is, the session says**, in ↓ Informe under "Escrit
      en" (`session.writeLang`, default `ca`, set beside the report language and
      like it not bumping `updatedAt`). Nothing can tell a Catalan entry from a
      Spanish one without asking a model, and that call is the whole thing being
      saved. Get it wrong and the text simply goes out as typed.
    - The cache needs no invalidating when it changes: `txBatch` names only the
      TARGET language in the prompt, never the source.
    - **Only the free text is skipped.** Every fixed label — title, metadata,
      severities, column heads, the file-name prefix — comes from `RPT[lang]`
      and is in the report's language either way. Verified: written es, report
      es, 0 Gemini calls, and the HTML still says "Informe de servicio
      técnico", Problemas / Avisos / Resueltos / Fecha y hora / Gravedad /
      Descripción / Adjuntos, with the technician's own sentences untouched.
    - Verified with a key present, all four combinations: ca→ca 0 calls,
      ca→es 1, es→es 0, es→ca 1.
- **✓ Corregeix — spelling and grammar, on demand** (`gemCorrect`, `wireCorrect`).
  Gemini (`gemini-3.5-flash-lite`, temperature 0) on the AI Studio auth key the
  user typed into 🔑 Clau de Gemini — see the credentials section: NOT the
  Picker's key, and not in the source.
  - **Not the translator.** Asked to "translate" Catalan into Catalan, Cloud
    Translation rewrites and invents — that's the bug the report path guards
    against. Correcting needs a model that can be told what to leave alone: the
    quoted runs, the references, the meaning, the register.
  - **Never automatic, never on export.** A button beside each free-text field
    (entry, edit, resolution, general notes, timesheet remarks); one press
    corrects, the next puts the original back, and typing after a correction
    drops the undo. `corrPrev` is declared with the other state on purpose —
    `wireCorrect` is called from markup wiring far above the helper, and a `var`
    initialised beside the function is `undefined` when it runs (it threw, and
    took the whole boot with it).
  - **Not the endpoint the docs show.** Their curl example posts to
    `/v1beta/interactions` with an `x-goog-api-key` header; from a browser that
    dies on "Failed to fetch", because the endpoint doesn't answer the CORS
    preflight those custom headers trigger. `gemAsk` uses the classic
    `models/<model>:generateContent?key=…` with only `Content-Type`, which does.
    `gemText` joins the `parts[].text` of the first candidate (a part can carry
    a `thoughtSignature` and no text) and strips a quote pair the model may have
    wrapped the answer in — which would otherwise mark the whole entry as
    protected-from-translation.
  - **Paid tier on purpose.** Google's terms: on the free tier prompts are used
    to improve their products and a human may read them; on the paid tier they
    are not. Client names and faults don't belong in the free tier.
- **✨ Resum per dies — the general notes as a diary, on demand** (2026-10-16;
  `wireDaySummary`, `gemDaySummary`, `daySummaryInput`, `mergeDayLines`).
  A button beside the notes' ✓ Corregeix. The same Gemini key and `gemAsk`,
  asked for JSON (`{"days":[{date,line}]}`): one short sentence per day, built
  from that day's entries (time, severity, tag, text, resolution) plus the
  production tests started that day, in the entries' own language, nothing
  invented. Each line goes into the notes as `dd/mm/yyyy: …`, on top.
  - **Running it again later re-does those days only.** A notes line starting with
    one of the summarised dates is dropped before the new lines go in; any
    other text the technician wrote stays, below, in its order.
  - **A suggestion, not an automatic field.** The text lands in the textarea,
    editable; the next press undoes it (back to the notes as they were), and
    typing after it drops the undo — the same contract as ✓ Corregeix. No key
    → the key dialog. The notes then travel like any notes (translated with
    the report, printed under "Notes generals").
  - Phone (m2): the two buttons sit in `#notesBtns`, hidden in the composer
    sheet with the notes field, shown in the Notes generals sheet.
- **Text already in the report's language is kept exactly as written** — a rule
  in the instructions now, and it holds: a Catalan report of Catalan entries came
  back character for character identical. Under Cloud Translation this needed a
  trick (it answered even when source == target, and rewrote: "B migdia 11:15"
  became "B 23:15", "Sense data" became "Dades sensorials"), which is why the old
  path had to throw those answers away by reading `detectedSourceLanguage`.
- **Anything in double quotes is never translated.** "Insereix un recanvi des
  del dibuix" wraps what it writes in `"…"`, so a name and reference out of the
  manual reach the report exactly as the manual has them ("Separador" must not
  come back as "Separator"); typing quotes by hand protects anything else the
  same way. It is now simply a rule in the instructions, verified against the
  live API in all three languages: an English report kept
  `"Rodamiento de bolas - 3025.1478"` word for word. (Cloud Translation only
  honoured "leave this alone" in HTML mode, so the text used to travel wrapped
  in `<span translate="no">` with newlines as `<br>` — all of that is gone.)
- What decides whether a text is sent is what is left OUTSIDE the quotes
  (`needsTranslation`), so an entry that is only an inserted part is never sent.
- Only text with at least one real word (3+ letters) is sent to the translator
  (`worthTranslating`). A lone letter or a code gives it no context and it
  guesses: a test entry "M" came back as "METRO" in Spanish. Such texts stay
  as written, and a translation already cached for one is ignored.
- Translations are cached on the session: `entry.tr[lang]` and
  `session.notesTr[lang]` = `{h: hash of the source text, t: translation}`. A
  re-export costs nothing and works offline; editing a text makes its hash stop
  matching, so only that text is sent again. Also written without touching
  `updatedAt`. The ORIGINAL texts are what's shown in the app and what
  session.json (and the project ZIP) carry.
- Every export funnels through `reportSession(s)` → `localizeSession(s, lang)`,
  which returns a translated COPY for the builders; if the API fails the user is
  asked whether to export with the texts as written.
- The timesheet keeps its own language selector (it's frozen with the
  signatures); it only defaults to the session's report language.
- PDF severity column is sized to the longest severity label of the chosen
  language — a fixed 17mm split "PROBLEMA" into "PROBLE"/"MA" (and "WARNING"
  never fitted either). DOCX severity column widened to 1400 DXA for the same
  reason.

---

## Architecture
- **Single HTML file** — all CSS, JS, and assets inline. No build step, no npm.
- **`manual.html` — the user manual**, in Catalan, opened from the sidebar
  (📖 Manual d'ús, a new tab) and precached by `sw.js` so it reads offline.
  **Since 2026-12-08 it is three files**, one per language of the interface
  (`manual.html`, `manual-es.html`, `manual-en.html`), translated line for
  line: a change to one is made on the same line of the other two, and
  `python -X utf8 tools/manual_check.py` says whether they still agree (see
  "The manual in the app's three languages").
  Written 2026-10-04 to cover the app as it stood that day. **When a feature
  changes what the user sees or does, update the manual in the same change**
  — button names in it are quoted exactly as the app shows them.
- **Reports never go to Downloads** (2026-10-17, the user's rule: "everything
  goes to the project folder"). Every report export — PDF, Word, HTML, Excel,
  timesheet, validation PDF, Word+media ZIP — goes through `saveReport`: a
  resumable, size-checked upload (`reportToDrive` → `driveUploadZip`, which
  now takes a mime) over the same-name file in the visit's Outputs folder,
  then a note at the foot of the screen (`repNote`) with "Obre a Drive".
  Without Drive (offline, not signed in, upload failed) the blob waits in
  IndexedDB (`pendingReports`, one per visit+file name, newest wins) and
  `flushPendingReports` sends it from `syncTick` and on the `online` event;
  the sidebar line counts what is waiting. `uploadReportCopy` (download +
  background copy) is gone. Still downloaded on purpose: the JSON backup, the
  camera copy to the phone, and the archive ZIP when its archive folder fails.
  **Since 2026-11-11 a report that cannot reach Drive right now is downloaded
  as well** as queued (see that day's section): the rule is "everything goes
  to the project folder", not "nothing on the device" when there is no folder
  to reach.
- **Two Claude Docs kept current with the app** (created 2026-10-17, private to
  the user, pinned in their claude.ai sidebar):
  [Presentació del projecte](https://claude.ai/code/artifact/356924d4-6ca4-4b48-88cf-e982777f4a5a)
  — for the user's superiors — and
  [Llista de proves abans del viatge](https://claude.ai/code/artifact/cd8aa1d9-02f2-4ea2-8b95-007dbb151711).
  **The user wants both always up to date:** a change that alters a feature,
  the version, a button's place or name, the costs, or what is still untested
  goes into them in the same piece of work, through the Claude Docs connector
  (read first — the user ticks and edits them by hand). Keep what they wrote.
- **PWA** — installable on mobile and desktop, works offline via `sw.js`
  (network-first with a 3s timeout, cache fallback; Google auth/Drive requests
  are never intercepted). Until 2026-08-19 this line was **false**: the worker
  was registered from a `blob:` URL, which browsers reject outright, and the
  `.catch()` swallowed the error — there was no worker and no offline support.
- **Storage:** IndexedDB for sessions data + Google Drive for sync
  - Sessions (carrying base64 photos + voice notes) live in **IndexedDB**
    (`fsl` db → `kv` store → key `sessions`), whose quota is hundreds of MB–GB
    vs localStorage's ~5 MB, so the store no longer fills up in normal field
    use. The in-memory `sessions` array stays the sync source of truth for
    rendering; only load (startup) and save are async (`loadSessions()` /
    `saveLocal()` are Promise-based; callers fire-and-forget).
  - **Migration:** on first load with the new code, any existing
    `localStorage['fsl_v6_data']` is copied into IndexedDB and then removed,
    freeing the old ~5 MB. One-time and automatic.
  - **Fallback:** if IndexedDB is unavailable (some private modes), it falls
    back to localStorage via `saveLocalLS()`, keeping the Phase-1 quota
    warning bar (`#storeBar`) + **Download backup** button + `STORE_SOFT_LIMIT`
    heads-up. IndexedDB quota exhaustion also triggers the same warning.
- **localStorage keys (small metadata only now):**
  - `fsl_v6_tok`  — OAuth token + driveFileId + rootFolderId
  - `fsl_v6_thm`  — theme preference (dark/light)
  - `fsl_v6_root` — cached Drive root folder ID
  - `fsl_v6_data` — legacy sessions array; migrated to IndexedDB then removed

---

## Google Drive folder structure
```
Field Service Log/
  ├── field_service_log_data.json     ← main sync file
  └── Outputs/
       └── {Client}_{Machine}_{Tech}/
            ├── photos/
            └── videos/
```
- **There is one data file, and a second is never made blind** (2026-10-12;
  `listDataFiles`, `dataFileChecked`, `mergeSessionLists`). A second
  `field_service_log_data.json` holding `[]` appeared beside the real one and
  the phone showed nothing: sign-in loaded, then ALWAYS saved, and a load that
  had failed to find the file (an error looked like "none") let the save
  create a new one from a phone that held nothing; after that each device
  read whichever Drive listed first.
  - Every load lists ALL the data files. More than one → they are merged
    (newest `updatedAt` per visit), the merge is written into the BIGGEST
    (the one with the work and its version history, never the empty
    newcomer) and the others go to the Drive trash. A duplicate heals on the
    next load anywhere.
  - A listing that fails throws; it is never read as "there is none".
    `dataFileChecked` is set only by a listing that worked, and only then may
    `saveToDrive` create a file. A save before any successful load reads
    first; a 404 on PATCH clears the flag instead of recreating the file.
  - Sign-in saves only if the load worked (`if(await loadFromDrive())…`).
  - **Saves are read-modify-write.** The same day the phone, having read the
    file while it was empty, saved "[]" fifteen seconds after the computer had
    saved an imported visit — and the computer, with nothing changed on its
    side, never wrote it back. Now `saveToDrive` re-reads the file and merges
    (`mergeSessionLists`, newest `updatedAt` per visit) before writing, minus
    the visits this device deleted (`LS_GONE`), so it adds to what is there
    instead of replacing it. And `loadFromDrive` pushes back what only this
    device holds (or holds newer) once the reconcile has had its say, so
    anything deleted elsewhere is not resurrected. Still not a lock: two
    writes in the same second can race, but neither can blank the other.
  - A folder in Outputs with no session.json yet is looked at again after
    two minutes (`outputsProbed` keeps a time until one is found).
  - **Merges compare `modAt`, not just `updatedAt`** (2026-10-13; `seenObj`,
    `markSeen`, `stampChanged`, `sStamp`). `updatedAt` means "the content
    changed" — it drives `changedSinceRev` — so the language pickers,
    signatures, revisions, cached translations, the folder a visit is filed
    under and more deliberately leave it alone. Merging on it alone kept
    Drive's copy on a tie, and a report language picked here flipped back to
    English at the next sync. `modAt` is stamped on ANY change: visits are
    replaced, never edited in place, so `saveLocal` stamps every visit that
    is not the object last seen. What comes in from Drive (load, the save's
    re-read, the reconcile) and the boot load are marked seen, so a sync is
    not mistaken for a change of ours; pending local changes are stamped
    before each merge. The merges take the later of the two stamps; on a tie
    the save keeps this device's copy.
  - **A deleted-visit note gives way to the same visit with a NEW folder.**
    Notes now keep which folder was deleted (`{f, done}`; old plain strings
    are read as `{f: s, done: s===""}`). A copy with no folder or with that
    very folder is held back (`goneBlocks`, used by the save's merge); a copy
    whose folder is a different one, live in Outputs, is the visit brought
    back on purpose — re-imported on another device — and the note is
    dropped. Before, the note was forever: a visit deleted on the phone and
    imported again on the computer never showed on the phone.
  - **An imported visit forgets the folder it names** (`mergeImportedSessions`
    clears `folderId`/`folderName`). That folder is where it came from —
    another account, or the folder deleted here before re-importing, now in
    the trash. Kept, the reconcile dropped the visit a few seconds after the
    import while its 44 MB video was still uploading (2026-10-12: "it loads
    and then the whole session disappears"). The media restore then finds the
    folder by name in Outputs (`getSessionFolder`), and a visit with no folder
    is never touched by the reconcile. The restore also covers the outcome's
    attachments (`en.fix.images`), which it used to skip.
- **The sidebar says which Google account and what Drive holds**
  (`refreshDriveInfo`, `#driveInfo`): "Compte: x@… · A Drive: N visites · M
  carpetes a Outputs · hh:mm", from Drive's `about` and the last load. Right
  version + nothing on screen has two causes — another account, or the app
  hiding what it found — and this line tells them apart.
- **`APP_VERSION`, shown in the sidebar** ("Versió …"), so a phone running an
  old copy out of its cache can be told from one with the fix. **Bump it with
  every change that goes out.**
  - Verified against a stand-in Drive: the real file + an empty duplicate +
    a phone holding one visit → all five visits, written into the big file,
    the empty one binned; Drive not answering → nothing created; an empty
    Drive → the first file is created.
- **The session folders in Outputs decide which visits exist**
  (`reconcileOutputs`, run by every `loadFromDrive`, so on opening and every
  30 s). The data-file merge keeps both sides' sessions, which suits edits but
  brought deleted visits back: the computer still had one deleted on the
  phone, saved it up again, and it reappeared everywhere. Now:
  - folder in the Drive trash → the visit is dropped on this device too;
  - folder unreachable (`driveFileInfo` null: another account's folder after
    an import, or a trash already emptied) → the visit stays, its `folderId`
    is forgotten and the next save finds or makes this account's folder;
  - reachable but moved out of Outputs by hand → left alone;
  - a folder in Outputs no visit points to → its `session.json` is read
    (once per page load, `outputsProbed`) and the visit comes back — that is
    how a folder restored from the trash returns. session.json is only as
    fresh as the last ☁ Desa of that visit.
  - visits with no `folderId` are not touched.
  - **A listing that fails or is cut short decides nothing.**
  - `deleteSession` leaves a note (`localStorage['fsl_v6_gone']`, id →
    folder id) so a visit deleted offline can't come back from the data file;
    the next pass bins its folder and the note keeps only the id. Importing a
    visit on purpose clears its note (`mergeImportedSessions`).
  - Verified against a stand-in Drive: trashed → gone (and the open visit
    closed), unreachable → kept with the id forgotten, no-folder → kept,
    deleted-offline → folder binned and gone, unknown folder → visit read
    from its session.json, second pass → no requests repeated, failed listing
    → nothing changed.
- Root folder created automatically on first login
- Session subfolders created automatically on first media upload
- Backup JSON saved here when a session is deleted
- **A session's folder is found by the ID it wrote down** (`session.folderId` +
  `folderName`), never by its name alone. The name is built from client +
  machine + technician, so editing any of the three used to make
  `getSessionFolder` (find-or-create **by name**) conjure a NEW, empty folder:
  Desa then filled it with `photos/`, `videos/` and `session.json` while every
  photo already uploaded stayed behind in the old one. `renameSessionFolder`
  was supposed to keep them in step, but it only runs if you happen to be signed
  in at that moment and says nothing when it fails.
  - Renaming the session renames the folder — but only while the folder still
    carries the name this session gave it. Sessions with the same client,
    machine and technician **share** a folder, and one of them must not rename
    it out from under the others.
  - **Saving also puts stray media back.** Every attachment with a `driveId` is
    checked: gone from Drive and we still hold the bytes → re-uploaded; sitting
    in another folder → moved into this session's `photos/`, `videos/` or
    `audio/` (a move, not a re-upload: it's the only way to recover a video,
    whose original file is never kept). **Whatever media is left in the folder
    they came from comes across too** — the loose photos put there by hand are
    session media as much as the attachments, and bringing only the attachments
    is how "4 files here, 5 in Drive" happens. Documents left there are not
    touched: a stray PDF is more likely an old report than session media. The
    summary says how many were moved.
    Costs one metadata request per attachment on each manual save.
  - The old, now-empty folder is left on Drive: emptying it is the technician's
    call, not the app's.

---

## Machine history
- **📜 N visites — every visit to this machine, from the session header**
  (`machineKey`, `machineSessions`, `openEntries`, `openMachineHistory`). A
  service engineer goes back to the same machines, and what was left open last
  time is the first thing you want on arriving and the hardest thing to find
  once it is buried in a pile of PDFs.
- **A machine is CLIENT + MACHINE**, normalised to **lowercase, no accents,
  letters and digits only** (`keyNorm`) — so `VLP-320-R`, `VLP 320 R` and
  `vlp320r` are one machine, and `AIGÜES` is `AIGUES`. One sentence on purpose:
  an identity rule you cannot predict is worse than a strict one.
  - It deliberately does **not** forgive the legal form. `X, S.L.` and `X, S.A.`
    are different companies, and the list of suffixes to strip differs by
    country and is never finished. Typing the client consistently is the fix,
    and the heading now shows which spelling that is. Verified: those two stay
    apart.
  - `ł ø đ ð ß æ œ þ ı` are folded by hand. They carry their mark inside the
    glyph, so NFD leaves them whole and the letters-and-digits filter would drop
    them outright — a Polish name would lose letters rather than lose accents.
    Verified: `Zakład Łódź` groups with `Zaklad Lodz`.
  - The price: `A-1` and `A1` become one machine, as do `CASA NOVA` and
    `CASANOVA`. Both are remote, and both are undone by naming them apart by
    more than a hyphen.
  - A machine written only in punctuation normalises to nothing, and
    `machineSessions` bails: two such sessions are not the same machine just
    because neither has a usable name.
  - And deliberately **not** the serial number: a serial only exists once a
    manual has been linked, so keying on it would split a machine's own history
    down the middle on the day you link one. The serial is shown, never used to
    decide. Two identical machines at one client therefore share a history until
    they are named apart in the Màquina field — which is also the fix.
  - **The heading takes the newest visit's spelling**, not the open session's.
    They all group to the same machine whatever the capitals and spacing, so
    something has to pick one, and the way you typed it most recently is the one
    you have settled on. Stray spacing is tidied for the heading; capitals are
    left alone, because `CELLER` versus `Celler` is a choice, not a slip. Each
    session's own header still shows its own text — that is its data.
- Three blocks, in the order the question gets asked: **what is still open**
  (from the OTHER visits — this one is already on screen), **the visits**
  (newest first, counters, revision, click to open), and **every part ever
  fitted** with its total quantity and the last date it went in.
- Open means severity issue or warning with no outcome, or one that still says
  issue. `isResolved` only counts ok/info outcomes, so a single test covers both.
- **A problem dragged in from an earlier visit is closed from the NEW entry**
  (`entry.closes = {s,e}`, `closedRefs`, `fillCloses`). The old report has
  already been signed saying it was open, and giving the old entry an outcome
  now would be rewriting a document that was handed over — so the link lives on
  the entry that closes it, and the old one is never touched. Verified: after
  linking, the March entry is still `issue`, has no `fix`, and no `editedAt`.
  - The picker sits in the edit modal beside the outcome, lists every still-open
    entry from the machine's **other** visits, and is **hidden entirely when
    there is nothing to close** — a dead control on every entry would be noise
    on the ninety-nine that close nothing.
  - What the entry already closes stays in its own list even though it no longer
    counts as open, or editing the entry again would silently drop the link.
  - The history then shows it as **✓ Tancats en una visita posterior**, with the
    date it was closed. Seeing the chain is the point; a pending count that
    quietly shrinks would just look like a bug.
  - And it shows **how** it ended, not only that it did: the closing entry's
    outcome ("com ha quedat"), with its severity label in its own colour, since
    that is the actual answer to "and what happened with the valve?". When the
    closing entry has no outcome written, its own description stands in —
    saying nothing there would be the worst of the three.
- The chip carries the pending count, which is the whole point of it being
  visible without opening anything.
- **Nothing in this screen is truncated.** It used to cut the problem at 110
  characters and the outcome at 170, which looked fine until a description ran
  long — and a problem that ends in an ellipsis is one you have to go and look
  up somewhere else, which is the thing this screen exists to save you. The
  modal scrolls; the text doesn't get clipped.
- **Each visit's card lists its problems and warnings** (`mhCardIssues`), in
  time order, each with where it stands: **✓ Resolt** + the outcome when it
  was solved on that visit, **✓ Tancat el dd/mm (project)** + the closing
  entry's outcome when a later visit closed it, **⚠ Pendent** otherwise (with
  the outcome text if one was written that still says it's a problem).
- **🖨 Imprimeix** prints the history, or saves it as a PDF to send, through
  the browser's own print dialog (desktop and Android alike), **in the report
  language of the open session** (`reportLang(cur)`), since it goes to the same
  client. The button says which when it isn't Catalan ("Imprimeix · English").
  - `mhRender(cur, all, L, forPrint)` builds the history from a label table;
    the dialog calls it with `RPT.ca` and the texts as typed, the print with
    `RPT[lang]` and each visit passed through `localizeSession` — the same
    cache as the reports, so a visit already exported in that language costs
    nothing and one written in it is never sent. Tags and spare-part names stay
    as written, as in the reports.
  - The labels are `RPT.<lang>.h` (14 of them), hand-written for ca/es/en and
    translated with the rest of the table for the others (`ensureLabels`).
    Adding them changed `RPT.en`'s shape, so tables cached before were dropped
    and each language is fetched again once.
  - On paper the pending list comes from EVERY visit, this one included (on
    screen it leaves the open one out), and "aquesta" isn't printed.
  - What prints is `#mhPrintBox`, filled just before printing; the dialog's
    own parts are `.no-print`. It sets `body.print-mh`, and an `@media print`
    block hides everything else and forces light colours. The class comes off
    when the dialog CLOSES, not on `afterprint`: on Chrome for Android `print()`
    returns at once and `afterprint` can come before the page is laid out for
    the printer, which would print the app instead. A precaution, not a seen
    bug. The page title, i.e. the PDF's file name, is
    `<translated "machine history">_MACHINE_CLIENT_date`.
  - If translating fails, or there is no Gemini key, it asks whether to print
    with the texts as written — same as the reports.

## New layout (test, 2026-10-11) — phone, and since then the desktop too
- **Behind a switch**: sidebar › 🧪 Disseny nou (or `?m2=1` / `?m2=0`),
  kept per device in `localStorage['fsl_v6_m2']`; `body.m2` when on. All of
  it lives under `@media(max-width:700px)`, so the desktop — and a phone with
  the switch off — is exactly what it was. Tablet in portrait gets it, in
  landscape doesn't.
- **Nothing new is wired to the app's logic.** Every phone control either IS
  an existing one laid out differently (the composer is `.input-bar` made a
  full-screen sheet; the report menu is `#expMenu` made full screen) or clicks
  one (`m2Side` proxies the top-bar buttons; "Més" clicks the hidden chips,
  `btnClose`, `btnSync`…). The session header is still rendered, only hidden,
  so those buttons exist to be clicked.
- Pieces: `#m2Title` (client, project · machine) with 🔍 and ⋮ in the top bar;
  counters on top (`.stat-bar` reordered) plus a line for earlier visits'
  pending items (`m2Pending`); the log full height, tap an entry to edit it
  (delete moved into the edit dialog, `#eDelete`, and session delete into
  Més); three buttons at the bottom (`.m2-quick`): **Foto** opens the camera
  and, if the composer is empty, adds the entry by itself through `addEntry`
  (which already waits for EXIF); **Entrada** opens the composer, severity as
  four buttons kept in step with `#sevSel`; **Veu** opens it and starts
  recording. Notes generals are a sheet of their own, from Més.
- **Back button**: each sheet (`m2Show`/`m2Hide`) pushes a history entry, so
  Android's back closes the sheet rather than leaving the app; going from
  Més to the report menu reuses the entry (`replaceState`). Dialogs opened
  from Més give the entry back. Ordinary dialogs don't take part yet.
- Every `.modal` is full screen with its `.modal-actions` stuck to the bottom;
  the lists that scrolled inside dialogs (`#mhBody`, `#folList`…) let the
  dialog scroll instead.
- Sidebar on the phone: + Nova visita on top, then the visits, the tools at
  the end in one scroll.
- **The ✕ that deletes a visit from the list** is a 40 px button in its own
  lane at the right of the row on any screen up to 700 px, switch on or off
  (`.sitem{padding-right:50px}`). It was an 11 px glyph on top of the red
  problem count, which on Android could be neither seen nor hit; the first
  version of the new layout had hidden it outright in favour of Més.
- **On a wide screen (>700 px) the same switch** brings the order across but
  folds nothing away — there is room: the sidebar, the filter and the composer
  stay. Counters move under the header (`.s-hdr` order -2, `.stat-bar` -1)
  with the earlier-visits line; a click on an entry opens it (delete in the
  edit dialog); severity is a 2×2 of buttons; the header's ✎, Tanca, ⟳,
  ☁ Desa and the five chips go into **⋮ Més** (`#btnM2More2`, same
  `openM2More` list as the phone, shown as an ordinary dialog). ↓ Informe
  went into Més too (2026-10-13), as on the phone: Més › "Informe i
  exportació" opens the same `#expMenu` dropdown, anchored under the Més
  button. General notes stay in the composer, so "Notes generals" is
  only in the phone's Més.
- The phone version was tried on the user's phone on 2026-10-11 and they
  prefer it. When it becomes the default, flip the switch's default and add
  it to the manual.

## Chrome's password manager and the Tag box
- **The Gemini key field lives in its own `<form id="gemForm">`.** Inputs that
  sit in no form are all one "form" to Chrome, so the key's password field
  made the Tag box above it in the page look like a username: on Android the
  password manager popped up there and covered the tag list. Isolated, there
  is no username to guess. `autocomplete="off"` on the tag inputs keeps the
  browser's own typing history from competing with the list as well.
- **The composer has a real select of the manual's conjunts** (`#tagSel`,
  beside the datalist), like the edit dialog's `#eTagSel`: a datalist barely
  shows on a phone and filters itself empty once anything is typed. It is
  rebuilt with the composer, so `renderContent` refills it every time
  (`fillTagTargets`) — `populateTagOptions` returns early when the manual
  hasn't changed. Only shown when the visit has a linked manual.

## Production tests (2026-10-12)
- **`session.prodTests[]`** — a run of the line over a period, recorded to
  validate it. A test on its own is a session of type **`production`** (TM
  "PRD", purple; RPT.types.production in ca/es/en), which opens straight onto
  its first test. Each test: `{id, name, product, nominal (u/h), start, end,
  running, counterStart, counterEnd, total, rejects, stops:[{id, start, end,
  kind: machine|external|planned, cause}], crit:{oee, avail, perf, rej} (%,
  blank = not checked), notes}`. Numbers are kept as typed strings; `ptNum`
  reads them (comma or dot).
- **`ptCalc`** (the only place the maths lives): planned time = end − start −
  planned stops; run = planned − machine/external stops; A = run/planned;
  P = units/(run h × nominal); Q = good/units; OEE = A×P×Q; reject = rej/units;
  average and running speed. Stops are clipped to the test's period. Units come
  from the counters when both are set. The verdict needs the test finished
  (start, end, units) and every criterion that was set met. A running test
  computes against "now". Verified against hand-worked numbers (A 90.5 %,
  P 96.5 %, Q 99.2 %, OEE 86.6 %).
- **Live**: ▶ Inicia (start = now, running), ⏸ Aturada (an open stop),
  ▶ Represa (closes it, focus on its cause), ■ Finalitza (closes any open
  stop, end = now, focus on the units). The clocks tick in place every second
  (`ptTick`) — the buttons are not re-rendered under the finger. Everything is
  also editable by hand; a time field only rewrites the stored time when it
  was CHANGED (the field has minutes, the clock wrote seconds).
- UI: `#pdBack` (the list: OEE/A/R/Q per test and a verdict badge) and
  `#ptBack` (the editor; full screen on the phone). Header chip `#pdChip`
  (hidden on the new layout, where it is in Més). Remembered criteria:
  `localStorage['fsl_v6_ptcrit']`. A performance over 105 % shows a warning —
  usually a wrong nominal speed.
- **The service report carries a compact SUMMARY, the validation report the
  full sheets** (2026-10-13; `ptSummaryRows`, `ptSummaryHead`, `ptPeriod`):
  one row per test — test, product, period, units, reject, A, P, Q, OEE,
  result — with a note pointing to the validation report. A visit can carry
  many tests, and a full sheet each swamped the service report. PDF
  (`pdfProdSection(…, full)`), Word and HTML (`ptReportHTML(…, full)`); the
  validation PDF passes `full`. New short labels in `RPT.pt` (period, units,
  availS/perfS/qualS/rejS, resultS, summaryNote), so translated tables are
  fetched again once.
- **Reports** share `ptReportData(t,R,lang,pdf)`: an HTML section
  (`ptReportHTML`), a PDF section (`pdfProdSection`, autoTable; ">= / <="
  because ≥ ≤ are not in the PDF font), a Word section and two Excel sheets
  (tests, stops; numbers as numbers, percentages as fractions) — the Excel now
  builds for a session with tests but no spare parts. **In `nou/` the two
  Excel sheets are gone** (version `nou · 2026-11-15 · 4`, the user: "Elimina
  proves de producció i aturades de l'informe en excel"): `buildXlsxBlob` is
  parts only again — Session, Recommended, Quotation, Replaced, Detail — and
  returns null without parts, so a session with tests and no parts gets the
  "no té recanvis" alert and no .xlsx in the ZIP. The tests stay in the
  service report (PDF, Word, HTML) and the validation report. The machine
  counters' rows on the Session sheet were not asked about and stay. The root
  app still writes both sheets until he says otherwise. The **validation
  report** is `buildPdfBlob(…,{validation:true})`: same header, meta and
  signatures, the tests instead of counters/log/photos; "📈 Informe de
  validació" in the export menu and the list, `RPT.pt.file` prefix
  (validacio_/validacion_/validation_, rebuilt by `fileSafe` for translated
  tables), and packed into the project ZIP.
- Labels: `RPT.<lang>.pt` (hand-written ca/es/en). Adding them changed the
  table's shape, so translated tables for other languages are fetched again
  once. Test names, causes and notes are not translated.

## Expenses (2026-10-19) — phase 1 of the expenses module
- **What it is for.** The user reports every expense of a trip on a company
  .xlsx (template not in hand yet). Phase 1 (this): capture the tickets and
  type their data. Phase 2: Gemini reads the ticket. Phase 3: review warnings
  (duplicates, dates outside the trip, a card that is not the company's).
  Phase 5: fill the company template (ExcelJS, which keeps the styles —
  SheetJS 0.18 drops them) plus a numbered PDF of the tickets, and a
  "Despeses" item in the ZIP pick list.
- **The user's rules.** Mostly the company card, some on the personal card
  (refunded, so totalled apart). Real expenses only: no per diems, no
  mileage. The ticket's own date is the expense's date; a trip runs from the
  first clock-in to the last clock-out, travel included. Currencies are kept
  as printed — no conversion for now. Only the user for now.
- **Behind a switch**: sidebar › 💶 Despeses (`#btnExOn`,
  `localStorage['fsl_v6_exon']`), per device, off by default, so the
  technicians the app is going out to don't see it. Off hides the chip and
  the Més item; the data stays.
- **`session.expenses[]`**: `{id, addedAt, date (YYYY-MM-DD), merchant, taxId,
  category (EX_CATS key), base, vatRate, vat, total, currency, pay
  (company|personal|cash|""), payAuto, last4, notes, checked, img:{type
  image|pdf, data (JPEG data URL), name, uploadStatus, qid, driveId}}`.
  Amounts kept as typed; `exNum` reads "12,50", "1.234,56" and "1,234.56".
- **Saved without touching `updatedAt`** (`exSet`: saveLocal + isDirty + the
  2 s Drive save, like the report language): the service report carries no
  expenses, and a new ticket must not make a signed report look changed.
  `modAt` is still stamped (new session object), so merges keep it.
- **The picture**: a photo is redrawn as a JPEG of at most 2000 px
  (`EX_MAXDIM`, quality 0.85); a PDF's first page is drawn with pdf.js
  (`exPdfPage`). Turning and cropping (`exTransform`, a box with four
  draggable corners, `#xeCrop`) work on that JPEG. The same JPEG — not the
  camera original — is what goes to Drive; a PDF goes up as it is.
- **Upload through the video queue**, kind `"tiquets"` → the visit's
  `tiquets/` folder: `mqAdd(sessId,img,blob,kind)`, `mqUpload(…,kind)`,
  `mqFind` also looks in `expenses[].img`. A turned/cropped ticket gets a new
  queue item; the old one is dropped, or sent to the Drive trash if it was
  already up (`exNewImg`). The sidebar counts videos and tickets apart
  (`mqNT`); `mqHere` tells a ticket waiting on this device from one waiting
  on another. Uploads start when the dialogs close and at every sync.
- **The company card's last four digits** (`fsl_v6_exlast4`) are kept in
  this browser only. In the editor, typing the ticket's digits sets "Pagat
  amb" (company if they match, personal if not) unless it was picked by hand
  (`payAuto`).
- UI: chip `#exChip` (hidden on the wide new layout, in Més there), list
  `#exBack` (totals by way of paying × currency, cards sorted by date, "PER
  REVISAR" until saved once), editor `#xeBack`. On the phone the dialog is a
  flex column, so the picture box needs `flex:none` or it collapses to 0 px.
- **Tested in the preview** (2026-10-19): photo → editor with the EXIF date,
  crop and turn (one queue item left, the cropped one), card digits →
  company / personal, PDF first page drawn, totals apart, reload keeps
  everything, delete drops the queue item, switch off hides it, phone layout.
  **Not tested**: the real upload to Drive (needs a sign-in) and a phone camera.

## Expenses — phase 2: Gemini reads the tickets (2026-10-19)
- **Several pictures per expense**: `expense.imgs[]` (phase 1's single `img`
  is read through `exImgs`, which also gives every picture an `id`; any write
  replaces it with `imgs`). Each picture may carry `doc`: bill | voucher |
  invoice | other | same. `mqFind` looks through `exImgs`.
- **The reading** (`exRead` → `exGemRead` → `exNormRead` → `exApplyRead`): all
  of an expense's pictures in ONE call (`gemAsk` now takes parts and a model),
  JSON out, every field checked (malformed → empty). Model `EX_GEM_MODEL`
  ("gemini-3.8-flash" since `2026-12-24 · 3`, "gemini-3.5-flash" before); if the key does not have it (not found / 404) it
  falls back to `GEM_MODEL` for the rest of the page. **Untested against the
  real API** — the user's key is only in their browser; the pipeline was
  tested with a stubbed fetch fed the values read by hand from the user's 11
  Mexican tickets.
- **The user's rules in the prompt** (`EX_GEM_SYS`): the total is what was paid
  INCLUDING the tip (it goes on the sheet with it); "$" is not USD — the
  country decides (their tickets: pesos); dates day-first outside the USA,
  Spanish month abbreviations; the printed date beats the photo's EXIF date.
- `rd`: "" (never read) | "pending" (waits for key + connection) | "done" |
  "err" (+ `rdErr`); in flight = `exReading[id]`, never stored.
  `exReadPending` reads them one at a time — after a capture, at every
  `syncTick`, on `online`, when the list opens.
- **Hand edits survive a re-read**: on ✓ Desa, a field touched in the editor
  and different from `readVals` goes into `hand[]`; a reading fills the
  others. "✨ Torna a llegir" asks whether to read the hand ones too. A reading
  that lands with the editor open fills only the untouched inputs. Fields
  the model doubts (`read.doubt`) are orange until touched.
- **Joining** (`exSuggest`, shown on top of the list): "the same paper twice"
  = same date and total, ±2 min, same kind → "Treu la repetida" (drops the
  later one, its pictures leave the queue / go to the Drive trash); a bill
  and a card voucher of the same date, ±20 min, voucher between the bill and
  bill × 1.35 → "Uneix-los" (`exMerge`: name, legal name, tax id, tax and
  invoice from the bill; total, tip, card and pay from the voucher; tip =
  voucher − bill if not printed; both pictures). "No ho són" stores `noPair`.
  On the user's samples: 11 photos → 5 repeats dropped → 3 pairs joined → 3
  expenses (163,90 / 320,00 / 178,20 MXN), all on the company card.
- **Invoice to ask for**: `invoice:{needed, how, deadline, done}` when the
  paper says it is not a tax invoice; "CAL FACTURA" in the list until "Ja l'he
  demanada" is ticked in the editor.
- New editor fields: Hora, Raó social, Propina; "NIF / VAT / RFC".
- **Documentation photos** (2026-10-19, version · 3: "after Gemini has read
  the ticket, add other photos to document it all"): a picture with
  `extra:true` — "📎 Fotos de documentació" in the editor (`#xeAddDocIn`,
  images only, several at once, no `capture` so the phone offers camera or
  gallery). Named "Documentació …", queued to tiquets/ like the rest, never
  sent to Gemini (`exRead` filters them out, `exApplyRead` gives `doc` only
  to the read ones) and adding one does not set `rd` to pending. 📎 on the
  thumbnail; `#xeImgKind` moves a picture between ticket and documentation
  (to ticket → read again).
- **Two papers per expense, amounts from the card slip, no tip** (2026-10-19,
  version · 4, the user: "take the tip detail out; always at least 2
  documents per expense, the card slip and the receipt; the amounts from the
  card slip, and any new data on the receipt captured too, at least until I
  know the final format"). The tip field and every tip calculation are gone
  (old `tip` values stay in the data, unused). The prompt says the amounts
  come from the card slip, exactly as charged, never split. New fields read
  from the receipt: `address`, `ticketNo`, `concept` (what was bought),
  `other` (guests, nights, plate, flight… whatever has no field); `exMerge`
  takes them from the bill. `exMissing(x)`: "rebut" (no bill/invoice),
  "comprovant" (no voucher, unless pay is cash), or "doc" before reading
  while fewer than two non-documentation pictures → red badges in the list,
  a red box with the add buttons in the editor (`#xeNeed`), and a confirm on
  ✓ Desa.
- **No invoice flag** (2026-10-19, version · 5, the user: "I won't need
  invoices, in principle only the receipts and the card slips"): the
  "CAL FACTURA" badge, the editor's box, "Ja l'he demanada" and the prompt's
  `invoice` key are gone; an `invoice` already stored is ignored. The `docs`
  type "invoice" stays: an invoice received (a hotel's PDF) counts as the
  receipt.
- **File names and the counter** (version · 8, the user: "the tickets saved
  with the project number, the category and the first one with (1), a
  counter every time we save"; asked: one counter per visit, all of an
  expense's files share its number and end with what they are). On the first
  ✓ Desa an expense takes `no` = `exNextNo` (max of `session.exSeq` and every
  `no`, + 1) and `exSeq` is raised: never reused. `exNameImgs` names every
  picture "<project or client> <category> (<no>) comprovant|rebut|factura|
  document|documentació N.jpg|.pdf", in place and `autoName`, at every save.
  A queued file goes up with it; an uploaded one is renamed by
  `exRenamePass` (after the save and at every `syncTick`; `driveName`
  remembers what Drive has, so a rename offline is retried). Joining keeps
  the lower number. "/" in a category becomes "-" ("Taxi - VTC").
- **The tickets in the project ZIP, and renames that cannot happen**
  (version · 9, from the weak-points review). The ZIP left tiquets/ out:
  archive + delete, and after the trash's 30 days only session.json's
  reduced copies (a PDF: page 1 as a picture) were left. Now "💶 Tiquets de
  les despeses" in the ZIP pick list (`exp`, greyed without expenses): the
  folder's tiquets/ files, then every expense picture not yet in (Drive by
  id unless `driveGone`, this device's queue, the visit's data URL), missing
  ones in the lost-files warning. Without it, a visit with expenses is not a
  complete copy (`zipAt`). Renames: `exDriveRename` → "ok" | "gone" (404) |
  "later"; a gone file gets `driveGone` and is skipped (it used to stop every
  rename behind it at every sync), "later" stops the pass but keeps what was
  done. Neither path could be run in the preview (both need Google).
- **Pictures out of the synced data, expenses merged one by one** (version
  2026-10-20 · 1; weak points 2 and 5 of the review).
  - Each picture keeps only `im.th` (a 320 px JPEG thumbnail, ~15–19 KB) in
    the visit. The whole JPEG is in IndexedDB "exi:<id>" (`exStore`) and on
    Drive. `exFull(im,dl)` looks in this page's memory (10 kept), then
    IndexedDB, the upload queue, and Drive by `driveId` (cached after; a
    PDF's page 1 is drawn again).
  - `im.data` remains only when IndexedDB could not be written.
  - `exMigrate` (start-up and after every load) moves old data URLs out.
  - Measured: a test visit with 5 tickets went from 2,511,050 to 86,712 bytes.
  - Reading sends the whole pictures (`exGemRead(datas)`, docs matched by id).
    With none available yet, the expense waits 2 min (`exReadLater`).
  - The editor shows the thumbnail, then the whole picture.
  - Crop and rotate fetch the whole picture, and `exNewImg` gives the result
    a NEW id (the old IndexedDB copy is deleted as the new one is written).
  - The ZIP's fallback uses `exFull(im,false)`.
  - `exSet` stamps `xAt` on every changed expense and writes tombstones
    `session.exGone` ({id, at}, the last 500) for removed ones.
  - `exMergeVisit(winner, other)`, called from `mergeSessionLists` and from
    `loadFromDrive`'s merge (which marks the visit "ahead" when the result
    differs from Drive's copy): per expense the later `xAt` wins (ties: the
    winning visit), a tombstone always wins, `exSeq` takes the max.
  - `exDedupNos`: a number given twice goes, for the one given later
    (`noAt`, then id, so every device decides the same), to the next free
    number, and its files are renamed.
  - Tested by running the real functions, extracted from index.html, on two
    copies of one visit:
    - the phone's new expense was kept and so was its edit;
    - the PC's deletion stayed;
    - a duplicate (3) became (4) and was renamed;
    - the result was the same both ways;
    - identical copies came back unchanged.
  - A device still on version · 9 neither stamps nor writes tombstones, so
    during the changeover an expense it deletes can come back from another
    copy.
- **Half-made expenses and the provisional Excel** (version 2026-10-22 · 2).
  - `exAddFiles` lists each expense it starts in localStorage
    `fsl_v6_exwip` (`exWipAdd`) and takes it off once its picture is in
    (`exWipDone`). `exWipClean` (at start-up, before `exMigrate`) strips those
    still listed of their bare "loading" pictures (`exBare`: no th, data,
    qid or driveId), and removes, with a tombstone, the ones left with
    nothing typed. It only acts on this device's list: another device's
    placeholder, mid-capture, is synced too and must not be touched. Tested:
    this device's half-made one went, the "other device's" stayed.
  - `exSummary(l)` is shared by the list's table and the Excel.
  - `exBuildXlsx(s)` (SheetJS through `loadXlsxLib`) has two sheets:
    - "Despeses": one row per expense, every field; base, VAT and total as
      numbers; the documents' names; revisat. Dates are Excel day numbers
      with a dd/mm/yyyy format, counted in UTC so no time zone moves the
      day (version · 3). Version · 2 wrote them as date cells (t="d", ISO
      text): SheetJS read them back fine, but in the user's viewer the
      "Data" column was EMPTY. Keep the day number;
    - "Resum": the visit's header, then by category, the total and by way of
      paying, one column per currency.
  - The file name is `exXlsxName` = "<project> despeses.xlsx".
  - "📊 Excel" in the list (`#exXlsx`, only with expenses) saves it with
    `saveReport` (the visit's folder, or waiting on the device).
  - The project ZIP adds it (with "exp"), at the root.
  - Tested: the file read back with SheetJS (headers, a date cell of type d,
    a numeric total, the summary matching the screen). The ZIP part needs
    Google and was not run.
- **The summary in the list** (version 2026-10-22 · 1, the user: "the
  summary by category too, then the total; with different currencies and no
  conversion, different sums"). `#exSum` is one `.ex-tab` table with one
  column per currency (sorted), nothing converted. Rows: by category, in
  EX_CATS order, with "Sense categoria" last and the count in brackets; the
  Total; then a "Per forma de pagament" section (company / personal / cash /
  unknown; personal and cash marked "a retornar"). Expenses without a parsed
  total are left out and counted below the table. Checked in the preview at
  desktop and phone width with EUR + MXN.
- **Card warning; whole PDFs to Gemini** (version 2026-10-20 · 2).
  - **No trip check.** A check of the ticket's date against the trip (the
    visit's timesheet, else the calendar's EST/NAC days) was built and
    dropped the same day. The user: "simpler — I put the expenses on each
    project and that's it; no calendar, no clock-ins, no warning for an
    expense outside the trip". An expense belongs to the visit it is added
    to. Do not bring the calendar back into the expenses.
  - `exWarns(x)` → only "TARGETA DIFERENT" (pay = company but `last4` is not
    the company's). It is an orange badge in the list and `#xeWarn` in the
    editor, judged on the form's current pay/last4 and refreshed as they are
    edited. It never blocks ✓ Desa.
  - Whole PDFs: `exFileImg` keeps the original in IndexedDB "exp:<id>".
    `exPdfOrig` (IndexedDB, then the queue, then Drive) and `exPdfData`
    (≤ 15 MB) send it to Gemini as application/pdf; otherwise page 1 as
    before. The prompt adds "a PDF is ONE paper; read all its pages". The
    ZIP's fallback prefers the original PDF.
  - Found while testing: pdf.js rendering with the default intent waits for
    animation frames, so in a hidden page (the phone switched to another
    app) a PDF stayed "loading" for ever. `exPdfPage` now renders with
    intent "print".
  - Tested in the preview: the card warning (1111 with company), and a
    2-page PDF sent as application/pdf with its original kept, counting as
    the receipt.
- **The order the papers are shown in** (version · 7, the user: "the card
  slip always on the left and in the thumbnail, the receipt after it, the
  rest after the receipt"): `exShown(x)` sorts voucher → bill/invoice →
  other → documentation, stable, for the editor's strip, the picture opened
  first and the list's thumbnail. The STORED order is untouched: the
  reading's `docs` are matched to it. In the strip a bill is called "rebut".

## Session types
| Type | Abbr | Color |
|------|------|-------|
| Commissioning | COM | Blue |
| Maintenance | MNT | Green |
| Upgrade/Retrofit | RET | Amber |
| Production test | PRD | Purple |

## Entry severity levels
| Level | Symbol | Color |
|-------|--------|-------|
| Info | ○ | Gray |
| OK | ● | Green |
| Warning | ▲ | Orange |
| Issue | ■ | Red |

---

## Key features implemented
- Log entries with timestamp, severity, tag, description
- **Photo without description** — can add entry with only a photo attached
  (placeholder text "[Photo/video — add description]" used, edit later)
- EXIF timestamp extraction from JPEG photos
- MP4/MOV creation date extraction from video atom headers
- Video thumbnail generation via canvas (frame at ~0.5s)
- **Videos uploaded directly to Drive as Blob** — never loaded as base64
  (prevents "Aw, Snap!" memory crash on mobile)
- Photos: a **downscaled** copy (max 1600px, JPEG 0.85, via `makeLocalImageData`)
  is stored locally as base64 for display/reports/offline; the **full-res
  original** is uploaded to Drive (via the original File in `fileCache`). Big
  mobile memory/storage win. Already-small images keep their original bytes;
  any failure falls back to the full data URL. Note: the base64-recovery path
  in `syncSessionToDrive` can only re-upload the downscaled copy if the
  original upload failed and the original File is no longer in memory.
- **Voice notes** — record audio via MediaRecorder (🎙 button); stored as base64
  in the entry (offline-safe, like photos, NOT like video) + uploaded to Drive
  `audio/` subfolder in background. Rendered as an "audio chip" (play, duration,
  delete) in pending / edit / log views; listed in HTML/DOCX reports.
  - NOTE: on-device transcription (Whisper via transformers.js) was implemented
    and then **removed** — `whisper-tiny` on mobile gave poor results. Recording
    is kept; transcription is intentionally gone. Don't re-add it without a
    better model/approach.
- Edit entries (description, severity, tag, add/remove/rename attachments)
- **A problem is closed inside its own entry** (`entry.fix`). A PROBLEMA or an
  AVÍS gets a "✔ Afegeix com ha quedat" button in the edit modal, which opens a
  resolution with its **own severity, its own description and its own media**.
  Nothing is overwritten: the entry keeps the severity and the words the problem
  was first written with, and the pair reads as one story — what happened, and
  how it ended.
  - Shape: `{severity, text, images[], ts, editedAt}`. `ts` is stamped when the
    resolution is first written and kept afterwards.
  - The resolution's attachments are session media like any other: they upload
    to the same Drive folders, ride in the ZIP, and go to the Drive trash when
    the resolution (or the entry) is removed.
  - It shows under its entry in the log, and in every report **inside the same
    row** as the problem, so the table stays one line per entry. HTML and DOCX
    mark it with ✔; the PDF must not — ✔ is outside WinAnsi and would flip the
    line to UTF-16, exactly like the ▶/🎧 emoji.
- **One table header, day bars, thumbnails in Adjunts** (2026-10-17, after a
  mock-up the user picked). The per-day headings with a table each became ONE
  header (PDF: `drawHead`, drawn by hand, redrawn in `didDrawPage` on each
  continuation page, `showHead:"never"` on the per-day autoTables; Word: one
  table, `tableHeader` row; HTML: one `<table>`) and a slim grey day bar with a
  gold rule inside it (`drawDay` / a `columnSpan` row with `keepNext` / a
  `colspan` row). The PDF keeps a bar with its first entry (`estRowH`).
  Pictures (`attItems`: entry then outcome files; video = poster + play mark)
  go INTO the Adjunts column, two across (`ATT_TW`, column = two thumbnails),
  fitted whole on grey (`pdfThumb`), the file name wrapped under each, never
  cut — the user called the names important. Over `ATT_MAX` (12) or with no
  picture (voice notes) → a name line. The PDF books the room with blank lines
  in the cell, like the parts/outcome blocks; Word reads each picture's size
  first (`imgSize`) since ImageRun needs it. The PDF photo appendix stays ("for
  now") and reuses the same embedded image (`alias`), and no longer stretches
  photos out of shape.
  - **The HTML report has the appendix too** (2026-10-17: "the large photos
    don't show in the HTML"). `buildReportHTML` numbers each picture as it
    builds the rows (`shotLink` → `shots[]`), each thumbnail links to
    `#fsl-ph-N`, and a "Fotos" section after the parts lists shows them three
    across, 4:3, `object-fit:contain`, with time, file name and, for a video,
    its Drive link. Word has no appendix change (its own was already there).
- **Rates in u/h or u/min** (2026-10-18): each production test has
  `rateUnit` ("h" | "min", selector `#ptUnit` beside the nominal), and the
  nominal is TYPED in it; `ptCalc` turns it into per-hour, so every
  calculation stays per hour and only the display divides (`rateShow`; labels
  `pt.upm`). Switching the unit converts the nominal already typed. The Excel
  sheet uses u/min only if every test of the visit does (root app only: `nou/`
  has no tests sheet since `nou · 2026-11-15 · 4`). The machine counters
  have `counters.unit` (`#ctrUnit`, "Ritme de producció en"), used by
  `ctrDeltaText` for the units-per-machine-hour figure (`ctr.perMin`). New
  tests and readings start in the last unit used (`fsl_v6_rateunit`).
- **Voice notes in .m4a** (2026-10-17): `pickAudioMime` now tries
  `audio/mp4;codecs=mp4a.40.2` (AAC — opens with a double click anywhere, which
  matters once a note reaches a client in the Word+media ZIP), then
  `audio/mp4`, and WebM/Ogg only where MP4 cannot be recorded. The rest was
  already in place: `buildAudioAttachment` names an MP4 blob `.m4a`. Checked in
  Chrome 152: AAC in an `isom` MP4, plays back. Notes recorded before stay
  `.webm`.
- **…and the ones that slipped through** (2026-10-18: "the names don't follow
  the description"): Android's photo picker names files by number
  (1792319410611143361690826977666.jpg), which `camName` did not take for a
  camera name — it now also takes ten or more bare digits (not a part number
  like 3025.1478 or 6208-2RS, typed by hand). And names were only given on
  add/edit on the device where it happened, so files added before, or from a
  device still on an older version, kept the camera's: `renamePass` runs once
  per page after the first Drive load and renames, in OPEN visits only (closed
  ones' reports are out with those names), every file not `userNamed`/
  `autoName` that still has a camera name; the session object is replaced so
  the change is stamped and synced.
- **Media named after the entry** (2026-10-17): a file still carrying a camera
  name (`camName`: IMG_, VID_, PXL_, DSC…, a bare date, voice_/nota_veu…) is
  renamed `shortDesc(text,tag)` — the first phrase, its first four words minus
  articles/prepositions (`NAME_STOP`, ca/es/en), never ending on a number cut
  from its unit — numbered when there are several, extension kept
  (`mediaExt`; NOT `extOf`, which already exists for a different job further
  down and, being declared later, silently won). On add (`addEntry`) and on
  every edit save (`fixNameBase`, below); `autoName` marks ours so they follow later edits,
  `userNamed` (set in `rNames`) protects a typed name for good. Drive gets the
  name at once (`driveRename`) or when the upload finishes:
  `mediaUploaded` replaced the five `img.name=r.name` that wrote the camera
  name back — which also lost a hand rename made during the upload.
- **The outcome's photo is named after the ENTRY, plus `_resolt`** (2026-11-08,
  over several passes, and the passes are the lesson). What was asked for in
  the end: the two photos of one problem must sit together in the Drive folder
  and read as a pair — `Rodament motor principal joc.jpg` and
  `Rodament motor principal joc_resolt.jpg`. So `fixNameBase(entryText,
  entryTag)` takes the ENTRY's words, always, and appends `_` +
  `uiT("resolt")`. Three things that were each got wrong first:
  - **Not the resolution's own text.** The first try preferred it when there
    was any. That gives the photo a different first word, so it sorts somewhere
    else entirely and the pair is lost — and most of the time there is no
    resolution text anyway, because the photo IS the answer.
  - **The mark is `_resolt`, one word, no spaces**, so it reads as part of the
    file name and not as one more of the description's words. It goes through
    `uiT`, so it does not sit in Catalan inside a file name for good
    (`_resuelto`, `_resolved`); "resolt" was already in both tables, from the
    incident counters. It is appended AFTER `cleanName`, and `autoNameMedia`
    cleans at 60 characters instead of 40, because trimmed with the rest a long
    description ate exactly the words worth having.
  - **`autoNameMedia(list, base, force)`.** The mark kept not arriving on the
    phone, and the reason was the half of that function nobody had looked at:
    it only renames what `camName` recognises, and `camName` knows the names it
    was taught — IMG_, PXL_, a bare date, ten digits or more. A phone or a
    gallery app that calls the file anything else ("Foto 08-11-2026 14 30.jpg",
    "Resized_…") looked exactly like a name a person had chosen, so the file
    kept it. `force` is passed only for the resolution's photos on an edit
    save: there is nothing to read into the name, a photo attached there IS the
    photo of how it ended. `userNamed` (typed into the field under the
    thumbnail) still wins, and the entry's own files keep the careful reading —
    those can also arrive from the session's Drive folder already named by a
    person. `renamePass` is left alone: it is the retro pass over old files and
    has no edit to take as intent, so an old photo takes its mark the next time
    its entry is saved.

  - **The name is shown the moment the file is attached** (`nameEditMedia`),
    not at save. The field under the thumbnail used to sit there with the
    camera's name until Desa — the very name the renaming exists to remove, so
    it read as if nothing worked. It runs at the end of `handleFiles` for the
    `edit` and `fix` buckets, and on `change` (NOT `input`: a name is also a
    rename on Drive, and half a word is not a name) of the description and the
    tag, so a correction made in the same sitting carries to the names. It
    calls `scheduleSave` because those image objects are the session's own —
    the same reason the hand-rename field has always done so. The entry
    composer is deliberately left out: there the description is still being
    typed while the photo goes in, so it still names on Afegeix.
    `autoNameMedia` returns how many it renamed, so nothing is repainted or
    saved for nothing.

  The method lesson: the first two passes were argued from reading the code and
  from stub objects, and both were wrong about what actually happens on a
  phone. What settled it was driving the REAL file input with a real File —
  `handleFiles`, EXIF, the lot — and reading back what the session ended up
  holding. Do that first next time there is a report of "the name did not
  change".

- **One order for the three report formats** (2026-10-17): header and visit
  data (+ entry counters), machine counters, GENERAL NOTES (moved up from the
  end: with ✨ Resum per dies they are the visit's summary), incidents summary,
  the log by day, parts replaced / recommended, production tests, signatures,
  and the photo appendix LAST, on a page of its own (PDF `addPage`, Word
  `pageBreakBefore`, HTML `break-before:page`). The notes keep their line
  breaks everywhere now — HTML `white-space:pre-line`, Word one paragraph per
  line; both used to run the day lines together. In the PDF the appendix
  moved out of the `if(!V)` block where `alias` was a block-scoped function
  declaration; it is a `var` now so the appendix still finds it.
- **Incidents in the report, and a new machine history** (2026-10-17, the
  user picked my recommendation from mock-ups: report A + C, history 1 + 2).
  - **Report — incidents summary** under the counters (`incidentRows` →
    `incCells`, drawn by `incidentsHTML` / `pdfIncSection` / the Word `incCh`
    table): this visit's problems and warnings in time order with their state
    ("Resolved dd/mm hh:mm", "Open", "Open · spare part recommended"), then the
    earlier visits' problems this one closed ("Closed dd/mm hh:mm", with
    "earlier visit · project"). Left out when there is nothing to list.
  - **Report — "closes an issue from the visit of…"**: `closesInfo(s,lang)`
    finds what each `entry.closes` points at in the other visits and prints it
    as a grey block in the closing entry's row, ABOVE its parts and outcome
    (PDF `X.refH` booked like the other blocks). That earlier text is
    translated with the report: `localizeSession` now also queues those texts
    and caches the translation on the OTHER visit's entry (`tr[lang]`), even
    when this visit is already in the report's language.
  - **Report — "resolved in 2 h 28 min"** (`resolvedIn`) appended to the
    outcome label in the three formats, only for an outcome that resolves.
    **Since `2026-12-25 · 1` only with the company's switch on** — see "How
    long it took is the company's, not the client's" further down.
  - **History — summary on top**: visits / open / resolved / open urgent
    recommended parts, then "Still open": every open problem or warning of
    every visit (this one included), oldest first, with project and age
    (`mhAgo`, red past 90 days).
  - **History — one timeline** of the visit cards (dot: gold = this visit,
    orange = something still open, grey = clear), replacing the separate
    "open on other visits" and "closed on a later visit" lists; each card
    keeps `mhCardIssues` and adds `mhClosedHere` (earlier problems closed on
    that visit), or "✓ all OK".
  - New labels in RPT ca/es/en (`incTitle`…`resIn`, `h.kOpen`…`h.ago`); the
    tables cached for the other languages are re-translated once.
- **Machine counters** (2026-10-17): `session.counters = {arr:{h,u,at},
  dep:{h,u,at}}` — hour meter and total-output counter on arrival and on
  leaving, numbers as typed (`ptNum` reads them). Edited in `#ctrBack`
  (`openCounters`, live sums in `ctrSum`; a number typed with no time takes
  now). `ctrPrev` finds the newest earlier visit of the machine with a reading
  (archived ones too: history records carry `counters`), `ctrDelta` gives
  hours/units/days, h/day and units per machine hour, and flags a counter that
  went down (replaced or reset). Shown in the header chip, the history cards
  (`mhCtrLine`: the reading and "↑ since the previous visit"), the reports
  (`ctrReport` → `ctrHTML` / `pdfCtrSection` / Word `ctrCh`, above the
  incidents summary) and the Excel session sheet. Labels `RPT.*.ctr`.
- **The machine-history file keeps archived visits** (2026-10-17: "I don't want
  to load every report again"). `field_service_log_history.json` (Drive root,
  next to the data file) + IndexedDB `history`: `{visits:{id:record},seen}`.
  A record (`histRecord`) is a visit's header, its counts and entry total, and
  only the entries that matter to the history — problems, warnings, entries
  with parts or `closes` — with their outcome, parts and cached translations;
  no media. `histSession` dresses a record as a visit (`_hist`, `_counts`,
  `_n`, `_range`, `_arch`); `machineSessions` returns the live visits plus
  the records not live, so the history, "still open", the entry's "closes an
  earlier problem" list and the reports' `closesInfo` (via `findAnySession`)
  all see archived visits. Touching an archived card opens its ZIP on Drive
  (`histOpenArchive`: `arch.id`, else the archive folder by
  `appProperties.fslSession`).
  - **Sync** (`histSync`, debounced by `histSchedule` from scheduleSave and
    after every Drive load/save): live visits write their records
    (`histUpsertLive`), the Drive file(s) are read and merged by `at` (the
    visit's `sStamp`), written back only when the signature changed;
    duplicates are folded into one. Offline it only updates IndexedDB.
  - **Delete**: `deleteSession` → `histForget`: a visit with `zipAt` keeps its
    record (marked archived; the archive now stamps `zipName`/`zipTo`), one
    never archived gets a tombstone `{del:true,at}` that wins over older copies
    and stops `histUpsertLive` resurrecting it.
  - **Backfill** (`histBackfill`): once per device after the first sync with an
    archive folder in reach (`fsl_v6_histfill`), and from 📁 Carpetes ›
    ↻ Reconstrueix. Reads the archive folder on Drive and, on the desktop, the
    local one; `zipMember` takes `session.json` out of each ZIP with three
    ranged reads (the end-of-directory tail, the local header, the member;
    stored or deflate-raw) — a 31 MB ZIP with a video costs ~70 kB. ZIPs
    already read are remembered in `hist.seen`. A visit live in the app is never
    replaced by its archived copy.
  - Tested in the preview: archive-and-delete keeps the visit in the history,
    report and closable list; delete-without-archive drops it; `zipMember` on
    STORE and DEFLATE ZIPs. Not yet tested against real Drive (ranged reads,
    the history file round trip, opening an archived ZIP).
- **The PDF's entry table is laid out like the HTML report's**: the spare parts
  as a QT./REF./RECANVI table with its own grey header, and the outcome as a
  block with a coloured bar in its severity. autoTable can't nest a table in a
  cell, so both are DRAWN in `didDrawCell` — and the room for them is booked by
  padding the cell's text with blank lines (`LH` = autoTable's own line height,
  font size ÷ scaleFactor × 1.15). That leaves autoTable in charge of row height
  and page breaks instead of fighting it with `minCellHeight`. `rowPageBreak:
  "avoid"` is required: the blocks are painted at absolute positions inside the
  cell, so half a row on the next page would strand them.
  - Photos stay in the appendix at the end, not inline in the table as in HTML —
    inline images would blow the row heights up. Say so if it comes up again.
  - Search and machine translation cover its text too (cached separately in
    `entry.trF[lang]`, same hash rule as `entry.tr`).
  - **An outcome marked INFO is coloured like OK** (`fixTx` / `fixBg`, used by
    the log, the HTML report, the PDF and the Word file). It closes the problem
    just as OK does — `isResolved` counts both — so Info's own pale grey
    (#9ca3af) read as "nothing happened here". Only the label still says INFO.
    An outcome that says AVÍS or PROBLEMA keeps its own colour, which is also
    the one the counter doesn't add up.
  - **Resolved is its own counter**, not a subtraction: a fixed PROBLEMA still
    counts as a problem — it happened — and a "✔ n resolts" figure sits beside
    it, in the status bar and in every report. `isResolved` only counts a
    resolution that ends in OK or Info; one that still says AVÍS or PROBLEMA is
    not a close.
  - Its attachments can be renamed like the entry's own (`rNames(bk)`, one field
    list per bucket) — the name is what you read in the Drive folder later.
  - Attachments can now be composed in three places, so the `isEdit` boolean
    that ran through the media code became a bucket key (`MB.pend` / `MB.edit` /
    `MB.fix`), each with its own array, strip, record button and pending
    counter. A fourth place would cost one more entry in that table.
- **The entry's date and time can be edited** (`datetime-local` field at the top
  of the edit modal, `step=60`), mainly to round hours before the client signs.
  Rounding is **manual only** — the `:05` / `:15` / `:00` buttons round the field
  to the nearest 5 min / quarter / hour when tapped; nothing ever rounds by
  itself. `entry.ts` stays a UTC ISO string, the field speaks local wall-clock
  (`tsToInput` / `inputToTs`). The new time is applied only if the field differs
  from the value loaded, so editing just the text keeps the original timestamp
  to the second; a manual change zeroes the seconds (the field has no seconds)
  and clears `tsFromPhoto`, since the time is no longer the photo's — the 📷
  marker disappears from the log. A hand-set time is flagged `tsManual` and
  **re-sorts the entry** (see below).
- **Entries are kept in time order, oldest first** (`sortEntries`, by `entry.ts`)
  — in the log and in every report, since they all read `session.entries`.
  - **The photo's time rules.** An entry with a photo takes that photo's EXIF
    time, so one shot at 08:03 and written up at 11:00 sits at 08:03. That
    already happened when the entry was created; now it also happens when a
    photo is added to an existing entry, so the entry moves to where the photo
    puts it. Only a hand-set time beats it, and `tsManual` makes that stick —
    without it the photo would take the time back on the next save.
  - Entries with the same time keep the order they were logged in (Array sort is
    stable). One with no usable date sorts last, not to 1970.
  - Sorting happens where entries change (add, edit) and where sessions come in
    (`orderSessions` on boot, on the Drive merge and on import), so sessions
    written before this still read in order.
- Delete entries
- Close session / **Reopen session** (↺ button)
- Delete session: **no backup is written**. It used to drop a JSON in Downloads
  and another at the Drive root every time, and neither carried the photos or
  videos. Instead the dialog checks whether a **Project ZIP** exists **for the session
  as it stands**: exporting one stamps `session.zipAt`, and the dialog compares
  it with `updatedAt`. Up to date → a green note and a plain Delete; otherwise a
  warning, an **Export ZIP first** button (runs the export right there and
  re-checks) and Delete anyway. The
  session's Drive folder is moved to the **Drive trash** (it used to be left
  behind for good), keeping the media recoverable there. Looked up with
  `driveFind`, not `getSessionFolder`, which is find-or-create and would make an
  empty folder just to bin it.
- **Removing an attachment removes it from Drive too** (`queueTrash` /
  `flushTrash`). It used to stay in the session's folder for good, so a photo the
  technician had thrown out came back in the next ZIP. It goes to the **Drive
  trash** (30 days to change your mind, same as deleting a whole session), from
  the edit modal, from deleting an entry, and from the folder screen. The ids
  wait in `session.trashQ` until there is a token, so deleting works offline or
  signed out; the queue is part of the session, so it survives a reload, and it
  drains on boot, on sign-in and on every sync. Only ids this app attached are
  ever touched — never a file put in the folder from Drive.
- **🗂 Carpeta — the session's Drive folder, from inside the app** (`openFolder`).
  Lists everything `isSessionMedia` matches, with what the report shows first and
  the rest under "Sense vincular" (since `2026-12-26 · 5` as pictures that open
  large, and since `2026-12-27 · 1` the report's files too — see those versions'
  paragraphs further down; the rows described here are now only "Altres fitxers"). Any file can be renamed (the extension is kept
  if you don't type one; renaming an attachment updates the report's copy of the
  name) or sent to the trash.
  - **Tying a loose photo to one in the report renames it after that photo** —
    `IMG_0847.jpg` → `IMG_0847_02.jpg`, `_03`… The Drive folder only shows names,
    so the name IS how you know later which extra belongs to which. The number is
    the first free one, checked against the folder as it stands. The link itself
    lives in `session.driveLinks` = `{<file id>: {to: <attachment's drive id>}}`,
    so the grouping survives further renames — and renaming the parent drags its
    tied files along, or they would be left pointing at a name that is gone.
  - Untying leaves the file name as it is (the button's tooltip says so).
  - **`drive.file` only ever shows the app its own files.** A photo dropped into
    `photos/` from Drive's web interface is INVISIBLE to it: it doesn't come
    back in the folder listing at all, so it can't be shown, renamed, linked or
    packed. This was documented backwards for a while ("photos you drop in from
    Drive travel in the ZIP") — they don't, unless one of these two happens:
    - **＋ Afegeix fotos / vídeos** (and every other media button) uploads them
      from the app straight into
      `photos/`, `videos/` or `audio/`, attached to no entry. The app created
      them, so it can see them from then on. This is the path to prefer.
    - **＋ Agafa'n de Drive** opens the **Google Picker** over the session's
      folder. Picking a file is what hands `drive.file` access to that one file;
      the ids are remembered in `session.extraFiles` and `sessionFolderFiles`
      fetches them one by one, since a picked file may still not come back in a
      plain folder listing. Needs the **Google Picker API** enabled in the Cloud
      project and allowed on `PICKER_KEY`, which is API-restricted, so the
      Picker API has to be added to its allow-list. Still pending.
  - **Media is what lives in `photos/`, `videos/` or `audio/`** — nothing at the
    folder's root (that's reports and `session.json`) and nothing from any other
    subfolder. That's the rule the ZIP packs by, too.
  - **It lists everything the folder holds**, media or not. It used to drop
    whatever wasn't an image, video or sound at the folder's root — reports,
    `session.json`, a delivery note dropped in by hand — and a screen called
    "the folder's files" that quietly hides some is a screen that makes you
    count twice and doubt the app. What doesn't travel in the media pack is
    shown under "Altres fitxers" and labelled, not hidden.
- **On a phone the buttons open the camera; on a laptop they open a folder**
  (`handheld`, `wireCapture`, `showCaptureButtons`).
  - `<input capture="environment">` is the whole mechanism: a phone opens the
    camera or the camcorder instead of a file list, and a desktop browser
    ignores the attribute — which is why the capture buttons are never *shown*
    on the desktop rather than shown and disabled. What comes back is a `File`
    like any other, so it lands in `handleFiles` and rides the usual path up to
    the session's Drive folder.
  - `handheld()` is **coarse pointer AND real touch points**, not
    `mob()`/width: a laptop dragged to half the screen is still a laptop and
    pointing its webcam at a pump helps nobody, and a touchscreen laptop with a
    mouse is not a phone either.
  - Capture and gallery are **separate buttons**, in the composer (📷 🎥 🖼)
    and in the edit and resolution panels. Losing the gallery to gain the
    camera would be a bad trade: half the photos of a visit were taken before
    the app was open. The old "afegeix una foto" is renamed "De la galeria"
    where the camera has its own button, because that is what it now is.
  - **"📷 Còpia de les fotos al telèfon"** (sidebar, handheld only,
    `localStorage['fsl_v6_camcopy']`, off by default; `camCopy` in
    `wireCapture`): each photo taken through a capture input is also
    downloaded via `dlBlob`. A web page cannot make folders in Downloads nor
    write to DCIM/Camera, so the grouping the user asked for (a folder per
    client and project) is in the NAME: `<client>_<project or
    machine>_<yyyymmdd_hhmmss>[_n].<ext>`. Photos only — a video copy would
    double the phone's storage for something already on Drive.
  - **Voice notes are unchanged**: 🎙 records through `getUserMedia` on every
    device, phone or laptop — the user asked to keep dictating from the laptop.
  - The composer's button column **becomes a row under the description** below
    640 px. It starved the description down to a three-word ribbon even before
    the camera buttons made the stack taller.
- **🗄 Carpeta d'arxiu — the project ZIP is written there, not downloaded**
  (`arxDir`, `saveToArxiu`, IndexedDB key `archiveDir`; picked in the same
  dialog as the project folder). Unlike that one this needs **write**
  permission, which is why it is asked for while the export click is still
  fresh: after a minute of translating and zipping the browser no longer counts
  it as a gesture and refuses the prompt outright. Anything in the way — no
  permission, folder gone, disk full — falls back to the download, so the ZIP
  is never lost on the way out. Only the archive; the Word + media pack is for
  handing over and still downloads.
  - **The same session at the same revision replaces its ZIP** (`saveToArxiu`
    with the session id → `arxSameSession`). The name carries revision and
    language, so a second archive under the same name from the same session is
    a re-issue, and a re-issue replaces its own files — no `_2` beside it.
    Drive for desktop keeps the old one as an earlier version of the file.
    Whether it IS the same session is read from the ZIP's `session.json`: the
    name can't say, since two visits can share client, machine and project.
  - **Any other clash gets a suffix** (`arxFreeName`): `…_rev01_ca.zip`, then
    `…_rev01_ca_2.zip` — a different session that happens to share the name,
    or a ZIP that can't be read (counted as someone else's: the safe way to be
    wrong). The busy line names the file when it isn't the plain one.
    Verified with a stand-in folder and real ZIPs: same session twice → one
    file; another session → `_2`.
- **🗄 Arxiva sessions…** (sidebar, `openBulkArchive` → `archiveSessions`) —
  the other half of "Tria què carregar". A list of every session, newest
  first, with project, dates, revision, open/closed and whether it already has
  a current project ZIP; tick the finished ones, and each is archived as its
  **project ZIP** (the same `exportSessionZip` as the menu, one after another,
  in its report's language) and then **deleted from the app** with its Drive
  folder sent to the Drive trash (`deleteSession`, shared with the delete
  dialog). Untick "Esborra-les…" to only archive.
  - A session is only deleted when THIS export stamped a new `zipAt` and
    `zipIsCurrent()` passes — the same test the delete dialog trusts. One that
    failed stays, and the summary says which.
  - A session changed since its last revision still asks for the revision
    number, one dialog per session: that's a decision, not a formality.
  - Works without the archive folder too (tablet): the ZIPs go to Downloads —
    **but then nothing is deleted.** `exportSessionZip` sets `lastZipTo`
    ("arxiu" when the archive folder took the write, "download" otherwise),
    and only "arxiu" lets `archiveSessions` delete. A download is handed to the
    browser and the app never sees whether it arrived whole: on 2026-10-11 a
    project ZIP made on the phone reached Drive with 0 bytes (see `dlBlob`).
    The summary lists those as "Descarregades, però NO esborrades".
- **`dlBlob` revokes its object URL after 60 s, not straight after the
  click.** Desktop Chrome copies the blob on click; Android's download manager
  fetches it later, and a URL already revoked gave a file with the right name
  and zero bytes — every download on the phone, reports included.
  - **`deleteSession` never trashes a Drive folder another session still
    holds** (`folderId`). Two visits used to share a folder by name; binning it
    for one would have taken the other's photos with it.

- **The project ZIP goes to Google Drive by default** (2026-10-12;
  `arxMode`, `driveArxFolder`, `saveToDriveArxiu`, `driveUploadZip`,
  `listDriveArxiu`). Through the API, into the Drive of the signed-in
  account — so it follows the account, works on the phone and tablet, and is
  a write the app can verify: the upload reply's `size` must equal the blob's
  or it counts as not arrived (a short new file is binned) and the ZIP is
  downloaded instead. `lastZipTo` is "arxiu" for it, so bulk archive may delete.
  - Resumable, in 8 MB pieces, with "Pujant a Drive N %" on the export
    button; 308 + `Range` moves the offset on.
  - Same session + same name → the file is REPLACED (resumable PATCH);
    another session's file of that name → `_2`, `_3`… The owner is the
    `appProperties.fslSession` the app writes on upload, so nothing is
    downloaded to find out.
  - **drive.file**: the hand-made `Arxiu` folder is invisible, so it is
    pointed at once with the Picker (`pickDriveArxFolder`, FOLDERS view,
    `setSelectFolderEnabled`), which hands the app that folder; or one is
    made (`makeDriveArxFolder`). Stored in `localStorage['fsl_v6_arxdrive']`
    ({id,name}); unreachable (other account) → forgotten and asked again on
    the next export — asked while the export's click is fresh.
  - The listing for "Tria què carregar" only shows ZIPs the app wrote (or was
    handed); "＋ Altres ZIP de Drive…" opens the Picker for older ones. Listed
    files are stand-ins (`_drive` id) that `importFiles` downloads only when
    their turn comes (`driveStandInToFile`).
  - **The computer's folder stays as a choice** (`localStorage
    ['fsl_v6_arxmode']` = "local"), used only when chosen AND `fsaOK()` AND
    `arxDir`; otherwise Drive. The dialog is now "📁 Carpetes", archive
    choice first, the photo-dialog folder second.
  - Verified against a stand-in Drive: 20 MB in three pieces with progress,
    same session replaced, other session `_2`, a short upload refused, the
    listing and a stand-in turned back into a File. The Picker itself needs a
    real sign-in and was not exercised here.
- **📁 Carpeta del projecte — the file dialog opens where the photos are**
  (`pickMedia`, `fsaPick`, `startDirFor`; sidebar button `btnOutDir`).
  - Drive for desktop mirrors `Outputs` onto a drive letter, so a session's
    photos are already in its own folder on the machine — but `<input
    type="file">` opens wherever the browser last was and cannot be pointed
    anywhere. `showOpenFilePicker` takes a directory handle as `startIn`, so the
    user picks `Outputs` once and the handle is kept in IndexedDB (`kv` store,
    key `outputsDir`, loaded into `outDir` at boot).
  - **The handle is a starting point, never read.** The files come back through
    the pick itself, which carries its own access, so there is no permission to
    request and none to renew. Stepping into the session's subfolder
    (`sessFolderName`) does need read permission on `Outputs`; when that has
    lapsed, or the folder hasn't synced down, or it was renamed by hand, the
    dialog opens at `Outputs` instead — one click away, and better than a
    permission prompt in the way. Verified for all three cases.
  - `startIn` and `id` are alternatives, never both: with an `id` the browser
    reopens wherever it was last, which is the whole problem. `id: "fslMedia"`
    is only the fallback when no folder has been picked.
  - All four media buttons go through `pickMedia(inputId, handler, audio)`,
    which hands the handler the same `{target:{files,value}}` shape the change
    event had, so `handleFiles` and `folUpload` are untouched. Dismissing the
    dialog does nothing; anything else falls through to `<input>.click()`.
  - **Chromium desktop only.** Firefox, Safari and every phone keep the hidden
    input exactly as before — `fsaOK()` decides, and the dialog says so.
- **The archive ZIP carries every revision's documents**, not only the current
  one. Everything at the Drive folder's root goes in — the reports of Rev. 01,
  Rev. 02… each already carrying its number in its name, plus anything dropped
  in there by hand. `session.json` is skipped (one is written fresh) and so is
  any name the zip already holds, which is the current revision: the copy built
  a moment ago beats the copy Drive has from the last export.
  - This matters because **an old report cannot be rebuilt**. Restore the
    session and export, and you get today's data, not March's. Without this the
    archive was born missing the very documents that had been handed over.
  - Only the archive. The hand-over pack is the report and the media.
- **Import takes several files at once** (`multiple` on `#importFile`), because
  an archive is a folder of twenty ZIPs and feeding them in one at a time is not
  a workflow. Sequential on purpose — each ZIP re-uploads its media to Drive and
  twenty of those at once is a way to get throttled — with **one** save to Drive
  at the end and **one** summary alert instead of one per file. A file that
  won't parse is named in that summary and doesn't stop the rest. Re-importing
  is safe: sessions are skipped by id.
  - **⬇ Tria què carregar…** (`fsaArxLoad` → `openArxPicker`, in the folder
    dialog under the archive folder) lists that folder with a checkbox per file,
    size and date, plus Tots / Cap, and loads only what is ticked. **Nothing is
    ticked to start with**: loading is the kind of thing that should only happen
    on purpose. Shown only when a folder is set and the browser has the API.
  - Listing is free: `getFile()` gives size and date without reading contents,
    so a folder of several gigabytes lists instantly and only what you tick is
    ever read. Verified — nothing read until the load button.
  - Both doors — the file picker and the archive folder — go through the same
    `importFiles`, so there is one loop and one summary to keep correct.
  - Permission is asked **on the click**: reading twenty ZIPs takes a while and
    by the end of it the gesture would be long gone.
  - The folder yields **handles, not bytes**. Each file is read only when its
    turn comes, so a folder of several gigabytes never lands in memory at once.
    Names are sorted, so a project with several goes at it arrives in the order
    it was archived; anything that isn't a `.zip` or `.json` is ignored.
  - Verified against a stand-in folder: a stray `.txt` left off the list, name
    order rather than folder order, one ticked loads one, two load two, Tots
    after that reports 3 skipped, Cap disables the button.
- Import JSON **or a session ZIP** (↑ Import button in topbar and on empty screen).
  A ZIP restores the media too: photos and voice notes ride along inside
  session.json as base64, but a video is only ever a thumbnail + a Drive id, and
  an id from another account is useless — so every file under photos/, videos/
  and audio/ is re-uploaded to this account's Drive (matched to its entry by file
  name) and the entries are re-pointed at the new copies. Signed out, the session
  still imports and the stale ids are cleared, with a message saying the videos
  need a re-import once signed in.
- Spare parts render as **columns, not prose**: quantity first (right-aligned,
  the number you act on), then reference, then name — one CSS grid per entry so
  every row lines up. On screen that's it; reports add a header row (QTY / REF. /
  SPARE PART) since they're read by someone outside the app. The balloon position
  and the conjunt › grup context are deliberately not shown — the position means
  nothing away from its drawing and the context repeats the tag. PDF and DOCX
  can't nest a table inside a cell, so they keep the same column ORDER as lines.
- **Replaced or recommended** (2026-10-17): every part carries `st` —
  `"fit"` replaced on this visit, `"urg"` recommended soon, `"prev"`
  recommended as preventive. A part with no `st` (everything saved before) is
  `"fit"`: the machine history already called them all "fitted". `partSt(p)`
  is the only reader. (Two more statuses since: `"quo"` on 2026-10-18 and
  `"inf"` on 2026-11-07 — `PART_STS` holds the five.)
  - **Set where the part is added.** The drawing's quantity panel has three
    buttons instead of "✓ Afegeix" (one tap adds AND says what it is); the
    last one used is highlighted and Enter repeats it (`lastPartSt`, session
    memory only). The typed-in form has a selector, and the edit modal a
    selector per row.
  - **Reports**: each entry's parts table gets a STATUS column (long label,
    `R.pstL`; the PDF measures it per entry, so an all-replaced list gets a
    narrow one). After the entries, `partsSummary(s)` feeds two lists summed
    by reference — replaced, and recommended summed by reference AND priority,
    urgent first, with `R.recNote` explaining the two (`partsSummaryHTML`,
    `pdfPartsSection`, the Word block after the day tables). The client's
    report is the client's copy of the recommendations.
  - **Excel**: sheets Session, Recommended (priority, qty, ref, designation —
    what goes to the company to quote), Replaced, Detail (+ Status column).
  - **Machine history**: "fitted" lists only `fit`; a new list shows each
    recommended part (latest recommendation per ref), done (✓ "replaced on")
    once the same ref is fitted on a LATER entry; open urgent first.
  - Labels added to RPT ca/es/en (`st`, `prio`, `pst`, `pstL`, `partsFit`,
    `partsRec`, `recNote`, `x.sFit/sRec/st/prio`, `h.rec/recOn/fitOn`). Label
    tables cached for the other 26 languages no longer match `sameShape` and
    are re-translated once, at their next export.
- Picking from a drawing has two purposes, same tap, different result
  (`viewerPickPurpose`): **"Pick from drawing"** attaches a structured spare part
  (quantity panel, lands in `entry.parts[]`), while **"Insert part name from
  drawing"** under Description writes `"<denomination> - <reference>"` straight
  into the text. The edit modal is hidden while the viewer is up, so the caret is
  remembered in `textPickCaret` rather than read live; spacing is added only
  where needed (never before `.,;:`) and the box is re-measured on return.
- **Timesheet (`full d'hores`) for the client to sign** — the hours are NOT
  retyped here: they come from the *other* app, **Calendari laboral**
  (`https://txals13.github.io/Calendari-laboral/`), where every day is already
  clocked. The 🧾 chip in the session header (and `↓ Report ▾ → Timesheet`)
  opens a picker of the days clocked between the first and last log entry;
  tick the ones the client signs for.
  - **How it reads the other app's file:** `drive.file` authorises per
    (user, file, OAuth client), and both apps ship the **same CLIENT_ID**, so
    `driveFind(token,"calendari_laboral_data.json",null,"application/json")`
    finds and reads it with no extra scope. A copy is cached in
    `localStorage['fsl_v6_cal']` for offline, and `↑ Import JSON` takes a file
    exported from that app (⚙️ Exporta còpia) if Drive is unavailable.
  - **Day maths ported verbatim** (`tsLegs`) so the two apps never disagree:
    `vi→i` outbound leg, `i→f` on site less the break `p`, `f→vf` back. A day
    clocked only `vi→vf` is one door-to-door journey — all travel, no work.
    Days marked VAC / LD / DC / POS are skipped: nobody signs for a day nobody
    worked.
  - **The chosen days are frozen into `session.timesheet`** (`rows`, `lang`,
    `remarks`, names, signatures, `from`/`to`). Once the client has signed, the
    sheet must not change under them because a day was later edited in the
    calendar — and it means the PDF rebuilds offline.
  - **Signatures are captured on the device** (pointer events on a canvas,
    technician + client). `pad.data()` crops to the ink bounding box: a
    signature stretched to a fixed box reads as a different hand, and the white
    margin was most of the PNG's weight (274 KB → 114 KB per PDF). The PDF
    places it at its own aspect ratio, sitting on the line; unsigned, the same
    empty line prints for signing on paper.
  - **Three languages**, chosen per session: EN / ES / CA (`TSL`).
  - **The columns are chosen per sheet** — chips over the day table toggle any
    of the eleven (`TSCOLS`); Date is locked, since a signed row has to say
    which day it is. Every toggle writes the set to
    `localStorage['fsl_v6_tscols']`, so it becomes the default for the next
    sheet, and **Reset** brings all eleven back. A sheet that has been saved
    keeps the columns it was signed with in `session.timesheet.cols`, even
    after the default changes. The PDF builds its head, widths and totals row
    from that set: drop Destination and the remaining widths scale up to fill
    the page; drop every figure column and the TOTAL label spans the table
    with the day count. Note **Total h stays the day's total (travel + work)**
    whatever is on screen — a total that silently changed meaning with the
    visible columns is the last thing a signed sheet needs. For a
    presence-only sheet, untick Total h and leave Work h as the figure.
  - **The menu entry opens the composer, it does not export.** Alone among
    the formats this one is composed rather than rendered, so `↓ Report ▾ →
    Timesheet…` opens the modal with everything prefilled and `Save & PDF`
    one tap away. It used to export straight off once a sheet existed,
    which handed over the frozen sheet without showing what was in it and
    left no way to redo one from the menu at all.
  - Exports as `timesheet_<base>.pdf`, uploaded to the session's Drive folder
    under that fixed name like the other reports, and **built into the Drive
    ZIP** alongside them.
  - Note: the signature pads are sized **synchronously** right after the modal
    is shown — reading `getBoundingClientRect()` flushes layout. The reflex
    `requestAnimationFrame` never fires in a backgrounded tab and left the pads
    at the default 300×150 and unusable.
- **Two ZIP packs, two jobs** (`exportSessionZip(s, kind)`):
  - **🗄 Project ZIP (archive)** — `<client>_<machine>_project.zip`. Every report
    (html/pdf/docx/xlsx/timesheet), the media, and **`session.json`**, which is
    what makes it importable again — this is the one you close a job with, and
    the one the delete dialog means by "a complete copy exists". Only this kind
    stamps `session.zipAt`.
  - **📦 DOCX + media ZIP** — `<client>_<machine>_docx_media.zip`. The Word
    report and every photo/video/voice note, nothing else. No `session.json`,
    so importing it is refused with "this ZIP has no session.json" — deliberate,
    so a hand-over pack can never be mistaken for an archive. It leaves `zipAt`
    untouched for the same reason.
  - Both take the media from Drive but **build** the reports fresh, and both skip
    loose files at the root of the Drive folder (old report copies, a stale
    `session.json`).
  - **Everything in the folder goes in, not just what the report prints**
    (`isSessionMedia`: the media subfolders, plus an image/video/audio dropped at
    the folder's root — the reports are pdf/docx/xlsx/html/json and never match).
    Photos put there from Drive are there on purpose, to round out what an entry
    says, and they travel with the pack without appearing in the report. What was
    deleted in the app isn't in the folder any more — see below.
- Export: HTML (video playable), PDF (jsPDF + autoTable), DOCX (via docx lib CDN),
  XLSX (spare parts, via SheetJS)
- Reports in Catalan, Spanish or English (see Languages), filenames shown under each photo/video
- Dark/light theme toggle (☀/☽)
- Sync indicator (● Drive green / ● Local red)
- Auto-sync every 30s (skipped if user has unsaved input)
- Rename Drive files when attachment name is changed in edit modal

---

## The log, grouped by day (2026-10-13 — the app, then the reports)
The same information as before, laid out as a work diary (option C of three
the user was shown): `renderLogArea` puts a `.log-day` heading before each
day's entries — weekday and date, the number of entries and that day's own
counters (■ ▲ ✔ ●, only those not zero) — and each entry shows only its time.
The heading is `position:sticky`, so the day stays in view while its entries
scroll past. An outcome's time drops the date when it is the same day as its
entry.

The reports followed the same day (PDF, Word, HTML): a heading per day —
weekday in the report's language (`reportDayTitle`, `toLocaleDateString`),
then "N entries · Problems n · Warnings n · Resolved n · OK n" in words, not
symbols (`reportDaySummary`; ■ ▲ are not in the PDF font) — and one table per
day with an "Hora / Time" column (`R.time`) holding only the time
(`timeOf`) and the photo tag. `dayGroups(entries)` gives each day's run of
indices: the PDF draws one autoTable per day through `drawEntries(G)`, whose
callbacks map the row back with `G[d.row.index]` so the parts table and the
outcome block still land in the right cell; Word builds one table per day
under a `keepNext` heading. An outcome's time drops the date on the same day
(`fixWhen`). The time column is measured on "00:00:00", so the description
gets a little more room. New labels `time`, `entry1`, `entryN`, `noDate` in
RPT (translated tables re-fetched once). The PDF's "Fotos" heading now only
goes where its first row of photos fits — it used to sit alone at a page foot.

## Signature size (2026-10-13)
Signatures were taking up too much of the page. Now, everywhere they are
drawn: report and validation PDF — box 14 mm high, image at most 45 mm wide
(`sigH`, `SIGW`); timesheet PDF — box 16 mm (`boxH`), image at most 45 mm;
Word — row 14 mm (`SIG_MM`), image at most 42 mm; HTML — at most 170 × 44 px.
Always at the signature's own proportions. The Word image had also been sized
in points where docx wants 96-dpi pixels, which made it a quarter smaller
than asked; fixed.

**Same layout everywhere (2026-10-17).** The ink sits just ABOVE the rule,
never on it — the HTML pulled it 2 px over the line and hid it, and the
timesheet PDF put it right on the line; now the PDFs keep 1 mm clear, Word has
57 twips after the image, and the HTML holds it in a 48 px box with 3 px
padding. Under the rule, in the PDF, the timesheet, Word and HTML alike: the
label in grey, then the name in bold on its own line (the PDFs and Word used
to print "Label — Name" on one line). The timesheet's date moved one line down.

**The timesheet's date is the day it was SIGNED** (2026-10-17). It used to be
`generatedAt`, the moment the sheet was saved, so saving or re-exporting it a
week later re-dated the client's signature. Now `timesheet.signDate`: a date
field (`#tsSigDate`) beside the pads that the first stroke on either pad sets
to today (`pad.onInk`), unless it was typed by hand (`tsDateHand`). It prints
under a signature made on the glass, or under both lines when there is no
on-glass signature but a date was typed (signed on paper). Sheets saved before
it fall back to `generatedAt`'s day if they were signed (`tsSignDate`).

**A month on one page** (2026-10-17). `buildTimesheetBlob` shares the room
between the visit data and the signature block (`sigRest`, minus the remarks
and the gaps) among the rows + totals row: the vertical padding shrinks from
1.8 mm to as little as 0.5 mm, then the type from 7.5pt to no less than 6pt.
A short sheet keeps the old spacing. 31 days with all columns, four wrapped
destinations, three lines of remarks and both signatures fit on one A4.

## Report revisions
- **✍ Signa… — the report is signed on the glass, like the timesheet**
  (`openReportSign`, `revSign`, `setRevSign`; reuses `tsInitPad`, pointer
  events, which is what works on Android). Two pads, two names, drawn into the
  PDF, the DOCX and the HTML; when a revision was never signed, the same blank
  line as always comes out, for signing a printout.
  - **The signature belongs to the REVISION, not the session.** That is the
    whole point of revisions: a reissued report is a different document, and a
    signature carried from Rev. 01 to Rev. 02 would put the client's name under
    text they never read. Issue a new revision and the pads come up blank;
    Rev. 01 keeps its signature and re-exports with it. Verified both ways.
  - Signing goes through `ensureRevision` first, so there is one place that
    decides what revision this is, and a signature always has a document to be
    the signature of.
  - `revSign` resolves out of the session's list **by number**, never off the
    `rev` object the export carries: that object was taken before signing, and
    trusting its `.sign` would lose a signature made between issuing and
    exporting — which is the normal order of events.
  - Writing it does not bump `updatedAt`: signing is part of issuing, not a
    change to the content, so it must not make the revision look stale.
  - It is a signature on glass, not a qualified electronic one — the same
    weight the timesheet has always had, and the same as ink on a printout.
- **The client's contact heads everything and starts both signature pads**
  (`session.contact`, `session.contactRole`, `contactLine`). Entered beside the
  client in the session dialog, shown as `Nom · Càrrec` and used as the
  suggested signer name — suggested, because often the contact signs and
  sometimes whoever is on site that day does.
  - It appears in **six places**, and all six are the point: the session header
    on screen (🤝 chip), the PDF, the DOCX and the HTML report headers, the
    Excel's info sheet, and the **timesheet header** — which meant `TSL.meta`
    growing from six entries to seven, since that list is positional.
  - Not translated, for the same reason the client and the machine aren't: a
    person's name and the title they go by, said the way they wrote it.
  - Adding `contact` to `RPT` made every **cached translated table stale**, so
    `labelsLoad` now checks each one against `RPT.en`/`TSL.en` with `sameShape`
    and drops what no longer fits. The next export retranslates that language —
    one call, once — instead of printing `undefined` in a heading.
- A report goes out in **revisions**: Rev. 01, Rev. 02… Each one is a FILE kept
  on Drive, not a snapshot of the data. Editing an entry afterwards does not
  rewrite what was already handed over — what preserves Rev. 01 is the PDF that
  was sent. Snapshotting the content (photos included) at every revision would
  double the storage for little gain.
- `session.revisions=[{n,date,note,issuedAt}]`. `date` is what the report
  prints and the technician can correct; `issuedAt` is when it was actually
  written out, and it is what says whether the session has moved on since
  (`changedSinceRev`). Picking a language or caching a translation deliberately
  leaves `updatedAt` alone, so neither counts as a change — nor should it.
- **The number is decided by the folder** (`nextRevNumber`): the next one is
  after the highest `_revNN_` already in the session's Drive folder. Exporting
  from another device, or deleting a file by hand, would otherwise let the app's
  own count drift from what has actually been handed over. Signed out it falls
  back to the local list and says so in the dialog.
- **When it asks**: only when the session changed since the current revision.
  Rev. 01 is issued silently on the first export ("Primera emissió") — there is
  nothing to compare it with. Otherwise a dialog offers the next number (date,
  defaulting to today, and a note that is required) or a re-issue of the current
  one, which overwrites its own files and keeps the number.
- **The base name is frozen with Rev. 01** (`session.baseName`). Every revision
  of one report has to share a base, or the numbering can't tell that rev01 and
  rev02 are the same document. Sessions exported before this keep their old,
  unnumbered files; the first export after it writes `_rev01_` alongside them.
- **One name for a project: `projName(s)` = CLIENT_PROJECT_MACHINE** (sanitised,
  empty fields left out, `sessio` if all three are). Project before machine
  since 2026-10-12 — it was client_machine_project: folders on Drive are
  renamed to the new order on their next save; report bases frozen at Rev. 01
  keep the old one; old ZIPs keep their names, so a re-archive under the new
  name sits beside them instead of replacing them. It is the Drive session
  folder (`sessFolderName`), the report base and the start of both ZIP names
  (`…_projecte_rev01_ca.zip`, `…_docx_multimedia_rev01_ca.zip`). It used to be
  client + machine + technician for the folder and client + end date for the
  reports, so two visits to the same machine shared a folder — mixed photos,
  and one session's revision count started from the other's reports. Reports
  issued before the change keep their frozen old base, so their numbering
  carries on. Two sessions with the same client, machine AND project still
  get the same name; the archive folder adds `_2` to the ZIP.
- **A folder another session owns is never adopted.** `getSessionFolder`
  finds-or-creates by name only when the session has no `folderId` yet, and
  skips any folder whose id another session holds, trying `_2`, `_3`… A
  session that got a suffix keeps it: the rename-on-edit leaves `NAME_2` alone
  while NAME is still its name. Folders already shared before this stay
  shared (the first session to sync renames it; the other keeps using it).
  The local Outputs lookup uses `folderName`, so the suffix is found there too.
- Stamped on the PDF, Word, HTML, spare-parts Excel and both ZIPs. The timesheet
  stays out of the numbering (it carries its own date and signatures) but its
  file name uses the same frozen base.
- Printed only in the header: `Posada en marxa · Rev. 02 · 25/09/2026`. The
  history lives in the app, under ↓ Informe → Revisions…, where the current
  revision's date and note can also be corrected after the fact.

---

## Export / Report details
- **No share button.** A "✉ Comparteix" bar (Web Share API, offered after
  every download) was built and then removed on 2026-10-10 at the user's
  request: they download the PDF and send it themselves. Don't bring it back
  unasked.
- **HTML:** videos embedded with `<video controls>`, photo+video filenames shown
- **PDF:** real file via `jspdf@2.5.1` + `jspdf-autotable@3.8.2` (unpkg, fallback
  jsdelivr). Printing was dropped: it can't hand the bytes back to JS, so no PDF
  ever reached Drive (an HTML copy was uploaded instead) and it was awkward on a
  phone. Entries go in an autoTable (spare parts appended inside the description
  cell); photos follow in a 3-up appendix so table rows keep a sane height.
- **One report per format per session on Drive:** report copies are uploaded
  under a fixed name (`report_<base>.pdf|html|docx`, `recanvis_<base>.xlsx`) and
  overwrite the previous one. They used to carry a timestamp, so every export
  added another file — a session had piled up 9 xlsx and 4 html, all of which
  ended up in the Drive ZIP.
- **DOCX:** via `docx@8.5.0` library loaded from unpkg.com (fallback: jsdelivr.net)
  - Images embedded as Uint8Array (not base64 string)
  - Cached by the service worker for offline export — see "Service Worker CDN whitelist"
  - **It is built to land on the same layout as the PDF**, because the usual
    route is "export Word → Save as PDF" and the two had drifted apart. Same A4
    geometry (14 mm margins = 794 twips), same measured column widths
    (`entryColWidths` runs against a throwaway jsPDF doc and the millimetres are
    converted to twips, 1 mm = 56.6929), same blocks: the two-column LABEL/value
    meta grid, the counters line, the QT./REF./SPARE PART table, the outcome
    block with its coloured bar, names-only attachments, the 3-across photo
    appendix, side-by-side signature lines and a footer with the id and the page
    number. Rows alternate white / #F9FAFB like the PDF and the HTML — they used
    to be tinted per severity, which was the most visible difference.
  - **What cannot match: where Word breaks pages.** It repaginates with its own
    engine, so a row may land on a different page than in the direct PDF.
  - If jsPDF can't be loaded (offline), the Word report still builds with a
    fallback set of widths.
- **Nothing in the entries table is cut or broken up.** Severity, tag and each
  attachment's file name always read whole on ONE line; the description is the
  only column meant to wrap, and it gets whatever is left.
  - The timestamp column carries the date and the time on separate lines, so it
    only has to be as wide as the longer of the two (it used to be a fixed 26 mm
    for both plus a space). A photo's `[foto]` marker goes on a third line.
  - PDF widths are MEASURED with `doc.getTextWidth`, never guessed: `pdfFitCol`
    gives a column the width its widest line needs, shrinks the text past the cap
    instead of wrapping it, and below 5.8 pt WIDENS the column instead (a font
    floor on its own just brought the wrapping back). Head labels wrap between
    words but head styles beat column styles in autoTable, so a column can never
    be narrower than its longest head WORD.
  - DOCX can't measure, so widths come from character counts (Courier New
    advances 0.6 em → a character is 6 × its half-point size in twips, ~7 for
    bold Arial caps, +6% slack) and the table is `TableLayoutType.FIXED` so Word
    honours them. Tag and attachment font sizes step down together (9/7 pt →
    5/5 pt) until the description gets its 3000 DXA.
  - **No emoji in the PDF**: jsPDF's standard fonts are WinAnsi, and one ▶ or 🎧
    flipped the whole string to UTF-16 — names came out as `%¶\0V\0I\0D…` and
    measured wrong on top of it. The PDF marks a video with `»` and a voice note
    with `•`; DOCX and HTML keep the emoji.
  - **Arabic needs an embedded font** (same WinAnsi wall: a Moroccan address came
    out as `þ•þ®þÐþäþßþ•`). When a report carries Arabic, `pdfArabicFont` fetches
    **Amiri** from jsdelivr and registers it on that document; `pdfFont` then
    picks it per text, so everything else stays helvetica. Amiri on purpose: it
    has Latin as well, so a mixed line ("Rue 12, الدار البيضاء") draws whole —
    Noto Naskh Arabic has no Latin and dropped it silently. jsPDF joins the
    letters into their contextual forms and runs them right-to-left by itself:
    **never call `setR2L()`**, it reverses them again.
    - **Never `{align:"right"}` on Arabic either** — jsPDF anchors the run at the
      wrong end and the address walked off the page. Right-aligning is done by
      measuring (`x + width - getTextWidth(line)`); table cells are left-anchored
      and autoTable is told nothing about alignment.
    - The font has to be set BEFORE `splitTextToSize` or the wrap is measured
      against the wrong glyphs; same for `pdfFitCol`'s column measuring.
    - Only Arabic reports pay for it: ~83 KB instead of ~9 KB, one 430 KB font
      download the first time (nothing is fetched when there's no Arabic). If it
      can't be fetched the report still builds, with a warning that the Arabic
      won't read. Other scripts (Cyrillic, Chinese) are still broken — they'd
      need their own font.
    - Verified by rendering the finished PDF with **pdf.js** and reading it on
      screen; that's the only way to see what a PDF really says.
- **Metadata values wrap** (`pdfMetaBlock`, shared by the report and the
  timesheet). They used to be cut to their first line — `splitTextToSize(...)[0]`
  — which silently dropped the rest of a long one: a full address under UBICACIÓ
  came out halfway. The photo appendix's caption had the same bug and now puts
  the time on one line and the whole file name, shrunk to fit, on the next.

---

## Critical technical lessons learned

### Drive API query strings
**ALWAYS use JSON.stringify() for values** — never string concatenation with quotes:
```js
// CORRECT
var q = "name=" + JSON.stringify(name) + " and trashed=false and mimeType=" + JSON.stringify(mime);
if(parentId) q += " and " + JSON.stringify(parentId) + " in parents";

// WRONG — causes "Unexpected identifier 'and'" syntax error
var q = "name='" + name + "' and trashed=false";
```

### autoTable: footStyles beats columnStyles
`columnStyles[i].halign` styles the BODY cells; head and foot rows take
`headStyles` / `footStyles`, which win. `footStyles` has no alignment of its
own, so a totals row falls back to **left** underneath a right-aligned column
of figures — which reads as a broken table, and is what happened to the
timesheet's TOTAL row. Put the alignment on the foot cell itself:
```js
// WRONG — the column's halign never reaches the foot
columnStyles:{7:{halign:"right"}}, footStyles:{fontStyle:"bold"}
// CORRECT — every foot cell carries its own
foot:[[{content:"173.25",styles:{halign:"right"}}]]
```
Verified by reading the placement back out of the PDF: the figure was drawn at
x=392.5 in a cell spanning 387.4–471.5 (left) instead of x=443.7 (right).

### Video memory management
Never load video files as base64 / data URLs — this causes mobile browser crashes.
Pattern used:
1. Generate thumbnail via canvas (small JPEG, ~20-60KB)
2. Upload original file directly to Drive via multipart upload (streaming, no base64)
3. Store only: `{driveId, name, poster (thumbnail), type: "video"}`
4. Play back via Drive streaming URL: `?alt=media&access_token=TOKEN`

### Service Worker: CDN libraries are cached for offline export (2026-10-17)
Until 2026-10-17 `sw.js` returned early for every cross-origin request, so
jsPDF, autoTable, docx, xlsx, jszip, pdf.js and the PDF fonts lived only in the
browser's HTTP cache: at a plant with no signal a report could fail to export
("No s'ha pogut carregar la llibreria PDF"). Now:
- **Own cache, `fsl-libs-1`**, separate from the shell's `fsl-vN` and kept by
  `activate`, so publishing the app doesn't re-download megabytes. URLs pin
  their version; a version change is a new URL. Bump `LIBS_CACHE` only to purge.
- **Cache-first for unpkg.com, cdn.jsdelivr.net and cdnjs.cloudflare.com**
  (`responLib`); a miss is fetched by the worker in **CORS mode** (`baixaLib`)
  so its status is readable and an error is never stored — a `<script>` asks
  no-cors, whose opaque reply could be a 404 kept forever. All three CDNs send
  CORS headers, and a script runs from that reply all the same. A failed fetch
  falls back to the original request, so the loaders' URL fallbacks still work.
- **Precached on request from the page** (`postMessage("libs")` after
  `serviceWorker.ready`; `precarregaLibs` fetches only what is missing). Not at
  install/activate: while those run the worker doesn't serve the page, and a few
  MB on poor coverage would hold it up. `LIBS` lists each loader's FIRST URL —
  keep it in step when a library or font URL changes in `index.html`.
- Google (auth, Drive, Gemini) is still never intercepted.
- Verified with Playwright and a stand-in CDN: online open → jsPDF, autoTable,
  docx cached; offline reload → all three served from the cache, a PDF with an
  autoTable built and docx loaded; URLs the stand-in answered 404 were not
  stored and were asked again on the next open.

### Auth + file:// restriction
Google OAuth does NOT work from `file://` URLs.
App must ALWAYS be opened from `https://txals13.github.io/field-service-log/`

### Auto-sync wipes unsaved input — so hold the REDRAW, not the sync
Background sync calls `renderAll()`, which rebuilds the visit's DOM and would
throw away whatever is being typed. The first answer was to skip the whole
sync while `hasUnsaved()` (focus in an INPUT/TEXTAREA/SELECT, text in the
composer, pending photos, the edit dialog open, a recording) — and on the
computer the cursor nearly always sits in the description box, so the sync
never ran at all: a visit imported on the phone never reached the computer's
screen (2026-10-12). It also skipped while `isDirty`, so one failed save
stopped syncing for good.

Now (`syncTick`, `scheduleSync`):
- every 30 s it ALWAYS syncs: `saveToDrive()` if there is something to save
  (it reads and merges first, so it syncs too), `loadFromDrive()` otherwise;
- while something is being typed it redraws only the sidebar and sets
  `redrawPending`; the first `focusout` that leaves nothing unsaved redraws
  the rest;
- it also runs on `visibilitychange` → visible and on window `focus`
  (throttled to one every 5 s): a phone app's interval does not run while it
  sleeps, so coming back to it waited up to half a minute.
- **Staying connected to Google** (2026-10-18: "don't disconnect while I have
  a visit open"): the hour-long token used to sign the app out on expiry
  (`getToken` cleared it, `isLoggedIn=false`, red bar). Now expiry only sets
  `needRenew` (orange ● Drive, `refreshSyncDot`); `isLoggedIn`, the data-file
  and root ids stay. A capture-phase `click` listener renews with one shared
  token client (`tokClientGet`, `renewToken`: prompt "", `login_hint` = the
  account, now remembered in the stored token as `email`) when the token is
  out of date or in its last 5 minutes — Google only opens that window from a
  tap. `ensureToken` waits for a renewal in progress, returns null (no popup
  out of the blue) when connected but stale, and only opens the full sign-in
  when not connected at all; `syncTick` skips while stale. Boot with a stored
  but expired token = connected + `needRenew`. A failed renewal shows the
  Reconnecta bar; only "Tanca la sessió" signs out. Tested against a fake
  GIS: renewal on tap, near-expiry renewal, failure → bar, boot state.
- **Playing a video from Drive** (2026-10-18: "a window opens and nothing
  loads"): the player's `src` was Drive with the token in the URL
  (`driveStreamUrl`, `?access_token=`); a refusal or an undecodable file (HEVC,
  common in slow motion) left it black and silent. `openDriveVideo(id,name)`
  fetches `alt=media` with the Authorization header, shows the progress in
  `#mediaVidSt`, plays an object URL (cached in `vidCache` for the page's
  life; aborted if the viewer is closed), and always shows `#mediaDrive`
  ("Obre'l a Drive" — Drive's player transcodes any format). A `<video>` error
  replaces the black box with that advice. A video still in `fileCache` (just
  added here) plays straight from memory. `.media-modal` is a column now so
  the message and the button sit under the video. `driveStreamUrl` remains
  only for voice notes with no local copy.
- **Videos come from the gallery, and big files go up in pieces**
  (2026-10-18): the 🎥 buttons (composer, edit, outcome) lost `capture` and
  gained `multiple` — the browser's recorder has no slow motion and leaves no
  copy on the phone, so a video whose upload failed was gone; now the phone's
  camera app records it into the gallery and 🎥 picks it. `driveUploadBlob`
  (all media) sends anything over 8 MB in resumable 8 MB pieces; a failed
  piece asks Drive how far it got (`Content-Range: bytes */N`) and goes on
  from there, up to four failures in a row with a growing pause — the single
  PUT never got a long video through a phone connection. Tested against a
  fake Drive dropping one piece of a 20 MB file.
- **.html from Drive opens as a page** (2026-10-18): the folder dialog's ↗ and
  the "saved" note used Drive's viewer, which shows an .html as source and
  offers "Open with Google Docs" — the route by which the .gdoc above got into
  the folder. `openDriveFile(id,name)`: an .html is fetched (`alt=media`) and
  written into a tab opened synchronously on the tap (so no popup block;
  `document.write` rather than a blob URL, which also works in the installed
  app on Android); anything else still goes to the viewer.
- **The data file is looked for in two places only** (2026-10-18: "the data
  file shows up as (1)"): the "(1)" in G: was Drive for desktop's local name
  (the previous file, being binned, still held the name when the new one was
  made); on Drive there was one live file with the right name. But
  `listDataFiles` fell back to searching ALL of Drive when the app's folder
  had none, and an old June sample file (10 visits) sat in
  `Field Service Log/data/` — one empty listing and it would have been merged
  back in. The fallback now looks only at the top of My Drive
  (`'root' in parents`), where the first versions kept it. The `data/`
  folder was sent to the Drive trash with the user's OK. Seven earlier data
  files are in the trash, three of them "[]" (10-11, 10-12, 10-18 20:22):
  the duplicate merge worked each time; what made a second file is not known.
- **No manual in the validation report** (2026-10-18): the PDF header's
  "Manual" row is added only when not `V` (validation) — the spare-parts
  manual has nothing to do with a production test. Checked with the real
  P-2026-171: the validation PDF has no manual row, the report keeps it.
- **Drive links from the app, local links in the ZIP** (2026-10-18: "only when
  the ZIP is archived do the links look locally; working in the app, the
  exports link to Drive — both with the folder layout already set"): the
  builders take `opts.local` (`buildReportHTML(..,opts)`, `buildPdfBlob`,
  `buildDocxBlob`/`buildDocxDocument`); `mediaHref(im,local)` = `mediaRel`
  (photos|videos|audio/<name>) or `driveView(driveId)`. Only
  `exportSessionZip` passes `{local:true}` (the ZIP's PDF, HTML and Word,
  both packs); the PDF's Launch rewrite (`pdfBlobLocal`) runs for that copy
  only. The layout is the same in both: a photo's name → its appendix copy,
  the appendix photo and video/voice names → the file. Tested both: the
  app's exports (Drive URIs in HTML/PDF/Word, GoTo to the appendix) and a
  temporary copy forced to local (relative links, 3 Launch actions, Word
  relative targets).
- **Videos wait in a queue** (2026-10-18: "offline videos don't go up — fine,
  but I want to pick the video and have it wait in a queue"): a picked video
  used to be held only in memory (`fileCache`) and, not signed in, refused.
  Now `handleFiles` keeps it in IndexedDB first (`mqAdd`: blob at
  "mq:<qid>", the list under `mediaQueue`; `navigator.storage.persist()`
  asked), the attachment carries `qid` and uploadStatus "queued" (⏳, orange
  `.thumb-up.queued`); the entry can be saved as soon as it is kept, and the
  upload is tried straight away if there is a connection. `mqFlush` (each
  `syncTick`, the `online` event; the count is read at start-up) uploads
  each queued one (`mqUpload`, never twice at once — `mqActive`); success →
  `mediaUploaded`, the qid goes, the blob is deleted and the list keeps
  `{done:{driveId,name}}` until no visit carries the qid — so a stale copy
  of the visit swapped in by a sync still gets the id, without a second
  upload. Not found for a day (entry never saved, video taken out) →
  dropped; taken out of the composer → dropped at once. A queued video plays
  from the queue (`mqBlob`); on another device its ⏳ says it is waiting on
  the device that added it. The sidebar shows "⏳ N vídeos a la cua". The
  manual Drive sync no longer counts a queued video as lost. Tested in the
  preview (offline pick → ⏳, kept across a reload, played from IndexedDB)
  and in a sandbox (failed upload stays queued; upload once, blob gone, list
  cleared; the stale-copy race; the one-day clean-up).
- **Android's back button** (version 2026-10-29 · 1, the user: "when I use
  Android's back button it closes the app"; at the root they chose option 2,
  "press back again to exit"). One section after the m2 sheet code ("THE
  PHONE'S BACK BUTTON"). What is open is READ from the page, not reported by
  the openers: `navLayers()` looks at the 25 overlays in `NAV_BTN` (display
  not none), `#expMenu`, the m2 compose/notes sheet, and on the phone the ☰
  drawer and the open visit. A MutationObserver on style/class (plus click and
  pointerdown) calls `navSoon()` → `navSync()`, which keeps `navStack` in
  opening order (the visit always at the bottom) and pushes or `history.go`es
  back until there is one entry per layer plus a guard. Entries carry
  `{nav:n,navT:<load token>}`; a reload's leftover state is replaced on load.
  popstate (a real back press) closes the top layer with its own button
  (`navClose`: the visit opens the drawer as the root, `navSideRoot`; xe's
  crop and the edit window's part form go first). `NAV_ASK` windows with an
  input/change event or a pointerdown on a canvas since they opened ask
  before closing; a "no" keeps the window and its entry is pushed again. At
  the root: toast `#navToast`, guard off for 2 s (`navArmed`), so a second
  back leaves. The guard alone is pushed only during user activation, because
  Chrome skips entries added without one. m2Show/m2Hide no longer touch
  history themselves. Tested in the preview at 375 px: history, edit with and
  without text (confirm no/yes), ☰ drawer, ↓ Informe → Revisa i signa with a
  stroke on the pad, ⋮ Més, visit → list → toast.
- **The machine history in the project ZIP** (version 2026-10-24 · 5, the
  user: "include the machine history report in the project ZIP as an
  option"). New pick-list item `hist` ("📜 Historial de la màquina (HTML)"),
  the only one NOT ticked the first time (`zpGet` defaults it to false), greyed
  out when the visit names no machine. `buildHistoryHTML(cur,lang)` makes the
  print button's page as a standalone HTML file — `mhRender(…,forPrint)` with
  the visits through `localizeSession` in the report's language, the print
  colours spelled out as CSS variables (incl. `--redbg`/`--orangebg`), footer
  "Generat el …" (`RPT[lang].gen`) instead of "Imprès el". A visit whose
  translation fails goes in as typed; the ZIP never stops for it. File:
  `historial_de_la_maquina_<machine>_<client>.html` (`fileSafe(L.h.title)`).
  Only with an explicit pick (`pick&&pick.hist`): archiving's no-pick ZIP is
  unchanged, and the history does not count toward zipAt. Tested with a test
  copy of the page exposing the builder (the export needs Google sign-in):
  the Albera visits in ca/es/en, and the pick list row.
- **Word: the production-tests table on one line per cell** (version
  2026-10-24 · 4, the user: "Proves de producció is two lines per cell"). The
  ten columns had 2 mm side padding and 7 % widths, too narrow for "REBUIG",
  "100,0 %" or the period, so Word broke them. The table now has its own
  cells: 1 mm side padding, 7 pt values, 6.5 pt upper-case heads (numbers
  right-aligned under right-aligned heads), and widths in mm measured with
  Arial on the longest label/value of ca/es/en, with ~1.5 mm to spare:
  23 · 31.5 · 29 · 15 · 14.5 · 4 × 12 · 21.5. Only the product and the test name can still wrap, when
  they are long. The heading row repeats on a new page.
- **ZIP file times in local time** (version 2026-10-24 · 3, the user: "the
  modified dates of the documents in the zip are two hours behind"). JSZip
  stores each entry's time from the Date's UTC fields and Windows reads the
  DOS time as local, so every file was the UTC offset early. The project /
  Word-pack export sets `JSZip.defaults.date` to now shifted by the local
  offset before building, and puts it back to null in its `finally`.
  Checked with JSZip 3.10.1 read back by Python: 10:09 before, 12:09 after
  (local 12:09, CEST), folders included.
- **Contact phone and email** (version 2026-10-24 · 2, the user: "add the
  contact's phone and email to the client's details"). New session fields
  `contactPhone`, `contactEmail` (the form's Client section, under the
  contact; `input[type=tel|email]` now share the text inputs' styles); the
  header shows "📞 …" (tel: link, digits and + only) and "✉ …" (mailto:);
  `reportMetaGroups` adds them to the Client group when filled, a row's
  optional third element being a link the HTML report uses; the Excel's
  session sheet lists them. Labels `phone`, `email` (ca/es/en). Checked in
  the preview: form, header links, PDF header, HTML links, Word text, Excel.
- **Equipment number and year; the details in three groups** (version
  2026-10-24 · 1, the user: "add the year of manufacture; machine/equipment
  as the equipment's name and another field for its number; reorganise the
  title area if it suits").
  - New session fields `machineNo` and `year` (the visit form, now in three
    sections — Client, Equip, Visita — `.nv-sec`); the header chip reads
    "🔧 name · Nº number · year"; kept in the history record and
    `histSession`; the machine history's N/S prefers `machineNo` over the
    manual's serial. Machine identity is still client + machine name.
  - Labels: `machine` is now "Màquina / Equip" (es/en likewise), new
    `machineNo`, `year`, `gClient`, `gEquip`, `gVisit` (ca/es/en; the other
    languages are translated again on the next export).
  - `reportMetaGroups(s,R,V)` builds the three groups (number, year and
    manual only when there is one; no manual in the validation report).
    Since 2026-11-07 it is `reportMetaGroups(s,R)` and carries no manual at
    all — see "What the client does not get";
    `pdfMetaGroups` draws them in three columns, label over value; the HTML
    `.meta` grid and the Word meta table do the same. `pdfMetaBlock` stays
    for the timesheet. The Excel's session sheet gets the number and year.
  - Checked in the preview with P-2026-140 given a number and a year: the
    form, the chip, the PDF and validation PDF headers, the HTML header, the
    Word text and the Excel rows.
- **Thumbnails tried again and dropped** (version 2026-10-23 · 8): b7a29be
  (· 7) brought the photo thumbnails back into the Adjunts column; the user
  undid it the same day ("I got confused: it would be worse when the report
  has to be printed"). The three files are back as they were at b578a0f
  (· 6): names only, a photo's name jumps to the annex, the annex photo opens
  the file. Only the version number moved on, so devices reload.
- **The report's new look: A · 1 · X** (version 2026-10-23 · 6, the user: "I
  don't like the thick black titles; more room between the signatures and
  the photos; maybe the days set apart, showing which week they're in when
  the report runs 2 or 3 weeks — propose designs", then "A, 1, X" from a
  page of mock-ups).
  - A, headings: `pdfLightHeads(doc[,keepCase])` wraps `doc.autoTable` so
    every table's head is light grey (#F3F4F6), grey bold capitals, a thin
    rule under it (`PDF_HEAD`); the log's own `drawHead` likewise
    (`headW`/`headLines` measure in capitals). The timesheet keeps its own
    case: in its narrow columns capitals broke "ARRIBAD/A". Section titles:
    `pdfH2` (a colour bar at the left, 11pt dark grey) replaces the black
    title + coloured rule; HTML `repH2`, Word `wordH2` (left border), and
    the HTML th / Word `hdrCell` turned light the same way.
  - 1, days and weeks: `isoWeek`, `weekBands(groups,entries,R)` → a band
    before the first day of each ISO week, only when the days span more
    than one week ("Setmana N · Monday – Sunday · n dies · n entrades",
    new labels `week` and `annex` in ca/es/en; the other languages'
    cached tables no longer fit RPT.en and are translated again). PDF: 3mm
    between days, the day bar light (#F9FAFB) with a thin rule, an outline
    round the day when it stays on one page, the band kept with its day.
    HTML: spacer rows and band rows in the one table (columns still line up).
    Word: an exact-height spacer row, the band row (#FFF7ED), the day row.
  - X: the PDF's signatures follow the last section (+16mm) instead of
    `max(y, foot of page)`; the photos open a new page as "Annex · Fotos"
    with "project · Rev. NN · n fotos" (PDF, Word; the HTML puts a rule and
    air before it on screen and a page break on paper).
  - Checked with P-2026-140 stretched to two weeks: PDF (3 pages: weeks 39
    and 40, boxes, signatures after the production tests, annex on page 3),
    validation PDF, HTML in the browser, the Word XML (no dark fills, two
    week bands, spacer rows, six left-bar titles, the annex) — Word itself
    could not be driven here (its COM registration is broken) — and the
    timesheet as rendered on the review screen.
- **The machine history from the first visit** (version 2026-10-23 · 5, the
  user: "I can't find the incidents report", meaning the machine history):
  its chip in the header and the new layout's list item only appeared with
  two visits or more, so a machine's first visit had no way to it.
  `mhChipHTML` now shows "📜 Historial" (+ "· N visites" when more than one,
  + the pending count) whenever `machineSessions` finds the visit — i.e.
  when it names its machine; the m2 item likewise ("només aquesta visita").
  Checked in the preview with P-2026-140 (its machine's only visit): chip
  shown, history opens with its open item and recommended part.
- **No ZIP inside the archive ZIP** (version 2026-10-23 · 4): the earlier
  revisions step copied every file at the folder's root, and the "Word +
  multimèdia" pack saved there (31 MB) rode along in A.V_12345_1111's
  archive (73 MB, photos and videos twice). Root files ending in .zip are
  skipped now.
- **…one document at a time, chosen first; first in the list** (version
  2026-10-23 · 3, the user: "on Revisa i signa I want to choose report or
  timesheet, each on its own; Revisa i signa first in the list").
  - `openReviewSign`: a visit with a timesheet gets `#pvPickBack` (📄 Informe
    / 🕒 Full d'hores, each with "signat" / "sense signar"); without one, the
    report opens straight away. `openReview(kind)` builds that one document
    with its pads (`pvShow`); "Desa i genera el PDF" makes that document's PDF.
    `pvPartTitle` is gone.
  - The entry is "Revisa i signa" and comes first: the top row of the
    ↓ Informe menu (above Revisions…), and the first item of the new
    layout's list, noting "informe signat · full signat" (`tsSigned`).
  - Tested in the preview with P-2026-140: the chooser from both menus,
    each document alone with its own pads.
- **…the same entry for the hours; the timesheet form as it was** (version
  2026-10-23 · 2, the user: "Revisa i signa l'informe should also review and
  sign the hours; the timesheet must stay as before").
  - The timesheet form, its code (`openTimesheet` … `tsCommit`), `tsPads` and
    the #tsSigGrid CSS were restored verbatim from 1a15a10: pads, names and
    sign date are back in the form, and `openTsSign` and the form's button
    are gone. `tsInitPad`'s proportions fix stays.
  - The review screen is built per document now: `openReportSign` shows the
    report with its pads, then, if the visit has a timesheet, the sheet's
    PDF pages (`pvRenderPdf`) with its pads and sign date
    (`pvPadsEl(kind,…)`: ids `pvSig_<tech|cli>_<rep|ts>`, `pvName_…`,
    `pvDate_ts`; `pvInitPads` after layout). `pvCommit` saves each part;
    "Desa i genera els PDF" makes the timesheet first, awaited, then the
    report — two reports saved at once could race on the offline queue.
  - Tested with P-2026-140: both parts shown, all four pads signed, both
    PDFs with the new signatures and the sheet dated 23/10/26; the
    timesheet form has its pads and no review button.
- **Review and sign** (version 2026-10-23 · 1, the user: "first I want to see
  the report, to show it and explain it a little, and if they agree, sign it
  in that same view; then generate it with the signatures. The hours the
  same. Unsigned, I still want to generate them").
  - One screen, `#pvBack` (replaces the report's old `#rsBack` box and the
    timesheet form's own pads): the document in a scrolling view, then the
    two pads, "Desa la signatura" and "Desa i genera el PDF".
  - Report (`openReportSign`, from ↓ Informe › Revisa i signa… and the new
    layout's menu): same gates as an export (`ensureLabels`,
    `ensureRevision` — the signature belongs to the revision), then
    `reportSession` and `buildReportHTML` into a srcdoc iframe; its own
    `.sig` block hidden; the iframe grows to the report's height so one
    scroll runs to the pads; a click on an in-report anchor (photo name →
    appendix) scrolls the outer view. Saved with `setRevSign`.
  - Timesheet (`openTsSign`, from the form's "👁 Revisa i signa", which
    commits first): its PDF (`localizeTimesheet` + `buildTimesheetBlob`)
    drawn page by page with pdf.js; the sign date row is shown, filled with
    today on the first ink unless typed. Saved onto `s.timesheet` with
    saveLocal (not scheduleSave: signing does not mark the visit edited).
    With the calendar not loaded, a sheet already saved is opened as is.
  - `tsCommit` no longer reads pads: the signatures stay with the sheet
    unless rows, remarks, columns or language changed — then a confirm, and
    they are cleared.
  - `tsInitPad` draws a stored signature at its own proportions, centred
    (it was stretched to the pad, and re-saved distorted).
  - Exports never needed a signature and still don't.
  - Tested in the preview with the real P-2026-140: the report shown and
    scrolled to the pads, signed, PDF with both new signatures; the sheet
    shown as its PDF, signed by the client only, PDF with that signature and
    "Data: 23/10/26" under it.
- **session.json is a choice too** (version 2026-10-22 · 4, the user: "I want
  to choose whether session.json goes into the zip; the company I send it to
  doesn't need it").
  - `ZP_ITEMS` gets `json` first, ticked by default (a key missing from the
    stored choice reads as true); the fixed "always" row is gone.
  - `exportSessionZip` writes session.json only when `want("json")`, and
    zipAt needs it as well as the media, the receipts and the revisions —
    without it the ZIP cannot be imported, so it is no copy to delete by.
  - The picker's note says so when it is unticked. Archiving and the delete
    dialog still make the whole ZIP (no pick).
  - Tested in the preview: the row, the two notes, the choice remembered.
- **Choosing what goes into the project ZIP** (2026-10-18: "choose which files
  to export to the .zip, I don't always need the .docx or the .xlsx"): the
  menu's ZIP opens `#zipPickBack` (`openZipPick`) — PDF, Word, HTML, Excel,
  validation PDF, timesheet, media, earlier revisions, manual; session.json
  always, shown ticked and disabled; items the visit lacks are greyed; the
  choice is kept in `fsl_v6_zippick`. OK → `exportSessionZip(s,"project",
  pick)` from that tap (the permission prompts need a gesture). `want(k)` is
  true for everything when no pick is passed — archiving and the delete
  dialog's "export now" still make the whole ZIP. zipAt (the delete dialog's
  "complete copy") is stamped only when the media AND the earlier revisions
  went in: those cannot be rebuilt from session.json. Tested the dialog in
  the preview (greyed items, note, remembered choice, hand-off to export).
- **The PDF's entry table fitted again** (2026-10-18, the P-2026-171 Rev. 05
  PDF: "the format is wrong"): with the thumbnails gone, the Adjunts column
  was still sized as text that never wraps (up to 50mm, shrunk), and the
  per-entry parts table used the long status labels ("Petició de
  cotització", "Recomanat · preventiu") — the name column was left ~2mm wide,
  names broken letter by letter and "RECANVI" over "ESTAT"; the outcome's
  heading ran out of its box. Now: `entryColWidths` gives the attachments
  7.5pt, as wide as the longest name up to 36mm, and longer names wrap (the
  link rectangles follow the same wrap); the entry's parts table (PDF and
  Word) uses the short `R.pst` labels and a reference column as wide as its
  references (≤30%); the PDF wraps the outcome heading (`X.fixHead`). The
  summaries at the end keep the full wording. Re-checked with the real
  P-2026-171 data.
- **Names only; a photo's name goes to the appendix, the appendix photo to
  the file** (2026-10-18: "no thumbnails of photos or videos, only the names;
  the names take you to the photo at the end, and clicking that photo opens
  the file in its folder"): the Adjunts column is text in all three formats —
  `attHasPics`, `imgSize`, the ATT_* sizes, the PDF's `attL` thumbnail
  drawing and Word's thumbnail table are gone; the column is sized by its
  names. The appendix photos are gathered before the table (`shots`,
  `shotOf` img → index). HTML: a photo's name links `#fsl-ph-N`; the
  appendix photo and its caption name link the file (`mediaA`). PDF: column 4
  text is blue; in `didDrawCell` a video's or voice note's line gets its
  relative link (→ Launch), a photo's line is queued in `toShot` with its
  page and rect, and once the appendix has drawn (each shot records `page`
  and `top`) those become GoTo links (`{pageNumber, top}`) — added with
  `doc.setPage`, then back to the last page. Word: photo names are
  `InternalHyperlink`s to a `Bookmark` "fslphN" on the appendix photo's time
  line; the appendix image sits in an `ExternalHyperlink` to the file, as
  does its name (`attRun(a,size,toFile)`). Checked: HTML anchors and ids
  match; PDF 2 GoTo + 3 file links on page 1, 2 file links on the appendix,
  xref exact, no thumbnails; Word anchors = bookmarks, 2 hyperlinked
  drawings.
- **…and they open from their own folder, never from Drive** (2026-10-18:
  "I don't want them opened from Drive; from their own folder, the paths are
  the same, so they can be checked offline"): every link is `mediaRel` now —
  `driveView`, `data-drive`, the HTML script, "↗ Obre a Drive" and Word's
  `{local}` option are gone. HTML and Word link the relative path. The PDF:
  jsPDF only writes URI actions, and Chrome/Edge's viewer prefixes a
  scheme-less URI with https://, so `pdfBlobLocal` rewrites the finished file:
  `pdfLaunchLinks` turns each `/S /URI /URI (photos|videos|audio/…)` into
  `/S /Launch /F <</Type /Filespec /F (latin-1 name) /UF <UTF-16BE>>>
  /NewWindow true` and shifts every xref offset after it by the bytes added
  (and startxref), checking the table's shape first; anything unexpected →
  the jsPDF original. Acrobat Reader and most desktop viewers follow a Launch
  (after asking); Edge/Chrome follow nothing. `mediaRel` also encodes
  ( ) ' ! * so a name like "foto (1).jpg" cannot end the PDF string. Checked
  with PyMuPDF: not repaired, all 23 xref offsets land on their "N 0 obj",
  five Launch links with the right names (accents, parentheses).
- **Videos by name, and files that open from the report** (2026-10-18: "no
  video thumbnails, only the names of the video files in the folder, and open
  in Drive; reading a report from the ZIP, open the videos and photos if
  possible"): `attItems` gives a video no picture (`src` null) and drops a
  video with no driveId (not in the folder, not in the ZIP); every format
  lists videos by name only, and the photo appendices take photos only.
  `attLine` is the one "» name / • name" text. Links: `driveView(id)` and
  `mediaRel(im)` = `photos|videos|audio/<encoded name>`, as laid out in the
  folder and the ZIP. HTML: `mediaA` makes each name (and each appendix
  photo) a relative link with `data-drive`; a small script at the end sends
  the click to Drive unless `location.protocol` is `file:` — so from the
  unzipped archive or the Drive-for-desktop folder the file beside the report
  opens, from Drive or the in-app viewer (about:blank) the Drive copy does;
  videos also get "↗ Obre a Drive". PDF: Drive links (`doc.link`) on the
  thumbnails, the names (blue) and the appendix — not relative ones: Chrome's
  and Edge's PDF viewers turn a scheme-less URI into https://…. Word:
  `ExternalHyperlink` per name (`attRun`); `buildDocxBlob(..,{local:true})`
  for the copy inside the project ZIP links to the relative path, other
  copies to Drive. Tested with the real builders in the preview (links in all
  three, no video pictures, the un-uploaded video left out, PDF rendered).
- **A fourth part status: the client's quotation request** (2026-10-18:
  "another category for spare parts: the client asks for a quotation"):
  `st:"quo"` (💬 Cotització, blue). Not replaced and not our recommendation,
  so `partIsRec` (urg/prev) replaces `!=="fit"` where "recommended" is meant:
  `partsSummary` returns `{fit, rec, quo}`; the HTML, PDF and Word reports get
  a third block (`partsQuo` + `quoNote`), the Excel a "Cotització" sheet
  (`x.sQuo`) after Recomanats; the incidents' "spare part recommended" flag
  and the machine history's recommended list leave quotes out. New labels in
  ca/es/en; other languages' cached tables no longer match RPT.en's shape and
  are translated again on the next export (`sameShape`). The pick panel puts
  the 💬 button next to 🔧 Canviat, before "Recomanat:". Tested the summary,
  the HTML block and the PDF section with real jsPDF.
- **A whole assembly as one part** (2026-10-18: "spare parts: whole
  assemblies, showing only the name and reference, not the list of
  pieces"): each subgrup of the catalog is one drawing = one assembly with its
  own reference (`sg.num`), and its conjunt has one too (`c.num`). In pick
  mode the drawing viewer shows a `#drawSets` bar (`renderDrawSets`, on every
  page render) with "📦 Conjunt sencer" for the drawing(s) owning the page
  (`viewerOwning`, factored out of `resolvePartByPos`) and for their conjunt
  when its reference differs. A tap goes through `confirmAndAdd` like a Pos:
  `setRowOf` builds `{pos:"", ref, cant:"1", denominacio, conjunt, grup,
  page, set:true}`; in text mode it writes "name - ref". `set` is kept on the
  part and in the history record; the app shows 📦 before the name; the
  reports, Excel and summaries need nothing else (name + ref, no Pos).
  Tested with the real 180 catalog (pages 3, 13, 15).
- **An archive that carries its media, and an import that finds it**
  (2026-10-18: "after importing a .zip I can't play the videos — it says I
  have no Drive access"): P-2026-171's archive ZIP was made while its folder's
  contents sat in the trash (the trash fallback since fixed), so the folder
  listing was empty and the ZIP went out with no photo, video or voice note —
  silently, and stamped zipAt. Imported, its videos were set to driveId null
  ("no file to restore"), and the thumbnail said "sign in to play it".
  · Export: after the folder's media, every attachment of the visit not yet in
    the ZIP is fetched by its own id (`driveBlobById`: the trash included); a
    photo or voice note not on Drive comes from its stored data URL; a video
    still missing is named in an alert after the ZIP is saved.
  · Import: a video the ZIP lacks but whose session.json carries a driveId is
    fetched by that id and uploaded to the new folder. Importing a ZIP over a
    visit already here now also repairs it: its videos with no driveId (not
    `err`) are looked for in the ZIP and by the ZIP's id, and the session is
    replaced so the change is stamped; `importFiles` saves when anything was
    restored, not only added.
  · The thumbnail tells "not on Drive — import the ZIP again" from "sign in".
  Tested in the preview with a real JSZip and a faked Drive (trashed, purged,
  in-ZIP and outcome videos; the repair path; the export's fallback). The
  three 171 videos still in the Drive trash are what this recovers.
- **A deletion reaches every device** (2026-10-18: "P-2026-165 and 140,
  deleted on the computer, are still on the phone but not on the tablet"):
  a deletion travelled only by its Outputs folder (binned → other devices
  drop the visit) or by the data file (only reaches a device without the
  visit). These were imported test visits with no folder: the phone, which
  still had them, saw them missing from the file, kept them as `onlyHere` and
  pushed them back; the computer's gone notes took them out again, forever.
  Now the history file carries deletions: `histForget` keeps an archived
  visit's record but adds `gone` = deletion time (never-archived: the `del`
  tombstone, as before); `histMerge` keeps the newest `gone` unless the
  winning record is newer; `histGoneNotes` puts this device's existing gone
  notes into the file (so 165/140, deleted before this, travel too);
  `histApplyGone` (each `histSync` after the merge, and in `loadFromDrive`
  before the reconcile) drops every visit a deletion stamp is not older than,
  writes a gone note `{f:folderId, done:true, at:stamp}` so `goneBlocks` keeps
  data-file copies out, and re-saves. A copy changed after the deletion still
  wins (its record is newer). `histUpsertLive` skips a visit `gone` is newer
  than. Tested with three simulated devices (13 checks).
- **A folder binned in Drive deletes its visit for good** (2026-10-18: "a
  Celler de l'Albera folder I can't get rid of"): reconcile step 1 dropped a
  visit whose folder was in the trash but left no gone note, so the data file,
  which still had it, put it back at the next sync — P-2026-171 kept coming
  back after its folder was deleted by hand. Now that drop also writes the
  note (`{f, done:true, at:now}`), so `goneBlocks` keeps the file's copy out of
  every save; a copy changed after it still wins (`newerThanGone`).
- **A later edit beats a deletion** (2026-10-18, same incident, the real
  cause): P-2026-171 had been archived and deleted on the computer while the
  user kept working on it on the TABLET. The gone note hid every later copy
  for good (same folder), and the leftover fallback above then binned the
  folder's contents under a live visit. Now gone notes carry `at` (the
  deletion's moment; older notes fall back to the visit's history record
  `arch.at`), and `newerThanGone` — a copy whose `sStamp` is later — wins in
  `goneBlocks` (save merge), in reconcile steps 1 and 2, and keeps step 0 from
  binning that visit's folder. Step 3 of the reconcile then untrashes what the
  fallback had binned (`restoreFolderContents`: the folder's trashed children
  this app can see) for any live visit whose folder is in `fsl_v6_leftover`,
  and clears the note. A copy untouched since before the deletion stays gone.
  Tested in a sandbox of `reconcileOutputs` with the incident's exact state.
- **A visit's folder Drive won't let us bin** (2026-10-18: "the computer isn't
  refreshing the folders in Outputs"). Seen on the user's data: P-2026-171 was
  archived and deleted at 12:39; its Outputs folder stayed, and the gone note
  kept `done:false` through every sync, because the trash PATCH failed. The one
  thing that folder had and the binned ones did not: an
  `informe_…_rev01_ca.gdoc`, the copy Google Docs makes when the Word report
  is opened with Docs — a file this app (scope `drive.file`) may not touch, so
  it may not trash the folder holding it (not confirmed against the API: the
  page's token was not to be pulled out to ask). `trashFolderOrContents`, used
  by `deleteSession` and by step 0 of `reconcileOutputs`: on a 403 it bins
  every child the app can see (session.json first, so the visit cannot come
  back), records the folder in `fsl_v6_leftover` with Drive's message, and
  counts as done; the sidebar line asks for it to be deleted by hand, and the
  note clears itself once the folder is no longer listed. Any other failure
  (offline, 5xx) still retries.
- **…without moving the screen** (2026-10-17: "it moves, I tap the wrong
  thing"). Three causes, three fixes: the "Sincronitzant…" bar sat in the
  flow above everything and pushed the screen down and back up — it is now a
  fixed, click-through pill, and the background tick shows nothing at all
  (`syncQuiet` makes `setSyncSt("loading")` a no-op); every tick redrew the
  whole screen even with nothing new — it now redraws only when `sessSig()`
  (aid + each visit's id/stamp/status) changed; and every redraw jumped the
  log to its end — `logCapture`/`logPos` keep the scroll position across a
  redraw (it stays at the end only if it was there, the visit changed, or an
  entry was just added: `logToBottom`). The position is restored at once and
  again in rAF: saving an edit redraws twice in a row, and rAF alone left the
  second redraw reading a fresh 0 (and never runs in a background tab).

- **A visit that started after its own first line** (2026-11-08: "I added an
  older entry to a report and the start date in the title did not change").
  The header's "Inici" was `fts(s.createdAt)` — the moment the record was
  opened in the app, which no entry can move. Add an entry dated before it (an
  older one written up later, an hour corrected by hand) and the report claimed
  the visit began after the first thing in its own log. `sessionStartTs(s)`,
  the counterpart of `sessionEndDate(s)`: the first entry carrying an hour
  (entries are kept sorted by `sortEntries`, so [0] is the earliest; the loop
  only skips one saved without), `createdAt` while there are none. Used by
  `reportMetaGroups` (so HTML, PDF and Word at once), by the Excel's session
  sheet, and by the 🕐 chip in the visit header, which has to agree with the
  report. `createdAt` still orders the sidebar and stamps the history record:
  those are about the file, not about the work. Checked in the preview against
  the real builders, with an entry two days older than the session: all four
  formats moved, the empty visit still falls back, and a first entry saved
  without an hour is skipped.

- **The timesheet opens on the trip, not on the work** (2026-11-08: "the
  timesheet should take the report's start date minus one day and its last
  date plus one day by default — normally the journey is the day before and
  the day after"). `openTimesheet` filled the two date fields from
  `tsRange(active)`, the visit's first and last logged entry, so the two
  travel days had to be typed in on every sheet. `tsDefaultRange(s)` =
  `tsRange(s)` one day wider on each side, via `tsDayShift(iso,n)` (local
  midnight + `setDate`, like `tsCollect`'s own walk, so a month end, a leap
  day or a DST night cannot shift the day; an unparseable date comes back
  unchanged). ONLY the default: `$$("tsFrom").value=T.from||R.from` still
  prefers the saved sheet's own range, which `tsSave` writes, so a trip that
  does not look like this is corrected once and stays corrected. `tsRange`
  itself is untouched — the report's period and the history records still mean
  the work. Checked in the preview by opening the modal: a visit of the 12th
  to the 14th opens 11 → 15, a saved sheet keeps its 13 → 14, and the shift
  holds across a month end, New Year and 29 February 2028.

- **The start, typed in** (2026-11-08: "I have to be able to change the
  visit's start date — I can create the report after arriving at the client, or
  even once I am back home"). The day before, `sessionStartTs` had been made to
  read the first entry instead of `createdAt`; that still guesses, and the
  first entry is not the arrival. `s.startAt`, an optional timestamp written in
  the visit form (`#nStart`, a `datetime-local` under Visita, between the
  technician and the type), now comes first in `sessionStartTs`: typed in →
  first entry with an hour → `createdAt`. Empty is the normal case and the
  field says so, so CLEARING it goes back to the automatic behaviour — which is
  why the form writes `startAt` on both paths (create and edit) and an
  unparseable value is refused rather than silently dropped. `tsRange(s).from`
  is now `sessionStartTs(s)` sliced to a date, so the timesheet's window — and
  the archived history record's `range` — start where the visit does; `.to` is
  unchanged. `createdAt` is untouched and still orders the sidebar and stamps
  the history record. Checked in the preview: the field opens empty, saves,
  reopens with what was typed, clears back to the first entry; all four formats
  print the typed start; the 🕐 chip follows after a save; and the label and
  hint translate in ca/es/en.

### addEntry timeout for EXIF + upload
Photo EXIF reading and video uploads are async. Use a safe timeout:
```js
var waited = 0;
function tryAdd() {
  if (pExif > 0 && waited < 3000) {
    waited += 150; setTimeout(tryAdd, 150); return;
  }
  // proceed with captured values (not live DOM values — DOM may be rebuilt)
  var capturedText = text; // captured BEFORE the wait loop
  // ...
}
```

### Mobile Safari PWA install
Must use Safari (not Chrome) on iOS. Chrome on iOS cannot install PWAs.

---

## Licences (2026-11-03)

A licence is a short signed text the customer pastes in once per device:

    FSL1.<payload>.<signature>

`payload` is base64url of a small JSON — `{n:titular, x:"YYYY-MM-DD", s:seats,
i:id, f:[extres]}` — and `signature` is **ECDSA P-256 / SHA-256 over the
payload exactly as encoded** (the middle part of the token, as ASCII, not over
the re-serialised JSON). The app carries only the **public** key, so a licence
is verified **in the page, with no network**: the app's whole reason to exist is
a plant with no signal, and a licence that needed a server to be believed would
lock a technician out exactly while they were working.

Not Ed25519: WebCrypto only got it in recent Chrome and Safari, and this runs on
whatever Android phone the technician carries. P-256 is everywhere.

### Where things are
- `index.html` — `LIC_ON`, `LIC_PUB`, `LIC_TRIAL`, `LIC_GRACE`, then `licCheck`,
  `licState`, `licStamp`, `licGate`, `openLic`, and `licBoot()` called from INIT.
  Stored in `fsl_v6_lic` (the token) and `fsl_v6_lic0` (the day this device
  first opened the app, which is when the trial starts).
- `tools/llicencies.html` — the issuing tool. Local, offline, sends nothing. It
  makes the key pair, signs licences, verifies one a customer complains about,
  and keeps a register it can export as CSV. **Not part of the app.**
- The **private key** never goes in the repo (`.gitignore` covers
  `tools/*.json` and `fsl-clau-privada.json`). Lose it and licences already
  issued keep working — the public key in the app is what checks them — but no
  new ones can be signed without a new key pair and a new release.
- **Modules (2026-11-18, `nou/` only):** `f` in the payload is the list of
  modules the licence grants — see "Modules granted by the licence" further
  down. A licence with no `f` opens the base app only.
- **Roles (2026-11-21, `nou/` only):** `r` in the payload is who holds the
  device — `tec`, `adm`, `own`; none counts as `adm`. See "Roles:
  administrator, technician, owner" further down.

### On since 2026-11-03
`LIC_ON = true`, `LIC_PUB` holds the real public key, and the first licence is
issued to **Txals**, one technician, until 2031-12-31. Every report now carries
that name in its footer — re-issue the licence with the company's legal name
(and the right number of technicians) and the footer follows, it takes a minute.

The **private key** lives in the `Claus` folder of the user's OneDrive, outside
the repository, and nothing in git points at it. Back it up: without it no new
licence can be signed — though every licence already issued keeps working, since
what checks them is the public key in `index.html`. If it is ever lost, the only
way out is a new key pair, a new `LIC_PUB` and a new licence for everyone.

To issue one: open `tools/llicencies.html`, load that file in step 2, fill in
titular / caducitat / tècnics, *Genera la llicència*, check it in step 4, and
send it with the *Copia el text del correu* button. The tool reads and writes
the same JWK format the key was generated in.

Putting `LIC_ON` back to false disables the whole thing: nothing is blocked and
no footer is stamped.

### What it gates, and what it does not
- Only **starting a new visit** asks. A visit that already exists can be
  written, finished, exported and archived whatever the licence says — never
  stand between a technician and work already begun.
- Expired licences keep working for `LIC_GRACE` days (30), warning in the
  sidebar line, so a renewal that arrives late does not stop a trip.
- No licence on a fresh device → `LIC_TRIAL` days (30) of everything.
- **Seats (`s`) are not enforced.** They cannot be, offline. The number is shown
  and goes on the invoice; it is a contractual term, not a lock.
- The licensee's name is stamped in the footer of **every report** — HTML, PDF
  (centred, both the report and the validation PDF) and Word (a CENTER tab stop
  added beside the existing RIGHT one). That is the real deterrent: a borrowed
  copy signs someone else's name to the work. Note the PDF footer is WinAnsi —
  a titular with exotic characters would flip the line to UTF-16, like ✔ does.
- Anyone can delete the check from a copy of `index.html`. That is not what it
  is for; it is for one paying customer passing the URL to three colleagues.

### Tested 2026-11-03
First with a throwaway key pair: issuing, a good token, a tampered token
(rejected), valid / in-grace / expired / trial-over states, the gate on
«+ Nova», pasting a licence through the modal, and the name landing in the
HTML, PDF and Word footers (checked inside `word/footer1.xml`).

Then again with the real key, which also proves the two implementations agree:
the licence is signed by a Python script (`cryptography`, DER → raw r‖s) and
verified by the app's WebCrypto, and `tools/llicencies.html` loads that same
private key file, signs and verifies. The footer of a report exported from the
running app reads `Txals`.

---

## The Worker (worker/)

`worker/src/index.js` was **lost** — the folder was never committed and `src/`
had been emptied — and was recovered on 2026-11-03 from the source map left in
`worker/.wrangler/tmp/dev-*/index.js.map`. `wrangler.toml` was gone too and is
rebuilt from what the code reads; **check `name` against the Worker that already
exists in the Cloudflare account before deploying**, or it will create a second
one at a different URL.

### It now serves Gemini, and only to a licence (2026-11-04)

`POST /gemini`, `Authorization: Bearer FSL1.…`, body `{model, req}` where `req`
is the Gemini request body verbatim. The Worker verifies the licence with the
**same ECDSA P-256 check as the app** (same public key, same 30-day grace — if
these two ever disagree, a customer gets a licence that opens the app but not
the model, the most confusing failure there is), checks the model against an
allowlist of the only two the app asks for (`gemini-3.8-flash` and
`gemini-3.5-flash-lite`, so a licence is not a licence to spend our money on any model),
caps the body at 20 MB because a ticket can be a whole PDF, and forwards to
Gemini with `GEMINI_KEY`. Gemini's answer goes back untouched, errors included,
so the client parses exactly what it parsed when it called Google directly.

The old `/translate` endpoint is **gone**: it proxied Cloud Translation, which
the app stopped using when the reports moved to Gemini, and it took no licence
— an unauthenticated endpoint that spends money is not worth keeping for
nothing. It is in the git history if ever wanted; the `TRANSLATE_KEY` secret
and the Cloud Translation API can be dropped.

**In the app** (`index.html`): `WK_URL` — empty for now — plus `WK_TRIAL`
(false: trial devices do not spend our Gemini budget) and `wkCan()`. Only
`gemAsk` changed, and it is the single chokepoint every AI feature goes
through: corrector, report translations, day summary and ticket reading. The
order is Worker first when the device holds a valid licence, **the user's own
key as the way out** — it works with no licence at all, and it takes over if
the Worker refuses (401/403) or cannot be reached, because a licence problem
must never cost a technician the corrector in the middle of a visit. With
`WK_URL` empty only the own-key path exists, which is exactly how the app
worked before, so nothing changes until the address is filled in.

The error advice follows suit (`gemHint`): "enable the Gemini API in your
Google Cloud project" is good advice to someone using their own key and
nonsense to a customer who bought a licence precisely so as not to have one.

### Deploying it (checked against Cloudflare's docs, 2026-11-04)

**Node is not installed on this machine any more**, so `wrangler` cannot run
(it was there on 2026-09-21 — the `.wrangler` folder is from then). The
dashboard's **Create application** is now a Git flow (template gallery or
import a repository), so there is no longer a "paste your code here and
create" button. Three ways in, cheapest first:

1. **The Playground** — `workers.cloudflare.com/playground`. A browser sandbox
   you can paste a Worker into and deploy straight to the account; it becomes a
   real Worker with its own `workers.dev` URL. Nothing to install. This is the
   one to use today: `worker/src/index.js` is a single dependency-free ES
   module, which is exactly what it expects.
2. **Point Cloudflare at the GitHub repo** — Create application → import
   `txals13/field-service-log`, root directory `worker/`. Then every push
   redeploys the Worker, which is tidy but couples the page's repo to the
   deploy.
3. **Install Node** (`winget install OpenJS.NodeJS.LTS`), then
   `npx wrangler deploy`. Worth doing eventually anyway: logs, KV and the
   quota work below all want wrangler.

**The name is the URL.** The Worker answers at
`https://<name>.<subdomain>.workers.dev`, and that address is what goes into
`WK_URL`. `wrangler.toml` says `fsl-api` (it said `fsl-translate` back when
translating was all it did). If a Worker for this project already exists in the
account, use ITS name or a second one appears at a different address.

**The secret, after it exists:** Workers & Pages → the Worker → **Settings** →
**Variables and Secrets** → **Add** → type **Secret**, name `GEMINI_KEY`, the
AI Studio key as the value → **Deploy** (the dashboard needs that last click for
it to take effect). Add `ENVIRONMENT` = `production` as a plain variable in the
same place if the Playground route did not carry `wrangler.toml` over — without
it only `https://txals13.github.io` is allowed as an origin, which is the safe
default anyway, so this only matters for `wrangler dev`.

Until `GEMINI_KEY` is set the Worker answers **500 "the service has no key
configured"**, which is the expected first response, not a fault.

Then `WK_URL` in index.html, and deploy the page.

### Modules (2026-11-18)

The Worker forwards a request it does not otherwise read, so a label saying
"this call is a ticket" would be left out by whoever wanted in. It does not ask
what a call is **for**; it looks at what it **carries**: reading a ticket is
the only thing the app does that sends a picture or a PDF to the model (the
corrector, the translations and the day summary are text). `carriesFiles(req)`
looks for `inline_data` / `inlineData` / `file_data` / `fileData` in any part
of `contents` or the system instruction, and without `exp` (or `*`) in the
licence's `f` the answer is **403 "this licence does not include the expenses
module"**. If a base feature ever sends pictures, this is the rule to revisit.
In the app a 403 falls back to the user's own Gemini key when there is one,
as before.

Checked 2026-11-18 by loading `worker/src/index.js` itself as a module in a
preview tab, with the signature check and the call to Gemini stubbed: text
goes through with any licence; a picture (either spelling), a file reference,
`contents` as a single object, and `f` that is not a list are refused without
`exp` and pass with `exp` or `*`; with the real check a made-up token still
gets 401. **Not checked:** the deployed Worker — it is still not deployed, and
`WK_URL` is still empty, so none of this is live.

**Not done yet: a quota per licence.** Nothing counts calls, so one customer
could run up the Gemini bill. Counting needs storage the Worker does not have
a binding for (KV, or the native rate-limit binding); the only brakes today are
the body cap, the model allowlist and the licence's own expiry.

### Tested 2026-11-04, without Node

A stand-in Worker written in Python (same contract, same ECDSA check, same CORS)
with the app driven in the browser against it:

- licence, no key of its own → the corrector goes through the Worker (CORS
  preflight and all) and the Worker logs the licence holder and the model;
- no licence, no key → the Worker is never called and the key modal opens,
  exactly as before;
- licence, Worker refuses, own key present → falls back to Google and shows
  Google's own error;
- licence, Worker refuses, no key → the Worker's message reaches the user.

That also makes three independent implementations of the licence check that
agree: the app's WebCrypto, the Python issuer, and this.

---

## The marked drawing goes with the report (2026-11-06)

Seven commits, documented after the fact on 2026-11-08: `fe22189`, `25648e2`,
`ef19bdf`, `3eb9f5f`, `fdd0480`, `5efb5a9`, `c9d917f`.

### Marking what has been taken off the sheet

Every position tapped in pick mode is washed green over the number
(`.draw-mark`, `MARK_COL`/`MARK_FILL`); `markWholeDrawing` does every balloon on
the page plus the name and number in the title block, because asking for the
conjunt is asking for everything on the sheet.

- The marks are a LAYER over the canvas (`#drawMarks`, positioned and sized to
  it on every paint), not pixels painted into it. The page is re-rendered on
  every zoom and every page turn, and pdf.js cancels a render when the next one
  starts: anything painted into the bitmap is a race against the next redraw,
  and with these sheets it lost.
- A mark is kept as FRACTIONS of the page (`partMark`), so it lands in the same
  place at any zoom, on any device. `markRect` grows the box from the digits
  alone — three pixels across on an A1 shrunk to a phone — to about the size of
  the balloon, never under a fingertip's worth of sheet, and squares it against
  the sheet's aspect ratio.
- `viewerMarks` lives as long as the ENTRY, not as long as the viewer
  (cleared in the entry editor, with `shotBase`), so closing the drawings and
  going back loses nothing.
- What was tapped is marked, NOT every number that reads the same: a parts
  list's quantity column is a stack of 1s and 2s and the sheet came out striped.

### Telling a balloon from the printed parts list

Four commits went into this, each a different idea, and the one that stands is
the last. A balloon is not "a number alone on its line" (a row of balloons along
the edge of a view is not alone) and not "a number with a gap either side"
(balloons sit as close together as list columns). The list is found as a BAND:
its lines by the drawing references printed in them (which appear nowhere else
on the sheet), and where its first column starts by the shape a list has and a
drawing does not — digits in a straight column, one per row, where a balloon
falls wherever its part is. Anything on one of those lines and from that column
rightwards is list, position, quantity, reference and description alike; the
rest is drawing. Not a box around the whole table: one row running out into the
drawing would take every balloon beside it with it. A sheet whose list is too
short for a column to show (one part) is placed by the list's printed header
instead (ELEM. / CTDAD. / Nº DE PIEZA / DESCRIPCIÓN / CAT.), three of those
labels on one line; the lone DENOMINACIÓN of the title block is not a list. The
title block's name and number are marked one box PER LINE: these sheets are
plotted from AutoCAD, which puts every accented character in a text fragment of
its own, and a box per fragment left the name full of holes.

### The sheet as an attachment (`c9d917f`)

Picking the first part off a drawing attaches that sheet to the entry **as one
more photo**, marks and all — which is what lets whoever reads the report see
which part was changed and where it is on the machine.

- One per drawing (`img.drawPage`): picking another part off the same sheet
  redraws it, so the report carries the sheet's last state with every balloon
  taken off it. A replaced shot that had already reached Drive is sent to the
  trash queue, so the folder does not fill up with every state of the sheet.
- Drawn at paper size (`SHOT_W=2000`) in a canvas of its own — NOT a copy of
  the on-screen canvas, which is at whatever zoom the sheet is being read at.
- Rendered with intent `"print"`: a page already rendered for the screen cannot
  be rendered again with the screen intent — the second call never returns.
- Drawn ONCE per sheet (`shotBase`), every later part only repainting the marks
  over the copy in hand; the entry cannot be saved while that runs (`B.busy`),
  so the sheet reaches the report with it.
- No `capturedAt`: the entry takes its time from the photos in it, and when a
  drawing was marked says nothing about when the work was done.
- Uploaded on CLOSING the viewer (`uploadDrawingShots`), not on every tap: a
  drawing is read for several parts at a time and only its last state is kept.
- Named `Dibuix <ref> <name>.jpg` from the owning conjunt, or `Dibuix p. N.jpg`.

### Not here any more: a colour per part

`fe22189` gave every part picked a colour from `PART_COLS`, carried by both the
balloon and its row in the entry's list. `25648e2` removed it for the single
green: the question on the sheet is "have I taken this one yet", and eight
colours answered a question nobody was asking. `PART_COLS`, `partColHex`,
`partColRgba`, `nextPartCol` and `p.col` are all gone — if an old session still
carries `col` on a part, nothing reads it.

---

## What the client does not get (2026-11-06/07)

Four changes that all turn on the same question: what belongs in the document
the client receives, and what only looks like it does.

### Internal entries and internal notes (2026-11-06)

An entry can be marked internal (`e.intern`) and the session has a second
notes field, `s.notesInt`. Both stay in the app, in the project ZIP and in the
machine history, and appear **nowhere** in the client's report: not the row,
not its spare parts, not its photos, and not in the counters at the top.
Before this, what could not be said to the client either went unwritten or
went softened into the general notes, which the client reads, and the next
visit started blind.

The four builders are **not** trusted to filter it themselves. `clientCopy(s)`
returns a shallow copy whose `entries` never held the internal ones and whose
`notesInt` is deleted, and it is the FIRST statement of `buildReportHTML`,
`buildPdfBlob`, `buildXlsxBlob` and `buildDocxDocument`. So no report path can
leak one by forgetting a guard, and a visit with nothing marked comes out
exactly as before. `gemDaySummary` starts with it too — what it writes are the
notes the client will read.

UI: `#btnIntern` (🔒) in the composer's button row arms `composeIntern` for
the NEXT entry only and disarms itself on add — a switch left on would quietly
drop entries from the report. While armed it says so in words, in
`#internBanner`. `#eIntern`, under a "Visibilitat" field in the edit modal,
marks or unmarks one already written. The log shows a `.log-int` badge and a
dashed left border. Before signing, `#pvIntern` says how many internal entries
stay out of this report and whether any of them carries spare parts, which
leave with it.

### The internal report (2026-11-07)

`↓ Informe › 🔒 Informe intern (PDF)` (`fmt==="internpdf"`), shown only when
`hasIntern(s)`. One PDF with every internal entry and the internal notes, so
that what cannot go to the client can still go to somebody.

It reuses `buildPdfBlob` with `opts.intern` rather than duplicating ~300 lines
of entry-table drawing: `var I=!!(opts&&opts.intern);` then
`s=I?internCopy(s):clientCopy(s);` is the single exception to the unconditional `clientCopy` above, and the only
one. `internCopy(s)` keeps ONLY the internal entries, moves `notesInt` into
`notes` and drops `prodTests` (production tests are the client's business).
`V` (validation) is forced off when `I`.

- Never translated: `internLang()` = the app's UI language. Nobody outside
  reads it, and this way none of its text travels to the model. In the ZIP it
  is built from `s`, not from the localized `R.s`.
- No signature block (`if(!I){…}`): it is not a document anybody signs.
- The only way this document can go wrong is by reaching the client, so it
  says so three times: the file is `INTERN_…` (`internFileName`), page one
  carries a red band "ÚS INTERN — NO ENVIAR AL CLIENT", and the same red line
  is stamped in every page footer.
- ZIP: `["intern","🔒 Informe intern"]` in `ZP_ITEMS`, `intern:hasIntern(s)`
  in `has`, built inside `if(archive)` — ticked by default in the project ZIP,
  which is internal documentation, and absent from the Word + media ZIP, which
  is what gets handed over.

### A fifth part status: named, not asked for (2026-11-07)

`st:"inf"` (ℹ Informatiu, grey). Picking a position off the drawing used to
mean ordering it, so there was no way to write "the passador that is wearing
is this one" without putting it on somebody's order. An informative part
behaves like any other INSIDE its entry — listed with its reference, balloon
coloured on the drawing — and appears in none of the three lists the reports
end with, in none of the Excel's order sheets (only `Detall`) and in no
machine history (`if(st==="quo"||st==="inf")return`).

`PART_STS` is now the single source of truth: `partSt(p)` validates against it
instead of listing the states again. Grey on purpose — the other four colours
all mean somebody has to act. In the viewer's confirm bar the ℹ button goes
**last and apart** from the other four, for the same reason.
`hasSetPart` ignores informative assemblies: the fasteners reminder below is
about assemblies that were ordered.

### The reminders that close the parts section

`partsNotes(s,R)` returns them in one place, because each of the four formats
used to write them with its own `if` and they had to stay in the same order:

- `R.setNote` when `hasSetPart(s)` — an assembly ordered whole arrives as the
  maker builds it, and the fasteners and seals inside it have no balloon of
  their own, so reading the drawing is not reading the delivery note.
- `manualNoteOf(s,R)` — which manual the parts were read against, and that its
  latest updates should be checked.

The manual's name **left the report header** on 2026-11-07
(`reportMetaGroups` lost its `V` parameter with it): a manual's file name is
longer than any of the three narrow columns and cost the Equipment group a
line, and the header is for identifying the visit. The name now appears
exactly once in a report, inside that reminder — which is where knowing it is
worth anything — and the `Manual` row left the Excel's session sheet too,
which already prints that same reminder at the bottom.

Because the header no longer carries it, the parts section prints its notes
**even when the three summary lists are empty** (HTML and PDF used to return
early; Word already did this). Otherwise a visit whose only parts are
informative — none of which reaches a list — would say nothing about the
manual they came from. A visit with no parts at all says nothing either:
`manualNoteOf` returns "" unless `collectSessionParts(s).length`, since
nothing was read off any manual.

Verified in the browser with the real builders: the name once in the HTML, the
PDF (text-extracted), the Word (`document.xml`) and the Excel, always after
the parts and never in the header; the validation and internal PDFs unchanged.

---

## Deployment procedure
1. Edit `index.html`
2. In VS Code: Source Control → write commit message → ✓ Commit → **Sync Changes**
3. Wait 1-2 min → GitHub Pages rebuilds
4. Open https://txals13.github.io/field-service-log/ → Ctrl+Shift+R to force reload
5. On mobile PWA: close app completely and reopen (service worker update)

---

## The manual's screenshots (2026-11-08)

`manual.html` shows the app, section by section, and the pictures are MADE, not
taken: `python tools/captures.py` drives a headless Chrome and writes
`manual-img/<name>-clar.webp` and `<name>-fosc.webp`. Adding one means adding a
line to `SHOTS` and a `<figure>` to the manual, not finding a phone.

- **Invented data, never a real visit.** The repository is public and a real
  visit carries the client's name, the serial number of their machine and who
  went. The demo is one maintenance visit to a made-up company, five entries,
  one of them internal — the internal one is there on purpose, because it is
  what makes 🔒 Informe intern appear in the report menu, and that menu is one
  of the pictures.
- **The DevTools protocol, not `chrome --screenshot`.** A headless Chrome will
  not go below about 500 px wide (a Windows window's minimum), so every shot
  came out with a narrow tablet's layout. `Emulation.setDeviceMetricsOverride`
  does 390×844 properly, and with it come two things worth having: a clip
  rectangle, so a shot can be one window or one strip of it, and a real signal
  to wait for instead of a timer. The protocol needs a WebSocket, and there is
  one in `tools/captures.py`, about sixty lines of standard library — a
  dependency on PyPI would have been more code to trust, not less.
  `Emulation.setTouchEmulationEnabled` matters too: without it `handheld()` is
  false and the entry bar shows the folder button where a phone shows the
  camera, which is the opposite of what the reader has in their hand.
- **The async boot is cut out of the generated file.** `_shot.html` is
  `index.html` minus the boot IIFE, because that boot waits on IndexedDB and
  under a headless clock that promise never settles — every shot came out
  saying "Carregant les sessions…". With it gone, the driver sets `sessions`,
  `aid` and `isLoggedIn` and paints synchronously. `_shot.html` is deleted when
  the run ends and is in `.gitignore` besides.
- **All transitions are switched off** in the capture build. The sidebar opens
  with a 0.25 s slide and the camera kept catching it halfway, half off-screen.
- **The timesheet needs a calendar.** Its days come from the Calendari laboral
  file on Drive, and without it the window is an orange error — no use to
  anyone reading a manual. The driver writes three days (out, work, back)
  straight into the `fsl_v6_cal` cache with `saveCalCache`, which is where
  `tsRefresh` looks when Drive has nothing, and it back-dates `calCache.at` so
  the copy is not stamped with today while the sheet says March.
- **Light and dark, always both**, because the manual follows the system theme
  and a dark screenshot on a white page (or the reverse) is a hole in the page.
  The manual picks between them with `<picture>` + `media="(prefers-color-scheme:dark)"`,
  which needs no script — and the manual has none. Note the app themes with a
  `:root.light` CLASS, not a media query, so the driver sets the class; only
  the manual itself reads the system setting.
- **`sw.js` no longer answers a missing subresource with the app.** Without a
  copy and without network it used to serve `index.html` to anything, which for
  an image means the browser draws it broken AND we cache a page of HTML as a
  picture. Now only navigations get that; everything else gets a 503. The
  pictures are deliberately NOT in `SHELL`: they reach the cache the first time
  the manual is read with coverage, and a list of file names to keep in step by
  hand would rot in a month.

---

## Generic tags in the Tag field's own list (2026-11-08)

The Tag field is a free text box, and the list it suggests while you type
(`#tagOptions`, the datalist behind `#tagIn` in the composer and `#eTag` in the
edit modal) now holds `TAG_GEN`: six generic ones, MEC, ELEC, PLC, HID, NEU,
SEG. It used to hold the linked manual's conjunts — dozens of entries, numbers
rather than words, which is not what you reach for when typing a tag, and they
crowded out the one place the generic ones belong.

**Only that list changed.** The DROPDOWNS beside the field (`#tagSel` in the
composer, `#eTagSel` under the field in the edit modal) are the manual's
conjunts exactly as before, shown only when the visit has a manual linked.
Those two are how you tag an entry with a machine section, and they were not
the problem.

You read a word and the field gets a code — `{v:"MEC", l:"Mecànica"}`, the same
split the conjunt dropdown makes between a name and a number. The two halves
are different kinds of thing and are treated as such. The word is INTERFACE: it
goes through `uiT`, so whoever opens the list reads it in their own language
(Mechanical / Mecánica). The code is DATA: it goes into the entry, into the
report and into the machine's history, where it is what groups one visit's work
with another's, so it is the same letters whatever the interface is set to.
Offering "SEG" here and "SAFE" there would have two technicians writing two
different tags for the same thing and the history would stop lining up; the
report translates tags on their way out, like the rest of the text.

---

## The validation report stands on its own (2026-11-08)

Two changes, one idea: the validation report is a different document for a
different reader. The visit's report says what was done; the validation report
says whether the line met the numbers it was bought to meet.

- **Its own signature.** `s.valSign` on the session, written by `pvCommit` for
  the new part kind `"val"`, read by the PDF (`gs=(V?s.valSign:revSign(s,rev))`).
  Not on a revision, because it is not the report's: issuing a new revision of
  the report used to re-sign the validation with it, and signing the validation
  on the spot put ink on a report that was not finished. `openReviewSign` now
  offers up to three documents and hides the ones the visit has not got; with
  neither a timesheet nor a test it still goes straight to the report, as it
  did. `openReview("val")` builds the PDF with `{validation:true}` and shows it
  through `pvRenderPdf`, the same path the timesheet already used, and `pvGen`
  exports `valpdf`.
- **The counter screen, photographed.** `t.shotStart` / `t.shotEnd` on each
  production test, taken under each counter field in the test window. The two
  numbers the whole validation rests on are typed by hand, and a number typed
  by hand is only as good as the hand; the machine's own display behind it is
  what makes it evidence. Drawn ONLY in the validation report (`full`), side by
  side, each inside its box at its own proportions with the time and the
  counter under it — a screen stretched to a frame is a screen you cannot read
  the digits off.

**Nothing in that window appears before it has its size** (2026-11-08: "first
the bottom of the document comes up and then the beginning, it looks like a
screen refresh"). The report's iframe and the PDF's canvases have no height
until they load, so the signature pads laid out at the very top and the window
opened showing the END of the document; a moment later the real height arrived
and everything dropped. The fix is to reserve the height rather than to chase
it: `.pv-wait` puts a `min-height:72vh` on the iframe and on the pages box, and
`fit()` (report) or the end of `pvRenderPdf` (timesheet, validation) takes it
off once there is a real measurement, so whatever grows grows BELOW the fold.
Two things still showed through, both small enough to read as "fine
adjustments" rather than as a jump:

- **The reserve has to be the SCROLL BOX, measured.** 72vh is more than the box
  on a laptop and less than it on a phone, and when it falls short the pads
  peek in at the bottom and then slide away — the same jump in miniature.
  `pvShow` now sets the `min-height` of whatever is still `.pv-wait` to
  `#pvScroll`'s own `clientHeight`.
- **The 4 mm of air at the foot of the iframe fed itself.** Once the iframe is
  taller than its content, `documentElement.scrollHeight` reports the IFRAME,
  so each of the three `fit()` passes added another 4 px and the document crept
  down a step at a time: 760, 764, 768. `fit()` now ignores a difference of 8
  px or less.
- **A button that changes its label changes its width.** The confirmation is a
  few characters shorter than "Desa la signatura", the flex row shares the
  space out again, and all three buttons shuffle a couple of pixels — twice,
  once each way. `pvSaved` pins the button to the width it has with its own
  label before swapping the text.

Measured in the preview, on a 390×844 phone with the new layout: opening leaves
one adjustment, from the reserve to the real height, entirely below the fold
(pads 676 → 763 in a 675 box, scroll never leaving 0); saving moves nothing at
all — 52 samples, pads and all three buttons identical throughout.

**Saving a signature no longer closes the window** (2026-11-08). `pvSave`
commits and then re-enters `openReview(kind)`, so the document is redrawn from
the session as it now stands, with the signature written into it; closing is
the user's, with Tanca. The redraw does not move the page either: `pv.anchor`
makes `pvShow` and every later `fit()` keep the PADS where they are
(`pvToPads`) instead of resetting the scroll to the top, so the signature
appearing in the document above them pushes nothing around — measured at a
constant 409 px through the whole redraw. The report's own `.sig` block had always been hidden in
the preview (an empty pair of rules right above the pads is the same thing
twice) and now comes back as soon as there is ink in it. Re-entering is safe
because `setRevSign` deliberately leaves `updatedAt` alone, so
`changedSinceRev` stays false and `ensureRevision` reuses the revision instead
of asking to issue a new one. The button says so for a moment and both of its
labels go through `uiT` by hand: that runs long after the window was
translated.

They are kept the way an ENTRY's photos are kept: a downscaled copy in the
visit so they show without a network, the full file on Drive. Not the expenses'
way (whole picture in IndexedDB, thumbnail in the visit) — that machinery
exists because a visit can carry dozens of tickets, and here there are two per
test.

---

## The drawings open from the composer too (2026-11-08)

Picking a part while writing the entry is the normal order of things — the
sheet is in front of you — and until now the drawings could only be reached
from the EDIT modal, so you had to add the entry first and reopen it. A `📐`
button now sits in the composer's row beside the microphone, shown only when
the visit has a manual linked.

`drawTarget` ("edit" | "pend") says which of the two the viewer is feeding, and
is the whole of the change: `addResolvedPart` pushes to `pParts` or `eParts`,
`captureDrawingShot` / `putDrawingShot` / `uploadDrawingShots` work on `MB[tgt]`
instead of `MB.edit`, and the capture's "a slower shot must not land on a newer
one" guard checks the target as well as the entry. `rEParts` became
`rPartsBox(boxId, list, redraw)` with one caller each, so the two lists are the
same list.

`addEntry` carries `pParts` onto the new entry and then clears the parts, the
marks and `shotBase`, exactly as `openEdit` does for the entry it opens: the
marks belong to one entry and the next starts on a clean sheet. `openEdit` also
puts the target back to "edit", so the two never cross.

---

## Electrical devices by tag (2026-11-09)

The manual's JSON now carries the schematic's material list
(`tables[kind=electrical]`: tag, builder's ref, designation, maker, type, sheet)
and the sheet → page map (`sheets[]`), both produced by the splitter's
automatic reading. `buildDeviceIndex(cat)` joins them into a flat list of
devices with the page of their sheet; `getDeviceIndex(ref)` caches it per
`manualRef.jsonId`. The entry editor and the composer each gain a button
(`#ePickDev`, `#btnPickDev`, shown with the linked manual like the drawings
ones) that opens `#devBack`, a search modal placed BEFORE `#drawBack` in the
DOM so the viewer opens on top of it: typing filters by tag, designation,
maker, type or reference (tags that start with the text first); **Afegeix**
calls `addDevicePart(d)`, which pushes a part `{pos:tag, ref, cant, denominacio:
"designation · maker type", conjunt:"Esquema elèctric", grup:"Full N", page,
st, dev:true}` into `eParts` or `pParts` by `devTarget` — the same shape as a
drawing's part, so reports, history and the part-status select need nothing
new; **📐 Full** closes the search and `openDrawings(page,false)` shows the
sheet. Enter with an exact tag adds it. `catalogCounts` also counts devices,
and the manuals list and the upload summary show them. Strings are in `UI.es`
/ `UI.en`. The viewer-specific side effects of `addResolvedPart` (marks,
shots) are deliberately not run for a device: there is no balloon to colour.
The search modal has `z-index:120`: `#editBack` comes later in the DOM than the
viewers and paints over them, so the search has to sit above it; **📐 Full**
from the editor hides the edit modal the way a pick does (`pickReturnEdit`) so
the viewer is on top, and `closeDrawings` brings the editor back.
The splitter's automatic reading makes **one conjunt per drawing** (2026-11-09):
a first version hung all 37 drawings from a single "MECHANICAL DRAWINGS"
conjunt, which left the Tag dropdown with one option — the machine — and put
"📦 Conjunt sencer: MECHANICAL DRAWINGS" in the viewer. The conjunt is a
meaningful unit here (the tag, the whole-assembly order), so the splitter now
emits conjunt = grup = drawing.
Not done yet (phase 2): tapping a tag ON a schematic sheet to resolve it.

## The report preview fits the phone (2026-11-09)

On a phone the report inside the signing preview (`pvBuild`'s iframe) is
wider than the frame: the entries table has no-wrap time, severity and tag
columns, and the production-test table has ten columns. The iframe then pans
sideways under a finger that meant to scroll down, and what the user sees is
the left of the page off-screen and the right half blank — reported as "the
mobile app doesn't generate the reports right". The fix is in the iframe's
`load` handler: `html{overflow-x:hidden}` so the frame can never pan, and
`fitWidth()` — called first and from every `fit()` — sets `body.style.zoom`
to clientWidth / scrollWidth (floored to 0.4) when the document is wider than
the frame. `zoom` reflows, so the height `fit()` measures afterwards is the
scaled one. Measured in the preview at 375 px: zoom 0.827, scrollWidth ==
clientWidth, the whole entries table visible. The generated PDF is untouched.

## The filtered report (2026-11-10)

The log's filter box (`filterTxt`, matched by `entryMatches`) can now narrow
the report too. When a filter is typed, the Informe menu shows a checkbox
(`[data-filt]`, state in `expFilterOn`, read on the label's click with a
`setTimeout(0)` so the box has toggled) "Només les entrades del filtre «q»
(n/t)". With it ticked, `exportRep` builds `s` as a copy whose `entries` are
the non-internal entries matching the filter, sets `PF={q,n,t}`, **asks for no
revision** (it borrows `curRev` or a `{n:0}` stand-in), does not re-read the
session from `sessions` (that would drop the filtered copy), and passes
`{partial:PF}` to every builder: `buildReportHTML`, `buildPdfBlob`,
`buildDocxBlob`, `buildXlsxBlob` (which gained an `opts` parameter). Each
prints `partialLine(R,PF)` — the `partial` label of `RPT` ca/es/en, English
for the other languages — as an amber band under the title (HTML div, PDF
rounded rect, DOCX shaded paragraph, XLSX a first sheet named FILTRAT). The
file name gets `_FILTRAT_<filter>`. Counts, incident summaries and parts
lists follow the filtered entries because they are all computed from
`s.entries`. The signing preview ignores the filter on purpose: what is
signed is the whole report.

Same day, two more things. **The filter grew**: beside the text there is now
`logF={from,to,days:{dow:1},sev:{key:1}}`, set from a panel (`#filtPanel`,
opened by the ⚙ `#filtMore` button, which shows a count of the extra criteria)
with two date inputs, seven weekday chips (Monday first, named through
`dayShort` in the interface's language) and four severity chips. Everything is
ANDed in `entryPasses(e)`, the one test the log, the menu row and the export
share; `logFilterActive()` says whether any criterion is set, `filterDesc()`
puts the whole filter into words (menu row, report band, `{q}` of `partial`).
**And the first filtered export came out whole** when the report language
differed from the written one: `localizeSession` returns the visit as stored
(so its translations are cached), not the filtered copy it was handed. The
export now keeps the ids of the entries the filter left and lays the filter
over `R.s.entries` again after translation.

## The desktop composer folds away, as on the phone (2026-11-10)

In the new design (`body.m2`) the phone hides `.input-bar` until `m2-compose`
and shows the quick bar (`.m2-quick`: Foto, Entrada, Veu). The desktop kept
the composer always open under the log; the user wanted it the phone's way.
All of it is CSS in the `@media(min-width:701px)` block: `.m2-quick` is shown
as a row of three buttons (the others of the bar hidden); the composer's own
parts — `#pThumbs`, `#pParts`, `.input-row`, `#internBanner` — are hidden
unless `body.m2-compose`; when composing the quick bar hides, the sheet
header `#m2CompHdr` (✕ Entrada nova) shows inline (its `#m2Add` hidden, the
row's own ↵ Afegeix stays) and the box opens IN PLACE, not over the screen.
The general and internal notes stay visible either way. The JS is the
phone's: `m2Ent` → `m2Show("compose")`, `data-m2close` → `m2Hide`, and
`addEntry` folds it. The classic design is untouched.

## The text filter: by words, over the parts too (2026-11-10)

`entryMatches(e,q)` used to look for the whole phrase in the text, the fix,
the tag, the severity and the time. Now `entryHaystack(e)` joins all of that
plus every part on the entry (`pos`, `ref`, `denominacio`, `conjunt`, `grup`
and the status label `PST_APP[partSt(p)]`), the resolution's parts, and the
names of the entry's and resolution's files, normalised with `devNorm` (no
accents, lower case); the query is split on whitespace, normalised the same
way, and every word has to appear somewhere (AND). `highlightText` marks each
word (case-insensitive, accents literal), and `partsBlockHTML` highlights the
reference and the name in the log's parts line. The cross-session search and
the filtered report use the same function, so they gained the same reach.

## A photo from another day says so (2026-11-10)

An entry takes its photo's capture time (`capturedAt`, from EXIF or
`lastModified`), so a photo added days later lands on the day it was taken.
Right, and worth being told as it happens. `renderThumbs(bk)` now compares
each image's day (`isoDayOf(capturedAt)`) with `photoDayRef(bk)` — today in
the composer, the entry's own day in the editor and the resolution — and
for each photo off that day puts a `.thumb-date` badge (dd/mm) on the
thumbnail and one `.thumb-warn` line under the thumbnails
(`photoDayWarn`): the dates, how long ago ("fa 3 dies", "ahir"), how many
photos per date, and what will happen (the entry takes the photo's date; in
the editor, unless the time was set by hand). Strings in `UI.es`/`UI.en`.
Audio chips are left out of the comparison.

## Reports without a connection land on the device (2026-11-11)

Two things from the airplane-mode test on the phone. (1) The PDF came out and
the Word did not — "the Word library could not be loaded" — and nothing in the
app could say beforehand whether the worker had managed to keep every library.
`sw.js` now lists each library with what it serves (`LIBS` = `[url, what]`),
answers the page's `"libs"` (download what is missing, then reply) and
`"libs?"` (reply only) with `{fslLibs:{missing:[…],total}}`, and the page
(`libsAsk`, `libsLine`) shows it in the sidebar under the account: "📦 Informes
sense connexió: tot a punt en aquest aparell", or "⚠ Per fer informes sense
connexió falta baixar: Word · Baixa-ho ara". Asked at start-up, on `online`,
and from `libFail(msg)`, which replaced the seven "could not load the library"
alerts and adds, when offline, how to get it. (2) A report made offline was
stuck in the app until the connection came back. `saveReport` now also
`dlBlob`s the file when it did not reach Drive (offline, signed out, or the
upload failed), and the note says so; the queued copy still goes up later. The
project ZIP (`exportSessionZip`) no longer needs Drive when `navigator.onLine`
is false: `token` stays null, the Drive folder listing is empty, the media come
from the visit's own copies and from the device's upload queue (`mqBlob` — new
for entry videos; tickets already did), the earlier revisions and the manual
are skipped, `zipAt` is not stamped, and the ZIP is downloaded with a note that
names what only Drive had. Online and signed out it still asks to sign in, as
before. Tested in the preview with `navigator.onLine` forced false: PDF, Word
and the project ZIP (docx + html + pdf + session.json) all downloaded.

Same day, from the phone: in airplane mode the ZIP still asked for its Drive
folder and nothing was downloaded. Two reasons. The phone was running the
previous build (offline it cannot fetch the new one; the version is now
`2026-11-11 · 1` so the sidebar tells). And `navigator.onLine` is only
reliable when it says false: with the Wi-Fi radio on and no internet it says
true, and every Drive call then fails slowly. `netReach()` — a four-second
no-cors ping to `www.gstatic.com/generate_204`, cached ten seconds, never
intercepted by the worker — now decides in `reportToDrive` and in the ZIP's
gate; `navigator.onLine===false` short-circuits it. The user then asked for
the same for "every document that can be downloaded", the three of Revisa i
signa first: nothing more to build, every one of them already ends in
`saveReport` (`pvGen` → `exportTimesheet` / `exportRep(s,"valpdf"|"pdf")`;
the internal PDF, the HTML, the Excel of parts and of expenses, the hand-over
ZIP too), so the download-when-no-Drive rule covers them all; the archive ZIP
and the JSON backup were downloads already. Only the machine history's 🖨
Imprimeix is a print dialog, not a file.

## The machine counters suggest their moments (2026-11-10)

`openCounters` used to open the two "Data i hora" fields empty, and a number
typed with no time took "now". Now `ctrSuggestTs(k)` gives the arrival
reading the visit's start (`sessionStartTs`) and the departure reading the
last entry's time (now, with no entries); an empty field opens with it, a
number typed with no time takes it, and two buttons beside each field —
Inici / Final (the suggestion, with its full time in the tooltip) and Ara —
set it in one tap. A time already saved is kept, like the timesheet's range.

## An entry before the typed start moves the start (2026-11-10)

`sessionStartTs(s)` used to return `s.startAt` whenever it was set. A visit
with "Inici de la visita" typed and then an entry dated earlier — a photo from
25/08 added in November, with its own day — kept the typed start, so the
report's Inici and the timesheet's first day ignored the earliest entry. Now
the typed start wins only over a LATER first entry; an earlier one pulls the
start back to itself. Everything that reads the start (`tsRange`, the report
header, the visit clock) follows. Two places had to be told separately: the
timesheet, whose SAVED range used to win outright (`T.from||R.from`) and now
only wins where it is wider (`T.from<=R.from`, `T.to>=R.to`), so a sheet saved
before the earlier entry opens from the new start; and the visit form, whose
"Inici de la visita" field now shows the start in force (`sessionStartTs`)
when something was typed, not the typed value itself.

## The timesheet opens on the intervention's own dates (2026-11-10)

`tsDefaultRange(s)` now returns `tsRange(s)` as it is — the visit's start day
and the day of its last entry — and no longer widens it by a day on each side
(the 2026-11-08 default described above). The user asked for the work's own
dates; a sheet that needs the travel days is widened by hand, and the saved
range still wins on reopening. `tsDayShift`, which only served that widening, is gone.

## The written language is the app's (2026-11-10)

`writeLang(s)` returns `uiLang()` (ca/es/en, the interface language) and no
longer reads `s.writeLang`; the "Escrit en" row of the Informe menu is gone.
The reasoning: whoever writes in Catalan has the app in Catalan, and a row
that defaulted to Catalan whatever the interface said had to be set by hand
on every visit or produced a needless translation. `setWriteLang` and the
`data-wlang` handler remain (nothing renders them). A `writeLang` stored on
old visits is ignored. The same evening, `reportLang(s)` stopped defaulting
to Catalan: a visit with no chosen report language gets `uiLang()`; a chosen
one (`s.reportLang`, set by the chips) stays. The timesheet's own language
(`s.timesheet.lang`) still defaults to Catalan: it is the signer's language,
not the technician's. Everything that compares the report language with the
written one (`localizeSession`, the closes-quotes, `trPick`) follows.

## The schematic says which schematic (2026-11-10)

A device added with ⚡ is a part like any other in the report, and the parts
section already says which MANUAL the parts were looked up in. The devices did
not come from the manual: they came from the EPLAN schematic bound inside it,
which carries its own name and its own revision, and a contactor ordered off a
schematic one revision behind the cabinet is the wrong contactor.

- `catSchematic(cat)` reads `cat.schematic` — `{name, rev, date}`, the block
  documented in INTEGRATION.md — and falls back to the electrical table's own
  `name`, typed by whoever marked the extraction up, which is the nearest thing
  the JSON has today and is still a name a person chose. The revision can only
  come from the block. It is stored on the manual index entry (`sch`) and
  carried onto `manualRef`, so a visit linked before the block existed simply
  has none.
- `devNoteOf` joins `partsNotes`, after the manual's own note, whenever the
  visit has any part with `dev`. Two labels, not one with a hole in it:
  `devNote` names the schematic, `devNoteAny` does not, because the warning is
  worth making either way — the point is "check the revision", and that stands
  whether or not we can say which document to check. Both are in the three base
  languages and ride the label translation to the other twenty-six, like
  `manualNote` and `setNote`.
- The manual manager shows it beside the device count, so the name and revision
  are visible where the import happens and not only in a report.

**The splitter writes the block** (same day, in `recanvis-splitter`): three
fields under the sheet map, filled with the same 🎯 as the machine's data
sheet, the pointer opening the first schematic page the map found — which is
where the title block is. Deliberately NOT read automatically like the sheet
numbers: a sheet number is always in the same slot of the title block, while
what the name and the revision are CALLED there changes with the language and
with who drew the schematic, and guessing wrong puts a false revision on a
report. The block only travels when something has been written in it, so a
catalogue made before this still arrives without one and the fallback holds.

---

## The footer says which document, not which record (2026-11-11)

Every report's footer printed `ID: <session id>` on the left. It told whoever
reads the report nothing — it is the app's own key, with no reader outside the
app — while the two things that DO identify the copy in their hands, the
project number and the revision, were only in the file name. So the footer now
prints `reportStamp(s,R,rev)`: the project, a middle dot, and the revision.

- The revision label comes from `R.revLbl`, the REPORT's language, not `revNo`,
  which goes through `uiT` and would print the interface's — this is on the
  client's copy.
- The timesheet has no revisions, so it passes no `rev` and prints the project
  alone.
- The id is not lost: it is in `session.json`, which is what the app reads back
  on import, and that is the only reader it ever had.

Changed in all four footers at once — HTML, report PDF, timesheet PDF and Word
— because they are the same line in four vocabularies and a footer that
disagrees between formats is a footer nobody trusts. The validation report and
the internal report come out of the same `buildPdfBlob`, so they were carried
along with it.

Then the rule was taken to **everything that can be downloaded** ("de fet, per
tots els documents que es puguin descarregar"), which meant the three without a
footer at all. What they were missing was not the project — the parts Excel's
session sheet already had it, and adding it again only put it in twice, which
is what the first attempt did and had to be undone — but the LICENCE HOLDER,
which every footer carries and which says who made the document:
`licStamp()` at the end of the parts Excel's session sheet, under the export
date in the expenses Excel's summary, and on the machine history's last line
beside the day and the technician. Guarded everywhere, as in the footers: no
licence, no empty line. Checked by building each
and reading the text back: the HTML's `.ft`, the PDF's last line through
pdf.js, and `word/footer1.xml` inflated out of the .docx.

---

## Test data
`fsl_demo_data.json` — 10 sessions, 100 entries, 66 synthetic photos
Sectors: automotive, pharma, steel, food, logistics, wind energy, chemical,
textile, printing, EV batteries
Import via ↑ Import button in the app.

---

## Google Cloud Console access
https://console.cloud.google.com/
Project: field-service-log-500615
To add test users: APIs & Services → OAuth consent screen → Test users → Add users

---

## Things NOT yet implemented (potential future features)
- Sharing sessions between multiple users (each user has their own Drive)
- Publishing the OAuth app (currently in Testing mode, max 100 test users)
- Native iOS/Android app (currently PWA only)
- Session filtering/search in sidebar
- Batch export of multiple sessions
- QR code for quick access URL sharing

---

## The redesign is built in `nou/`, beside the app in use (2026-11-13)

**Rule: the redesign does not touch the root `index.html` / `sw.js` until it is
operational.** Both apps exist meanwhile:

- the app in use, at the root: `https://txals13.github.io/field-service-log/`
- the redesign, in `nou/`: `https://txals13.github.io/field-service-log/nou/`
  (locally `http://localhost:8420/nou/`, same `static` server)

`nou/index.html` started as a copy of the root file of 2026-11-11 · 1, and
`nou/sw.js` as a copy of the root worker. A git branch would not do: Pages
publishes `main` only, so the new one could not be tried on the phone.

**The design** is the Claude Design canvas "Field Service Log — nou disseny",
page "Proposta B" (navy, white cards, timeline): phone screens B01–B31, the
desktop boards B32–B33 and the A4 report pages B34–B40. **ONE structure for
every device** (decided 2026-11-13): the canvas's third page, the study that
splits the app into a plant mode and an office mode chosen by `handheld()`,
is NOT being built. A separate plant version for Android is a maybe, for later.

**What the copy changes, and nothing else yet** (all at the top of the script):

- `SEPARAT = true` gives everything the copy keeps another name, because
  browser storage goes by origin and Drive by account, never by folder — left
  alone it would read and write the real visits:
  - localStorage prefix `fsln_v6_` (was `fsl_v6_`; every key goes through `LSP`)
  - IndexedDB database `fsl-nou` (was `fsl`; `IDB_NAME`)
  - Drive folder `Field Service Log (nou)`, data file
    `field_service_log_data_nou.json`, history file
    `field_service_log_history_nou.json`
- The licence, the trial's first day, the Gemini key, the interface language
  and the theme are copied ONCE from the old keys (read only), so a device
  needs nothing typed again.
- Title and manifest name "Field Service Log · nou" / "FSL nou", navy icon and
  theme colour, so the two installed apps can be told apart on the phone.
  **Since 2026-11-15 the manifest and the icon are files** —
  `nou/manifest.webmanifest`, `icon-192.png`, `icon-512.png`,
  `icon-maskable-512.png` — see "Installing both on the computer" below.
- `APP_VERSION` reads `nou · <date> · <n>`; the manual button opens
  `../manual.html` (the manual still describes the old app).

**The worker shares its cache names with the root one, on purpose.** Caches go
by origin, and the root worker deletes, on activate, every cache that is not
`fsl-v2` or `fsl-libs-1`. With names of its own, every new version of the old
app would leave the new one with nothing to open offline. Sharing mixes
nothing — the keys are full URLs — and the report libraries are downloaded
once for both. Consequence: **if the root `sw.js` ever renames its caches,
`nou/sw.js` has to follow.**

**While both exist:** the root app gets fixes only, and each fix has to be
carried into `nou/index.html` by hand (the two files diverge from here).
Manuals uploaded to the real Drive folder are not seen by the copy: it has its
own folder.

**THE SWITCH WAS MADE ON 2026-11-23 (version `2026-11-23 · 4`).** The user:
"I have decided we go on working in the new one only; I want the whole
switch." Everything above this line about two apps side by side is history.
What is true now:
- **The app is the root `index.html`** (+ `sw.js`, `manifest.webmanifest`, the
  three navy icons): the file that used to be `nou/index.html`. ALL work goes
  there. `APP_VERSION` no longer carries "nou · ". `tools/i18n_check.py` is
  run on `index.html`.
- `SEPARAT = false`: it reads and writes the real data — localStorage
  `fsl_v6_`, IndexedDB `fsl`, Drive folder "Field Service Log" with
  `field_service_log_data.json`, `…_history.json`, `…_empresa.json`,
  `…_usuaris.json`. The company's settings and the people list that were
  published while testing lived in the "(nou)" folder: the administrator
  publishes the settings again, and each device puts itself on the list.
- **The visits made in `nou/` were tests (his answer) and stay behind**,
  untouched and unread: the `fsln_v6_` keys, the `fsl-nou` database, the Drive
  folder "Field Service Log (nou)". Only a device's SETTINGS come over, once
  (`NOU_KEEP`, flag `fsl_v6_fromnou`): licence, technicians' licence, device
  name, Gemini key, language, theme, the expenses and camera switches, the
  timesheet columns… and the company's empty expense sheet from IndexedDB
  (`nouTplCarry`, flag `fsl_v6_fromnou_tpl`; the old database is opened
  without being created). NOT the sign-in (`tok`, `root`), the archive folder,
  `cfg`, the people list or any queue: they point at nou/'s own Drive data.
- **`classic/` holds the old app** (index, worker, manifest "· clàssic", amber
  icons), as the way back. It works on the SAME data as the app — same keys,
  same database, same Drive file — and knows nothing of roles, entry-by-entry
  merges, assignments or prepared visits: opened beside the new one it can
  overwrite a colleague's entries. An emergency exit, not a second app. Its
  worker shares the cache names with the root one: rename both or neither.
- **`nou/` is a redirect** to the root (it keeps `?perfil=…`), and `nou/sw.js`
  is a worker that only removes itself: it deletes the `/nou/` entries of the
  shared cache, unregisters and reloads its pages. A device with nou/
  installed lands on the root app in a browser frame: uninstall it and install
  the root one.
- **The manual (`manual.html`) was rewritten for the new app on 2026-11-23**
  (asked for right after the switch). Same 19 sections plus a new 18,
  "Treballar en equip" (roles, company settings, the technicians' licence,
  users, assignments, prepared visits, two people in one visit, moving to
  another Google account); every "barra lateral ☰ / ↓ Informe / capçalera de
  la visita" became the place the thing has now (Menú, the ⬇ and ⋮ of the
  visit, the card's tabs); section 10 says the hours live in the visit and no
  longer mentions the Calendari laboral, which is the user's private bridge
  and not part of the product; section 12 has the company's own sheet and "it
  does not replace the tickets". The labels were read off the running app
  screen by screen, not from memory.
  `tools/captures.py` drives the new app: eleven shots (inici, menu,
  visita-nova, visita, menu-visita, registre, entrada-nova, entrada-editar,
  menu-informe, full-hores, usuaris), light and dark, with an example licence
  that carries `exp` and `ts` but NOT `cal`, so the calendar button never
  shows in a manual. Each shot's height is set by hand to the content.
  The old `barra-lateral-*` pictures and three stray `*-MSItxals13.webp`
  copies (sync conflicts carrying the computer's name) were removed.
  Not re-verified against the app, kept as the old manual had them: the text
  of sections whose windows did not change (parts and drawings, the folder
  window, the report's layout, production tests, the expense form, archive).
Checked in the preview: a visit made with the old app at `classic/` (client,
contact, one entry) opens whole in the app at the root; an entry added there
shows back in `classic/`; a device with nou/ settings gets the licence, the
name, the theme and the expense sheet, not the sign-in nor nou/'s test visit;
a device that never used nou/ is not left with an empty `fsl-nou` database;
`nou/?perfil=t9` lands on `/?perfil=t9`; the removing worker takes out only
its own cache entries. **Not checked — and this is the part that matters:**
the real data. The new code has never read the real Drive file nor a real
device's database; nothing was tried signed in, on a phone, or with the
installed apps updating themselves. GitHub Pages serves pages for 10 minutes
from cache, so a device without the worker may show the old app that long.

**"Què queda obert" by role, and a point closed from the office (versions
`2026-11-23 · 5` and `· 6`).** The user first: "in the 'Què queda obert'
section, as a technician only their projects. The administrator sees them all
and can also close points and sign a new revision. If you see a better system
we talk about it." Then, the same day: "On the first point I was wrong: I do
want a colleague's to show when they are the same machine's, when the
administrator attaches the file and assigns it. The office note seems the
best way to me."
- **Who sees what** is therefore the rule from before `· 5`, kept for good:
  a technician's list (and the "Problemes oberts" count) is what is open in
  their own visits AND on the machines they have a visit on, a colleague's
  and archived visits included — a visit sent to them on a machine brings
  that machine's open points with it. A row that is not theirs says whose it
  is. The administrator sees everything, each row with its technician. Left
  from `· 5`: the history record carries `tech`.
- **Closed from the office** (`offOpen`, `#offBack`): whoever is not a
  technician closes a point with who, when and how it ended, from the "✔
  Tanca'l" beside each row of "Què queda obert" or from the block "Des de
  l'oficina" on top of a machine's history (`offBlock`: every open point of
  the machine, and what the office closed, each with "Desfés"). Nothing of
  the visit is touched — no revision, no signature, the delivered report
  stays what it was — and it works for an open visit, a closed one and an
  archive record alike.
  It lives in the history file: `hist.office["<visit>|<entry>"] = {s, e, at,
  by, text, mod[, del]}`; `histMerge` keeps the later `mod`, `histSig` counts
  it, `histLoad` no longer drops it. `closedRefs()` hands a note over as if
  it were the closing entry of a later visit (`offEntry`, `office:true`), so
  every "is this still open?" agrees. The history writes "closed on … · from
  the office (who) · how"; those three words come from `OFF_W` (ca/es/en,
  English elsewhere), NOT from the report tables, which must not grow a key.
  The visit's Incidències tab says "Tancada des de l'oficina".
  **No report prints these notes** — not the visit's own, on purpose, nor the
  next visit's: when it was put to him I had listed "the next visit's report"
  among the places it would show, and that part is not built (it means
  touching the report builders); told him.
  A device still on an older version rewrites the history file without
  `office`; the notes come back when a device that has them syncs again.
The other way stays what it was: reopen the visit, "Afegeix com ha quedat",
new revision, signed in "Revisa i signa".
- **Fixed in `2026-11-24 · 1`** ("the technician still sees all the
  incidents; I want them to see only their machine's"): an ARCHIVED visit is
  a history record with no technician's name, a visit with no name is
  everybody's (`sessMine`), so every archived visit's open points reached
  every technician whatever the machine — and his real data is mostly
  archived visits. My test of `· 6` had given its archived record a name and
  missed it. Now a history-only visit goes by its machine alone
  (`tecMach()`: the machines of the visits a technician's lists show); only
  a visit still in the app can be "mine" by name. And the **Màquines page is
  filtered the same way for a technician** — it used to list every machine
  of the company with its open count, which is the same thing he was
  objecting to; this undoes the earlier "the machines list is not filtered"
  (a choice of mine, never his). A machine's own history is still whole.
  Checked: a technician with a visit on M1 sees M1's three points (his, a
  colleague's, an archived one) and one machine; given a visit on M2, M2's
  archived point and M2 appear; the administrator sees all seven and five
  machines.
Checked in the preview: technician Joan sees his point, Marta's on the same
machine (with her name), the archived one on that machine and the one with no
technician, not Marta's on other machines, and no button; the administrator
closes Marta's point in her CLOSED visit and an archived one — the visit is
byte for byte the same, both leave the list and the count, the history says
who and how; "Desfés" brings it back; two copies of the file merge to the
later note, a deletion included. **Not checked:** real Google, two devices.
The translation checker's baseline is 68 since this change (the three
`OFF_W` phrases are a table, not interface text).

**A machine taken out of the history (version `2026-11-24 · 2`).** The user:
"delete from the memory all the data of the machines imported through reports
that were another company's." My own memory files hold none of it (searched);
asked where, he said the app's history, "at administrator level". Those
visits are history records only, and the app had no way of removing one — an
archived visit keeps its record on purpose. Now the machine's history window
has "🗑 Elimina de l'historial" (`#mhDrop`; not for a technician, and only
when the machine has archived visits): every archived visit of that machine
becomes a deletion mark `{id, del, at}` in the history file, the same mark a
never-archived visit leaves — it wins the merge on every device, and
`histBackfill` skips a marked visit, so the archive's ZIPs do not bring it
back. The office's notes on those visits are taken back too. Visits still in
the app are not touched (deleted the usual way), and the ZIP files in the
archive folder are NOT deleted: the confirmation says both. There is no undo
button. Which machines are another company's the app cannot know: he opens
each and presses it — and the data itself is in his browser and his Drive,
which this session cannot reach, so nothing of his was deleted by me.
Not answered by him, left as they are: the 10 files in the git-ignored
`_visites/`, and the example names in the public manual and this file
(`VLP-320-R`, "Celler de l'Albera") — if those are a real machine and client
of another company they should be replaced by made-up ones.
Checked in the preview: a machine with only archived visits disappears from
Màquines and the window closes; one with a live and an archived visit keeps
the live one; one with only live visits has no button; a technician has no
button; an older copy of the file merges to the deletion.

**A visit with no technician is unassigned, not everybody's (version
`2026-11-24 · 3`).** The user: "I have a visit, as administrator, with no
technician's name in 'Edita la visita de servei', and on the Android app with
a technician licence and the name Carles López the visit is loaded." That was
the rule (`sessMine`: no name = everybody's, so that a visit made without a
name or from before roles was not hidden from all). Asked, he said yes to
changing it: a technician sees a visit only if it carries their name, or if
it was made on that very device (`mineGet`). It also stops the leak that came
with it — the unnamed visit made its machine "theirs" (`tecMach`), and with
the machine every open point on it. Unchanged: a technician's device with no
name of its own still sees everything. For the administrator, an open visit
with no name now carries "Sense tècnic" in the lists (`.sitem-none`), once
the people list holds somebody else (`usrOthers`): nobody else will notice
it. The line in the Usuaris window says "(cap tècnic les veu)".
Consequences told to him: old visits with no name vanish from technicians'
lists until a name is put on them; a technician who leaves the name blank
keeps the visit on that device but not on a second one.
Checked in the preview: technician "Carles López" sees his named visit and
the unnamed one made on his device, not the other unnamed one nor a
colleague's; with no device name he sees the four; the administrator sees
the four, the two unnamed ones marked only when there is a team.

**An eighth kind of visit: installation (version `2026-11-25 · 1`).** The
user: "in 'Nova visita de servei', under TIPUS, I also want to add
installation, with the most widespread technical vocabulary." Read as: the
machine put in place at the client's, called by the word the trade uses
everywhere — "Instal·lació / Instalación / Installation", **INS** — the step
between the FAT and the commissioning. He was told that reading.
`type:"installation"`: the last option of the selector, `TM.installation`
(pink). **Its report name is NOT in `RPT[..].types`**: a key added to
`RPT.en` makes every kept translation of the other languages fail
`sameShape` and be thrown away (which is what adding `fat`, `assembly` and
`setup` there did on 2026-11-16, unnoticed). It lives in `TYPE_X`, written by
hand in the 29 report languages like `TS_WK`, and `typeLabel` looks there
before falling back to English. Any further kind goes the same way.
Checked in the preview: the selector has it; a visit saved with it shows
"Instal·lació" on its card and in the lists; the report name comes out in
ca/es/en and, with a made-up table for another language, in that language;
the three built-in tables still pass the shape check. NOT checked: a PDF or
Word actually generated with the new kind, and the 26 hand-written words were
not reviewed by a speaker of each language. The translation checker's
baseline is 85 since this change (was 68): the words of `TYPE_X` are a table,
not interface text.

**The visit's card ran under the next row on a computer (fixed in
`2026-11-25 · 2`).** The user, with a screenshot: "there is a design problem
in Encàrrec" — the "Encàrrec" card's buttons were hidden behind "Proves i
dades de producció". From 701 px a visit is a grid inside a box of fixed
height that scrolls (`body.m2 .sv`); with no free space to distribute, a row
is as tall as its items' MINIMUM heights, and `.nv-fitxa` carried
`min-height:0` — so the row took the timeline's height (640 px, or less in a
short window) and a taller card overflowed under the row below. It was
already wrong in a short window; the "Encàrrec" card (and "Última
intervenció") made it common. `.nv-fitxa{min-height:auto}` inside the 701 px
rule; the phone keeps its 0, where the card scrolls by itself.
Checked at 1200×640 with a prepared visit: no two cards of the page overlap
any more, and both buttons of "Encàrrec" show; at 375 px nothing changed.

**Manuals by licence and by role (version `2026-11-26 · 1`).** The user: "I
would also like the Manuals option to be tied to the licence, and only the
administrator to be able to add manuals. The technician will only be able to
use the manuals if it is linked to the machine number of the project."
- **`man` is a module** (`LIC_MODS`, `modOn("man")`; a tick in
  `tools/llicencies.html`). Without it: no Manuals page or Menú row, no link
  window, no drawings, no device search, no "from the drawing" buttons.
  Nothing is dropped — parts already in a visit stay, parts can still be typed
  by hand, and the reports go on naming their manual. As with `exp` and `ts`,
  a trial or a licence from before has no module: **a licence must be issued
  again with "Manuals de recanvis" (or «Tots») or the manuals disappear** —
  the technicians' licence too.
- **Adding is the administrator's.** A technician has no Manuals page
  (`openManuals` refuses; the nav entry and `#btnManuals` are hidden), no
  "Busca a Drive…" in the link window, and `uploadManual`, `deleteManual`,
  `editManualFiling` and `linkPickFromDrive` return at once.
- **Changed the same day, `2026-11-26 · 2`:** the reading below was put back
  to him ("if what you wanted was for the technician to use any manual the
  administrator has linked to the visit, whatever its number…") and he
  answered "yes, probably better left to the administrator's decision". So
  a technician now works with EVERY manual linked to the visit (`manFor` no
  longer filters by role); what stays narrow is what a technician may do to
  the list: link only a manual filed under the visit's machine number
  (`manKeyOk`), unlink only such a one, never change the main one
  (`unlinkSessionManual`, `mainSessionManual` refuse; the buttons are not
  drawn). The two messages of the link window were reworded to match.
  Checked: a technician sees and can open an annex linked under another
  number, has no ✕ on it, can link and unlink the machine's own, cannot link
  a third; the administrator has every button.
- **(· 1, superseded as said above) A technician works with a manual only when its machine number is the
  visit's** (`manKeyOk`: the index entry's `serial` against
  `session.machineNo`, both through `mfKey`). The link window offers a
  technician that machine's manuals only; a manual linked to the visit under
  another number is not theirs; a visit with no machine number has none, and
  the window says which of the two it is. My reading of "linked to the machine
  number of the project": the number a manual is FILED under — so filing a
  manual under a number is what assigns it. Told him the consequence: an
  annex has to be filed under the machine's number too.
- **`manFor(s)`** is what the screens ask (the chips, the viewer, the device
  search, the tag's conjunts, the composer's and the editor's buttons);
  **`sessManuals(s)`** stays the visit's whole list for what changes it
  (link, unlink, main) and what prints it (reports, Excel, ZIP, history).
  A technician linking the machine's manual keeps whatever else was linked.
Checked in the preview with made-up licences: administrator with `man` (all
as before), administrator without it (nothing of manuals, the visit's list
intact), technician with it (no page; a visit whose linked manual carries
another number shows none, the window offers the machine's own, linking it
gives the drawings; another manual cannot be linked; the two messages),
owner (everything). The generator shows the tick. NOT checked: a real
licence, real Drive, the viewer actually opening a PDF under these rules.

**The lists of visits run oldest first (version `2026-11-26 · 3`).** The user:
"I want the visits shown in ascending order. By planned dates, and once it
starts by the report's date." Every list used to be newest first by
`createdAt` (the day the record was written), which says nothing about when
a visit prepared weeks ahead happens.
- `sessWhen(s)` is the day a visit is sorted by: not begun (no entry, no
  start typed in) and with planned days, `order.from` (or `order.to` if only
  that is set); otherwise the day of `sessionStartTs` — the report's
  "Inici". It is the same test `buildSitem` makes to print "prevista 03/12"
  or the visit's own dates, so a row is sorted by the date it shows.
  `sessByWhen(a,b)` compares it ascending, then the start's hour, then
  `createdAt`.
- Used by: the Visites page and its search (`renderSidebar`), the window
  that archives (`bulkFill`), and on the home page the cards "Tens visites
  encarregades" and "Preparades, per enviar" and the four-row list.
- **The home list is my reading:** open visits first, oldest first; the rows
  left of the four go to the LATEST closed ones, in the same ascending
  order (plain ascending would have shown the device's oldest closed
  visits there). Told him.
- **The machine's history and the Machines page stay newest first — his
  decision.** They were turned round too the same day (a `· 4` that was never
  committed: he had answered "yes" to my offer) and he then asked to undo it.
  Do not offer it again.
- Left newest first on purpose, and told him: the machine's history
  (timeline of visits, parts fitted) and the Machines page. The list
  "Parteix d'una visita anterior" stays by client and machine.
Checked in the preview with eight made-up visits: planned ones after the
started ones and in calendar order, a visit planned for December but begun
in November sorted by its November start, one with no planned days by the
day it was made; search, archive window, the two cards and the home list
with more and fewer than four open visits. NOT checked with his real data.

**Every PDF is opened through `pdfOpen` (version `2026-11-26 · 4`; the old app
too, `classic/` `2026-11-26 · 1`).** He asked how the app could gain in
security and reliability; the first finding was closed at once on his "yes".
pdf.js up to 4.2.67 (this is 3.11.174) builds a JavaScript function out of a
font's own data to draw glyphs, and a crafted PDF can put its own code there
(CVE-2024-4367) — code that would run as the app, with the Google session,
the licence and the Gemini key in reach. `pdfOpen(lib,bytes)` calls
`getDocument` with `isEvalSupported:false`, the fix pdf.js's authors give for
older versions; the three places that open a PDF (the manuals' viewer, the
report preview, the expenses' ticket) go through it. **Never call
`lib.getDocument` directly** — there is no global switch in 3.x, so a call
without the option is open again. Checked in the preview with a PDF made on
the spot (embedded font, text added to the clipping path, which is what makes
pdf.js build glyph paths): the old call built 16 functions from the font,
`pdfOpen` built none, and both drew the same page pixel for pixel in count;
the ticket preview still returns its picture. NOT checked: a real manual, a
real ticket, a phone.
The rest of that review, proposed and NOT done (he has not decided): the
libraries copied into the repository instead of unpkg/jsdelivr (no integrity
check today), a Content-Security-Policy (none today), a local error log (198
empty catches, no global error handler), automated tests of the merge logic,
a version number in the data files, a recovery drill from Drive.

**The error log and Menu > Diagnòstic (version `2026-11-26 · 5`).** Second
item of the security-and-reliability review, done on his "yes". Until now
the app had no global error handler and ~200 catches that swallow what they
catch, so a failure on a technician's phone left nothing to look at.
- **The recorder is a `<script>` of its own, placed BEFORE the app's**, and
  depends on nothing of the app: `window.fslErr` = `{ver, booted, log(where,
  err, extra), list(), clear(), onchange}`. It listens to `error` (only the
  ones with a message — a picture or a library that failed to load is not
  one) and `unhandledrejection`. Records live in `localStorage["fsl_errlog"]`
  — **one list per device, not per profile**; each record carries `p` when it
  came from a `?perfil=`. A record: `{t, v, w, m, s?, x?, p?, n?, t2?}`
  (time, app version, where, message, stack cut to 7 lines / 700 chars,
  file:line, profile, repeat count and time of the last repeat). Two records
  in a row with the same `w`, `m` and `v` are counted, not repeated. 80
  records at most; if storage is full, the last ten.
- **Nothing is ever sent anywhere.** The window's text carries no e-mail
  address and no key; the licence line is the one the menu shows.
- The app adds by hand what it catches itself and is worth knowing
  (`errLog`, `errOnline` = only when the browser says it is online): the
  local save failing (`saveLocalLS`, `saveLocal`), reading Drive
  (`loadFromDrive`, the read before a save) and writing it (`saveToDrive`,
  with the HTTP status). **The other empty catches were left as they are** —
  most are a browser refusing something optional. Being offline is not
  recorded. The labels (`"desar a Drive"`…) are Catalan and are NOT
  translated on purpose: the log is read by whoever supports the user.
- **The app that did not start.** The app's script sets
  `window.fslErr.booted=true` on its very LAST line (keep it last); on
  `load` the recorder looks, and without it records "l'app no ha acabat
  d'arrencar" and shows a red bar (`#fslBootBar`) with a reload button, in
  ca/es/en from its own three-line table (the app's words are not available
  then; language from the stored `uilang`, else the browser's). This is what
  catches a page cut short by a bad connection: the browser does not run a
  script whose end did not arrive, so no error is raised at all. The script
  is one synchronous block, so "loaded and not booted" is never a slow phone.
- **Menu > Diagnòstic** (`#btnDiag`, `#diagBack`; every role): the facts of
  this device (`diagFacts`: version, licence words, platform, user agent,
  language, installed or not, service worker in control, online, signed in,
  number of visits, storage used) and the errors, newest first; Copia, Desa
  en un fitxer, Buida el registre. The menu row says how many there are.
- **The checker's baseline is now "unique keys missing 93"** (was 85): the
  eight new ones are the log's labels and two non-UI strings, not
  translations that are missing.
- **Line endings:** after his commit of `· 4` the working files came back
  with CRLF (git's autocrlf). Patch scripts must turn CRLF into LF before
  matching multi-line text and put it back when writing.
Checked in the preview: a clean start records nothing and shows no bar; a
thrown error, a rejected promise, a hand-made record; five equal records in
a row count as one ×5; 180 records leave 80; clear; copy text; the file name
of the save; Spanish; a phone-width window; a copy whose script throws while
starting (error + "arrencada" + bar); a copy cut in half (the bar, and the
record with version "?"). NOT checked: a phone, an installed app, a real
failure of Drive.
Still proposed and not done from that review: tests of the merge logic, the
libraries in the repository, a CSP, a version number in the data files, a
recovery drill.

**Automated tests of the merge between devices (2026-11-26; no change to the
app, no new version).** Third item of the security-and-reliability review,
done on his "yes". Until now every change was checked by hand in the preview,
and the part that loses somebody's work when it breaks — two copies of a
visit made one — cannot be checked by looking at a screen.
- **Run them with `python -X utf8 tools/proves.py`** (exit code 0 = all
  passed). It needs Chrome or Edge and nothing else: it serves the folder
  itself on port 8421 and drives a headless Chrome through the `Chrome`
  class of `tools/captures.py` (debug port 9334). No Node on this machine,
  and this way the tests run against the very file that is published.
- **How:** `build()` writes `_proves.html` (git-ignored, removed at the end):
  `index.html` without the service worker and without the asynchronous boot
  (as the captures do), with one line added before the script's last
  `})();` — `window.__fsl=function(c){return eval(c)}`, a door into the
  app's scope — and `tools/proves.js` loaded after it. The tests replace the
  app's clock (`now`) so every stamp is a known minute, and put it back.
- **What is tested (34 tests, `tools/proves.js`, made-up data only):** how a
  change is noted down (`stampChanged`: `mAt`, `entGone`, `fAt`, and that
  what arrives from Drive is not a change of ours); two copies of a visit
  (`mergeSessionLists` > `visitMerge`: both people's entries kept, a deleted
  entry stays deleted, an old entry does not come back, the later edit of an
  entry or of a field wins even from the older copy, same result in either
  order, a second merge returns the very same object); the report's
  revision after a merge (`updatedAt` = now when content was taken, not for
  a quiet field); the expenses (`exMergeVisit`, renumbering); the deletion
  notes (`goneBlocks`); the history file (`histMerge`: records, tombstones,
  `gone`, office notes, order and repetition); the users' list (`usrMerge`).
- **The tests were themselves tested:** 21 copies of the app, each with ONE
  rule of the merge taken out, and every one makes at least one test fail
  (one of them only once both of the two checks that keep a deleted entry
  out were removed: the code checks that twice).
- **Rule from now on:** run them after any change to the sync, the save, the
  history file, the users' list or the expenses' merge, and add a test for
  every new rule of a merge. A test that fails is a finding to report, not
  something to adjust until it passes.
- NOT covered: anything that talks to Drive (the read-modify-write of
  `saveToDrive`, the folders in Outputs, the trash), the screens, the
  reports, the licence. Those are still checked by hand.
Still proposed and not done from that review: the libraries in the
repository, a CSP, a version number in the data files, a recovery drill.

**The libraries and the PDF fonts live in `lib/` (version `2026-11-26 · 6`).**
Fourth item of the security-and-reliability review, done on his "yes" (and a
second "yes" to the list of files, since it meant downloading them). Until
now every loader took its file from unpkg or jsdelivr with no check of what
arrived, so whatever one of those servers answered ran inside the app.
- **`lib/`**: ten files in a folder per package and version
  (`lib/jspdf-2.5.1/…`, `jspdf-autotable-3.8.2`, `docx-8.5.0`, `xlsx-0.18.5`,
  `jszip-3.10.1`, `pdfjs-3.11.174` with its worker, `noto-sans-0.2.3`,
  `amiri-0.2.3`), each with its package's licence text beside it, 5.2 MB in
  all. `lib/README.md` has the table: package, version, licence, bytes,
  SHA-256, and how to replace one.
- **How they were taken:** each file from unpkg AND jsdelivr, accepted only
  if both copies were byte-identical and their SHA-256 was the one
  jsdelivr's catalogue gives for that package version. Not edited.
- **The fonts are 0.2.3 on purpose.** The old addresses had no version, and
  jsdelivr answered them with 0.2.3 (the last version with the files at the
  package root); the newest is 0.4.x, with different bytes. The copies are
  the very bytes the app was getting, so the PDFs do not change. (I had told
  him 0.4.2 / 0.4.1 in the list he approved; found out while checking, and
  told him.) Their OFL text comes from 0.4.x: 0.2.3 did not ship one.
- **`.gitattributes`: `lib/** -text`** — with autocrlf, git would otherwise
  be free to touch line endings and the published bytes would stop matching
  the table.
- **The app:** every loader lists the local path first and the CDN address
  after it, as a fallback only (`loadPdfjs`, `loadPdfLibs`, `loadXlsxLib`,
  `loadDocxLib`, `loadJSZip`); the fonts go through `fetchFirst(urls)`
  (`AR_FONT_URL`, `UNI_FONT_URL` are now lists, the fallback pinned to
  `@0.2.3`). pdf.js's worker is derived from the address that loaded, so it
  is local too.
- **`sw.js`:** `LIBS` are the local addresses; a request under `LIB_DIR`
  goes to `responLib` (copy first, kept for good) instead of `respon`
  (network first). The cache names did NOT change (`fsl-libs-1`), so
  `classic/sw.js` did not have to follow; the CDN copies a device already
  holds stay there, unused.
- **Not done, on purpose:** `classic/` still loads from the CDNs. Google's
  two scripts (sign-in, Drive) can only come from Google. The Inter font of
  the screens still comes from Google Fonts (offered, not decided).
- **The checker's baseline is now "unique keys missing 103"** (was 93): the
  ten new ones are the `lib/` paths.
Checked in the preview: all six scripts and the three fonts load from
`lib/` and nothing is asked of a CDN; the fonts' SHA-256 are those of the
old addresses; a made-up visit with Polish, Cyrillic and Arabic text gives a
PDF that pdf.js (local worker) reads back with the Polish and the Cyrillic
in it, a Word file, an Excel workbook and a ZIP; the service worker reports
nothing missing, holds the ten files, and a second request is answered from
its cache without reaching the server; with a local file renamed away the
loader falls back to the CDN (one script, two fonts); the merge tests pass.
NOT checked: GitHub Pages itself (first open after the update downloads
5 MB from it), a phone in airplane mode.
Still proposed and not done from that review: a CSP (now possible for
scripts: only the app's origin and Google's), a version number in the data
files, a recovery drill.

**A Content-Security-Policy (version `2026-11-27 · 1`).** Fifth item of the
security-and-reliability review, done on his "yes". It is a `<meta
http-equiv>` right after the charset (GitHub Pages sets no headers of ours),
and the long comment above it in `index.html` is the reference; in short:
- `default-src 'self'`; **scripts**: the app, `lib/`, and Google's two
  (`accounts.google.com`, `apis.google.com`); **connections**: `'self'`,
  `data:`, `blob:`, `www.googleapis.com`, `generativelanguage.googleapis.com`,
  `accounts.google.com`, `oauth2.googleapis.com`, `www.gstatic.com` (the
  connectivity probe), `*.googleusercontent.com`; **pictures and media**:
  `'self' data: blob:` (no photo is ever shown from an address); **frames**:
  `'self' blob: data:` and Google's (`accounts`, `docs`, `drive`); styles and
  fonts: inline plus Google Fonts; `worker-src 'self' blob:`; `object-src
  'none'`; `base-uri 'self'`; `form-action 'self'`.
- **The CDN fallbacks added the day before were removed** from every loader:
  the policy would refuse them, and letting unpkg/jsdelivr in lets in any
  package anybody publishes. `lib/` is the only source. (He had been told
  "the CDNs stay as a fallback"; told him this changed, and why.)
- **What the policy refuses is logged** by the recorder
  (`securitypolicyviolation` → error log, place "política de contingut",
  directive and address without its query string). That is how a forgotten
  host will show up on a real device.
- **`'unsafe-inline'` is still there for scripts**, because the app's own
  code is two inline blocks. So this does NOT stop text that slipped past
  the escaping as an event handler from running, nor from leaving by
  navigating the page away; it stops loading outside code and sending data
  to any host but Google's. Measured: the app has no inline handlers, no
  eval, and exactly two inline scripts, so replacing `'unsafe-inline'` by
  the two blocks' hashes is possible — at the price of recomputing them at
  every change (a stale hash is an app that does not start). **Put to him as
  the next decision; not done.**
- **When `WK_URL` is set, its origin must be added to `connect-src`.**
- **The tools' temporary copies add `'unsafe-eval'`** to the policy, because
  their door into the app is an `eval` (`tools/proves.py` does it in
  `build()` and stops if it cannot find the policy; a hand-made test copy
  must do the same, or expose named functions instead of an eval door).
  `tools/captures.py` needs nothing: its script is inline, no eval.
Checked in the preview, with the page's real policy and a listener on every
refusal: a clean start, the Inter font, the six libraries and three fonts, a
PDF with Polish/Cyrillic/Arabic built and read back by pdf.js through its
worker, a Word file, an Excel workbook, a ZIP — no refusal at all; Google's
sign-in script loads and builds a token client; the Drive picker's script
and module load and its frame (`docs.google.com`) opens; calls to Drive and
to Gemini with made-up credentials are answered by Google (401, 400), not
refused; the report preview frame renders with its picture. Refused and
logged, as they must be: a fetch and a beacon to another host, a script from
unpkg, a picture and a frame from another host. An event handler written
into the page as HTML still runs, as said above. NOT checked, and it is what
matters most: a real Google sign-in (the token popup), a real sync, a real
pick from Drive, Gemini with a real key, a phone, an installed app. If any
of those breaks on a device, `classic/` has no policy and the same data.
Still proposed and not done from that review: the hashes (above), a version
number in the data files, a recovery drill.

**The corrector's undo no longer follows the box into another entry (version
`2026-11-29 · 1`).** Found by him while testing the content policy, with a
screenshot: editing an entry he had not corrected, the button under the
description said "↶ Desfés" — "it shows as if I had corrected, which I did
before in another entry". Not the policy's doing and not new: `wireCorrect`
keeps the text from before a correction in `corrPrev[fieldId]`, and three
boxes are wired once and then refilled by code (the edit window's `eText`,
its "how it ended" `fText`, the timesheet's `tsRem`), which raises no
`input` event. So the undo of entry A was still armed when the window opened
on entry B, and pressing it would have put A's old text into B.
- `corrDrop(fieldId)` drops the undo and redraws the button; called by
  `openEdit` (both boxes), by the "remove the resolution" button and where
  the timesheet fills its remarks.
- Inside `wireCorrect`, `live()`: the undo only counts while the box still
  holds exactly the corrected text. A filler that forgets `corrDrop` cannot
  bring the fault back.
- **`corrSync` is declared at the top beside `corrPrev`, not beside
  `wireCorrect`**: `wireCorrect` is CALLED at the top level thousands of
  lines before the line it is written on. My first version declared it
  below and the app did not start — caught at once in the preview, by the
  red bar and the error log added three days earlier. Lesson: a `var` a
  top-level call needs must sit above that call, wherever its function is.
- `classic/` has the same fault and was not touched.
Checked in the preview with the corrector stubbed: correct entry A, open
entry B — the button says "Corregeix" and B's text is its own; correct and
undo B; a text put in the box by code without notice is not overwritten by
a stale undo; typing after a correction drops the undo as before; the other
two boxes are cleared on opening. The merge tests pass. NOT checked: with
Gemini itself.

**The old app is gone: `classic/` only redirects (2026-11-29; `index.html`
not touched, no new version).** He: "we have left the classic app behind, we
concentrate on this one only", and then "yes, take it out". Everything in
this file that calls `classic/` an emergency exit, or says its worker must
follow the root's cache names, is history from here on. **There is ONE app
and ONE service worker.**
- `classic/` keeps two small files, exactly as `nou/` does, and the manifest
  and icons are deleted: `classic/index.html` unregisters that folder's
  worker and goes to `../` (keeping `?perfil=`), and `classic/sw.js` is a
  worker that only removes itself. **They cannot simply be deleted yet:** a
  device that had the old app open or installed still holds its worker, a
  browser that finds no `sw.js` there keeps the old one, and offline that
  worker would go on serving the old app from its cache — on the same data.
  Once no device can still have it (a few months), both folders can go.
- **The root `sw.js` now drops what `classic/` and `nou/` left in the shared
  cache** (`netejaVelles`, on activate). Found while testing: when those
  workers go, their folders fall under the root worker's scope, and with no
  network `respon` would have answered with the old app's stored page.
Checked in the preview, starting from the old app really registered and
cached there: opening `classic/?perfil=x` lands on the app with the profile
kept and no worker left at `/classic/`; after the root worker updates, the
shared cache holds nothing of either folder and the libraries' cache is
untouched; a later visit to `classic/` stores only the 1.7 kB redirect. NOT
checked: an installed copy of the old app on a real device.

**A gallery pick that fails is no longer silent (version `2026-11-29 · 2`) —
THE CAUSE IS STILL OPEN.** He, on the Surface: after one photo in an entry he
could not add another; then, precisely: it is "De la galeria" that fails,
"Fes una foto" works; the Windows dialog opens, he picks the photo, and
nothing is added; and that device HAS a start folder set in Carpetes. With a
start folder the files come through `fsaPick` (`showOpenFilePicker`), not
through the plain input.
- **Not reproduced.** In the preview, made to look like a Surface (touch, a
  fake camera, a fake start folder and a fake picker), the camera, the plain
  input and the folder-aware picker each add photo after photo, in the edit
  window and in the new-entry box. So the fault is in something the preview
  does not have: the real picker, the real folder (his is under OneDrive /
  Drive for desktop, where a file may be a placeholder), a real session.
- **What was wrong whatever the cause:** `pickMedia` swallowed any failure of
  `fsaPick` (`catch(e){}`) and fell through to the input's click, which the
  browser refuses by then (the tap was spent on the first dialog). A failure
  looked like a button that does nothing, and left no trace.
- **Now:** `fsaPick` reads each picked file on its own, with a 20 s limit, and
  logs the ones it cannot read ("llegir un fitxer triat", with the name); if
  some fail the rest are added and the user is told which were left out; if
  all fail, `pickMedia` logs "triar fitxers", turns the folder-aware picker
  off for the session (`fsaOff`) and either opens the plain dialog at once
  (tap still good) or says to tap again. The handler runs outside the try.
- **Next step is his:** repeat it on the Surface and send Menu > Diagnòstic.
  The line "triar fitxers" / "llegir un fitxer triat" will carry the reason.
  If NOTHING is logged and the photo still does not appear, the failure is
  after the handler (the picture's own pipeline), not in the picker.
Checked in the preview: one good file; one good and one unreadable; all
unreadable (message, log, the next tap opens the plain input); a file that
never answers (message after 20 s). The merge tests pass. The checker's
baseline is now "unique keys missing 106" (three more log labels).

**THE CONTENT POLICY IS STRICT (version `2026-11-29 · 3`) — AND `index.html`
NOW HAS A STEP BEFORE EVERY COMMIT.** He asked twice whether it was time,
after the first policy had run with a real Google session on the computer
and the Surface. `'unsafe-inline'` is gone from `script-src`: the only code
written in the page that runs is the two `<script>` blocks (the error
recorder and the app), each listed by its SHA-256.
- **`python tools/csp.py` AFTER ANY CHANGE TO `index.html`, as the last
  thing, before handing it over.** It recomputes the two hashes and rewrites
  the `script-src` part of the meta tag (`--check` only compares, exit 1 if
  stale). The hash covers every character of a block — a version bump, a
  comment — so "I only changed a string" still needs it. **With a stale hash
  the browser does not run the app at all, on any device**, until a corrected
  file is published: the red bar "the app could not start" shows (the
  recorder block puts it up, as long as its own hash holds) and nothing else.
- The nets: `tools/proves.py` checks the hashes first and refuses to run the
  tests on a stale file; the red bar and the "arrencada" record; and, since
  the same day at his "yes", **a git pre-commit hook on HIS computer**:
  `tools/pre-commit.sh`, copied to `.git/hooks/pre-commit`. When a commit
  includes `index.html` it pipes the file AS STAGED (`git show :index.html`)
  into `python tools/csp.py --check-stdin` and stops the commit, with what
  to do, if the hashes are not those of its code (or if no Python is found).
  A commit without `index.html` is not looked at. Hooks are not part of a
  repository: on another computer or a fresh clone it has to be copied
  again (`cp tools/pre-commit.sh .git/hooks/pre-commit`), and an edit made
  on github.com does not pass through it. `.gitattributes` keeps the script's
  line endings as LF, or sh would not run it. Checked with a throwaway index
  (nothing committed): a commit without `index.html` passes, one with fresh
  hashes passes, one with stale hashes and one whose script blocks are not
  the two are stopped.
- The hash is taken over the block's text with CRLF turned into LF, which is
  what the browser's parser does, so it does not depend on how git leaves
  the file on disk.
- **The tools' temporary copies change the code, so they compute their own
  hashes with `csp.fix()`**: `tools/proves.py` (plus `'unsafe-eval'` for its
  eval door), `tools/captures.py`. A hand-made test copy must do the same.
- **Found by turning it on, and fixed:** the two forms (the Gemini key, the
  licence) carried `onsubmit="return false"`, the only handlers written as
  attributes in the whole page. Under the strict policy they would not have
  run, and Enter in either box would have sent the form and reloaded the
  page. Replaced by one `submit` listener on the document that prevents
  every form from submitting. (I had told him the app had no inline
  handlers; my search had missed these two. Told him.)
Checked in the preview with the real strict policy: start, the six
libraries, a PDF with Polish text built and read back, a Word file, Google's
sign-in script and a token client, the Drive picker and its frame — no
refusal. Code written into the page as HTML does not run by any of four
routes (an `onerror`, an `onclick`, a `javascript:` link, a `<script>`
element), and each attempt is logged. Enter in the two forms keeps the
page. A copy whose app block was changed after the hashes were made shows
the red bar and logs it. The captures tool and the merge tests run with
their own hashes. NOT checked: a real Google sign-in under the strict
policy (the popup flow), a phone, an installed app — he has to repeat the
five-minute Google test on each device.

**Start from zero (version `2026-11-29 · 4`).** He: "the old app's data will
not travel, they were made up; all the data will start with the new one" —
and then "yes, prepare it" to a way of clearing the test visits everywhere.
**There is no real data to migrate or to stay compatible with**; what was in
the app and on Drive until this is run are test visits.
- Menu › **Comença de zero** (`#btnZero`, `#zeroBack`; hidden from a
  technician, refused by `zeroOpen`/`zeroRun` for one). Needs Google and a
  connection. The window counts what goes and asks for a word typed in
  (`ZERO_WORD`: ESBORRA / BORRA / DELETE).
- `zeroRun`: reads Drive first (`loadFromDrive`, `histSync`) so a visit
  another device made is not left behind; every visit through
  `deleteSession` (the device's note, the tombstone in the shared history,
  the folder to the Drive trash — the same path as deleting one by hand, so
  every other device drops its copy at its next sync); then `zeroHist(hist,
  now, who)` turns EVERY record of the history file into a tombstone and
  retracts every office note; then saves the data file and the history. It
  also drops what the device kept apart for those visits (the upload queue,
  the tickets' pictures).
- Not touched: licence, company settings, users' list, manuals, the archive
  folder's ZIPs, anything on Drive the app did not make (his `Proves`
  folder).
- The usual rule still holds and is said in the manual: a copy CHANGED on
  another device after that moment comes back.
- Tests: three in `tools/proves.js` for `zeroHist` (37 in all). **While
  adding them a fault of the test tool showed:** its Chrome keeps a profile
  between runs and served the OLD `proves.js`, so the three new tests did not
  run and the result still said all passed. The script tag now carries the
  time. A count that does not move after adding tests is the sign.
- The checker's baseline is now "unique keys missing 112" (six more log
  labels).
Checked in the preview with a fake Drive and two devices on one account:
device A with two visits, a Drive folder and an archived record with an
office note; device B adds a third visit; on A the window counts 3 + 1, the
button stays off until the word is right, and after the run A has no visit,
Drive's data file is `[]`, every history record is a tombstone, the note is
retracted and the folder is in the trash; B, opened afterwards, has no visit
left, writes nothing back, and its machines list is empty. A technician does
not see the row; signed out it explains why not; with nothing left it says
so. NOT checked: real Drive, real devices, a visit with photos and tickets.

**The shortcut "Foto" on Android (version `2026-11-29 · 5`).** He asked for a
way to open the app on the camera, "press twice or something like that", and
to be given suggestions first. Told him what a web app cannot do (take the
power button's double press; open the phone's camera without a tap in the
page) and three ways: A, a shortcut in the manifest; B, sharing from the
phone's camera into the app (Web Share Target); C, Samsung's side-key double
press set to open the app (no code). Inside A: A1 the app's own camera, no
tap, lower quality; A2 one big button that opens the phone's camera. **He
chose A2.** B was offered as a later step; not built, not decided.
- `manifest.webmanifest`: `shortcuts` with one entry, "Foto", url
  `./?accio=foto`, and its own icons (`icon-foto-96.png`, `-192.png`, a white
  camera on the accent blue, drawn with PIL).
- `fotoBoot()` runs at the end of the start-up: with `accio=foto` in the
  address it takes the parameter off (so a reload or "back" does not repeat
  it) and shows `#fotoBack`: the visit's name, a list when several are open,
  and one button. `fotoVisits()` = the open visits this device shows, the one
  worked on last first (`fotoLast`: its latest entry or stamp).
- `fotoGo()` opens the visit's timeline and clicks `#m2Foto`, the camera
  button already beside "Afegir entrada" — nothing new downstream: the photo
  becomes an entry by the same path, or joins a half-written one. It all
  runs inside the tap, which is what lets the camera open.
- `fotoBack` is in `NAV_BTN`, so Android's back button closes the sheet.
- **`sw.js`: every opening of the app is stored under ONE key** (`clau`):
  `./`, `./index.html` and `./?anything` used to be cached separately, and an
  address opened seldom (the shortcut's) would have kept an old copy of the
  app and served it offline or on a slow network. `netejaVelles` drops the
  old per-address copies.
Checked in the preview at phone size, as an Android phone: with no visit it
says so and offers a new one; with three open and one closed it lists the
three, the one worked on last first; the address loses `accio` and keeps
`perfil`; the button opens that visit's timeline and clicks the capture
input; a picture handed back becomes a new entry with the image; picking
another visit goes there; a reload does not show the sheet again; "back"
closes it; the cache holds the app under `/` only. NOT checked, and it is the
whole point: an installed app on a real Android phone — whether the shortcut
appears (Chrome refreshes an installed app's manifest in its own time, up to
a day or a reinstall), and the camera opening from it.

**Sharing photos into the app on Android (version `2026-11-29 · 6`).** The "B"
of the suggestions he had asked for ("També la B"): the power button's double
press already opens the phone's camera; from there, or from the gallery,
Share > Field Service Log.
- `manifest.webmanifest`: `share_target` — POST, multipart, to `./compartir`,
  one field `fitxers` accepting `image/*` and `video/*`.
- `sw.js`: a static host cannot take a POST, so the worker does
  (`rebCompartit`, matched by `SHARE_PATH` before the "GET only" line). It
  stores each file in its own cache, **`fsl-share-1` (`SHARE_CACHE`, kept by
  the activate handler's list of caches not to delete)**, under
  `./__compartit/<time>-<n>`, with the name and the date in `X-Nom` /
  `X-Data`, and answers with a 303 to `./?accio=compartit`.
- The app: `shareBoot()` at the end of every start reads that cache
  (`shareRead`) whatever the address says; if there is something, `#shareBack`
  shows how many, their pictures, the open visits (`fotoVisits`, the one
  worked on last first) and the choice: one entry with all (`shareAdd(false)`)
  or one each (`shareAdd(true)`). Adding goes through the composer's own
  path — `handleFiles(…,"pend")`, wait for `pExif`, `addEntry()` — so names,
  the photo's own time, uploads and the video queue behave as always. The
  cache is emptied only once the files are in a visit or on "Descarta'ls";
  "Més tard", a closed app or an error leaves them for the next start.
- **Known and told to him (and fixed the same day in `· 7`, the draft, see
  above):** sharing makes Android open the app again (the POST is a
  navigation), so the text of an entry being written and not yet added was
  lost. Not new in kind — closing the app does the same — but this
  flow invites it. Found while testing that `renderAll()` empties the
  composer's box; in normal use the sync avoids redrawing while something is
  typed (`hasUnsaved`), so that is not a fault by itself. Keeping a draft of
  the composer's text was offered, not built. (The branch of `shareAdd` for
  "a composer that already holds something" can only see attached files, not
  text, and at a start there are none: it is a guard, not a feature.)
Checked in the preview at phone size: a POST with three pictures to
`/compartir` is taken by the worker, stored with their names (one with
spaces and accents) and answered with the jump; the sheet shows 3, their
pictures and the two open visits; "one each" gives three entries with the
photo's time, "one with all" one entry with two pictures in the other visit;
a single file gets the one button; "Més tard" keeps them, "Descarta'ls"
empties the cache; with no open visit they wait; "back" closes the sheet.
The merge tests pass. NOT checked, and it is what matters: a real Android
phone — the app appearing in the share list (after the installed app
refreshes its manifest, as with the shortcut), a real photo from the camera,
several at once, a video.

**The entry being written is kept (version `2026-11-29 · 7`).** His "yes" to
keeping a draft, offered because sharing into the app makes Android open it
again and the composer's box was never stored anywhere.
- `LS_DRAFT` (`<prefix>draft`, declared with the other keys at the top) holds,
  per open visit, `{t, tag, sev, i, at}`: the text, the tag, the severity,
  the "internal" mark and when. `draftWire()` runs each time the composer is
  drawn (from `renderContent`, right after the box's own keydown listener):
  it puts the draft back when the box is empty and listens to the text, the
  tag, the severity (`sevSel` and the four `m2Sev` buttons) and `btnIntern`.
  `draftSave` on every change; an empty text removes the draft;
  `addEntry` drops it (`draftDrop`); `draftPut` clears the drafts of visits
  that are no longer open.
- **Not kept:** photos, videos and voice notes attached but not added (`pImgs`
  are files in memory), parts picked from a drawing, and the edit window of
  an existing entry.
- **`hasUnsaved()` was left alone on purpose.** A box with text still holds
  back the background redraw, as before. It means a draft sitting in the open
  visit keeps that visit's timeline from redrawing by itself until the draft
  is added or erased (any move by the user redraws). Loosening it would have
  meant rebuilding the composer under somebody's hands.
- With a draft, the shortcut "Foto" and a share no longer add the photo as an
  entry of its own in that visit: the composer opens with the text and the
  photo attached, for its author to finish — the rule `m2Foto` always had.
- `fotoLast` counts a draft's time, so the visit somebody was writing in is
  the one proposed.
Checked in the preview at phone size: text, tag, a severity picked with its
button and the internal mark are saved as typed; they come back after a
redraw, after a reload (the severity button lit) and not in the other visit;
adding the entry carries all four and empties the draft; erasing the text
removes it; a closed visit's draft is cleared; with a draft waiting, a
shared photo joins it and one entry comes out with the text and the photo.
NOT checked: a real phone, the app closed by Android while typing.

**The company settings also carry the archive folder and the production
tests' criteria (version `2026-12-01 · 1`).** He asked whether the Gemini key
travels in "Configuració de l'empresa" (yes, in clear, in
`field_service_log_empresa.json`) and then what else belonged there; of the
list, he said yes to these two.
- The file gains `arx:{id,name}` (what `arxDriveGet()` holds on the
  administrator's device) and `ptCrit:{oee,avail,perf,rej}` (what
  `ptCritDefaults()` gives there). `cfgBuild` adds them, `cfgApply` writes
  them to the device (`arxDriveSet`, `<prefix>ptcrit`), `cfgRemember` keeps
  `arx` (the name) and `ptCrit` so `cfgHas` can ask, `cfgList` says them in
  the confirm and in what a technician is shown (`cfgCritWords`).
- On a technician's device: a test still keeps its own criteria, but saving
  it no longer rewrites the starting ones (`ptCollect`); and the Folders
  window hides "Crea'n una" / "Assenyala-la a Drive…" and says the company
  chose the folder.
- A file from before this, with neither field, changes nothing
  (`cfgCritOk`).
- **Deliberately left out, and told him:** the default speed unit and the
  expenses' currency (each device keeps "the one used last", so a company
  value would not last), the card's last digits (one per technician), the
  administrator's licence, personal preferences. The company's own tags were
  offered here and built later (`2026-12-04 · 1`, further down).
- The row's title changed, so its two translations' KEYS changed with it.
Checked in the preview with a fake Drive: the administrator's confirm lists
the folder and "OEE ≥ 80 % · disponibilitat ≥ 90 % · rebuig ≤ 2 %", the file
holds both; a technician's device receives them, a new test starts with
them, changing them in that test leaves the starting ones alone, the folder
answers from that device, the two buttons are gone, the technician's own
view of the settings lists both; an old-style file leaves the device's
values untouched. NOT checked: real Drive — above all a folder POINTED AT
with Google's picker on one device being reachable from another.

**The company settings have a window of their own (version `2026-12-01 ·
2`).** He asked how to change the values; the honest answer was "change each
where it lives on the administrator's device, then publish", and he said yes
to a window. Until now `#btnCfg` published, after a confirm, whatever the
device held.
- `#cfgBack`, opened by `cfgWinOpen()` from the same row (after the same
  `cfgPull(true)`, so it starts from what Drive holds). A technician still
  gets the read-only list (`cfgList`) in an alert, and `cfgWinSave` refuses
  one.
- What it shows and takes: the Gemini key (a password box in a form of its
  own, as the key's window does, or Chrome's password manager takes the box
  above for a user name); the timesheet's starting columns (one chip each,
  the date fixed); the expense sheet (`cfgTplIn`, checked with `exTplOpen`
  like `exTplStore` does); the archive folder (`pickDriveArxFolder`,
  `makeDriveArxFolder`); the four criteria (`cfgPct`: blank or 0–100, comma
  accepted); the technicians' licence (shown through `licPeek`; a pasted one
  is checked with `licCheck` and must say `r:"tec"`).
- **Staged in `cfgW` until "Desa per a tots els aparells".** Then the device
  takes every value and the file is built from the device exactly as before
  (`cfgBuild` > `cfgPush`): the window changed how the values are set, not
  what the file is. "Cancel·la" leaves the device alone — except a folder
  made with "Crea'n una", which is on Drive from that moment. If Drive
  refuses, the values stay on the device and the window says so.
- **The columns and the criteria start from what was PUBLISHED last**
  (`cfgLocal`), not from the device's own: on an administrator's device those
  two still follow "the one used last", and a sheet or a test made meanwhile
  must not ride into the company's settings unseen.
- The Gemini key's own window said the key "goes neither to Drive…": false
  since the company settings exist. Reworded.
- `tools/captures.py` has a twelfth shot, `configuracio`, with made-up
  values (a licence-shaped text nobody signed).
- The checker's baseline is now "unique keys missing 119".
Checked in the preview with a fake Drive and two devices: the window opens
with the device's values; a criterion that is not a percentage, a text that
is not a licence, an administrator's licence and a file that is not the
sheet are each refused with their reason and nothing is saved; a good save
writes the file (key, ten columns, folder, criteria with "2,5" turned into
"2.5", the technicians' licence) and the device, keeping the device's own
administrator licence; opened again it shows the published criteria even
after the device's own were changed; cancel changes nothing; a technician's
device receives everything and gets the list, not the window. NOT checked:
a real expense sheet picked from this window (the company's file is never in
the repository), Google's picker from it, a real licence.

**The company settings can turn Expenses on everywhere (version `2026-12-01 ·
3`).** He asked whether pasting a new technicians' licence in the settings
window (the company adds the Expenses module, say) reaches every
technician's device by itself. Yes — with three things told to him: the
administrator's device has its own licence, which is not handed out; a
handed-out licence that expires EARLIER than the one a device holds is
ignored (`cfgLic`); and Expenses also needs the device's own switch, which
starts off (`exOn()` = the module in the licence AND `LS_EXON === "1"`). He
asked for that switch to be in the settings.
- The file gains `exOn:true` (or nothing: there is no "off for everybody" —
  that is a licence without the module). The window has a tick under
  Despeses; `cfgWinSave` sets it on the built file and turns this device on
  too; `cfgBuild` carries it along from what was published last, so the
  other paths that publish (the change of account) do not drop it.
- `cfgApply`: with `exOn:true` the device's switch is set to "1". It does
  nothing where the licence has no Expenses.
- On a technician's device with it set, the menu's switch is not shown
  (`exLabel`) and its handler refuses. Unticked and saved again, the switch
  comes back and each device is as it was left (on).
Checked in the preview with a fake Drive: the administrator ticks and saves
— the file says `exOn:true`, that device is on; a technician whose licence
has Expenses gets it on, with no switch in the menu and no way to turn it
off; one whose licence lacks it stays without; the technician's view of the
settings says "Despeses a tots els aparells: activades"; unticked and saved,
the file has no `exOn`, the technician's switch is back and works. NOT
checked: real devices.

**Selecting text no longer closes the window (version `2026-12-01 · 4`).** He,
with a screenshot of "Edita la visita" on the computer: marking a field's
text to erase it and letting go of the mouse outside the window closed it,
with everything typed in it. A press inside a window released on the dark
backdrop makes the browser send a `click` to what both ends have in common —
the backdrop — and thirty-two windows close on exactly that
(`if(e.target===$$("…Back"))close()`).
- One guard for all, not thirty-two edits: `pressAt` is where the last
  `pointerdown` landed; a `click` on a `.modal-back` whose press began
  somewhere else is stopped in the capture phase, before the window's own
  listener. The press is forgotten after every click, so a click made by
  code passes as before. **Every backdrop that closes on a click must carry
  the class `modal-back`** (all thirty-two do) for the guard to cover it.
Checked in the preview with the real mouse: dragging from the client box to
outside "Nova visita" — the browser does send the click to `newBack`, and
the window stays open; a plain click on the backdrop still closes it; so
does a click made by code.

**The trial is the device's, and a first opening speaks the browser's
language (version `2026-12-01 · 5`).** He asked for the app's weak points
for the commercial plan a second time (2026-12-01); of the list, he said
yes to the two that were only code.
- **The trial.** `LS_LIC0` carried the profile prefix, and a profile is a
  word at the end of the address: with the trial over, `?perfil=anything`
  gave thirty new days (seen in the preview before the change). Now the day
  is kept under `LS_BASE+"lic0"` (`LS_BASE` = the prefix without the
  profile — the very name the app without a profile always used, so a
  device already counting keeps its day). `licTrial0()` takes the EARLIEST
  of that and of any `…p_<profile>_lic0` left by the version before, and
  writes it down as the device's. Not stopped, and it cannot be from inside
  a page: clearing the site's data, another browser.
  **What it changes for his own role tests:** a new `?perfil=` on a device
  whose thirty days are over starts with the trial over, and needs a licence
  pasted (or handed out by the company's settings) before it can start a
  visit.
- **The language.** `uiLang()` fell back to Catalan for everybody. A block
  right under `LSP` (above everything that writes a key — the carry from
  `nou/` writes `fsl_v6_fromnou` on a first opening, which would make every
  device look used) decides once and stores it in `uilang`: a browser that
  holds nothing of the app takes the first of `navigator.languages` that is
  ca/es/en, English when none is; a device that already uses the app and
  never chose stays Catalan (nothing is stored, the fallback is unchanged);
  a new profile on a device that has the app takes what the app without a
  profile shows there (its choice, or Catalan) — his machine's browser lists
  English first, and his role tests would have turned English.
  `tools/captures.py` starts Chrome with `--lang=ca`, which is what keeps
  the manual's pictures and the tests in Catalan.
Checked in the preview, the browser's languages set by the test copy: new
device with en-US → English; es-ES,ca → Spanish; de,fr → English; ca,es →
Catalan; a device with keys and no choice → Catalan, nothing stored; trial
over + two new profiles → over in both, no day of their own; an old
profile's earlier day wins and becomes the device's; a new device first
opened with a profile (es-MX) → Spanish, and the next profile too. Three
new tests in `tools/proves.js` ("Prova de 30 dies"), 40 in all. NOT checked:
a real phone or an installed app.

**Privacy and terms, rewritten and linked from the Menu (version
`2026-12-01 · 6`).** From the same list of commercial weak points: both
pages were from 2026-10-03 and said things that had stopped being true —
"photos are never sent" (ticket photos go to Gemini), libraries "from
Google's script CDNs" (they are in `lib/`), "without charge… not a
commercial product". He said "privacitat i condicions".
- **Two answers of his** (asked before writing): the contact is to be a NEW
  address, which he has not given yet — so the pages still carry the one
  they had, and it must be changed in both files (six places) when it
  exists; and NOBODY is named as the party behind the app yet ("l'autor") —
  name, tax id and postal address go in the day he starts selling.
- `privacy.html` and `terms.html` are one file each with ca/es/en inside and
  no script: `#ca`, `#es` in the address pick the language (`:target`),
  English with none — it is the last `<article>` on purpose, so two sibling
  rules can hide it. Google's consent screen points at these addresses and
  gets English.
- What privacy now says, each line checked against the code: device storage
  incl. the licence, the Gemini key and the error log; the Drive files incl.
  the company settings (which can hold the Gemini key and the technicians'
  licence); Gemini only for the corrector, report translation, day summary
  and ticket reading, under the terms of the key's account; Google sign-in
  and picker; Google Fonts, the `gstatic` connectivity ping and GitHub Pages
  as requests with no content; the licence checked on the device; the
  author's register of issued licences; the customer as the one responsible
  for their clients' data. **When the Worker goes live this page is wrong
  again** ("the author has no server that receives your data") — rewrite it
  the same day, and the same for a move off GitHub Pages or of the fonts.
- Terms: the trial and the licence as the code enforces them (30 days, new
  visits gated, 30 days of grace, modules gone after it), the licence not
  transferable outside the holder's organisation, the code is the author's
  though it can be read, support by email with no promised time, liability
  limited to twelve months' fees. NOT in them, and told to him: who the
  seller is, governing law and courts, prices, refunds — and no lawyer has
  read either page.
- The app: two links at the foot of the Menu (`.nm-legal`, `lnkPriv`,
  `lnkTerms`), their `href` given the app's language at boot; `sw.js` keeps
  both pages (`SHELL`). The manual's menu capture is 50 px taller for them.
Checked in the preview: each page shows one language per address and
English otherwise, the cross links keep the language, no sideways scroll;
the Menu's links read Privacy/Terms in English and point at `…#en`.

**Privacy and terms are read inside the app, with a floating button back
(version `2026-12-01 · 7`).** He, right after `· 6`: "Torna un botó flotant
al menú per tornar enrera". My reading (he did not say where; it came
straight after the two links): the pages opened in a tab of their own, and
in the installed app such a page has no address bar and no way back but
the phone's own button — on the Surface, none.
- A tap on `lnkPriv`/`lnkTerms` now calls `legalOpen(url)`: it fetches the
  page (same site; the worker's copy with no signal), takes the `<article>`
  in the app's language (English, then the first, as fallbacks), imports it
  without scripts/styles/frames and shows it in `#legalBack` (`.legal-view`,
  full screen over the Menu, styled by the app's own colours so it follows
  the theme). `#legalClose` (`.legal-fab`) is the floating button, bottom
  left: "← Enrere", title "Torna al menú".
- **No iframe, on purpose:** a frame's own navigations go into the history
  that THE PHONE'S BACK BUTTON counts. `legalBack` is in `NAV_BTN`, so the
  phone's back closes it like any window.
- A link from one page to the other opens here too (a click handler on
  `#legalDoc`); links to Google open in a tab as they did. Ctrl/middle click
  on the Menu's links still opens the page itself, and the pages are
  unchanged for whoever arrives from outside.
- A failed fetch says so in the window and is logged ("obrir privacy.html").
- The manual is still opened in a tab of its own (`btnHelp`): not asked.
Checked in the preview at phone width: Privacitat opens in Catalan with
the button; the link to the terms swaps the page and goes to its top; the
button closes it and the Menu is still there; `history.back()` closes it
too; a refused fetch shows the message; dark theme colours. NOT checked: the
installed app on the phone or the Surface.

**The manual opens inside the app too (version `2026-12-01 · 8`).** Asked
after `· 7` whether the manual should get the same button: "Sí, també el
manual".
- `btnHelp` calls `manOpen()`: the same `#legalBack` window and the same
  floating button, with the manual in an `<iframe class="legal-frame">` —
  whole and untouched, because it is a long page with its own styles, index
  and pictures (the two short pages are taken apart instead, see `· 7`).
  With Ctrl or Shift held the button opens a tab as before, to read it
  beside the app on a computer.
- **The history rule again:** the frame is made new at every opening and
  removed on closing (`legalClose` drops any iframe and the `is-frame`
  class), and the manual's index links (`#despeses`…) are caught in the
  frame's document and scrolled to by hand — a second load or a jump inside
  a frame would add steps to the history the phone's back button counts.
  Other links get `target=_blank`.
- **Theme.** The manual's dark look depends on the device's
  `prefers-color-scheme` (its `@media` block and every picture's
  `<source>`), the app has a theme of its own, and Chrome does NOT pass the
  frame's `color-scheme` down to that media query (tried). So on load the
  app rewrites those conditions inside the frame to `all` / `not all` by its
  own theme. If the manual ever gets a `prefers-color-scheme:light` rule,
  `manOpen` has to learn it.
- The body of the manual gets 96 px of bottom padding in the frame, for the
  button.
Checked in the preview at phone width: opens from the Menu; an index link
goes to its section with no new history entry and no hash; the button and
`history.back()` both close it and the Menu is there; app dark → dark
manual with the dark pictures, app light → light; Ctrl+click opens a tab;
Privacitat still opens after it. NOT checked: the installed app on the
phone or the Surface, nor without a connection.

**A new version is said to an app left open, and no sync in the background
(version `2026-12-01 · 9`).** He sent the Diagnòstic file of his Android
phone (installed app, real Google session, `· 7`): five errors since
2026-11-29, all "Failed to fetch" on reading or saving Drive, and no
"política de contingut" line — the first evidence that the strict policy
blocks nothing on the phone. Two things in it, both fixed at his "Sí, totes
dues":
- **An old build kept running.** A `2026-11-29 · 7` instance logged errors
  on 2026-12-01 at 21:18–21:58, after a `2026-12-01 · 3` one had at 20:55
  (the stacks' line numbers confirm two builds): a window left open never
  takes a new version, and nothing said so.
  - `version.json` beside `index.html`: `{"v":"<APP_VERSION>"}`. **Written by
    `tools/csp.py`** (the step every change ends with); `--check` and
    `tools/proves.py` refuse a file that does not say the page's version;
    `tools/pre-commit.sh` (`--check-staged`) stops a commit of `index.html`
    whose `version.json` is not in it or says another version — **the
    installed copy at `.git/hooks/pre-commit` is still the old one; he
    reinstalls it with `cp tools/pre-commit.sh .git/hooks/pre-commit`.**
  - The app: `updCheck()` fetches it 20 s after starting, on coming back to
    the screen, on `online` and every half hour — at most once in ten
    minutes, never while hidden. `verNewer(a,b)` compares date then number;
    only a NEWER published version shows `#updBar`, so a version.json left
    behind cannot make every device ask for an update that is not there.
    "✕" hides it for four hours.
  - `updGo()` (the button): asks first if `hasUnsaved()`; saves to Drive if
    something is pending; then `updFetchNew()` asks for `./` through the
    worker until the answer carries a newer `APP_VERSION` (three tries, 4 s
    apart) — so the worker's copy is the new page before the reload, since
    on a slow line the worker answers a reload with its copy; then
    `registration.update()` and `location.reload()`. If the new page cannot
    be had it says so and stays. It never reloads by itself.
  - The whole block sits at the END of the script (above PRIVACY AND TERMS):
    it fills `NV_T`, which does not exist higher up.
- **The noise.** `setInterval(syncTimer,30000)`: the tick is skipped while
  `document.visibilityState` is "hidden" (Android cuts a background app's
  network; coming back syncs at once, as before), and `errOnline` does not
  log while hidden. An upload under way is not stopped. On a computer a tab
  in the background stops syncing until it is looked at again.
Checked in the preview with `fetch` stubbed: same/older/garbled version →
no bar; newer → bar with the version; ✕ hides and a new check keeps it
hidden; the button with no newer page to fetch → "Updating…", message
after ~12 s, button back; with a newer page → reloads; hidden → no tick, no
log line, no version check; visible → all three. Three tests for
`verNewer`, 43 in all. NOT checked: a real publication reaching a phone
left open — that is his to see after the NEXT version (this one has to be
running already for the bar to appear).

**Back from an option of the visit's menu returns to the menu (version
`2026-12-02 · 1`).** He, on Android: "dins el menú durant la visita, quan
selecciono opció i torno enrera surto del menú. Vull quedar-me al menú."
Picking a row of the ⋮ menu closes the menu and opens the row's window, so
back closed the window and left him on the visit.
- `m2Ret` (`{aid, at, seen, backing, backAt}`) is set when a row is picked
  (`openM2More`'s click handler); `m2RetWatch()` runs at the end of every
  `navRead()`. The first window to appear within three seconds is "the one
  from the menu" (`seen`). The `popstate` handler marks `backing` before it
  closes the top window; when the watch then finds no window left over the
  visit (`m2RetExtra()` — everything in `navStack` that is not in
  `NAV_LEVELS` = visit, vlog, tab), it calls `openM2More()` again, rebuilt.
- **Only the back button does it** — my decision, told to him: a window
  closed with its own button (Desa, Tanca, ✕) leaves him on the visit as
  before and forgets the menu (the watch sees the window gone with no
  `backing`). If he wants the buttons to return to the menu too, that is the
  `else if(!n)m2Ret=null` line.
- A window that stays open after back (it asked about unsaved changes and he
  said no, or it took a step inside) keeps `m2Ret`; `backing` lapses after
  1.5 s.
- The rows that open no window are marked with `nw(...)` and do not set it:
  search, save to Drive, sync, reopen.
- The reopened menu's history entry is pushed with no tap before it; Chrome
  may skip such entries, which the handler already tolerates (it closes the
  top layer whatever entry it lands on, then syncs).
Checked in the preview at phone width (the row picked with the real mouse,
back with `history.back()`): counters → back → menu → back → visit; closed
with Cancel → visit, and a later edit window + back brings no menu; general
notes and the report menu → back → menu; search sets nothing; typed
something, back, "no" → stays, back, "yes" → menu; the visit's details →
back → menu; delete confirmed → no menu, no error. NOT checked: a real
Android phone with its back button or gesture.

**The screen typeface comes from the app itself (version `2026-12-02 · 2`).**
One of the review's proposals, picked by him from the list of what was
pending ("Treure la lletra de Google Fonts i servir-la des de l'app"). Inter
came from Google Fonts: a stylesheet and the font files asked of Google at
every first opening — the last thing the page fetched from a third party to
draw itself, and one that gave Google the visitor's address.
- **Eight files downloaded with his yes** (asked with the list: name, source,
  size; "Sí, baixa'ls tots"): the seven `.woff2` that Google's stylesheet
  gave for `Inter:wght@400;500;600;700;800` — Inter v20, the variable font,
  one file per alphabet — from `fonts.gstatic.com`, each fetched twice and
  compared, and `OFL.txt` from `github.com/google/fonts`. In
  `lib/inter-v20/`, named by alphabet; sizes and SHA-256 in `lib/README.md`.
- `index.html`: the three `<link>`s to Google are gone; seven `@font-face`
  rules open the stylesheet, with Google's own `unicode-range`s and
  `font-weight:100 900` (one file, every weight). **The policy lost
  `https://fonts.googleapis.com` (style-src) and `https://fonts.gstatic.com`
  (font-src)** — `tools/csp.py` only rewrites script-src, so those were
  edited by hand.
- `sw.js`: `FONTS` (the seven files) is fetched with the libraries by
  `precarregaLibs` and kept in `fsl-libs-1`, but is NOT in `estatLibs`: the
  line "what is missing for reports without connection" is about reports.
  Google Fonts is out of the `CDN` pattern.
- `privacy.html` (dated 2 December now, three languages): Google Fonts is no
  longer among the requests; the typeface is "part of the app itself".
- A new version of Inter = a new folder name, like every library.
Checked in the preview: Inter loads from `lib/` (`document.fonts.check`),
no request to Google for it, no content-policy line; Greek, Cyrillic,
Vietnamese and extended Latin text fetch their own files when shown; after
one reload the worker holds all seven. NOT checked: a device with no
connection, and the installed app.

**The format of the data has a number (version `2026-12-02 · 3`).** One of
the review's proposals, picked by him from the list of what was pending ("Un
número de versió dins dels fitxers de dades"). The case: two devices of one
account on different versions of the app; the day a version writes
something an older one would misread, the older one damages it at its next
sync. Nothing said which generation of the app had written what. There is
no real data yet, which made this the cheap moment.
- `DATA_FMT` (1), declared with the storage keys at the top. **Raise it only
  for a change that makes data an older app would damage** — not for a new
  optional field. Raising it locks every device that has not updated out of
  syncing until it does.
- **Visits carry `fmt`**, set by `stampChanged` on every visit this app
  changes (never lowered); none = 1. The data file and `session.json` are
  bare lists, and a wrapper would have broken every older app and old ZIP —
  so the number is inside each visit and travels with it. `fmt` is in
  `FLD_SKIP` (not a field merged by time); `visitMerge` gives the result the
  higher of the two copies' numbers (`visitMerge0` is the merge it was).
- **The three one-object files** (history, users, company settings) carry it
  as the `v` they always had and nobody read: `histMerge`/`usrMerge` write
  `max(DATA_FMT, both)`, `cfgBuild` writes `DATA_FMT`.
- **Obeyed** (`fmtMeet(n, where)` → sets `fmtAhead`, logs once per page,
  shows `#fmtBar`): `loadFromDrive` returns before merging anything;
  `saveToDrive` does not write (also when the file read just before writing
  turned newer); `histSync`, `usrSync`, `cfgPull`/`cfgPush`,
  `saveSessionJsonToDrive` and the Outputs reconcile's adoption skip;
  `syncTick` does nothing at all. Local work goes on and is saved on the
  device; after the update the load-time merge pushes it. `fmtAhead` only
  clears with a reload.
- `mergeImportedSessions` leaves out visits with a higher `fmt` and says so.
- The bar's button (`fmtGo`) runs `updCheck(true)` and then `updGo()`; with
  no newer version found it says so and the block stays.
- Diagnòstic shows "Format de les dades: 1" (+ the account's when ahead).
- **It cannot protect against versions before this one: they do not look.**
Seven tests ("Format de les dades"), 50 in all. Checked in the preview with
the fake Drive: a save writes `fmt:1` on the visit and `v:1` on history and
users; with the Drive file hand-edited to `fmt:2` and an extra visit — no
write of any kind, the file byte-identical, the local change kept, the bar,
one log line, no tick; after a reload the bar is back at once; the button
with nothing published → the message; a JSON with one newer visit → the
other one imported, a message; Drive back at 1 → a second device loads both
visits and saves normally. NOT checked: real Google, and a real bump of
`DATA_FMT` (there has been none).

**The recovery drill, and photos through the queue (version `2026-12-02 ·
4`).** He picked "Un assaig de recuperació des de Drive" from the list of
what was pending. Done in the preview with a Drive stand-in that keeps the
bytes of resumable uploads (scratchpad `gdemu_up.js`, on top of `gdemu.js`):
device A with a full visit made through the app's own forms (entries, an
internal one, a photo, notes, counters, hours, an expense with its receipt,
company settings), then an EMPTY device B with only the Google sign-in.
- **Came back on B:** the visit field for field; the photo's original byte
  for byte (SHA-256); the receipt; the history; the company settings (Gemini
  key, criteria, Despeses on, columns); the technicians' licence, installed
  by itself.
- **Did not, being device-only:** the administrator's own licence (B comes
  up as a technician until it is pasted), the device's technician name,
  language and theme, the card's digits, local folders, a half-written
  entry, and whatever had not synced when the device was lost.
- **Two findings, fixed at his "Sí, arregla-ho":** a photo taken with no
  connection kept only its 1600 px copy inside the visit — the original
  lived in `fileCache` (memory) and was gone at the next reload; and when
  the connection returned its FILE never went to the Drive folder by itself
  (`uploadStatus:"err"` stayed) until somebody pressed "Desa a Drive".
  - `handleFiles`: a photo now goes through `mqAdd(..., "photos")` first,
    exactly like a video: the original is kept in IndexedDB (`mq:<qid>`),
    sent at once when there is a connection (`mqUpload`) and otherwise by
    `mqFlush` at the next sync, start-up included; ⏳ meanwhile. If IndexedDB
    refuses it (no room) it falls back to the direct upload, as before.
  - `mqFlush`, kind "photos" only: a queued photo that ALREADY has a Drive
    id (another device pressed "Desa a Drive" and put the reduced copy up
    first) uploads its original, takes the new id and sends the reduced file
    to the Drive trash (`queueTrash`).
  - "Desa a Drive" (`syncSessionToDrive`) skips a photo whose original
    waits in THIS device's queue (`mqHere`) and nudges the queue instead.
  - As with videos, the Drive id reaches the visit one pass later when a
    sync swaps the visit in between (the `done` entry of the queue hands it
    over).
- NOT changed, told to him: a voice note recorded with no connection is kept
  whole inside the visit, but its file still needs "Desa a Drive"; the HMI
  screen photos of the counters and the drawing shots do not go through the
  queue.
Checked in the preview: online → original on Drive, queue empty; offline →
⏳, the 2400×1800 original identical in the queue, 1600×1200 inside the
visit; page reloaded with the connection back → uploaded by itself,
identical, id in the data file after the next pass; a reduced copy put up
first → replaced by the original, the reduced one in the trash; "Desa a
Drive" with a queued photo → one file, the original. NOT checked: real
Google, a real phone in airplane mode, a 12-megapixel photo and the room
fifty of them take.

**Voice notes through the queue too (version `2026-12-02 · 5`).** "Les notes
de veu també", his answer to the one thing the photo change had left out. A
voice note recorded with no connection lost nothing (the whole recording is
a data URL inside the visit), but its FILE never reached `audio/` on Drive by
itself: it stayed without a Drive id until somebody pressed "Desa a Drive".
- `buildAudioAttachment`: the recording goes through `mqAdd(..., "audio")`,
  exactly like a photo: sent at once when there is a connection (`mqUpload`),
  otherwise by `mqFlush` at the next sync, start-up included; ⏳ meanwhile.
  With no visit open nothing is queued, as before. `uploadAudio` is gone.
- `upBadgeAc` has a "queued" badge (⏳, the photo's own title, so no new
  translation key); `audioChipEl` shows it in the log too, where a chip
  carried no badge at all.
- `mqFlush`: a queued voice note whose file is missing from the queue is
  sent from the copy inside the visit (`fileFromLocal`) instead of being
  marked as failed. A voice note that ALREADY has a Drive id (another device
  pressed "Desa a Drive" first) just leaves the queue: the bytes are the
  same, so there is nothing to replace — unlike a photo.
- "Desa a Drive" already skipped anything whose file waits in this device's
  queue (`mqHere`), so it never puts up a second copy.
- Found on the way and fixed: the retry on a failed attachment
  (`retryUpload`, the ! on the chip) sent a voice note to `photos/`; it now
  uses `mediaKind(img)`. "Desa a Drive" used to move it back to `audio/`.
- The bytes are now kept twice on the device while the note waits (inside
  the visit and in the queue): somewhere between 0.2 and 1 MB a minute (my
  estimate, not measured), and the queue's copy goes once it is uploaded.
Checked in the preview with made-up recordings (a real microphone was not
used): online → file in `audio/`, queue empty; offline → ⏳ on the chip and
in the log, the bytes identical in the queue; page reloaded with the
connection back → uploaded by itself, identical, id in the visit at the
next pass (30 s); "Desa a Drive" with a queued note → one file, identical;
a Drive id arriving from another device first → nothing uploaded, queue
empty. NOT checked: real Google, a real phone in airplane mode, a real
recording. Still not through the queue: the HMI screen photos of the
counters and the drawing shots.

**The counters' screen photos and the drawing shots through the queue
(version `2026-12-02 · 6`).** "fotos de comptadors i dibuixos també": the
last pictures that went straight to Drive. With no connection (or before
signing in) they kept only the reduced copy inside the visit and their file
never went up afterwards — "Desa a Drive" does not even walk the counters'
or the tests' photos.
- `mqSend(sess,img,file,kind,paint)`: one way in — `mqAdd`, then `mqUpload`
  at once when there is a connection, "queued" otherwise; falls back to the
  direct upload when IndexedDB refuses the file. `fileNamed(file,name)` gives
  the file its own name BEFORE it goes up, so `shotUploaded` (put the name
  back after the upload) is gone.
- `ctrShotTake`, `ptShotTake`, `uploadDrawingShots` go through `mqSend`.
  The photo a new one replaces, or one taken off (`ctrShotDrop`,
  `ptShotDrop`, `putDrawingShot` in the composer), leaves the queue too.
  `ptShotTake` now puts its photo back by id after the upload, as the
  counters' already did (a sync may swap the visit meanwhile).
- `mqFind` also looks in `counters.arr/dep.shot` and in every test's
  `shotStart`/`shotEnd`, and returns `fld` ("counters" / "prodTests").
  `mqFlush` (`mark(f)`) hands that field over as a NEW object, because
  `stampParts` compares fields by reference: changed in place, the Drive id
  would not get its `fAt` and could lose against another device's copy.
  It also redraws the counters' and the test's window when one is open.
- The two windows say "⏳ a la cua" under the photo (`uiT("a la cua")`,
  already in the tables).
- The account card said "N vídeos a la cua per pujar" for whatever waited —
  wrong since photos entered the queue in `· 4`. It says "N fitxers a la cua
  per pujar" now, built from keys the tables already had.
- A direct upload that loses the race with the queue (`mqUpload` answers
  false because `mqFlush` took the item first) no longer marks as "queued"
  a picture that already has its Drive id (video, photo, voice note and
  `mqSend`).
Checked in the preview: a counters photo online → full-size file in
`photos/` under "<project> comptadors arribada.jpg"; offline, the counters'
departure photo, a test's start photo and a drawing shot → ⏳ / "a la cua",
the three files identical in the queue; page reloaded with the connection
back → the three uploaded by themselves, identical, under their own names,
ids in the visit at the next pass and in the Drive data file at the one
after, `fAt.counters` and `fAt.prodTests` stamped; a queued photo taken
again → one item in the queue; taken off → none. NOT checked: real Google,
a real phone, the drawing shot made from a real manual (the test put a
picture in by hand through `putDrawingShot`).

**The loose files of the visit's folder through the queue (version
`2026-12-02 · 7`).** "els fitxers solts de la carpeta també": the last
upload that went straight to Drive ("＋ Afegeix fotos / vídeos" in "Fitxers de
la carpeta"). With no connection it answered "N fitxer(s) no s'han pogut
pujar", and before signing in it refused the files outright.
- A loose file belongs to no entry: nothing in the visit points at it, so
  `mqFind` cannot find it and there is no Drive id to hand over. Its queue
  item carries `loose:true` (`mqAdd` takes a fifth argument, `extra`, merged
  into the item) and is enough by itself: `sessId` for the folder, `kind`
  for photos/ videos/ audio/.
- `mqLoose(it,sess,file)` uploads one and drops it from the queue (no `done`
  entry). `mqFlush` takes the `loose` items first; one whose visit is not on
  the device is dropped after a day, like an attachment nobody carries.
- `folUpload`: each file goes through `mqAdd(...,{loose:true})`, then up at
  once when it can; `ensureToken()` is still called first when signed in and
  online, as the direct upload did. Only a file the device cannot keep AND
  cannot send counts as failed (the old alert).
- The window has `#folQueue` above the list (`folQueuePaint`): the files
  waiting for THIS visit, each with a ✕ (asks first; not while it is on its
  way up). It shows with no connection and before signing in, when the list
  itself cannot. `folQueueUp`, called by `mqFlush`, repaints it and re-reads
  the folder when the window is open.
- Three new strings, in their own block at the end of the script.
- A waiting file is not in the ZIP until it is on Drive: the ZIP reads the
  folder.
Checked in the preview: online → in `photos/`, in the list, queue empty;
offline, a photo, a video and a third one → the three under "⏳ A la cua",
identical in the queue; the ✕ takes one out; page reloaded with the
connection back and the window open → the two uploaded by themselves (to
`photos/` and `videos/`, identical, one copy each), the window moved them to
the list without being touched; not signed in → queued without any alert,
and up at the first flush after signing in. NOT checked: real Google, a real
phone, a large video.

**The ZIP import's media through the queue (version `2026-12-02 · 8`).** "la
importació del ZIP també". Imported with no connection or before signing in,
the media a ZIP carries was not restored at all ("inicia la sessió i torna a
importar"), and a file whose upload failed was counted and forgotten.
- `importSessionZip`: WITH a connection nothing changes — each file goes
  straight to Drive, not through IndexedDB first (the ZIP is still there to
  import again, and a large video would be written twice for nothing). What
  cannot go up — no token, offline, or an upload that fails — is kept with
  `mqAdd` under its attachment, marked "queued", and `mqFlush` sends it at
  the next sync. Its `driveId` is cleared first: the one it came with points
  at another folder or another account, and `mqFlush` treats a queued photo
  that already has an id as "replace that file with the original".
- A file that is NOT in the ZIP (fetched from Drive by its old id) still
  needs the connection: counted as not restored, as before.
- The repair pass over a visit already on the device skips a video that is
  already waiting (`img.qid`), so importing the same ZIP twice queues nothing
  twice.
- `tally.queued` / `sum.queued`, and one more line in the closing alert
  ("N fitxer(s) multimèdia a la cua: …"), its words in the block added in
  `· 7`.
Checked in the preview with made-up ZIPs (photo + video + voice note):
online → the three restored directly, queue empty, the old alert; offline →
"3 fitxer(s) multimèdia a la cua", ⏳ on the three, identical in the queue;
the same ZIP imported again → still three; page reloaded with the connection
back → the three uploaded by themselves to photos/ videos/ audio/ of the
visit's new folder, identical, one copy each (the photo's id reached the
visit one pass later: a sync swapped the visit while it was going up — the
`done` entry handed it over); not signed in, a ZIP with one video inside and
one only on Drive → one queued, one "no s'ha restaurat", and the queued one
up at the first flush after signing in. NOT checked: real Google, a real
ZIP made by the app, a large video.

**The company's own tag list (version `2026-12-04 · 1`).** Offered earlier (the
settings-window paragraph), explained to him on 2026-12-04, and decided in one line:
"Substitueix. Pot continuar. Sí, un sol idioma." — the company's list
REPLACES the app's six; a tag that is not on the list CAN still be typed; the
tags are in ONE language, as the administrator wrote them.
- The settings file has one more field, `tags`: an array of strings, absent
  when the company has none. An older app ignores a field it does not know and
  a newer one reads a file without it as "the app's six", so `DATA_FMT` was
  NOT raised. Like every other value of the file, the last publish wins and a
  technician's device cannot change it.
- `tagClean(list)` (by `TAG_GEN`): trims, collapses spaces, drops blanks and
  repeats whatever the capitals, at most 60 tags of 40 characters. Used on the
  way in (`cfgRemember`) and on the way out (`cfgWinSave`).
- `cfgTags()`: the list this device applied last, or null. It reads
  `LSP+"cfg"` by its own key because `fillTagTargets` runs on the first screen,
  before the settings' variables are declared.
- `fillTagTargets()`: the datalist `#tagOptions` holds the company's tags
  instead of `TAG_GEN` (no label beside them: they are data, nothing
  translates them); the edit window's placeholder shows the first three; and
  the dropdowns `#tagSel` / `#eTagSel`, which used to exist only for the linked
  manual's conjunts, now list the company's tags too — a datalist barely shows
  on a phone — under two headings ("Etiquetes de l'empresa", "Conjunts del
  manual") when there are both. Called again from `cfgApply` and after a
  successful `cfgWinSave`, so the Tag box follows the list at once.
- The window (`#cfgBack`) has a section "Etiquetes" with a textarea
  (`#cfgTags`, one per line) before the technicians' licence; saved blank, the
  field is deleted from the file and the six come back. `cfgBuild` carries the
  published list along (like `exOn`), so a publish from another path does not
  drop it. `cfgList` (the confirm and the technician's read-only view) has one
  more line, "Etiquetes de les entrades: N etiquetes | les de l'app".
- Nothing else looks at the list: entries keep the tag they were given, the
  history and the reports print `e.tag` as it is (the report builders were not
  touched; `typed.push(e.text,e.tag)` in `buildPdfBlob` only picks fonts), and
  nothing validates a tag against the list.
- Words in a hand-written block at the end of the script ("the company's own
  tags"), in the standard form: `tools/i18n_check.py` recognises a block only
  by the exact line `Object.keys(es).forEach(function(k){NV_T.es[k]=es[k]});`
  (a guarded variant made the count of missing keys jump from 121 to 145).
  None of the ten keys existed before, so nothing is overridden.
- `tools/captures.py`: the `cfg` capture has four example tags and is taller.
Checked in the preview with a fake Drive and two profiles on it: before any
list the Tag box offers the six and the dropdown is hidden; a list of six
lines with a repeat in other capitals, padding and a blank line is saved as
four tags, the file holds `tags`, the datalist and the dropdown hold only
those four, picking one in the dropdown fills the box, an entry takes it, and
an entry with a tag typed by hand that is not on the list is accepted; with
made-up manual conjunts the dropdown shows the two headings; reopening the
window shows the list; the second profile had the list when it started; saved
blank from the second profile, the file loses `tags`, the six come back there
at once and on the first profile at its next start, and the two entries keep
their tags; the ten new strings resolve in es and en. NOT checked: real
Google, a real phone's own datalist/dropdown, a technician's licence (the
profile was on the trial, which is not a technician).

**The manual's "to the top" button (version `2026-12-04 · 2`).** "Al manual hi
ha botó Enrera, vull també per anar al principi del document". A second
floating button in the reading window (`#legalTop`, class `legal-fab top`, on
the right; "Enrere" stays on the left). First for the manual only, as he
asked; offered for the two short pages (privacy, terms) and he said "Sí,
també" the same day, before committing, so all three are in `· 2`.
- `manOpen`'s load handler listens to the frame's own scroll and shows the
  button once the reader is more than 500 px down; `legalClose` hides it.
- The click sets the frame document's `scrollTop` to 0. No jump to "#": that
  would add a step to the history the phone's back button counts.
- Privacy and terms are not in a frame: `#legalBack` itself scrolls, so a
  scroll listener on it (skipped while `is-frame`) shows the button and the
  click sets its `scrollTop` to 0. `legalOpen` hides it (a page opens at the
  top, and so does going from one page to the other).
- Two strings added to the privacy/terms block of translations.
Checked in the preview at phone width: hidden at the top, shown after
scrolling, a real click takes the manual to the top and hides it again, the
history length does not change, closing removes it, the manual reopened
starts without it; es and en resolve. Privacy and terms: hidden on opening,
shown after scrolling, the click goes to the top and hides it, hidden again
after following the link from one page to the other, and gone on closing.
NOT checked: a real phone, the Surface.
Found on the way, in `tools/captures.py`: Chrome's profile for the captures
(`%TEMP%/fsl-captures-profile`) is kept between runs, and the `cfg` capture,
the last one, leaves the example company tags of `· 1` in it — so on the NEXT
run the composer and the edit window were captured with the company's
dropdown (entrada-nova 100 px taller). `base()` now takes `tags` out of the
stored settings before every capture; two runs in a row give the same files.

**Short codes in the reports' Adjunts column (version `2026-12-04 · 3`).**
"Quan el text d'adjunts és molt llarg, es veu molt atapaït. Provem en comptes
de nom algun tipus d'icona o codi que identifiqui la foto?" Four boards on the
design canvas (as it is, H codes, I icon and count, J no column); he chose
**"La H, codi curt"**. It is the ONLY change to the reports he has approved:
the other proposals on that canvas (A–G, I, J) stay unchosen.
- `attCodes(entries)` walks the log once and gives every file a code: `F1…`
  photos, `V1…` videos, `A1…` voice notes, numbered through the whole report
  in log order (an entry's own files, then its outcome's). It returns a Map
  keyed by the file object, with `.n` (how many of each) and `.fix` (is there
  any outcome file). `attItems(e)` now also says `fix` per item.
- `attRows(e,codes)` gives an entry's files three to a line; `attRowsText`
  is the plain text of that ("F1 F2 V1\nF3"), what the PDF and the Word
  measure the column with. `attLegend(codes,R)` builds the one-line legend out
  of keys that already exist (`R.photo`, `R.video`, `R.voice`, `R.fix`) — no
  new key in `RPT.en`, so nothing new to translate; only the letters in use
  appear, and no legend at all in a report without files.
- **HTML**: the cell is a wrap of small bordered chips, blue, the outcome's
  green; a photo's chip goes to `#fsl-ph-k`, a video's or a voice note's
  through `mediaA`; `title` = the file name (and the duration of a voice
  note). The column is 84 px wide. The annex caption starts with the code.
- **PDF**: the cell holds empty lines to book the room and `didDrawCell`
  writes each code itself, so each one gets its own colour and its own link
  rectangle (`toShot` for a photo, `doc.link` to `mediaHref` otherwise). The
  legend is a 7 pt line over the table head (its 4.2 mm are counted in the
  "does the head fit on this page" check). Annex: code in bold, then the time,
  the name on the line under.
- **Word**: `codeRun(a,size)` is an Internal/ExternalHyperlink run per code,
  one paragraph per line of three; a legend paragraph before the table; the
  annex's bookmark paragraph is code + time.
- `entryColWidths`: the column's minimum is now the widest line of codes (up
  to 36 mm) so three codes never wrap; in the test visit the column went to
  17.4 mm and the description got the rest.
- `attLine` stays only for the name line of the Word annex.
What is lost, said to him: a video's or a voice note's NAME is no longer
printed in the PDF or the Word (the annex has photos only) — the code opens
the file; the voice note's duration shows only as the HTML chip's tooltip; and
the numbers belong to each document, so a photo added in the middle of the
visit renumbers the ones after it in the next revision.
Checked in the preview with a made-up visit (5 entries, 9 photos, 2 videos, a
voice note, an outcome photo): the three formats in ca, legend in es and en,
a visit with no files (no legend, no annex), 14 photos + a video + a voice
note in one entry (five lines of three and one of one, nothing wraps), the
print HTML (no outside links), the local HTML of the ZIP (`photos/`,
`videos/`, `audio/`), the internal PDF. The PDF was rendered with the app's
own pdf.js and its link rectangles read; the Word was checked by reading
`word/document.xml` out of the file. NOT checked: the file opened in Word
itself, Acrobat, a phone, the jump inside "Revisa i signa", a translated
report through Gemini.

**Elements of the schematic, by station (version `2026-12-05 · 1`).** The user: "vull un ordre per
les zones p.ex («STATION 700: BOX FORMER») i poder identificar un element que jo escrigui i que em
surti les dades de l'esquema. Vull poder fer servir l'element a l'informe per nom com amb recanvis",
and on how it enters an entry: "igual que amb els recanvis. A dins i a sota." The splitter now writes
three more blocks into the catalogue (all optional; a catalogue without them is read as before):
`sheets[].title`; `stations[]` `{num, name, sheet}`; `elements[]` `{tag, letters, kind, field,
station, name, sheet, sheets[]}` — `kind` one of sensor / valve / safety / motor / button / light /
pressure or "", `station` the station's number, 0 the cabinet, null not known, `name` what the
element does as the schematic prints it, and no page inside an element (the page comes through
`sheets[]`, which already follows the renumbering of a cut-down PDF).
- **The device search (`#devBack`) is now one item per ELEMENT** when the catalogue has `elements`:
  `buildDeviceIndex` returns `{el:true, tag, name, kind, field, st, stName, full, page, others[],
  mats[]}` — `mats` are the electrical material list's lines of that tag (the old row objects),
  `others` the other sheets the tag is drawn on, each with its title. Material lines whose tag is on
  no sheet (cables, mostly) follow as items of their own with `st:null`. Without `elements` the
  index is the material list line by line, exactly the old one. `getDeviceIndex` adds `man`,
  `manName` and `mi` (the manual's place among the visit's), and copies `man` onto the `mats`.
- **Order and grouping.** `devStKey` = manual + station (two manuals can both have a 700),
  `devStOrd` = stations by number, then the cabinet, then no station; `devCmp` puts field elements
  first inside a station, then the tag in numeric order. With nothing typed and no station chosen
  the list IS the stations (`.dev-stb`, with "N de camp · M en total"); `#devSt` is the same choice
  as a select. Searching the whole schematic prints a sticky header (`.dev-sth`) per station;
  inside a station a tag that starts with the text comes first, then tags containing it, then
  names. The match is now by WORDS, every one of them, over one string per item (`devHay`: tag,
  name, kind in Catalan and in the app's language, station title, and each material line's
  designation, maker, type and reference). 40 results at most over the whole schematic, 400 inside
  a station.
- **Three things per element** (`devRow`): «Al text» → `devInsertText` writes the quoted
  `"<name> - <tag>"` at the caret the entry's text had when the window opened (`devCaret`; the box
  is `#eText` from the editor and `#entIn` from the composer, `devTextTa`) and sends an `input`
  event so the box grows and the composer's draft is kept; «A sota» → `devAddElement` pushes a part
  `{pos:tag, ref, cant:"1", denominacio:"<name> - <tag>", conjunt:"Esquema elèctric", grup:"Full N",
  page, st:"inf", dev:true}`; each material line keeps its own «Afegeix» → `addDevicePart`, as
  before, with `lastPartSt`. The name is `devElName`: the schematic's, else the first material
  line's designation, else the tag alone. **The tag goes in `denominacio` because no report prints
  a part's `pos`** (they print quantity, reference, name, status). The reference travels with «A
  sota» only when the tag has exactly ONE material line. `lastPartSt` is not touched by «A sota».
  Enter on an exact tag does «A sota» (or «Afegeix» on an old catalogue).
- `textInsertAt(ta,ins,at)` is the one place that writes at a remembered caret with single spaces
  around; `insertPartText` uses it too (same behaviour as before).
- **The reports' two notes do not fire for an element that was only named**: `devNamedOnly(p)` =
  `dev` and status `inf`; `manualsOfParts`, `manualNoteOf` and `hasDevPart` skip such parts. Both
  notes speak of ordering ("s'han demanat…", "abans de demanar-los"), and nothing was. An
  informative part off a DRAWING still raises the manual's note, as it did.
- The kinds' names are a table of their own, `DEV_KIND` (ca / es / en), read by `devKind`, not
  `uiT`: "Seguretat" is already a key of the interface with another meaning. `#devList` and
  `#devSt` are `data-noui`: what they show is the schematic's own text, and every label of the
  app's inside them goes through `uiT` by hand. **The checker's baseline is now "unique keys
  missing 135"** (was 121): the fourteen new ones are `DEV_KIND`'s own values.
- No change to what is saved or synchronised: a part is the same object it was. `DATA_FMT` stays.
- The rows of the list are now a block with the buttons underneath (`.dev-acts`), for every
  catalogue: three buttons and the other sheets do not fit beside the text on a phone.
- Checked in the preview with an INVENTED catalogue (two stations, cabinet, a cable line): the
  station list and counts, the select, search by tag / name / kind / two words / reference, the
  three buttons from the composer and from the editor, the draft kept, Enter on an exact tag, a
  sheet button opening the right page of the right manual, an old catalogue (no select, no
  headers, «Afegeix» as before), both notes for a visit with a replaced device and neither for one
  with only named elements, Catalan and English, phone width. `tools/proves.py`: 50, 0 failures.
  **Not checked: a real catalogue from Drive inside the app, a real phone, two manuals in one
  visit, the reports' PDF and Word with such a part** (they print it through the same parts table).
- Seen in the two real catalogues and NOT handled here (it is the splitter's): tags that begin
  with a letter (M201, P201, X220 — they look like potentials and terminals) are in `elements`,
  and the M ones come marked as field motors (9 and 12 of them). Told to the user.
- Still to do, as planned with him: the viewer's index of the schematic by station with the sheet
  titles (`buildViewerNav`, group `elec`) — the material list's sheets (10000…) must be left out
  of the last station by the electrical table's pages; later, the checklist per station.

**The viewer's index of the schematic, by station (version `2026-12-05 · 2`).** The third piece of
the same plan ("Sí, fes-lo"). In `buildViewerNav`, group `elec`, when the catalogue has `stations`:
- A sheet's line is "Full N · <title>", and the index is cut by headings (`lvl:0`): «Dibuixos de la
  màquina», «Armari», each station under its cover sheet's title, and the material list LAST (its
  own item, which in a catalogue without stations still comes first, as before). A heading's page
  is its first sheet's; a station's cover sheet is the heading itself (one line, not two).
- **Which sheets are a station's goes by the sheet's NUMBER** (`stOf`: the last station whose
  number is not above it), never by the title — the splitter's rule for the elements, and for its
  reason. Below 90 a sheet is a drawing of the machine and before the first station the cabinet:
  the splitter's own two numbers (`stationOfSheetNum`).
- **The material list's sheets are numbered past the last station** (10000…) and would fall in
  it: a sheet goes by the table whose page it is (`tabAt`) before it goes by its number. The list's
  own COVER sheet has no rows, so it is no page of the table: it joins the list because it carries
  the same title as the sheet after it (a backward pass over `bands`).
- **The elements are NOT recorded on the drawings of the machine**: in both real catalogues no
  element's `sheets` names a sheet below 90. So "which of the first sheets are drawings" cannot be
  read off what they show: the cover and the schematic's own index are the run of consecutive
  numbers the schematic opens with (1…5), and the drawings start at the first gap (`drw0`). No
  gap, no «Dibuixos de la màquina» heading. For the same reason the element search's "other
  sheets" buttons never offer a machine drawing — "where is it on the machine" needs the splitter
  to record the tags on those sheets, which it was told not to do yet.
- The tags under a sheet's line come from `elements` when there are any (every tag drawn there,
  the sheet's own first and the field ones before the rest; six at most), and from the material
  list as before when there are none.
- A catalogue without `stations`: the flat list it had, with the sheet's title added when it has
  one.
- Checked in the preview by calling `buildViewerNav` on the SHAPE of the two real catalogues
  (sheet numbers, pages and station numbers as they are; every title, name and reference replaced,
  the file deleted afterwards): 5 front sheets, then drawings / cabinet / 3 and 6 stations /
  material list with its cover, items in page order, the current-page mark on the right line; and
  on the same shape without `elements` and without `stations`. `tools/proves.py`: 50, 0 failures.
  The checker's baseline stays at 135. **Not checked: the real viewer with the real PDF, a phone.**

**Drawing on a photo or on a sheet of the manual (version `2026-12-06 · 1`).** He asked: "Voldria,
sobre la foto/dibuix poder dibuixar. Voldria figures establertes com fletxes o rodones per poder
assenyalar zones o detalls. Fes una proposta." Three proposals on a design board (A arrow + circle
only; B five figures, colours, a made figure can be chosen and corrected; C = B + numbered marks
with captions under the photo in the report). **He chose B.** C is NOT built and would be a change
to the report: not to be done unless he asks.
- **How a marked photo is kept** (comment at "DRAWING ON A PHOTO" in `index.html`). An attachment's
  `data` is what every screen and report shows, so a marked photo keeps `marks` (the figures as
  data, fractions of the picture: `t` a/o/r/p/x, `c` r/y/w/b, `p` points, and for a text `s`, `z`),
  `orig` (the reduced copy without marks: what `data` was) and `data` = the picture with the marks
  painted in (`mkRender`). **No screen and no report had to change.** `mkAt` = when the marks last
  changed. Every mark removed: `data` is `orig` again and the rest goes.
- **The original is never touched.** The full-size file on Drive stays as taken, and the three
  places that send "the photo" from the copy inside the visit send `orig`: `fileFromLocal`,
  `syncSessionToDrive` and the ZIP's fallback. **Anything new that uploads or exports a photo from
  `img.data` must use `img.orig||img.data`.**
- **The editor** (`#mkBack`, `mkOpen(img,after,onCancel)`): works on a COPY of the marks until
  Desa; pointer events on an SVG laid over the picture, everything read in fractions of it. A drag
  from anywhere makes a figure of the tool in hand; a TAP chooses the figure under it (`mkHit`: a
  line first, then the smallest); the chosen one is moved by dragging it and resized by its
  handles (`mkHandles`); a colour tapped with a figure chosen recolours it. A figure is NOT chosen
  after being drawn, on purpose: the next drag starting inside it must draw, not move. Text goes
  through a field under the picture (`mkTextAsk`). Undo = snapshots of the list; "changed" =
  "there is something to undo". Always dark. Wide and landscape: the tools go to a rail on the
  left. No zoom inside the editor (v1).
- **Where it opens.** The photo viewer (`openAttachment` > `mediaActsFor`): «✎ Dibuixa», and
  «Original / Amb marques» on a marked photo. Only for an entry's photos (thumbnails of the log,
  the composer, the edit window, the resolution) -- expenses, counters and test shots open the
  same viewer without the buttons. Not on a closed visit (`mkCan`); not on videos.
- **A sheet of the manual**: «✎ Dibuixa» in the drawing viewer's bar (`mkFromSheet`) files the
  sheet on screen with the entry being written (edit window, else the composer) the way picking a
  part does (`putDrawingShot`, one shot per sheet) and opens the editor on it. Cancelled with
  nothing drawn, a shot made only for this is removed. `putDrawingShot` now carries the hand marks
  over when the shot is made anew (a part picked later) and re-bakes them (`mkBake`); it returns a
  promise. `shotPaintMarks` = the part-marks painting, taken out of `captureDrawingShot`.
- **Saving** (`mkSet` > `mkTouch`): the picture object is changed IN PLACE (uploads in flight hold
  it) and its ENTRY is replaced by a new object with `editedAt` (`mkWrap`), so the change is
  stamped (`mAt`) and merged by the entries' own rule. No new merge rule, no `DATA_FMT` change: an
  older app shows the marked `data` and carries the other fields along. In the edit window the
  marks of an already-saved photo are saved at once (as a rename is), whatever Cancel does later.
- **The marked copy on Drive** (`mkSync`, run beside `mqFlush` at every sync, on coming online and
  after a save of marks): for every marked photo of a SAVED entry whose `mkUp` is not its `mkAt`,
  `<name>_marcada.jpg` goes to the visit's photos folder, made from `data` (no queue of its own).
  The same Drive file is written over while there is one (`mkId`, `mkPut`; gone or trashed = a new
  one); a photo left without marks sends it to the trash; removing the photo or the entry trashes
  both (`mkIdsOf` in `saveEdit` / `delEntry`); a rename renames both. Noting `mkId`/`mkUp`
  replaces the entry (so the id travels) but touches neither `editedAt` nor `updatedAt`.
  Known limits: two devices that both see marks without a copy in the same minute can each upload
  one (one stays loose in the folder); deleting the copy by hand in "Fitxers de la carpeta" is not
  noticed until the marks change.
- Checked in the preview (made-up visit and picture, Drive stand-in): the five figures and four
  colours with the mouse, choose / move / resize / recolour / delete / undo, text placed and
  chosen, save (entry replaced, `editedAt`, `orig` kept, thumbnails and viewer show the marked
  one, Original toggle), composer and edit window, closed visit, `mkSync` (create, write over the
  same id, nothing to send, trash), a stand-in sheet (filed, cancelled, kept, re-made with the
  marks carried), phone and wide layouts. `tools/proves.py`: 54, 0 failures (4 new, "Les marques
  d'una foto"). The checker's baseline is 136 (the one new "missing" is `MK_FONT`, a font list).
  **Not checked: a real finger on a phone or the Surface, the real viewer with a real PDF, Google's
  real Drive, the PDF / Word reports with a marked photo, a photo taken with the camera.**

**The company's logo on the documents (version `2026-12-06 · 2`).** He asked: "Vull poder pujar una
imatge (normalment logo corporatiu) per poder personalitzar els documents, especialment els que
s'entreguen als clients." (He attached a saved copy of his company's web page as the example; it
holds only links to the logo, and nothing of it — name, image, text — is in the repo or in any
test.) Built straight away, no proposal board: he asked for the feature, not for a design.
- **What it is** (comment at "THE IMAGE THAT HEADS THE DOCUMENTS" in `index.html`). ONE image per
  device, in IndexedDB (`"cologo"`: `{name,data,w,h,at}`) and in memory (`coLogoMem`, read at start
  by `logoLoad` from `loadSessions`, because `buildReportHTML` is synchronous). `logoGet()` is the
  only reader.
- **What is kept is a rendition, not the file** (`logoRead`): drawn on WHITE (every document is a
  white page; a PNG with transparency is what jsPDF and Word do not always agree on), its blank
  margins cut off (242 of 255 on any channel counts as blank), at most `LOGO_MAXW` × `LOGO_MAXH`
  (900 × 450), never enlarged unless it is an SVG. PNG; JPEG .9 only when the PNG is over ~250 kB
  and the JPEG is smaller (a photograph). A picture that is white all over is refused with its own
  message (the "white" variant of a logo). `logoOk` is the gate everywhere: `data` is written into
  HTML as it is (`src="…"`) and can come from the company's file on Drive, so nothing passes but a
  plain base64 PNG / JPEG data URL under 1.5 MB with a width and a height.
- **Where it is drawn**: top right of the header, at most 50 × 16 mm (PDF, Word) / 220 × 64 px
  (HTML), own proportions. `logoHtmlOpen/Close` wrap the header block of `buildReportHTML` and of
  the history (`mhRender`, so on screen too); `logoPdf(doc,xr,yTop,yBot,maxW)` in `buildPdfBlob`
  (client, production-test and internal) and on every sheet of `buildTimesheetBlob` (alias
  `"cologo"`: one copy in the file; the "1 / 2" moves in beside it), narrowed if the title is long;
  in `buildDocxDocument` the header becomes a one-row table (title + line | logo) whose only
  border is the rule under it. **Without a logo every document is byte for byte what it was.**
  Not in the report's .xlsx (data) nor in the expenses sheet (the company's own, with its logo).
  The foot of every document still says "Field Service Log".
- **Where it is set**: Menú › «Logo dels documents» (`#btnLogo` > `#lgBack`: preview on white,
  «Tria una imatge…», «Treu-lo») for the device; and a row in the company's settings window
  (`cfgW.logo` / `logoCh`, applied on Desa). `cfgBuild` puts the device's logo in the file
  (`d.logo={name,data,w,h}`), `cfgApply` takes it, and **takes it away when the file has none and
  the file applied last had one** (`cfgHas("logo")`, remembered by `cfgRemember`) — a logo a device
  set for itself is left alone. On a technician's device with a company logo (`logoLocked`) the
  window only shows it. No merge rule (the settings file is last-wins), no `DATA_FMT` change: an
  older app ignores `logo` — but an older app on the administrator's device that publishes the
  settings would publish them without it, and the technicians' devices would lose it.
- Checked in the preview with a made-up logo: the window (white picture refused, margins cut,
  828 × 220 kept from a 1400 × 700 canvas, kept across a reload), the HTML report, the PDF report
  (client and internal), the timesheet (one sheet and two), the history, and the Word report
  **opened in real Word** (converted to PDF with it: logo right, rule under, and the no-logo
  document unchanged); the settings window, publishing to the Drive stand-in, a technician's
  device taking it / locked / losing it when the company drops it, a device's own logo kept.
  `tools/proves.py`: 56, 0 failures (2 new, "El logo dels documents"). The manual's capture of the
  settings window was made again (`tools/captures.py configuracio`, now 1650 px tall, with a
  made-up logo). **Not checked: a real phone, Google's real Drive, a real company logo (his own),
  an SVG file, the production-test PDF, LibreOffice / Google Docs opening the Word file.**

**The licence's seats and the pair of licences (version `2026-12-06 · 3`).** He asked, with a capture
of the issuing tool, what the «Tècnics» and «Rol» boxes do, how they go with the licences, and
whether the system should change. Told: the role decides what a device shows; `s` was only ever
SHOWN, nothing counted it; a company's two licences are typed twice and can drift apart. My advice
was to keep the system (two licences, signed role, "count, do not block" of 2026-11-06) and make two
small changes; he said "Sí, tots dos". Rejected in that answer, do not rebuild them unasked: a
licence per named person, one licence with the role chosen on the device, a hard limit.
- **The issuing tool** (`tools/llicencies.html`): «Genera la parella: administrador + tècnic» signs
  two licences from the same form — same holder, expiry, seats and modules, each its own id, `r`
  `adm` and `tec` (the Rol box is not looked at; with «Propietari» chosen it refuses). Both go to the
  register; «Copia la d'administrador», «Copia la de tècnic», and the mail text for the pair, which
  tells the customer the three steps on the administrator's device. The single licence is as it was
  (`formBase` > `mkPay` > `signPay`). The box is now labelled «Tècnics (places)».
- **The app** (comment at "SEATS" in `index.html`): `licSeatsOf(own,tec)` — the seats are the
  technicians' licence's when the device holds one to hand out (`LS_LICTEC`, read with `licPeek`,
  for showing only), else the device's own when it is an administrator's; the owner's sells none.
  `usrSeatCount(P)` counts PEOPLE of `usrPeople` with a device whose role is `tec` or `adm` (two
  devices under one name are one; each nameless device counts; names added by hand, names only on
  visits, trial devices and the owner's hold no seat). The Users window opens with
  «Places ocupades: n de s, comptant l'administrador», or, over the count, an orange notice that says to take out
  whoever no longer uses the app or to ask for more seats; the Menu's Usuaris row then adds
  «· més usuaris que places». **Nothing is blocked**, on purpose. The notice is the customer's
  administrator's; the author still sees nothing until the Worker keeps its tally.
- **The administrator holds a seat like a technician (`2026-12-06 · 4`).** In `· 3` the office was
  left out, my choice; asked, he first answered "No, com ara" and then took it back in capitals:
  "DESFER, ADMINISTRADOR OCUPA COM A TÈCNIC". So `s` is people including the office (5 = the office
  and four technicians; a person alone is 1 of 1), and the issuing tool says so in its note and in
  the mail text. Do not leave the administrator out again.
- Checked in the preview: the count (two devices under one name, a nameless one, a hand-added
  name), the notice in ca/es/en, the Menu row, the technicians' licence overriding the device's own,
  the owner's showing nothing; the tool with a key pair made on the spot (both licences verified by
  its own step 4, the register, the copy buttons, the mail text). `tools/proves.py`: 58, 0 failures
  (2 new, "Places de tècnic"; brought up to `· 4`). The manual's Usuaris capture was made again. **Not checked: a pair
  signed with his real key pasted into the published app, real Drive, a phone.**

**The viewer's «Original / Amb marques» button could not be read (version `2026-12-06 · 5`).** He
sent a capture of it as white letters on almost nothing: "El color per canviar no m'agrada i al
mòbil no es veu". Two causes, both in the style sheet. The button was a dark glass with a faint
rim, lost on a dark photo and on the black around it. And the app's general
`button:hover{background:var(--bg2)}` comes LATER in the sheet with the same weight as
`.media-acts button` (and more weight than a bare class such as `.mk-tb`, `.mk-t`, `.mk-i`,
`.mk-c`, `.media-close`): under the mouse — and on a phone after the tap, where hover sticks — the
button went pale under its white letters. Now it is solid white with dark letters, a dark rim and
a shadow, and every button of the viewer and of the drawing editor states its own colour under the
pointer. **Any new button on an always-dark surface needs its own `:hover` rule**, or the general
one paints it with the theme's light grey. Checked in the preview on a white drawing and on a dark
photo, desktop and phone size, with the pointer on it and after pressing it. Not checked on a real
phone.

**The manual in the app's three languages (version `2026-12-08 · 1`).** He was about to send the
app to a friend and asked for the manual "en castellà i en anglès, de fet han de ser en el mateix
idioma que l'aplicació". So the manual is now three files, one per language of the interface, and
the app opens its own.
- **The files.** `manual.html` is the Catalan one and keeps its name (every link made before still
  works); `manual-es.html` and `manual-en.html` are new. Each has, under its title, a line with the
  other two (`<p class="langs">`). Captures: `manual-img/` for Catalan as always, `manual-img/es/`
  and `manual-img/en/` for the others, 24 files each.
- **The translations are LINE FOR LINE.** Line k of `manual-es.html` and of `manual-en.html` is the
  translation of line k of `manual.html`, with the same tags in the same order. That is what makes
  them checkable without reading them, and it is the rule for every change from now on: **a change
  to the Catalan manual is made on the same line of the other two, in the same turn**, and then
  `python -X utf8 tools/manual_check.py` (lines, tags, images there and with their true width and
  height, no line left in Catalan; `--fix` writes the sizes after new captures; `--labels` asks the
  app itself, through headless Chrome and the static server on 8420, for the name of every
  `<span class="btn">` in Spanish and English and refuses any other wording).
- **The app's own words, never a translator's.** A button is named in the manual as the app shows
  it in that language (`uiFind`, and `NV_T` for the new screens: five labels have two wordings in
  the app, both accepted). Texts quoted from the reports come from the report tables. Two things
  stay in Catalan in all three on purpose because the app shows them so: the Diagnòstic label
  «política de contingut» (`log("política de contingut",…)`) and the Android shortcut «Foto»
  (the manifest has one language).
- **`tools/captures.py`** takes `--lang ca|es|en|all` (default all three). The app is put in the
  language through its own setting (`#setlang=` writes `LS_UILANG` in a pass of its own, because
  the page is translated before the driver runs), one Chrome per language (`--lang`), and the demo
  data is translated in the driver (`TX`, keyed by the Catalan text; names of people and companies
  stay). A capture that comes out in another language than asked stops the run.
- **In the app** (`index.html`): `MAN_FILES` and `manUrl()` beside `manOpen` — `uiLang()` picks the
  file, for the window inside the app and for the Ctrl/Shift tab. Inside the frame, a link to
  another `manual(-xx).html` replaces the frame's page (`location.replace`: no step in the
  history the back button counts); before, any link that was not an anchor left for a new tab.
- **`sw.js`**: the two new files are in `SHELL`, and the shell is now cached file by file
  (`c.add` each, not `addAll`, which is all or nothing: one missing manual would have left the
  app itself out of the first cache). Captures are still cached when first looked at.
- **A fourth language of the interface needs its manual**: the file, its captures, `MAN_FILES`,
  `SHELL`, `FILES` in `tools/manual_check.py` and `LANGS` in `tools/captures.py`.
- How it was translated: the body cut in four parts per language, each translated against a
  glossary taken from the running app and checked line by line; then joined and checked whole.
  Checked in the preview only (the manual opening in each language, the language links inside the
  frame). Not checked: the published site, a phone, offline.

**The app complete in its three languages (version `2026-12-08 · 2`).** His words: "l'app
complerta en català, castellà i anglés". The translators of the manual had found texts the app
still showed in Catalan; a pass over the whole app found the rest.
- **How it was looked for** (worth repeating after a big change): a headless Chrome opens some
  sixty screens and windows with the same made-up visit in Catalan, Spanish and English, reads
  every text of the page (shown or hidden, plus `title`, `placeholder`, `aria-label` and what
  `alert`/`confirm` said) and lists what reads the same as in Catalan, and Catalan words left
  inside a translated text. It was a scratch script built on `tools/captures.py` (its `DRIVER`
  and `Chrome`), not kept in the repository. `tools/i18n_check.py` only reads the script: it
  cannot see a text written in the page's HTML whose wording changed after its translation was
  written (the Gemini note), nor a label taken from `RPT.ca`.
- **What was in Catalan and is not any more:** the performance-test window (the result table
  and the kinds of stoppage read `RPT.ca.pt`; now `RPT[uiLang()]`, no new keys) and the counters
  window (`RPT.ca.ctr`); the numbers of both, which were always written the Catalan way —
  `ptLocale()` with no language now means the app's, so English shows `1,234.5` and not
  `1.234,5`; a new test's name ("Prova 1" → the app's word); «(no n'hi ha)» in the ZIP picker;
  «Vigent: … del …» in Revisions; «editat» in the log; «D'acord» in the photo-marking label box;
  the note under the Gemini key; the "Nº" in front of a machine number (`nNo()`: "No." in
  English); and the **error register of Diagnòstic**: what was being done is logged in Catalan on
  purpose (two lines for the same thing stay one) and `diagWhat()` puts it in the app's language
  when it is read, on screen and in the copied text.
- **Written into the data in the writer's language** (it used to be Catalan whatever the app
  said): the placeholder of an entry with only photos, the note of the first revision, and the
  group and sheet of a part taken from the electrical schematic.
- **The expenses workbook, inside** (`exBuildXlsx`): headings, categories, payment words, the
  summary and the two sheets' names follow the app's language. Checked by building it in the
  three languages and reading it back.
- **English says "visit" everywhere** (seven values said "session"), and the type is
  "Upgrade / Retrofit (RET)" on the form as in the report.
- **What does NOT follow the language, on purpose — do not "fix" it:** every name in Drive (the
  folders `tiquets/` and `Arxiu`, `… despeses.xlsx`, `… hoja de gastos.xlsx`, `comprovant` /
  `rebut` / `documentació`, `Dibuix …`, `_marcada`, `FILTRAT`, `INTERN_`): a company's devices
  share one Drive folder whatever language each is in, and two names for one thing would be two
  files. The Android shortcut «Foto» (one manifest for everybody). The company's own expense
  sheet (it is the company's document). The English form says "Customer" and the English report
  "Client": the screen is consistent with itself (fourteen texts), and the report tables are not
  touched for a synonym.
- `tools/i18n_check.py`: the baseline is now **118** missing (it was 136: the error-register
  labels have their translations). The six "començar de zero: …" labels still count as missing
  because `diagWhat` translates the two halves.
- The three manuals: the expenses Excel paragraph says what is in the app's language and why
  the file name is not; "content policy" / «política de contenido» in the troubleshooting
  heading; the English button "Archive and delete N visits". Captures redone for the version.
- Not checked on a real device. A text that only appears with data the made-up visit does not
  have can still be in Catalan: when one turns up, it is one line in the last translation block.

**No connection, said as it is (version `2026-12-15 · 1`).** He pressed "Desa a Drive" in a
place with no signal and read "No s'ha pogut autenticar amb Drive". Asked to improve it and every
one like it.
- `driveNo(kept)` is the only answer of a button that needs Drive and cannot reach it. It tells
  apart no internet (`netReach()`, so a Wi-Fi with no way out counts), access not renewed, and
  Drive not answering. `kept` = the visits were being sent: it adds that nothing is lost and that
  it goes up by itself. A new button that needs Drive ends here: never `if(!token)return` alone.
  The buttons that used to stop without a word (Drive pickers, archive folder, "Obre a Drive",
  "Sincronitza ara") now go through it.
- `errMsg(e)` is what goes after "No s'ha pogut …:". It puts the browser's "Failed to fetch" into
  plain words; the error register still keeps the original.
- With no signal a tap no longer asks Google to renew, and a renewal that fails only brings the
  red "Reconnecta" bar when there is internet.
- **A bug found on the way.** `syncSessionToDrive` took "no answer" for "the file is gone"
  (`driveFileInfo` gave null for both): with a weak signal, or Drive answering 503, the visit
  forgot its photo in Drive, sent the reduced copy as a new one, and still said "Sessió desada".
  Now `driveFileInfo(token,id,true)` returns `{unknown:true}` for that, the photo is left as it is,
  and the summary counts `failed`. Only a 404 (or the bin) is "gone".
- Checked in headless Chrome with a made-up Drive: eight situations, three languages, plus the
  real buttons. Not on a phone, nor with real Google.

**The timesheet's remarks and signatures, on the last sheet only (version `2026-12-15 · 2`).** He sent a
three-sheet PDF: "apareixen les signatures a cada pàgina, només han de ser al final", and then "també les observacions". It reverses
his choice of 2026-11-20 (the same two on every sheet). `buildTimesheetBlob`: the other sheets end
after their totals, and `fit(…,signs)` gives their rows the room those took.
Still 31 days a sheet, each with its own period and totals, and the grand total on the
last. A sheet already signed comes out the new way when its PDF is made again; nothing stored
changes. Checked by building PDFs of 5 to 73 days (with and without remarks, signatures and
destination, three languages): the number of pages is the same as before in every case.

**The tag field opens a list (version `2026-12-15 · 3`).** From his phone: "Etiquetes no surten
com a llista desplegable", with one suggestion over the keyboard, "(MEC, ELEC, PLC)". Two causes.
- The field's arrow was the browser's typing list (`<datalist>`), which Android shows only as a
  hint over the keyboard; the real `<select>` existed only with company tags or a linked manual,
  and sat under the field, behind the keyboard. Now `.tag-pick` holds both in one box: the input,
  and the select laid over its right end (`tagSel` in the composer, `eTagSel` in the edit window).
  It is always there: company tags or the six generic ones ("MEC · Mecànica"), then the manual's
  conjunts under a second heading. The typing list stays, for the keyboard; its arrow is hidden.
- The company's list held a single tag, "(MEC, ELEC, PLC)": the box's own example, copied on one
  line. `tagSplit` now parts a line by commas and drops brackets round the whole; a comma inside
  brackets or in a figure does not part. It is applied on reading, so the saved list comes right
  without saving it again. Two tests in `tools/proves.js` (60).
- Picking from the list now also counts as writing in the field: the draft keeps it, and the
  photos' names follow it in the edit window.

**A tag has a description (version `2026-12-15 · 4`).** His words: "els tags han de ser tag i
descripció, però a l'informe només el tag. Fes els 6 a mode d'exemple i es queden ja a la
configuració d'empresa".
- The company settings window has rows of two boxes (`cfgTagPaint` / `cfgTagRead`) instead of the
  text box, already filled with the app's six. The tag's list shows "GB · Grup de buit"; the entry,
  the report and the history keep holding the tag alone, as before.
- Stored as `tags` (the tags, as always) plus `tagDesc` {tag: description}: an older app goes on
  offering the tags. `DATA_FMT` not raised. `tagRows` reads, `tagPack` writes; `cfgPull` picks up
  `tagDesc` on a device that had applied the same file with an older app.
- The six left as they are are NOT stored, nor is the untouched description of one of them inside
  a company's list: each device reads them in its own language.
- A list from before, with no `tagDesc` and only the app's own tags (his: MEC, ELEC, PLC), is taken
  for the copied example, so the six are back by themselves.
- Three tests more in `tools/proves.js` (63). The settings capture shows the six.

**The Incidències tab's camera, and the conjunt's name (version `2026-12-15 · 5`).** His words:
"sense cobertura, no actualitza incidències a la pestanya i si escric conjunt a l'etiqueta no
apareix el nom, només el codi".
- Incidències: adding, solving, editing and closing with the network cut all redrew the tab
  (headless, 390 and 1100 px, three sign-in states, and a network that never answers). What did
  NOT show was an entry made with the camera or the microphone button of that tab: it was an Info.
  It happened with coverage too. Those buttons now make a Problema there (`incTabOn`,
  `sevProblem`, `addEntry("issue")`), and the tab scrolls to the card just added (`nvIncShow`).
  He confirmed that this was what he had seen.
- The name: `tagMap` / `tagWord` / `tagShow` / `tagCell`. The log, Incidències and a line under the
  Tag box (`tagNm`, `eTagNm`) show "125 · GRUPO…"; the entry and the reports keep the code. The
  visit's text filter finds the name too. `tagPaint` writes the names in place once the manual's
  catalogue has been read, with no redraw.
- Offline the names need the catalogue on the device: `catAhead` fetches those of the open visits
  after each good sync, only the ones missing.
- Two faults found on the way: a visit whose catalogue could not be read kept the conjunts of the
  visit opened before it, and a slow read could land in another visit (`populateTagOptions`).

**Suggestions while the tag is typed (version `2026-12-15 · 6`).** His words: "vull que mentre vagi
escrivint el tag ja vagi suggerint; si no hi ha manual assegura't que no dona error i que encara
apareixen els tags de la llista d'empresa".
- The browser's `datalist` is gone (Android barely shows it, and it had no conjunts). The app's own
  list is `#tagSug`, one for both boxes (`tagIn`, `eTag`), hung from `<body>` and placed by
  `tagSugPlace`, above the box when the keyboard leaves no room under it.
- `tagFind(q, offer, conj)`: by the code or any words of the name, no accents; the tags offered
  first, then the conjunts; a tag in both comes out once. The ▾ list stays as it was.
- Tap, or arrows and Enter; Esc or leaving the box closes it. Free text is kept as typed.
- No manual, a manual with no catalogue, one not on the device with no connection, no company list:
  tried one by one with real key events, 390 and 1100 px, no errors. A catalogue with an empty
  conjunt or a number for a code used to lose every conjunt (`populateTagOptions`): no longer.
- Three tests more in `tools/proves.js` (67).

**A report exported with no coverage came out untranslated (version `2026-12-15 · 7`).** His words:
"els textos estaven escrits en català, i no els ha traduït a l'exportar en anglès, estava sense
cobertura". With no connection nothing new can be translated, but the app made it worse:
- ONE text without its translation sent out the whole report as written, the translated ones
  included (reproduced: 0 of 6), and a connection lost half way threw away the batches received.
  `localizeSession` is now `trMissing` (what is missing), `trKeep` (stores each batch as it comes)
  and `trCopy` (the copy with all there is). The question says how many are missing and out of how
  many, and, offline, that it is the connection, not "Failed to fetch". The history and its ZIP page
  use `trCopy` too.
- `trAhead`: a visit with a report language CHOSEN, other than the app's, is translated while there
  is a connection, one visit a minute, a minute after the last change. Only visits of whoever uses
  the device, open or closed in the last 30 days. It sends the same texts the export would.
- A translation no longer counts as an edit (`trSeen`: no `mAt`; `notesTr` in `FLD_QUIET`). Before,
  an entry translated on one device beat a correction made just before on another.
- A translation batch that takes over a minute is a failure.
- Still so, by his own decision (2026-11-10): the language written in is the app's. With the app in
  English, a Catalan text going out in English is not translated and nothing is said.
- Two tests more in `tools/proves.js` (69).

**The project ZIP and the import are the administrator's (version `2026-12-15 · 8`).** He asked at
which level the ZIP should be, and chose this. `zipAdm()` is the rule, `zipNo()` the message.
- A technician no longer has: "ZIP del projecte" in the Report menu and in the closed visit's
  summary, "Importa JSON o ZIP" (Menu, top bar, empty Home) nor "Tria què carregar…" in Folders.
  `exportRep` and `importFiles` refuse too, whatever the door.
- A technician keeps: the "Word + media" ZIP, and the project ZIP the delete window offers for a
  visit of their own (it calls `exportSessionZip` directly, on purpose).
- Since `· 9` (his decision) a technician who taps an archived visit in the machine history no longer
  gets its ZIP in Drive: `histOpenArchive` says it is in the archive and to ask the administrator,
  before asking Drive for anything. The history itself is unchanged. One test more (71).
- An administrator who types the Google password in person keeps the account closed everywhere else,
  but on that device the Google session usually stays open in the browser: order, not a lock.
- One test more in `tools/proves.js` (70).
- `privacy.html` (three languages) and the product page now say that, with a report language chosen,
  the texts go to Gemini without pressing anything: true since `· 7` and missed there.

**The days of the log fold (version `2026-12-16 · 1`).** A three-week visit was 27 phone screens of
log; it is about 4 now. He chose board B of three: a folded day says what is still open in it.
- `renderLogArea`: with more than one day, each is a `.log-card` whose heading (`.log-dh`, a real
  button, sticky while its entries go by) folds it. A folded day draws no entries at all. A visit of
  a single day keeps the old loose heading (`.log-day` + `.nv-day`).
- Only the last day opens by itself (`logDayOpen`), so yesterday folds when today's first entry is
  written. What is touched by hand is kept in `logFoldN`, in memory, for the visit on screen:
  `nvOpen` clears it. Nothing is saved in the visit, so nothing syncs and `DATA_FMT` is the same.
- With a filter every day with a result is open; what is folded then lives apart (`logFoldF`, by the
  filter itself), so clearing the filter leaves the days as they were.
- The heading's pills (`logDayState`) follow the Incidents tab's rule: an outcome, a later visit's
  entry or a note from the office settles a problem.
- **Whatever puts an entry in a day calls `logDayShow(ts)`**, or the entry can land behind a folded
  heading: `addEntry` (a photo from an earlier day goes to that day and the log scrolls to it),
  `saveEdit` when the date moves it to another day, `nvCloseFrom`. A new door must do the same.
- `logSeek={q,off}` is the place the next redraw goes to; folding from the middle of a day uses it
  so the card stays where it was under the finger.
- The reports do not change: every day, in full. Four tests more in `tools/proves.js` (75).

**The timesheet's starting columns reach the sheets already saved (version `2026-12-22 · 1`).** The
user changed them in the company's settings and "no em modifica el format del full d'hores". It did
for a visit with no sheet; a visit whose sheet had been saved once kept the columns of that day for
ever (`tsColsOf` read `T.cols` and nothing else), signed or not.
- `tsColsOf(T)` is still the one place that says which columns a sheet has (the window, the PDF, the
  ZIP, the signing preview). A sheet nobody has signed now follows the starting columns when the
  COMPANY changed them after it was saved (`tsColsLate`: `tsColAt() > T.generatedAt`). Saved after
  the change, it keeps its own, chips ticked by hand included. **A signed sheet never moves**; its
  window says so under the chips (`#tsColNote`) when its columns are not the starting ones.
- `tsColAt()` is a stamp in localStorage (`LS_TSCOLS+"at"`), device only, nothing in the data, so
  `DATA_FMT` is the same. It is written by `tsColStart(cols)`, the only door for the company's
  columns (`cfgWinSave` and `cfgApply`), and only when the set really changes. It is this device's
  own clock at that moment, not the file's `at`: a sheet made with no signal between the
  administrator's change and this device's next sync is older than the stamp and follows. The chips
  of a sheet (`tsColSaveDef` → `tsColWrite`) never move it. A device that had the company's columns
  before the stamp existed starts from the `at` of the file it applied last.
- Signing in "Revisa i signa" (`pvCommit`) freezes the columns the preview showed: a sheet that was
  following the starting columns gets them written in `T.cols` with the signature.
- Not changed: on an administrator's device the chips of a sheet still become that device's default
  for the next NEW sheet, and the company's window shows what was published last, not that.
- Four tests more in `tools/proves.js` (79).

**The Informe screen stays under its own windows (version `2026-12-24 · 1`).** The user, 2026-12-23,
with two phone captures (Informe › Revisa i signa… › Cancel·la): "surts a la pantalla del projecte i
jo vull que torni enrera"; asked, after saving or exporting too ("Sí, també"). For a day (`2026-12-23
· 1` and `· 2`) a row of the screen still closed it and a watcher (`expRet`) opened it again when
whatever the row had started was over. He saw it at once: "es veu el canvi de pantalla, torna a la
visita i després torna a obrir el menú". **That watcher is gone; the screen is no longer closed.**
- A row of `#expMenu` opens its window on top of it (windows are z-index 100, the screen 95) and
  stops the click, so the "close the dropdowns" listener at the bottom of the file does not hide it.
  That listener also leaves it alone while a window is open over it (`expOver()`), and for a press
  on `#repNote`.
- `#expMenu` lives inside the visit's page, which `renderContent` wipes at every save, signature or
  new revision. `expKeepRead()` at the top of `renderContent` notes that the screen was open on this
  visit (`expSid`) and `expKeepPut()` at its end opens it again in the same task — nothing is
  painted in between — rebuilt and scrolled where it was. **Anything that redraws the visit some
  other way must do the same.**
- An export with no window runs with the screen up. `expBusy(t)` writes what it is doing in the
  screen's own line (`#expBusyRow`; the old ↓ Informe button that carried those words is hidden in
  this design, so until now they were not seen at all) and puts `.busy` on the screen: the rows are
  dimmed and their clicks ignored (`expBusyOn`). `expBusy(t,true)` is a closing message, not work.
- The ✕ of the screen, a tap outside it on the computer, back, or leaving the visit close it. Back
  from a window → the screen; back from the screen → the ⋮ menu it came from (`m2Ret`, untouched).
  Reached from the ⋮ menu's own "Revisa i signa" or "Full d'hores" rows, nothing changes.
- Checked in the headless run with a watcher on every paint and every change of the page: through
  every option, cancelled, saved and exported, on the phone's and the computer's size, the screen
  was never off (0 times). Not tried: a real project ZIP (needs the Google session) and a real phone.
- Three tests in `tools/proves.js` (82 in all).

**With no key, what needs the model is not there (version `2026-12-24 · 2`).** The user, 2026-12-24, in
a voice note: the options that go through the AI, "si no està escrita la clau de Gemini vull que no
apareguin, que no sigui possible; tot el que és traduccions, vaja, tot el que està vinculat a la clau".
Asked first to study it ("possibilitat i conveniència, de moment res de codi"); the answer was yes on
three conditions, and he said to build it with them.
- **One rule: `aiCan()`** = `gemKey()||wkCan()`. It counts the Worker, or the day `WK_URL` is filled in
  a licensed customer with no key of their own would lose everything. Whatever decides what is
  *offered* asks `aiCan()`, never `gemKey()`. Three places asked `gemKey()` and would have sent such a
  customer to the key's window (`ensureLabels`, "Torna-les a traduir", "Llegeix el tiquet"): fixed.
- **Hidden with a class.** `aiClass()` puts `noai` on `<body>` (called at the top of every
  `renderContent`) and `body.noai .ai-only{display:none!important}` does the rest: the five ✓ Corregeix
  (`entCorr`, `notesCorr`, `eCorr`, `fCorr`, the row of `tsCorr`), ✨ Resum per dies (`notesDays`) and
  "Torna-les a traduir" (`lblRedo`). **Anything new that needs the model takes the class `ai-only`.**
- **The report's language**: `expLangRow(s)` gives no row when `!aiCan()` and the visit's report
  language is the one it is written in — the report goes out in the app's language. **A visit already
  in another language keeps its row**, with two chips only (that language and the written one) and no
  dropdown (`langRowHTML(...,only)`), so a report translated earlier or on another device does not
  change language by itself and there is a way back. What that report does with a text nobody
  translated is unchanged: `reportSession` asks. The timesheet's language field does the same
  (`tsLangFill`), and its card is then titled "Període" alone.
- **Tickets**: with `!aiCan()` there is no "Llegeix el tiquet" button and no "cal la clau" line, and
  a new ticket is **not** marked `rd:"pending"` — a key arriving later would otherwise read (and pay
  for) every old ticket at once. Tickets already pending from before stay pending. The empty list's
  text does not mention Gemini then.
- **The two doors say what the key turns on**, since the buttons were what told anyone these features
  exist: the Menu's "Clau de Gemini" row (`#nmGemVal`, `aiRow()`: "Sense clau no hi ha corrector,
  resum per dies, traduccions ni lectura de tiquets" / "Clau escrita: …" / "Inclòs a la llicència: …";
  the ticket part only with the expenses module), the key's window, and a note under the key's field
  in the company's settings (`#cfgGemNote`).
- **At once, no reload**: `aiPaint()` runs after the key is saved or removed in its window and from
  `roleApply()` (company settings arriving, licence or role changing); when the answer changed it
  redraws the visit, the open timesheet's language field and the open expense's reading line.
- The messages that ask for the key (`GEM_NOKEY` paths) are still in the code: they are what a visit
  already in another language meets, and the fallback if a key vanishes mid-work.
- Nothing in the data changes; nothing new is sent anywhere (`privacy.html` untouched).
- Checked headless on the phone's and the computer's size: without a key everything above is gone and
  the rest of each screen is whole; a visit set to Spanish or German shows the two-chip row; writing
  the key in its window with Informe open brings the full row back without closing it; removing it
  with the timesheet open takes the field and the corrector away; the row reads right in ca/es/en.
  Not tried: a real key, the Worker (`WK_URL` is still empty), a real phone.
- Four tests in `tools/proves.js` (86 in all).

**The tickets are read by the current model (version `2026-12-24 · 3`).**
`EX_GEM_MODEL` is now `gemini-3.8-flash`. The name it had, `gemini-3.5-flash`,
was retired by Google: gone from AI Studio, the endpoint left open and every
call routed to `gemini-3.6-flash`, the generation before the current one, at a
price no page states. Checked on Google's own pages on 2026-12-24: 3.8 Flash is
stable with no shutdown date and costs what 3.6 does ($0.75 / $3.75 per million
tokens until 2026-12-31, $1.50 / $7.50 from 2027-01-01); `gemini-3.5-flash-lite`
(the corrector and the translations, `GEM_MODEL`) is still current, reads images
too and costs $0.30 / $2.50. Flash-Lite for the tickets was weighed and left: a
misread amount ends up in the expense sheet and the difference is under a cent
a ticket. Nothing else changed: the request is the same for any model
(temperature 0, JSON out, no thinking settings), and a name the key does not
have still falls back to `GEM_MODEL`. The Worker's allowlist carries the new
name; an older Worker answers "unknown model", which is one of the messages
that trigger that same fallback. **When Google retires a model again**, the
places are `EX_GEM_MODEL`/`GEM_MODEL` in `index.html` and `MODELS` in
`worker/src/index.js`, together. Not tried against the real API: the key is
only in the user's browser.

**How long it took is the company's, not the client's (version `2026-12-25 · 1`).**
The user, 2026-12-25: "No m'agrada que es vegi en quant de temps s'han resolt
els problemes. Malgrat que pot ser informació important per saber quan es
triga en canviar de format o en fer una millora o instal·lació… No voldria que
es perdés aquesta informació." He took the four things suggested, as one
change. What is STORED is untouched (`entry.ts`, `fix.ts`), so no `DATA_FMT`.
- **Client documents say that a thing was resolved, not when nor in how
  long.** `resTimeOn()` (localStorage `LSP+"rest"`, off unless set) gates
  three helpers and everything that prints an outcome's time in a document
  goes through them, never through `fixWhen` or `fix.ts`: `fixWhenDoc(e)`
  (the outcome's heading in the web report, the PDF and the Word), `incAt(r)`
  (the State cell of the incidents summary: "Resolt", "Tancat 12/03") and
  `resolvedIn`. **The hour goes with the duration**: next to the entry's own
  hour it is the same figure one subtraction away. **The day stays, and only
  when it is not the entry's day**, or a problem closed on Thursday would read
  as closed on the Tuesday it was written. The entry's own hour stays — the
  report is a log. The machine history never printed hours and is as it was
  (it does say how long an OPEN problem has been open; he was told, and did
  not ask for that to change).
- **The switch is the company's**: Configuració de l'empresa › Documents,
  "Mostra el temps de resolució als informes" (`cfgResT`), `resT:true` in the
  company file. `cfgApply` sets it BOTH ways (`resTimeSet(d.resT===true)`): a
  file that does not say it — any file written before this version — means
  "not in the reports", which is the default he wanted. `cfgBuild` reads it
  from the device like the rest, `cfgRemember`/`cfgList` carry it. Off by
  default because he dislikes it; a switch at all because the app is sold to
  other companies and one with response-time commitments may want it shown.
- **Inside the app nothing is hidden.** The Registre line (`nvFixLine`,
  "Resolt a les 14:32 · en 2 h 28 min") and the Incidències card ("Temps")
  are as they were, and the visit's ⋮ menu › Consulta has **"Temps per
  feina"** (`tmpOpen`, window `tmpBack`, in `NAV_BTN`): every entry with an
  outcome that resolves and both hours (`tmpRows` — any severity, internal
  entries too; an outcome dated before its entry is left out), grouped by tag
  (`tmpGroups`, alphabetical, no tag last) with count, mean and total
  (`tmpFmt`: hours and minutes, never days). On screen only: not printed,
  exported nor sent. **It is clock time**, entry to outcome, lunch, waits and
  nights included — the window says so, and it is why a job closed the next
  morning reads "21 h". A true working time would need a start and an end
  marked by hand; not asked for, not built. It covers one visit; adding up
  across the visits of a machine or a client was not asked for either.
- Checked in the headless Chrome at phone and computer size with the invented
  visit: web report, incidents summary, and the text of a generated Word and
  PDF carry no hour and no duration with the switch off and both with it on;
  the window, its menu row, the back stack, the settings box and the company
  file both ways. Four tests in `tools/proves.js` (90). Manuals in the three
  languages (`#temps-feina`, the report paragraph, the settings list) with
  the menu and settings captures redone; product page both tabs; three items
  in the test list. Not tried: a real phone, a real company file on Drive, a
  technician's device receiving the switch.

**Two designs for the report: compact, and with the photos in the entries (version `2026-12-25 · 2`).**
The user: "hauriem de recuperar altres presentacions dels informes, com veus la
posibilitat d'escollir entre el disseny actual i un altre que inclogui les fotos
a les entrades i que es puguin intercanviar. Planteja-ho abans de canviar codi".
Laid out first, then drawn on the design canvas (boards K0–K4 of "Informe —
fotos amb el text"), then "Sí, fes-lo".

- **`reportDesign(s)`** is `"compacte"` or `"fotos"`. It is the visit's
  (`s.reportDesign`, set by `setReportDesign`, a preference like `reportLang`:
  it does not move `updatedAt`), and a visit that has not chosen takes the
  company's (`repDesDef()`, localStorage `LSP+"rdes"`, `rDes:"fotos"` in the
  company file — absent means compact, both ways, like `resT`). The three
  builders ask **`repFotos(s,opts)`** and nothing else; `opts.design` forces
  one (the tests use it).
- **Compact** is the report exactly as it was (codes in the Adjunts column,
  annex at the end). **With photos** has no Adjunts column and no annex: each
  photo under the text of its entry, two across the description column (about
  57 mm on A4 — the size the annex gave them, not more: two do not fit wider
  beside the hour, severity and tag columns), code and file name under each;
  the outcome's photos inside "Com ha quedat" (one: beside the text; more:
  under it, three across); a video, a voice note or a photo whose picture is
  not on the device is a line, code + name, a link to the file. `attSplit(e,
  codes)` sorts an entry's files into those four lists, `attChunks` makes the
  rows. The codes are the same in both designs (`attCodes`), and so is the
  line over the table.
- **No label was added to `RPT`**: captions are codes and file names. That is
  also why the canvas's "Cada foto obre el fitxer original" and "Continua a la
  pàgina 5" lines were NOT built — each would be a new label in every report
  language, and the second cannot be known in the web report or in Word.
- **PDF**: the table's rows are no longer one per entry. `BR` is the list of
  rows and `rowsOf[i]` the rows of entry `i`; an entry with more than one row
  of photos takes a table row for each (the first keeps the text with its
  first two photos; the last carries the tail: lines of files, reference to an
  earlier visit, parts, outcome). Rows are never cut (`rowPageBreak`), so a
  page breaks between two rows of photos. The room is still booked as blank
  lines at the end of the cell's text — first the photos' (`PHB`), then the
  tail's (`X.blanks`) — and `didDrawCell` paints into it. The tint follows the
  entry, not the row (`RI[..].odd`), and the rows of one entry have no padding
  between them. `entryColWidths(..., minAtt<0)` means "no Adjunts column".
  Anything that reads `G[d.row.index]` is wrong now: ask `RI[d.row.index].m`.
- **Word**: the same model — `rows[i]` may be an ARRAY of table rows; photos
  are nested tables (`figTable`), each of their rows `cantSplit`; `figSize`
  fits a photo whole into its 4:3 box at real millimetres (96 px to the inch —
  the annex's own photos still use 72, which is why they come out smaller than
  the PDF's; left alone). `fixBlock(fx,descMm,entry,SP)` grows a second cell
  for one photo.
- **Web**: `repFigsHTML`, `repLinksHTML`, `fixReportHTML(e,R,ph)`; the table's
  colspans follow `NC` (4 or 5).
- **Where it is chosen**: a "Disseny" row on the Informe screen (`expDesRow`,
  same `.exp-lang` row and press handler as the language; the line under the
  chips says what the chosen one is), and "Disseny dels informes" in the
  company settings (`#cfgRDes`).
- The choice is **not part of a signed revision**: the documents are built
  from the data each time, with the design chosen at that moment.
- Checked: both designs built from an invented visit with the hard cases put
  in (seven photos, a video and a voice note on one entry; an outcome with one
  photo and one with four and a video); the PDF's pages looked at; the Word
  opened in real Word and its pages looked at; the web report looked at; the
  Informe screen on phone and computer. Six tests in `tools/proves.js` ("Dos
  dissenys d'informe"): 96, 0 failures. **Not tried**: a real phone, printing
  the web report on paper, a report in Arabic with photos, LibreOffice or
  Google Docs opening the Word, a visit of several hundred photos.

**The time dedicated to a job: inside the hours of work, or written by hand
(version `2026-12-26 · 1`).** He asked how the times recorded in the
interventions could be more precise. Until now "how long it took" was clock
time, from the entry's hour to the outcome's, so the lunch, the night and the
wait for a part were all inside it, and only entries with an outcome that
resolves had any time at all. Now there is `dedOf(s,e)` → `{m,kind}`:
`"ma"` when the entry carries `ded` (minutes, written by hand in the edit
window's new field "Temps dedicat", `#eDed`; `dedParse` reads "1 h 30",
"1:30", "90", "1,5 h"), else for an entry whose outcome resolves
`dedSpan(s,t0,t1)`: the part of the clock time that falls inside each day's
Arribada→Fi of the visit's own hours (`session.hours`), `"feina"`. The day's
break is taken off when the job runs across the MIDDLE of that day's time on
site and is longer than the break (the break has no hour of its own; a
proportional share was rejected because a 15-minute job would read 13). A day
between the first and the last with no hours counts nothing; when the day the
job began or ended has no hours (a night shift of the day before that runs
into it counts), or nothing falls inside them, it stays clock time,
`"rellotge"`, and the screen says so. NOTHING calculated is stored — the hours
are often written after the job, and the figure follows them; only `e.ded` is
data. `DATA_FMT` was not raised: an older app ignores the field and keeps it
(`Object.assign`). The Log's outcome line (`nvFixLine(e,fx,ses)`), the
Incidències cards and "Temps per feina" (`tmpRows`, which now takes ANY entry
with a time, so a format change with no outcome can be counted; rows marked
"a mà" / "rellotge") all read `dedOf`; an entry with a hand-written time and
no outcome shows "⏱ 40 min" on its line. The REPORTS were left alone on
purpose: `resolvedIn` (only when the company turns "Temps de resolució als
informes" on) is still the time the problem was open, by the clock, which is
what "resolt en" means to a client — the time dedicated is never printed.
He was offered a per-job stopwatch (start / pause / end) and it was left for
later, only if the hand-corrected time proves unreliable: do not build it
unasked. Seven tests (103). Not tried on a real device.

**A read of Drive that the network cut is asked for again (version
`2026-12-26 · 2`).** He pasted a diagnostic with five errors in twenty days,
all "llegir Drive" / "Failed to fetch", four of them in `readDataFile` right
after the list of files had answered. Nothing was lost: each time the app
showed "Sense connexió (dades locals)" and read again 30 seconds later. The
cause could not be established — a reload with a read in flight was tried in
headless Chrome and leaves no record, so it is not the update; a short cut of
the network (the computer waking, a change of Wi-Fi or VPN) is the likeliest
and the log did not keep enough to say. So `driveRead(what,size,fn)` wraps
the two reads of `loadFromDrive` (the list's `q` and `readDataFile`, which
now takes the file's size): a failure that is a cut of the NETWORK (`netCut`:
the browsers' own "Failed to fetch", "Load failed"… — never an answer of
Drive's, and never while offline) waits `DRV_WAIT` (2 s) and asks once more;
only if that fails too does it reach the catch, and `driveWhy(e)` gives the
error log its detail line (`rec.x`): which step, the file's size, how long
the last request ran, "segon intent". A read that the second try saved is
counted on the device (`LSP+"drvr"`: `{n,t}`), because otherwise the retry
would hide how often it happens. Diagnòstic has two new lines: "Fitxer de
dades a Drive" (its size, from the last list) and "Lectures de Drive
repetides". The WRITES are not retried. NOT done, and only to be done if he
asks: skipping the download when the list says the file has not changed —
today the whole file comes down every 30 seconds; it would save mobile data
but it is the heart of the sync. Three synchronous tests (106); the retry
itself is async and was tried by hand with a stubbed `fetch` (cut once, cut
twice, an answer of Drive's, offline).

**The administrator reads each device's state and error log (version `2026-12-26 · 3`).** He
asked, as the administrator: "rebo els errors generats pels tècnics?" — no: the log (`fsl_errlog`)
never left the device. Asked then to study everything an administrator could be told about the
technicians, he was given the whole list (device health, "seen" on an assigned visit, the author
of an entry, a board for the day, sums across visits, active notices, position) and kept ONE
thing: "posició i seguiment no m'interessa, només les dades per ajudar si hi ha un error". So
nothing else of that list is built, and position / following people is not to be raised again.
- **The row in the users list** (`usrMe`) also carries `err` (lines in the log), `errAt` (the last
  one's time) and `q` (files + reports waiting to go up, `nvQueue().n`); a change in any of them
  makes `usrSync` write the row. `usrStateHtml(d)` paints it under each device in Usuaris —
  orange when there is something, "Cap error registrat" otherwise — with a **Diagnòstic** button
  (`data-g` = the device id). A row without `err` is a device on an older version: no line at all.
  Older apps keep the new fields (`usrMerge` copies rows whole), so `DATA_FMT` was not raised.
- **The diagnostic itself** goes up apart, to `DIAG_FILE + <device id> + ".json"` in the app's
  Drive folder (`diagPush`, called after `usrSync` in `histSync`'s `finally` and from the log's
  `onchange`): `diagPack()` = `{v, dev, name, plat, at, facts, errs}`. `facts` is
  `diagFactsRaw()` — yes/no as true/false, put in the reader's language by `diagFactsShow` —
  without "Connexió ara" and "Sessió de Google". It is written only when `diagDue()`: the
  signature (`diagSig`: version, name, the log's length and last line, the queue, the repeated
  reads) differs from the one kept in `LSP+"diagup"`, or a day has gone by; never more than once
  in ten minutes (`diagLast`); with nothing new it makes no request. A refused write is not
  marked as sent.
- **Reading it**: `diagOpenDev(id)` (this device's id opens the plain window) lists and reads the
  file, `diagClean` reduces it to text, and `diagOpen(o)` shows it in the SAME window with
  `diagOther` set: the note says whose it is and when it was uploaded, Copia / Desa give that
  device's text, "Buida el registre" is hidden. `diagClose` clears `diagOther`. The window's note
  is written by the code now (`#diagNote`) and no longer says "no s'envia enlloc": it says a copy
  goes to the company's Drive where the administrator can read it.
- "Treu de la llista" sends the removed devices' files to Drive's bin (`diagDrop`, best effort).
- Two new facts in Diagnòstic: "Fitxers a la cua per pujar", "Informes pendents de pujar".
- Limits, told to him: it arrives when the technician's device syncs, so a device that cannot
  reach Drive (or does not start) sends nothing and its text still has to be copied by hand; it is
  the company's own Drive, nothing goes to the author. `privacy.html` (three languages) and the
  manual say so. Tests: group "L'administrador llegeix l'estat i els errors de cada aparell" (6);
  tried with a made-up Drive in headless Chrome, not with Google's.

**"Demana ajuda": a message ready for WhatsApp, Teams or mail (version `2026-12-26 · 4`).** He
asked to study "un botó que enllaci amb whatsapp/teams/correu. No sé si una captura o què seria
convenient", and said yes to what the study proposed.
- **No screenshot, on purpose**: a page cannot take one on a phone and drawing the page into a
  picture needs another library. The message is text: what the technician writes (`#askTxt`) plus
  `askFacts()` — name · device · version, the visit (`askVisit()`: the open one, or `askLastV`,
  the one `nvOpen` saw last, if under `ASK_FRESH` = 30 min, because going to the Menu leaves the
  visit), and the last logged error if it is that recent. It does not carry the diagnostic.
- **Where it goes**: Menu > "Demana ajuda" (`#btnAsk`, every role) and a button in Diagnòstic
  (`#diagAsk`, hidden when another device's is shown) open `#askBack`. A button per contact the
  company has saved (`askUrl`): `https://wa.me/<digits>?text=`, Teams'
  `https://teams.microsoft.com/l/chat/0/0?users=<address>&message=`, `mailto:` with subject and
  CRLF body. "Comparteix…" is `navigator.share` (hidden where there is none), with the device's
  diagnostic as a .txt file when the tick is on and `canShare` allows files. "Copia el missatge"
  always. Leaving the app goes through `askNav` (a variable, so tests replace it).
- **Teams**: checked on Microsoft's docs and forum — the link is documented, but the new Teams
  often opens the chat with the box empty. So the Teams button also copies the text and says to
  paste it. Not tried against a real Teams.
- **The contacts** are the company's: `LSP+"help"` = `{wa, tm, ml}` (`helpTel` keeps 8–15 digits
  without "+" or "00", `helpMail` one whole address), section "Ajuda" of Configuració de
  l'empresa, `help` in the company's file (`cfgBuild` / `cfgApply`, both ways: a file without it
  means none), a line in `cfgList`. `DATA_FMT` not raised.
- The app sends nothing: `privacy.html` and the manual (three languages) say so. Tests: group
  "Demana ajuda: un missatge a punt per a WhatsApp, Teams o correu" (6). Not tried on a real
  phone: whether WhatsApp, Teams and the share sheet open as expected there is his to check.

**"Fitxers de la carpeta": the loose files are seen, opened large and tied from the picture
(version `2026-12-26 · 5`).** He: "A la secció «Sense vincular» voldria que les fotos es veiessin
i que es poguessin fer grans i poder així vincular-les més fàcilment o posar-hi el nom." A board
first (four artboards), then "Sí, fes-ho".
- **The list.** What the report shows, and what hangs from it, are still rows. "Sense vincular"
  is a grid of tiles (`folParts(s)` sorts the folder once: `inReport`, `byTarget`, `free`,
  `others`; `folTile`): the picture, the name under it, the play mark and the length on a video.
  The old row with its "Vincula" drop-down of file NAMES is gone (`folPickTarget`, `folLinking`,
  `.fol-sel` removed).
- **Where the small pictures come from** (`folThLoad`): the device's own store first
  (IndexedDB `"fth:"+driveId`, index `fthIdx`, 360 px, the 300 newest kept, written one at a
  time through `folThChain`); then Drive's `thumbnailLink` — only to `*.googleusercontent.com`
  over https (`folThHost`), with the token and then without; and if Google refuses it (its docs
  say the link is not meant for web pages, and nobody could say whether a browser gets it), the
  photo itself through `driveBlobById`, shrunk here. The first tile asked settles it for that
  opening of the folder (`folThLink`, `folThTry`), so a refusal costs two requests, not two per
  photo. Only tiles on screen are asked (`folThWatch`, an IntersectionObserver), two at a time;
  a photo over 12 MB or a phone on data saver is not downloaded by itself (`folThAuto`) — it is
  when he opens it. A video or an audio is never downloaded for its picture. A file added from
  this device gets its picture from the file itself (`folThFromFile`, also from the queue).
  The CSP did not change: the pictures are `data:` and the large photo a `blob:`.
- **The listing** asks Drive for more (`driveListChildren(…, rich)`: size, `createdTime`,
  `thumbnailLink`, the photo's own time, the video's length) only for this window; a 400 falls
  back to the plain fields, so nothing else depends on them.
- **The photo large** (`#fvBack`, `fv`, `fvOpen/fvGo/fvPaint/fvPic`): "2 de 5 · sense
  vincular", pinch / double tap / wheel to zoom, swipe or arrows to the next, the last 8 kept
  as blobs (`folBig*`). Under it the name in a field with the extension apart (`fvSave` →
  `folRenameTo`), when it was taken or uploaded and its size, "Obre a Drive", "Paperera". On a
  wide screen the panel goes to the right. **A name another file of the same folder already has
  is refused** (`folNameTaken`) — also in the rows' "Nom".
- **Tying** (`fvLinkOn`, `folTargets(s)`): the report's photos with their picture (the copy the
  visit holds; the one that has none asks for its small picture), time, name, the beginning of
  the entry's text and how many files already hang from it. `folDoLink` renames as before
  (`_02`, `_03`…), then the view moves to the next loose file and a strip says what was done,
  with "Desfés" (`folLast`, `folUndo`: the old name back if it is still free, then untied). The
  strip is also in the list when the view has closed after the last one. The phone's back
  button in the chooser returns to the photo (`navClose`).
- Opening the folder of another visit empties the list first (`folFor`): the tiles open, and
  must never open over the files of the visit before. `driveLinks` is unchanged, `DATA_FMT` not
  raised. Tests: group "La carpeta: els fitxers sense vincular es veuen i es vinculen des de la
  foto" (11), and a screen run against a made-up Drive (refused and given `thumbnailLink`, a 400
  on the fields). **Not tried with a real Google account** (whether the thumbnail link is given,
  the new fields, how long the downloads take) nor on a phone or the Surface (pinch, swipe).

**"Fitxers de la carpeta": what the report shows has its picture too, and opens large (version
`2026-12-27 · 1`).** He, the day after the grid: "Vull també veure com queda les fotos ja
incloses amb miniatura també." Two ways on the board (second row of the same canvas): A, the
picture in the row with the row's buttons as they were; B, the picture, the name and the entry's
text, the whole row opening the file large, where the buttons are. "La B".
- **The rows** (`folItem`): a heading "A l'informe" with the count; each file of the report is a
  button with its small picture, the name, the badge and — new — the day, the hour and the start
  of the text of the entry it belongs to; a tied file, under its photo, says "lligada a …". The
  rows carry no buttons any more (`folRow` is only "Altres fitxers" now, and its `unlink` is
  gone from `folAct`).
- **Their picture costs nothing**: `reportAttachments` now also gives `pic` (the visit's own
  `data`, marks included — what the report prints —, or a video's `poster`) and `text`.
  `folThLoad` makes that copy small first, in memory only (`folLoc[id]={src,th}`; `folThOf(id)`
  is what everything reads now instead of `folTh[id]`), and makes it again when the copy is a
  different one (marks drawn since). A file this device holds no copy of goes the way of the
  loose ones. `folAtt` is the report's attachments by Drive id, set by every `renderFolder`.
- **The large view serves three kinds of file** (`fv.set`: "free" as before, or "rep" — the
  rows as listed, `fvRows`: each file of the report and the ones tied to it). `fvSide` paints
  what differs: of the report — "1 de 5 · a l'informe", its entry (`#fvCtx`), "El nom també
  canvia a l'informe…" (`#fvNote`), "Fitxers lligats (n)" with a small picture each, a tap to
  go to it and a button to untie it (`#fvKids`), no "Vincula"; tied — "Lligada a X", the same
  entry, "Desfés el vincle" (`#fvUnlink`); loose — as it was. A photo of the report is shown
  from the visit's copy (1600 px): at once, with no connection, never downloaded.
- **Untying**: from the tied file's own view it becomes a loose one and stays on screen
  (`fv.set="free"`); from its photo's list of tied files the view stays on the photo. "Desfés"
  after a tie also lands among the loose ones.
- `driveLinks` unchanged, `DATA_FMT` not raised, the CSP untouched. Tests: group "La carpeta: el
  que surt a l'informe, amb miniatura i en gran" (4), two older tests rewritten for the new
  rows, and a screen run against a made-up Drive (photo, video, audio, a photo with no copy on
  the device, rename with tied files, untie, bin). Not tried with a real Google account nor on a
  phone or the Surface.

**The owner's own figures: the time the app itself takes, per visit and per screen (version
`2026-12-29 · 1`).** He, with the field trial of January ahead: "Seria possible registrar d'alguna
manera (amb llicència de propietari per exemple) el temps que he trigat per fer l'informe?" — and
then whether the app could also give figures for a commercial video or slides. The app kept
nothing of the kind (the hour of each entry, when a report was issued and signed). Agreed in the
chat: the FIGURES come from the app; the PICTURES for any video or slides are made another way,
with the made-up demonstration visits — never captures of a client's visit.
- **Who**: the owner's licence only (`useOn()` = `licRoleReal()==="own"`, so "Veure com a" does
  not stop it). On any other licence nothing is counted, kept or shown. It is NOT a setting of the
  company and must not become one without him asking: measuring a client's technicians is next
  door to following people, which he ruled out.
- **What is counted** (`useTick`, every 5 s): seconds with the page visible, a visit open (`aid`)
  and a touch, key, wheel or scroll in the last minute (`USE_IDLE`; a voice note being recorded
  counts too). A gap of more than 15 s between two ticks is the device asleep and is not counted.
  Split by where he is (`useScreen`, from the windows that are up — `USE_WIN`): `reg` Registre
  (the timeline, the entry, the camera, drawing, the viewer), `inf` Informe ("Revisa i signa",
  revisions, labels, the ZIP question), `hor` Full d'hores, `des` Despeses, `alt` the rest. The
  timesheet, the expenses and the report win over whatever is open on top of them. Also kept:
  seconds by day (`d`), seconds with no connection (`off`), and the counts that are lost unless
  noted when they happen (`useHit`): `qo` files taken with no connection (in `mqAdd`), `fix`
  corrector (`gemCorrect`), `tr` translation runs (`gTranslate`), `sum` summaries by days
  (`gemDaySummary`), `tiq` tickets read (after `exGemRead`). What can be counted at any time —
  entries, problems, photos, videos, voice notes, reports issued and signed, days on the
  timesheet, expenses — is counted when asked (`useFacts`), not stored.
- **Where it lives**: this device's count in localStorage (`LS_USE`, by visit id; written at every
  tick — that copy is the truth for this device) and, folded from there, in the visit:
  `session.use[<usrDev()>]={t:{reg,inf,hor,des,alt},d:{"YYYY-MM-DD":s},off,qo,fix,tr,sum,tiq,a,z,p}`.
  So the figures go with the visit to Drive, into its `session.json` and its archive, and the
  phone's and the tablet's add up (`useOf`).
- **The fold is made IN PLACE** (`useFold`), the one exception to "a visit is replaced, never
  edited": a replaced object gets `modAt` and `fAt`, and looking at a visit must not make it
  "changed" — above all it must not touch `updatedAt`, which is what asks for a new revision of
  the report. `use` is in `FLD_SKIP`; two copies are merged device by device, each number the
  larger of the two (`useMergeVisit`, called from `visitMerge`) — a device only ever adds to its
  own part. `useMax` always returns a NEW object: the visit's part and the device's record must
  never be the same object (the tests caught exactly that: seconds counted after the fold showed
  in the visit and nothing knew they had to go up).
- **Reaching Drive**: with any save (`saveToDrive` folds before it writes), and by itself every
  five minutes of work, on leaving the visit and when the page is hidden — `useSend` saves on the
  device and sets `isDirty`; the half-minute sync does the rest. Nothing is redrawn.
- **Seen in two places, by the owner alone**: Menú › "Ús de l'app" (`#useBack`; the total, then
  each visit with its bar by screen and its lines; "Copia les xifres" gives the same as text with
  "Visita 1, 2…" instead of any client or machine — `useText`), and a line "Temps a l'app" in
  "Resum de la visita" (marked as internal, opens the same window).
- An app from before this version carries `use` along untouched: **`DATA_FMT` not raised**. The
  CSP is untouched. Nothing of this goes into any document, the manual or the product page (it is
  his tool, not a feature sold); `privacy.html` unchanged because no customer's licence counts or
  keeps anything.
- Tests: group "El temps a l'app, només per al propietari" (7), and a screen run with made-up
  visits and the real clock (ten seconds at the timeline, then the report with no connection, the
  corrector and a translation with a stand-in for Gemini). Not tried: the count of files taken
  offline inside `mqAdd` (the test page has no IndexedDB; the line is one `useHit`), a real phone
  and the Surface (whether the browser keeps ticking as expected, the screen going off), and two
  real devices meeting on Drive.

**"Ús de l'app" by project too (version `2026-12-29 · 2`).** He, on seeing the window: "podria
comptar per projecte?" Nothing new is counted or stored — the count stays in each visit. The
window has two views, "Per visita" / "Per projecte" (`#useSeg`; the choice is remembered on the
device, `LS_USEBY`). `useGroups` puts together the visits whose "Projecte" reads the same
(`keyNorm`: case, accents and spacing aside; shown as the visit that began first writes it) and
adds them up (`useSumAll`, days and devices counted once); under the card, each of its visits
with its own time. A visit with no project is NOT thrown in with the others that have none: it
stands by itself, under its own name, marked "sense projecte". "Copia les xifres" follows the
view and gives "Projecte 1, 2…" / "Visita sense projecte" — never the project's name. The line
in "Resum de la visita" stays the visit's own time. Test added to the same group.

**The company's own report, filled in (version `2026-12-29 · 3`).** He: "Vull també que a
configuració d'empresa, l'opció de pujar la plantilla d'informes de l'empresa i que l'informe
s'ompli allà." — and he pointed at the Word report of the company he works for "a mode informatiu
o per proves" (read on this computer only; nothing of it is in the repo, and its header carries
that company's name, address and logo, so it never goes into a test, a capture or a doc). That
document is a plain form: tables with an empty cell beside each label, no fields, no content
controls worth the name. Nothing in it says where a datum goes, so the template has to say it
itself:

- **Marks in braces, typed in Word** where each datum belongs: `{client}`, `{tecnic}`, `{notes}`.
  `RT_M` is the whole vocabulary (52 marks): `[key, Catalan, Spanish, English, what it is, kind]`,
  several names with `|`. A name is read through `rtNorm` (no accents, no capitals, spaces and
  hyphens as `_`), so `{Tècnic}`, `{tecnico}` and `{technician}` are one mark. **No two marks may
  share a name in any language** (a test checks it). Positions are NOT hard-coded per company, as
  `EX_TPL` does for the one expense sheet: this has to work for a customer's document nobody here
  has seen.
- **Kinds.** `""` a datum of the visit; `"b"` a text of several lines (notes, log, work done,
  issues, what is left open, parts) — its lines become `<w:br/>` inside the same paragraph; `"i"`
  the two signatures of the revision, as pictures; `"d"`, `"p"`, `"q"`, `"e"` the lists (days,
  parts replaced, parts recommended, entries): **a table row that holds one of these is repeated**,
  one row per item, and stays once and blank when the visit has none. The first list mark in a row
  decides which list; another list's mark in that row comes out blank. Outside a table a list mark
  gives one line per item.
- **The engine edits the XML, it does not rebuild the document.** `rtFillXml(xml,D,canImg)` works
  on the innermost paragraphs (`rtReP`) and the innermost rows (`rtReRow`); `rtPara` joins the text
  of the paragraph's `<w:t>` nodes, finds the marks there — Word splits what is typed over several
  runs, the real template has labels in up to ten — and writes each value into the run the mark
  BEGINS in. Nothing outside `<w:t>` is touched: that is what keeps the company's layout. A mark
  the app does not know is left as typed. A `{` that comes with the DATA is kept as `\uE000`
  until the end, so that an entry saying "{client}" is not read as a mark by the second pass.
  `rtClone` strips from a repeated row what Word wants once (`w14:paraId`, `w14:textId`,
  bookmarks, a content control's `w:id` — the real template has a date control in the day row).
- **Pictures** (`rtBuild`): the PNG goes to `word/media/fsl_sigN.png`, a relationship `rIdFslN` is
  added to `word/_rels/document.xml.rels`, `png` to `[Content_Types].xml` if missing, and the
  drawing declares its own namespaces. 45 mm across, never over 25 mm high. Only in the body:
  in a header or footer the mark comes out blank (they have their own relationships).
- **`rtData(s,lang,rev)`** is what a template can ask for, as text, from the same visit the
  other builders get (`R.s`: translated, and `clientCopy` drops the internal entries again).
  Days are the days with entries plus the days with hours (`tsHoursOf`/`tsDayRow`); "what was done
  that day" is the dated line "✨ Resum per dies" leaves in the notes when there is one, else that
  day's entries. `inici` is `sessionStartTs`, as in the PDF. Labels come from `RPT[lang]`.
- **Where it lives.** On the device: IndexedDB `rptpl` (`{name,at,buf}`), its name in
  `localStorage` `LSP+"rptpl"` (`LS_RT`) so that the report screen knows without waiting;
  `rpTplBoot` at start makes the name agree with what the device really holds. In the company
  file: `rtpl:{name,b64}` (`cfgBuild`), at most 3 MB. `cfgRtApply(d)` on a device applying the
  file: the company's takes the place of the device's, and one it no longer publishes is taken
  back — the logo's rule, not the expense sheet's.
- **The window.** "Plantilla dels informes (.docx)" under "Disseny dels informes": pick, remove,
  what was found ("16 marques: …", "L'app no coneix: …") and the list of marks in a `<details>`,
  named in the language of the app. `cfgRtTake(name,buf)` refuses a file that is no .docx and
  **a template with no known mark** (the report would come out blank — his company's document as
  it stands is refused for that reason, and rightly).
- **The report screen** gets one more button when the device has a template: "Word a la plantilla
  de l'empresa" (`fmt` `tpldocx` → `exportTplDOCX`), through the same road as the others (revision,
  translation, filter). The file is `informe_<base>_plantilla.docx` (`RT_FILE`), so that it never
  replaces the app's own Word report in the folder.

**What it does not do, and he was told:** the PDF (the app draws its own; turning a Word file
into a PDF takes Word — a conversion through Google Drive is possible and is HIS decision, not
built), the photos, and "Revisa i signa", which shows the app's layout. `DATA_FMT` not raised: an
older app ignores `rtpl`. Seven tests in `tools/proves.js` ("La plantilla d'informes de
l'empresa"); 148 in all. Tried on the screen with a made-up Word and with a MARKED COPY of his
company's template kept outside the repo (`Downloads\FSL plantilla de proves\`), and both opened
in real Word (pages looked at). Not tried: on a phone or the Surface, with Google's real Drive
(the template travelling in the company file between two devices), LibreOffice or Google Docs
opening the result, a template with text boxes or nested tables.

**The template read as it is (version `2026-12-29 · 4`).** The marks of `· 3` had to be typed
in Word, and he rejected that the same day: "no, no m'agrada la manera d'importar la plantilla...
massa feina. Si no hi ha una opció millor, eliminem els canvis". Asked to choose, he said
"Refés-ho així": the app reads the company's Word AS IT IS. Nobody opens Word to prepare anything.

- **The boxes** (`rtSlots(xml)`, body of the document only): an empty cell with a labelled cell
  on its left (`side`); a row of labels with a row of empty cells under it (`col`); a one-cell
  title with a one-cell row under it (`under`), which may hold a sample sentence — replaced, but
  only when the title is understood; and a line that is a label by itself — a signature's, or a
  known label ending in a colon (`line`). A cell whose content control still shows its prompt
  ("click here to enter a date", `<w:showingPlcHdr/>`) counts as empty.
- **What goes in each** is proposed from the label: `rtGuessV` for a box by itself, `rtColKeys`
  for the columns of a row, which are read TOGETHER — the same "Descripción" is the day's work
  in a row of days, the part's name in a row of parts, the entry's text in a row of entries.
  Word tables `RT_SYN_V/_C/_D/_P/_E`, in Catalan, Spanish and English as `rtLab` leaves them
  (no accents, no capitals), with `_` for the space (so that the translation checker does not
  take them for interface text) and `=word` for a label that must be that word alone ("De",
  "A"). The most particular goes first. A signature that names nobody, and anything the app
  has no datum for (his company's "Estado final"), is left blank for the administrator.
- **The list** is shown in Configuració de l'empresa under the template's name (`#cfgRtSlots`,
  `cfgRtSlotsPaint`): one line per box with a drop-down (`rtOptions`; a box by itself is not
  offered the rows of a list). It is drawn when the template changes, not at every repaint.
  Saved WITH the template as `map` — `[{l,k}]`, one per box in the order of the document, `l`
  the label as `rtLab` leaves it — on the device (`rpTplMem.map`) and in the company file
  (`rtpl.map`). Opening the window again shows what was saved, not what would be proposed
  today (`rtSlotList(xml,map)`). `rtAnyUse`: a template in which nothing would be filled in
  cannot be saved.
- **Filling**: the template is kept as the company made it. At the moment of filling,
  `rtApplyMap(xml,map)` runs `rtSlots` on the same bytes and writes the marks into the boxes
  (`rtParaMark`), and the engine of `· 3` takes it from there (`rtBuild(buf,D,map)`). A line of
  the list whose label is not that box's is skipped rather than trusted. The extra empty rows a
  form draws under a row of a list are removed when that row is going to repeat. One way of
  filling, two ways of saying where: marks typed by hand still work, and are now the fallback
  for a free-text document ("Si falta alguna casella: marques a mà" in the window).
- **Decided by me, to be confirmed by him in the list:** "Trabajos realizados / Feina feta" →
  `feina` (what was done, without problems and warnings) rather than the whole log, since
  "Estado inicial" → `incidencies` and "Trabajos futuros" → `pendent` already carry those.

His company's template, untouched: 19 boxes, 18 understood by the app ("Estado final" is the
one it has nothing for); filled and opened in real Word, 3 pages looked at. A made-up form
(EXEMPLE): 23 boxes, 21 understood. Five more tests (153 in all) — they found a real mistake
(two signatures side by side in a table: the technician's was taken for the technician's name).
The manual's section rewritten in the three languages, the settings capture redone (780×6800).
`DATA_FMT` not raised: an older app ignores `map` and still reads hand-typed marks. Not tried:
the same as in `· 3` (phone, Surface, Google's real Drive between two devices, LibreOffice,
Google Docs), merged cells, nested tables, text boxes, and a label and its blank in the SAME
cell ("Cliente: ____"), which is found only when the label ends in a colon.

**The day of the switch (as it was planned):** set `SEPARAT` to false, move `nou/index.html` and
`nou/sw.js` to the root — **and the manifest and the three icons with them**,
over the root's own (drop "· nou" from the manifest's names; the app's icon
turns navy that day) — keep the old pair a while under
`classic/`. Installed
apps point at the root, so they update themselves, and the copy picks up the
real data where the old app left it (the redesign changes screens, not the
data format — keep it that way).

**Installing both on the computer (2026-11-15).** Two things the user ran into
with Chrome on Windows:

- With the root app installed, Chrome does not offer to install `nou/`: the
  root app's scope is the whole `/field-service-log/`, so `nou/` counts as
  "already installed" and the menu only says "Open in Field Service Log".
  What worked: uninstall the root app (WITHOUT ticking "Also clear data from
  Chrome" — that box wipes the local data of both), install `nou/` first, then
  install the root again. The narrower scope wins for its own pages.
- The two desktop icons came out identical. The manifest was a `data:` URL in
  the page with an SVG `data:` icon inside it; Chrome read the name and the
  theme colour from it but not the icon, and drew its own — the first letter
  of the name, "F" for both apps. Each app now has a real manifest file and
  PNG icons beside its `index.html` (the maskable one is full-bleed), and a
  `<link rel="icon">`: `nou/` a white ring on navy (version
  `nou · 2026-11-15 · 2`), **the root the amber ring on dark it always
  declared** (version `2026-11-15 · 2`, done the same day at his word). The
  root's manifest says what the `data:` one said, word for word, plus
  `"scope":"./"` — which is what Chrome already took by default. Checked in
  the preview, for each app: the manifest and the three icons are served and
  are the size they say. NOT checked: that Chrome (or Android) swaps the icon
  of an app already installed — it may need uninstalling and installing again
  (never ticking "Also clear data"; and on the computer `nou/` first if both
  are taken off).

### Flux 1 of the redesign (2026-11-13, version `nou · 2026-11-13 · 2`)

Boards B01–B09 and the two desktop boards B32–B33. **How it is built, so the
next flows go the same way:**

- **A layer over the old layout, not a rewrite.** The canvas itself says it:
  the starred boards are redesigned, "the rest is the content of A with the
  looks of B". So `body.m2` is always on (`M2=true`, the switch is gone) and
  the redesign stands on the m2 pieces: the composer and the notes are the m2
  sheets, "Més" is the m2 menu, the back button is `navLayers`.
- **CSS:** the palette is the two `:root` blocks at the top (light is the
  design as drawn and the default; dark is the same design with the lights
  off; the theme is NOT carried over from the old app). `--gold` is now the
  ACCENT, blue — the name stays because 400 rules use it. `--accs` is the
  solid accent with white text. Everything else is ONE block at the end of the
  stylesheet ("THE NEW DESIGN"), which overrides what is above on purpose.
  Breakpoint: 701 px, the same as m2's.
- **JS:** one section, "THE NEW DESIGN: SHELL, HOME, VISIT CARD, TABS", just
  before CLOSE DROPDOWNS. State: `nvView` (home | visits | mach | menu),
  `nvSub` (fitxa | log, only under 701 px), `nvTab` (reg | inc | rec).
  `nvHeader()` runs at the top of `renderContent` and sets the body classes
  (`nv-shell` / `nv-visit`, `nv-v-*`, `nv-sub-*`) that the CSS reads.
- **Words:** `nvT()` looks in `NV_T` (es, en) BEFORE the app's `UI` table,
  because "Inici" is already there as the START of a visit and here it is the
  home page. New strings of the redesign go in `NV_T`.
- **Icons:** `nvI(name)` draws line icons from `NV_IC`. The new pieces use
  them; the windows not yet redesigned still carry their emoji.

**What is where:**

- **Header** (`.topbar`): navy on the phone; in a visit it holds back, the
  title, the sync chip, Informe and Més. From 701 px it is hidden on the shell
  and white in a visit. What the old top bar held is still in the page, hidden
  in `.nv-tools`: the menu's rows and the chip CLICK those buttons.
- **The sync chip** (`.nv-chip`, painted by `nvChipPaint`): Drive · al dia /
  Sincronitzant… / Local · ⏳ n / Sense Drive. It follows `setSyncSt` and
  `refreshDriveInfo`, both wrapped. A tap signs in, reconnects or syncs.
- **Navigation** (`#nvNav`, `nvNavRender`): a bar at the bottom (Inici,
  Visites, Màquines, Menú); from 701 px a navy rail with Manuals, Arxiu and
  Configuració too. Inside a visit, from 701 px, the rail turns white and
  lists the visit's sections (they open the existing windows).
- **Visites and Menú are the old drawer shown as a page** (`#sidebar`), so
  the list, its search and every tool keep their wiring. `#sideTools` was
  re-ordered under four headings; `buildSitem` draws a visit as a row.
- **Inici** (`nvHomeRender`): greeting, four figures, the visits, "Què queda
  obert". Open problems are counted machine by machine with the same
  functions as the machine history (`nvMachines`, archived visits included).
  "Informes per signar" = visits with entries whose current revision has no
  signature. The fourth figure is the expenses to check, or what waits in the
  upload queue when the expenses module is off.
- **Màquines** (`nvMachRender`): one row per machine; a tap opens its history
  (`openMachineHistory(sess)` now takes the visit to show; `mhFor`).
- **A visit:** its card (`#nvFitxa`, `nvFitxaRender`) and the column of the
  timeline (`.nv-logcol`). Under 701 px one at a time: the card first, then
  "Registrar activitat". A new visit and a search hit open on the timeline.
  The hidden column is `visibility:hidden`, not `display:none`, because the
  report menu lives inside it and must open over the card too.
- **Tabs** (`#nvTabs`): Registre, Incidències n, Recanvis are FILTERS of the
  same timeline for now (`nvTabPass`); Historial opens the history window.
  Their own screens (B10–B12) are Flux 2.
- **Timeline:** `renderLogArea` wraps each day's entries in a `.nv-day` card;
  the dot, the line and the pills are CSS over the old markup. The tag went
  under the text (`.nv-sub`). A resolved problem says "Resolt a les 11:08 ·
  en 2 h 28 min" (`nvFixLine`).
- **Nova entrada:** the m2 composer as a sheet from the bottom, at every
  width (centred from 701 px), over a shade (`#nvShade`). `.input-row` is
  `display:contents` so its pieces can be ordered as the board has them.
- **Notes generals** are a sheet at every width now (Més, or the card's
  "Veure més"), and the search moved into Més on the phone.

**Where it departs from the boards, on purpose:**

- The timeline keeps the thumbnails (56 px). The board shows "2 fotos" as
  text; the thumbnail is what carries the upload mark and opens the picture.
- The first-run sign-in screen is gone: Inici says the same in a note.
- Inici lists "Les teves visites" on the phone too (B01 says "Avui"), and
  shows "Què queda obert" on the phone as well, since the figure leads there.
- The font is Inter from Google Fonts, cached by `nou/sw.js` (the one
  difference from the root worker). Without it the system font stands in.
- `interactive-widget=resizes-content` in the viewport, so the sheet rides
  above Android's keyboard.

**Verified in the preview (phone 375 px and desktop 1366 px, made-up visits):**
Inici, Visites, Màquines, Menú, the card, the timeline, adding an entry from
the sheet, the edit window, Més, the report menu, and the back button
(window, timeline, card, home). No console errors. **NOT verified:** a real
phone (keyboard over the sheet, camera, voice), anything on Drive, generating
any report, the interface in Spanish or English, the dark theme screen by
screen.

**Still to do:** nothing of the design. The screens and the reports (B34–B40)
are built; what is left is trying it on the phone and against Drive, and the
day of the switch.

### Flux 2 of the redesign (2026-11-14, version `nou · 2026-11-14 · 1`)

Boards B10–B16. The starred ones (B10, B11, B12, B15) are redesigned; B13,
B14 and B16 are still the old windows with the new look.

- **Incidències and Recanvis are pages of their own now**, not filters:
  `renderLogArea` hands `#logArea` to `nvIncRender` / `nvRecRender` when
  `nvTab` is `inc` / `rec`. **Nothing new is stored**: an incident is an entry
  that says problem or warning, a part is a line of an entry.
- **Incidències** (`nvIncRender`): this visit's problems and warnings, the
  open ones first, each with its state (Pendent / En procés / Resolta), the
  outcome and how long it took, and its first photo. "✔ Com ha quedat" opens
  the edit window and presses `#fixAdd`. Under "D'altres visites": what
  earlier visits of this machine left open; "Tanca-la des d'aquesta visita"
  (`nvCloseFrom`) asks, adds an OK entry here with the same `closes` link the
  edit window's selector writes, and opens it to be told how. On this tab the
  button at the foot says "Nou problema" and opens the composer on Problema.
- **Recanvis** (`nvRecRender`): Recanvis utilitzats (`fit`), Recomanats al
  client (`urg`, `prev`, `quo`, urgent first), Només informatius (`inf`), from
  `collectSessionParts`. A row opens its entry. "Afegir recanvi des del
  dibuix" opens the composer and presses `#btnPickDraw`; with no manual linked
  it says so and opens the link window. Then the photos of the visit (six
  tiles, the last one "+N") and the way to the folder.
- **Historial de la màquina:** `mhRender` is untouched but for four class
  names (`mh-mets`, `mh-met`, `mh-h`); its inline styles are also what gets
  PRINTED, so the screen restyles them from the stylesheet, scoped to
  `#mhBody`. Do not move those styles into classes without checking the print.
- **Proves de producció:** `pdRender` draws the list with `nvPdHTML`: the
  latest test on top (or the running one) with OEE, availability, performance
  and quality against what was agreed, the OEE of every test as a curve with
  the target (from two finished tests on), and each test with its verdict. A
  test still opens the old test window. "Informe de validació" is the main
  button once there is a test.
- New words go in `NV_T` (the section merges its own at the top).

**Verified in the preview** (phone and desktop, made-up visit with two tests,
five parts and nine photos): both tabs, "Com ha quedat", closing an earlier
problem (the entry is created with its link and the old problem leaves the
list), the tests list and the history window. No console errors. **NOT
verified:** a real phone, a visit with a linked manual (the button to the
drawings), a running test, Spanish and English on these screens.

**Not done in this flow:** the particular layouts of B13 (the part panel under
the drawing), B14 (the live test with its navy clock) and B16 (the counters
with the "since the last visit" block). They work as before, in the new
colours.

### Flux 3 of the redesign (2026-11-14, version `nou · 2026-11-14 · 2`)

Boards B17–B23. B17 and B18 are new; B19 is redrawn; B20–B23 (Revisa i
signa, Revisions, Full d'hores, the ZIP's list) are the old windows in the
new look.

- **One window, two faces** (`#nvSumBack`, `nvSumOpen` / `nvSumPaint`). It is
  the FIRST window in the page, so the ones it opens come up over it, and
  `nvHeader` repaints it on every redraw (or shuts it if the visit is gone).
  - **Visit open: "Resum de la visita"** (B17). Each part of the visit with
    where it stands (`nvSumState`): ok, warn (worth a look before closing),
    none (not used) or lock (internal). A row opens its screen. Then the
    client's signature and "Tancar visita".
  - **Visit closed: "Visita llesta!"** (B18). The documents that can be
    made, the signature, "ZIP del projecte" and "Tornar a l'inici", plus
    "Reobre la visita".
- **Closing goes through the summary.** "Tanca la visita" in Més opens it,
  and so does "Resum" on the rail. `nvSumCloseVisit` lists what is still
  pending in its confirmation and then makes the same change the old button
  made (`status:"closed"`, `closedAt`). The old `#btnClose` is still in the
  page and still works; nothing calls it any more.
- **The report menu** (B19): "Revisa i signa" on top as the main row, the
  language rows as cards, then "Genera" with one line per document
  (`nvRepBtn`: icon, name, a word on what it is). The click reads
  `closest("[data-fmt]")` now, since a line has spans inside.
- The menu's own heading (with the cross) had been hidden on the phone since
  Flux 1 by the rule that hides the sheets' headings inside a visit; fixed.

**Where it departs from the boards, on purpose:**

- **No signature pad in the summary.** The board draws one. Here the
  signature hangs off the REVISION and is made in "Revisa i signa", in front
  of the report: a pad in the summary would put the client's name under a
  text they have not been shown. The summary shows the signature (or that
  there is none) and leads to "Revisa i signa".
- **Closing does not generate the report.** The board says "Informe generat
  i desat a Drive". Generating asks about revisions, translates with Gemini
  and uploads, each with its own questions; doing it behind a "close" button
  would hide all of that. "Visita llesta" lists the documents and each row
  makes its own.

**Verified in the preview** (phone and desktop): the summary's rows and
states, closing (the confirmation lists what is pending), "Visita llesta",
reopening, the report menu and, from it, the Revisions window and the ZIP's
list. No console errors. **NOT verified:** generating any document, signing
(so the signature card has only been seen empty), a visit with counters or a
timesheet, a real phone.

### Flux 4 of the redesign (2026-11-14, version `nou · 2026-11-14 · 3`)

Boards B24–B31, none of them starred: the same windows as before in the look
of the boards. **Only the stylesheet changed**, plus two things:

- In the expenses window the two ways of adding a paper ("Fotografia el
  tiquet", "Imatge o PDF") moved from the buttons at the foot to the top
  (`.ex-cap`), as on B24. Same buttons, same ids.
- The warning in the delete window was coloured `var(--gold)`, which in this
  design is the accent: it is orange now. **Wherever the old code used gold
  to mean "careful", it reads as blue here** — fix each as it is found; this
  was the first.

What the stylesheet does: a grey page with white cards for the expenses list
and one expense, the session's folder, the manuals, "Arxiva sessions", "Tria
què carregar" and "Carpetes"; expenses and archive rows as cards; small
square tags (PER REVISAR, FALTA REBUT); the expense form in two columns on
the phone too; the checkboxes and radios in the accent colour.

**Verified in the preview:** the expenses list and one expense (phone and
desktop, four made-up expenses with no pictures), "Carpetes", the delete
window. "Arxiva sessions" only with rows written into it by hand, because it
needs a Google sign-in. **NOT verified:** the session's folder, "Tria què
carregar" and the manuals with anything in them (all three need Drive), an
expense with its pictures, the crop tool, a real phone.

### The desktop board B33 (2026-11-14, version `nou · 2026-11-14 · 4`)

**From 701 px a visit is ONE page of cards**, as on the board: its details and
the timeline on top, then "Incidències detectades", "Proves i dades de
producció", "Recanvis", "Evidències gràfiques" and "Resum amb signatura i
informe". Under 701 px nothing changes: the same parts stay behind the tabs
and in their windows.

- **No card has code of its own.** `nvDeskRender` (called from `nvVisitWire`)
  fills `#nvDesk` by handing another box to the functions that already draw
  each part on the phone: `nvIncRender`, `nvPdHTML`, `nvRecRender` (which now
  takes `"parts"` or `"pics"` to draw one half), `nvSumPaint` (which now takes
  the two boxes to paint into). The taps inside the summary are handled by
  `nvSumClick`, shared by the window and the card.
- `.sv` is a grid from 701 px (`auto-fit`, columns of at least 430 px) and
  the page scrolls as a whole; `#nvDesk` is `display:contents`, so its cards
  are cells of that grid. The timeline's card has a height of its own (640 px)
  and scrolls inside.
- The timeline's card only ever shows the log: `nvHeader` puts `nvTab` back
  to `reg` when wide, and its Incidències and Recanvis tabs are hidden.
- **`nvGoSec(k)`** goes to a part of the visit: wide, it scrolls the page to
  its card; narrow, it opens the tab or the window. The rail, the summary's
  rows and `nvSetTab` all go through it.
- The visit's card shows everything ("Veure més" is not needed with room to
  spare).

**Where it departs from the board:** "Dades de la visita" is not a form you
type into with a "Guardar" button — the pencil opens the same window as
always; "Recanvis" is the two lists, not a table with a bin on each row (a
part is removed from its entry); the timeline's card has no "Documents" tab.

**Verified in the preview** at 1440 px: the five cards, the rail scrolling to
each, closing and reopening from the summary's card, "+ Nova" opening the
composer on Problema; and at 375 px that the tabs still draw their pages and
`#nvDesk` is empty. No console errors. **NOT verified:** widths between 701
and 900 px (one column), a real tablet, opening a test from its card.

### Counters, the live test, the part on a drawing — B16, B14, B13 (2026-11-14, version `nou · 2026-11-14 · 5`)

The three windows that had kept their old arrangement. **What each button
does is what it always did**; what changed is what is drawn.

- **Comptadors (B16).** `blk()` in `openCounters` draws each reading as a card
  (when it was taken, the two numbers large with their unit, the moment
  below); the departure is marked amber and dashed while it is still to be
  noted. `ctrSum` draws what the machine did since the last visit as a navy
  block of figures (hours, units, per day, per hour) instead of one line of
  text; a counter that went DOWN shows the app's own warning. The inputs keep
  their `data-ctr` names, so reading and saving are untouched.
- **Prova en directe (B14).** `ptRenderLive`, while the test runs: a navy block
  with the clock large (`nvHMS`, always h:m:s), the minutes run and lost and
  the availability so far (`ptTick` fills them every second from
  `ptCalc(t,Date.now())`), and two big buttons — Aturada / Represa, and
  Finalitza. Stopped, the big clock is the stop's and turns amber, with the
  test's own below. The buttons keep their `data-live` names. The rest of
  the window is the same form, on cards.
- **Recanvi des del dibuix (B13).** `confirmAndAdd` builds a sheet UNDER the
  drawing (`#drawChoices.draw-pick`, `order:9`): the position in a circle, the
  name, a stepper for the quantity, the four states as large buttons (the one
  used last is ringed, Enter still repeats it), "Només informatiu" apart, and
  "Conjunt sencer" (`#drawSets`) as a dashed button below. On a phone the
  quantity is no longer focused on opening — the stepper does it, and the
  keyboard would cover the sheet. `showPickChoices` (the list when a position
  is ambiguous) resets the class and stays a plain list.
- On the phone a window's title is the navy bar, and what sat inside it in a
  dark colour (the viewer's close cross, the manual's name) did not read:
  white now.

**Verified in the preview:** the counters (a previous visit's reading, typing
the departure, saving, reopening; phone and desktop) and a whole live test
(start, stop, resume, finish). **The part sheet could not be reached through
the app** — it needs a manual with its drawings, which needs Drive — so it
was exercised by taking `confirmAndAdd`'s own source out of the page, running
it against the real window with its helpers stubbed, and checking the stepper
and that "Urgent" hands over the right quantity and state. **NOT verified:**
the sheet over a real drawing, with marks and zoom; a counter that went down;
a real phone.

### The reports — B34–B40 (2026-11-14, version `nou · 2026-11-14 · 6`)

The boards have the SAME structure as the report the app already made
(header, three groups of details, counts, counters, notes, problems, the log
by day, parts, tests, signatures, the photo annex). So the builders were not
rewritten: they were **recoloured, and the PDF got three pieces it lacked**.
Nothing about what a report contains, or in which order, changed.

- **The palette** (the comment "REPORT PALETTE" at the top of the script):
  navy `0F2B5B` for titles and the rule under the header, blue `1A56C9` for
  accents, links and references, `B42318` / `C2410C` / `1F7A4D` for problem /
  warning / ok, `B7791F` for quantities and the notes' bar, `5A6576` for
  secondary text, `EEF2F7` for table heads. The colours are literals all
  through the builders, as before — hex in the HTML, `RRGGBB` in the Word
  file, r,g,b in the PDF — so the change was the tables the reports read
  (`SM`, `PST_RGB`, `PST_HEX`), the places decided one by one (titles, rules,
  the type badge), and then a map of the old greys/blue/green/red to the
  design's over the whole script (252 replacements; it reaches the timesheet
  and the printed history too). **`SM` is also what the app's own pills
  read**, so their colours moved with it.
- **The old amber is gone as the brand colour.** It only survives where it
  warns: the notice of a partial (filtered) report.
- **HTML report:** navy title, a blue square tag for the kind of visit, table
  heads in page grey, no zebra, a line under each row of the log instead of a
  grid, the day bar in blue-grey with the day in navy.
- **PDF** (`buildPdfBlob`): the same, plus — the kind of visit as a small
  blue tag over the title (not on the internal report); the three groups of
  details inside a pale box (`pdfMetaGroups` lays them out twice: once to
  learn the box's height, once to write over it); the counts as five tiles
  (four when nothing was resolved) instead of a line of text.
- **Word** (`buildDocxDocument`): colours only. No tiles and no tag.
- The validation report and the internal report are the same builder, so
  they came along. The internal one keeps its red "internal use" band.

**Where it departs from the boards, on purpose:**

- **The font stays Arial / Helvetica.** The boards are drawn in Inter; putting
  it in a PDF means embedding the font file, and the Word file would ask the
  reader's computer for it. A report must look the same wherever it is opened.
- **No company logo** in the header: the app has no logo to put there.
- Times keep their seconds, the footer keeps its format ("The footer says
  which document"), and B36's variant of page 2 was not built.
- B39 (internal) and B40 (validation) were not read board by board: they got
  the palette through the shared builder.

**Verified in the preview, generating each document from a made-up visit and
reading the file itself** (the download is caught in the page, nothing lands
on the disk): the service PDF (4 pages: tag, box, tiles, day bars, parts,
tests, signatures, photo annex — nothing overlaps), the internal PDF, the
validation PDF (3 pages), the HTML report, and the Word file (opened as a
zip: every colour in `word/document.xml` is of the new palette). No console
errors. **NOT verified:** the Word file opened in Word; the timesheet PDF and
the printed machine history (the timesheet needs the calendar's days from
Drive); a report in Spanish, English or a right-to-left language; a signed
report; the Excel file (it has no colours of its own); printing on paper.

### The sign-in no longer gives up at 25 s (2026-11-15, versions `2026-11-15 · 1` and `nou · 2026-11-15 · 1`)

`googleLogin` raced Google's window against a blind 25 s timer, meant for a
blocked popup. It also fired with the window OPEN, while the account was
still being chosen: "L'inici de sessió no s'ha completat…" over a sign-in
that was going fine (seen by the user on the computer). Now Google's own
`error_callback` answers: `popup_failed_to_open` shows the message at once,
`popup_closed` returns quietly, and the timer is a last resort at 3 minutes.
**In both apps** — found in `nou/`, and carried to the root `index.html` the
same day at his word (the same lines; the root's version moved to
`2026-11-15 · 1`). Checked in the preview, in each app, with Google's client
stubbed (closed: no message; blocked: the message; 28 s without an answer: no
message, still "Connectant…"). NOT checked: a real sign-in — it is a line of
the device-test list now (section 1).

### The drawings say why they did not open (2026-11-15, version `nou · 2026-11-15 · 5`)

He opened "Pick from the drawings" on a visit whose manual is not at Drive and
got "The drawings could not be opened: the PDF could not be downloaded (404)"
over the viewer's empty black frame: "apareix el missatge d'error que vull
canviar". He did not say to what; I chose: what happened and what to do, in
words, with the Drive code only where nothing better can be said.

- `drawErr(code,msg,status)` makes an Error with a `code`; `getManualPdfBytes`
  throws `gone` (404), `http` (any other status), `offline` (the fetch itself
  failed, or no token and `navigator.onLine===false`), `nologin`; `loadPdfjs`
  throws `lib` — and no longer keeps its failed promise, so a second try loads
  again instead of failing until a reload.
- `openDrawings`' catch closes the viewer FIRST and then calls
  `drawFail(e,ref)`, which waits 60 ms so the alert comes over the visit, not
  over the empty viewer. The manual's name goes in the sentence (`{m}`, with
  its leading space, so a manual without a name leaves no gap).
- `gone` is the one he can fix on the spot: it is a `confirm` ending in "Vols
  triar el manual ara?" that opens the link window (`openLinkModal`). Only
  when no `.modal-back` is showing — `#linkBack` sits before `#editBack` in
  the DOM, so over an open editor it would come up underneath; there it is a
  plain alert.
- Why his visit gave 404 is NOT known: the manual's files deleted, another
  Google account, or a visit that came with a `manualRef` from somewhere else.
  If relinking does not fix it, look there.
- The old key "No s'han pogut obrir els dibuixos: " stays in the tables,
  unused. The line "No s'ha pogut carregar el catàleg — en tocar no es
  trobaran els recanvis" is unchanged (the viewer closes right after anyway).
- `nou/` only; the root app has the old message.

Checked in the preview in English with Google's client and Drive's answers
stubbed: 404 (confirm; yes opens the link window on top, no closes), 403,
fetch failing, and 404 with another window open (plain alert); from the
📐 chip and from "Add a part from the drawing". NOT checked: against the real
Drive, the `lib` and `nologin` branches, and the Catalan and Spanish wording on
screen (the keys are in both tables; `tools/i18n_check.py` finds nothing new).

### Google's selector can leave its folder (2026-11-15, version `nou · 2026-11-15 · 6`)

"Quan entro a Drive a través de l'aplicació, només tinc accés a la carpeta
actual i posteriors, però no puc navegar per Drive." I took this to be
Google's Picker, the only place where the app shows Drive inside itself (the
"↗ Obre-la a Drive" button opens Drive's own page, where he can go anywhere).
He did not say which of the three selectors; all three had the same cause: one
`DocsView` with `setParent(<folder>)`, which shows that folder and what hangs
from it and gives no way up.

- `pickerViews(P,viewId,folderId,label,tune)` returns the views for a
  selector: the folder it used to open on (first, so it still opens there) and
  a second one with `setParent("root")` — My Drive with its folders to walk
  through. `tune(view)` sets what both share.
- Used by the three: `folPickFromDrive` ("＋ Agafa'n de Drive", the visit's
  folder), `pickDriveZips` ("＋ Altres ZIP de Drive…", the archive folder) and
  `pickDriveArxFolder` (where the project ZIPs go; folders only, a folder can
  be chosen, in both tabs).
- The tabs are named with `setLabel` ("Carpeta de la visita" / "Carpeta de
  l'arxiu" / "Field Service Log", and "El meu Drive"). Google marks
  `setLabel` deprecated: inside a try, and if it stops working the tabs carry
  Google's names.
- The three titles go through `uiT` now (their keys were in the tables and
  never used).
- Not added: shared drives and "shared with me". `drive.file` is unchanged:
  what he picks is what the app gains access to, as before.
- `nou/` only.

Checked in the preview with the Picker stubbed: the visit's selector is built
with the two views (folder, then root), multi-select, and its title. NOT
checked: Google's real Picker — that the second tab shows, that it walks
through My Drive, and what the tabs are called — and the other two selectors,
which were not opened. A line of the device-test list.

### A manual taken from Drive, in the link window (2026-11-15, version `nou · 2026-11-15 · 7`)

What he had meant by "no puc navegar per Drive" was NOT the selectors above
(those stay as they are): he answered with three screenshots of "Add a part
from the drawing" → "no manual linked yet" → the window "Vincula un manual a
aquesta sessió" with one manual and a Close button. Asked, he chose: a button
there to look for the manual at Drive.

- `#linkPick` "🔍 Busca a Drive…" and a status line `#linkNote` in the link
  window. `linkPickFromDrive` opens Google's Picker (multi-select, a folder
  can be chosen) through `pickerViews`: first tab the Manuals folder
  (`linkStartFolder`), second My Drive.
- **While `SEPARAT`, the first tab is the Manuals folder of the app in use**
  ("Field Service Log" › "Manuals", looked up by name, never created or
  written): that is where his manuals are, and the two apps share the Google
  client, so `drive.file` lets `nou/` read them. After the switch it is the
  app's own Manuals folder.
- `linkAdopt(docs)`: a picked folder is listed (one level); from the files it
  takes the PDF and the JSON with the same name (else the first of each),
  reads the JSON, and refuses it unless `catalogCounts` finds conjunts or
  devices. Then an entry like `uploadManual`'s goes into `manuals` with
  **`fromDrive:true`** and the files' own ids — **nothing is copied or
  moved** — the index is saved and the visit linked (`setSessionManual`).
  `folderId` is the picked folder, else the PDF's parent, else `pick_<pdfId>`.
- What a folder gives is `drive.file`'s rule, and the message says so: inside
  a folder the app sees only what the app put there; a manual dropped into
  Drive by hand needs its two files picked themselves.
- `renderLinkList`'s "vinculat": also by `pdfId`, and by `folderId` only for
  manuals that are not `fromDrive` (several of those can share a folder).
- A manual without its JSON cannot be linked: the catalogue is what turns a
  tap into a part. Making the JSON is still the splitter's job.
- `nou/` only.

Checked in the preview in English, Google's client, Drive and the Picker
stubbed: the button and its title; the two tabs (old Manuals folder, root);
a folder with PDF+JSON → linked, window closed, chip with the manual's name;
only a PDF → "The JSON is missing"; an empty folder → the folder message; a
JSON that is no catalogue → refused. NOT checked: Google's real Picker, that a
folder of the app in use really lists its files to `nou/`, and opening the
drawings of a manual taken this way. A line of the device-test list.

### More than one manual on a visit (2026-11-15, version `nou · 2026-11-15 · 8`)

"I vull la possibilitat de vincular més d'un manual per si hi hagués annexos.
També s'ha de pensar com gestionarà l'aplicació això." What was decided, and
why — none of it asked back, so each is his to overturn:

- **Stored:** `session.manualRefs` = every linked manual, in the order linked.
  `session.manualRef` stays, always equal to the FIRST — the **main manual**.
  So a visit from before has one manual without being migrated, and what only
  asks "is there a manual" or wants the machine's serial (the history record,
  the buttons that show with a manual) is untouched. Read them with
  `sessManuals(s)`; never `manualRef` for anything that is per manual.
- **A part knows its manual:** `part.man` = the ref's `id`, set when it is
  picked off a drawing (`addResolvedPart`) or from the device search
  (`addDevicePart`). A part without `man` is the main manual's — every part
  from before, and parts typed by hand. `partManual(s,p)` gives the ref, or
  null if that manual has been unlinked since.
- **The viewer shows one manual at a time.** With several, the name in its
  title is a selector (`#drawManSel`, `switchViewerManual`); it opens on the
  manual this visit was last read in (`viewerManBy`), else the main one, and
  each manual comes back at the page it was left at (`viewerPageBy`).
  `viewerLoad(ref,page)` is the loading that `openDrawings` used to do inline;
  a switch that fails leaves the previous manual up. `openDrawings` takes a
  fourth argument, the manual's id (the device search uses it).
- **Marks and filed sheets carry the manual** — page 12 of the annex is not
  page 12 of the manual: `mark.m`, `image.drawMan` beside `drawPage`
  (`shotOfCurMan`; a sheet filed before this names none and is the main
  manual's).
- **Device search and the Tag field's conjunts read every manual**
  (`getDeviceIndex(refs)`, `populateTagOptions`); a device says which manual
  it is from when there are several, and its 📐 opens that manual.
- **The link window** ("Manuals d'aquesta visita") lists the linked ones first
  — "· principal" on the first, ★ Principal on the others, ✕ to unlink — then
  the rest with "＋ Vincula". Linking the FIRST manual closes the window, as it
  always did; from the second on it stays open. Unlinking a manual that parts
  were read in asks first. Making another one the main manual first writes
  `man` (and `drawMan`) on everything that named none, so those parts stay
  with the manual they were read in.
- **Reports:** `manualNoteOf` names the manuals the parts came from, joined
  with " + " inside the one `{m}` (no new label, so no translated table is
  refetched); `devNoteOf` the same with their schematics. The Excel's page
  column reads "<manual> · <page>" when the visit has several. The archive
  ZIP carries them all (`manual/`, a numbered subfolder only if two share a
  file name).
- Also here: a cancelled page render no longer logs an unhandled rejection.
- `nou/` only. The app in use reads `manualRef` and would see only the main
  manual of such a visit — which does not happen while the data is apart.

Checked in the preview, two manuals stubbed (PDFs of 2 and 3 pages, each with
its catalogue and one device): link both, the chip "+1"; the selector, the page
remembered per manual, reopening on the last one; a part picked from each with
its own mark and its own filed sheet, saved with `man` / `drawMan`; the device
list with both and each 📐 opening its manual; the Excel's page column and the
note with both names; the unlink question; changing the main manual and back.
NOT checked: real Drive and real manuals, the ZIP with two manuals, the
schematic note with devices from two manuals, the Tag field's conjunts, the
PDF/Word/HTML notes (same function as the Excel's), es/en on screen.

### The manuals in folders: client, then machine number (2026-11-15, version `nou · 2026-11-15 · 9`)

"Manuals en carpetes filtrats per client i després per número de màquina."
Asked where, he chose: in the app, and at Drive for what is uploaded from now
on — what is already at Drive stays where it is.

- **In the app.** Both lists — "Manuals de recanvis" and the unlinked part of
  the link window — are drawn by `renderManualFolders(box,list,rowOf,again,
  hint)` from the index entry's `client` and `serial`: a folder per client,
  one inside per machine number, the manuals in it (`manualTree`; "Sense
  client" / "Sense número de màquina" last). Open folders are remembered while
  the app is open (`mfOpen`, shared by the two windows). A folder nobody has
  touched starts open if it is the only one at its level, or — `manualHint` —
  if it is the client or the machine number of the visit on screen, or holds
  the manual the link window suggests or the visit's main manual's machine.
- **✎ on a row of "Manuals de recanvis"** (`editManualFiling`) asks for the
  client and the machine number and files the manual there, in the app only:
  that is how the manuals from before, whose catalogue names no client, get a
  folder. A visit already linked keeps the serial it was linked with.
- **At Drive, new uploads** go to Manuals › <client> › <machine number>
  (`uploadManual`; "Sense client" and the PDF's name stand in for an empty
  field). The upload form has the two fields (`#mfClient`, `#mfSerial`),
  filled on picking the JSON: what the list already says for a manual of that
  name, else the catalogue's `machine.client` / `.serial`, else the open
  visit's client and machine number; both can be typed over. The index
  entry's `client` and `serial` are what the form says.
- **A manual already in the list is uploaded again into its own folder**
  (`prev.folderId`, if it is still there), wherever that is.
- **Two bugs this uncovered, both fixed:** `uploadManual` replaced the index
  entry that had the same FOLDER, so the annex of a machine took its manual's
  place in the list (the folder was the serial); it goes by name or PDF now.
  And `sameManual` took two manuals in one folder for the same manual, so
  linking the annex would have replaced the manual on the visit; by folder
  only together with the name now.
- `nou/` only. Not done: moving what is already at Drive (he was offered it
  and did not take it).

Checked in the preview, Drive stubbed, five manuals of two clients and one
with no data: the folders in both windows, opening and closing, the visit's
client open and the suggested manual's machine open; linking a manual and its
annex from the same Drive folder (both stay linked); ✎; uploading a new manual
and its annex (the folders created at Drive, both entries kept) and an
existing one again (into its own folder). NOT checked: real Drive, the form's
values for a manual that was filed by hand and is uploaded again (changed
after the test), es/en on screen.

### The composer's icons are centred (2026-11-15, version `nou · 2026-11-15 · 10`)

"Els dibuixos dels botons de baix no estan centrats": in the new-entry
composer the line icons (photo, voice, drawing, device, internal) sat against
the left edge of their 48 px buttons while the ✓ was centred. `.nv-ico` is
`display:block`, and a block ignores the button's `text-align`; the ✓ is text.
Fixed with auto side margins on the icon inside those buttons
(`body.m2 .sv .input-row>.input-ctrl:last-child>button>.nv-ico`) — not by
making the buttons flex, because the drawing and device buttons are shown and
hidden from the script with an inline `display`, which would win. Measured in
the preview at 1024 and 375 px: the icon's centre on the button's centre in
every icon-only button of the visit screen and the composer (0 px off).

### The machine history on screen follows the app's language (2026-11-15, version `nou · 2026-11-15 · 11`)

"Aplicació en anglès i els textos de history encara en català. És intern però
pot llegir-se en català o en castellà, o amb companys de l'estranger en
anglès." The dialog was drawn with `RPT.ca` whatever the app's language (and
`#mhBody` is `data-noui`, so the DOM pass left it alone — which the second
sweep had written down as "on purpose"; it was not what he wanted).

- `openMachineHistory` draws it with `RPT[internLang()]`: the report tables'
  own labels in ca / es / en, numbers and "fa 1 dia" included. The one literal
  in `mhRender`, "aquesta", goes through `uiT`. `#mhBody` stays `data-noui`:
  what is in it now is either a label already in the right language or text
  the technician typed, and typed text must not be matched against the tables.
- What the technician typed stays as typed, on screen. Only the PRINT
  translates it, and the print (and the history file of the project ZIP) is
  still in the visit's REPORT language. Asked whether the print should follow
  the app's language too, now that he calls the history internal: "No, el de
  l'informe". So: the screen in the app's language, the paper in the report's.
- Found on the way: the visit's Details card said "Home: 12/11/2026" in
  English. "Inici" is the menu's Home in `NV_T` and the start of the visit in
  `UI`, and `row()` asks `NV_T` first; the label is handed to it already
  translated (`row(uiT("Inici"),…)`).
- `nou/` only.

Checked in the preview in en, es and ca: the history dialog's labels and the
Details card. NOT checked: a language of the app other than those three (the
app has no other), the print.

### The Details card shows a photo, not a drawing sheet (2026-11-15, version `nou · 2026-11-15 · 12`)

"La foto de Details s'ha actualitzat després d'haver afegit un recanvi, però
la mida no és la correcta… Quina és la lògica?" `nvLastPhoto` took the last
image of the last entry, and the sheet filed with a picked part is an image
(`drawPage`): a plan, cropped by `object-fit:cover` to the card's 150 px.
Offered "photos only" or "let me choose a cover photo", he took the first.
`nvLastPhoto` now skips `drawPage` images and walks `sortEntries(a.entries)`,
so it is the newest entry by its time whatever order the array is in (the app
already keeps it sorted; I had told him it went by the order of adding, which
was wrong). Not done: a cover photo he picks. Checked in the preview: with a
later entry that holds only a drawing sheet, the card keeps the last real
photo.

### The visit's own photo, picked from the device's files (2026-11-15, version `nou · 2026-11-15 · 13`)

The next message changed his mind: "Millor vull escollir la foto que surt a la
capçalera. Al mateix espai on és la foto, vull una mena d'accés als arxius de
l'ordinador o el mòbil per poder afegir-la."

- **`session.cover` = `{data,name,at}`.** `nvCoverPick` opens the browser's
  own file dialog (a hidden `<input type=file accept="image/*">`, `#nvCoverIn`,
  made on first use — on a phone that is gallery, camera or files);
  `nvCoverData` draws the picture at 1200 px at most onto white and keeps it
  as a JPEG data URL (a dozen to a couple of hundred KB) inside the visit, the
  way every thumbnail is kept, so it reaches the other devices with the
  visit's data. A file that is no image says so and changes nothing.
- **It is not an attachment:** nothing is uploaded to the visit's Drive
  folder, and no report, media ZIP or history shows it (`session.json` in the
  project ZIP carries it, being the visit).
- **In the card:** the photo's place always has the way in. With a picture —
  the chosen one, or failing that the last photo of the visit (`nvLastPhoto`,
  kept as the fallback; he did not ask for it to go) — two round buttons sit
  on its corner: the image icon picks, ✕ removes the chosen one (only shown
  for a chosen one, asks first). With no picture at all, a dashed box "Tria la
  foto de la visita". Tapping the photo still opens it large; the buttons stop
  the tap from doing both. Works on a closed visit too.
- `nou/` only.

Checked in the preview at 1024 and 375 px: the button on the last photo, a
2400×1200 PNG picked (stored 1200×600 JPEG, shown, ✕ appears, saved in
IndexedDB), a text file refused, removing it (back to the last photo), the
dashed box on a visit with no photo. NOT checked: the file dialog itself (the
test hands the input a file), a phone's camera/gallery, HEIC photos, that the
cover arrives on a second device through Drive.

### Manuals and Arxiu are pages, not pop-ups (2026-11-15, version `nou · 2026-11-15 · 14`)

"Pantalla Manuals i Archive surt el pop-up però no es selecciona de la llista,
i segueix la pantalla anterior al darrera. Haurien de ser iguals que la resta
i ser tota la pantalla." From 701 px the navigation has Manuals and Arxiu
beside Inici, Visites and Màquines, and those two raised a window over
whatever page was up, with nothing marked in the navigation.

- `nvView` has two more values, `"manuals"` and `"arx"`: marked in the
  navigation, `body.nv-v-manuals` / `nv-v-arx`, a page with its `.nv-h1`.
- **The content is not written twice.** `nvModalPage(mc,backId,title)` moves
  the window's own box (`#manualsBack .modal`, `#bulkBack .modal`, with every
  id and listener) into the page; `nvReturnModal()` — first thing in
  `renderContent` — puts it back in its `.modal-back` before the page is
  wiped, so the next render moves it in again. `.modal.nv-inpage` takes the
  pop-up's looks off (no box, no title, no Tanca / Cancel·la, no inner
  scroll). The page's scroll survives a redraw (`nvPageTop`).
- `nvGo("manuals"|"arx")` calls the window's own opening with `asPage`
  (`openManuals(true)`, `openBulkArchive(true)`): the same getting ready, no
  pop-up raised, and `false` when it may not be shown (no Google session; no
  visit to archive) — it has said why with its alert, and the page does not
  change. `nvGo` returns that; `nvBackStep` falls back to Inici.
- `openBulkArchive`'s list is `bulkFill()` now, called on every redraw of the
  Arxiu page and keeping what was ticked (a sync redraws the page).
- The buttons that used to open the windows (`#btnManuals`, `#btnBulkArx`, on
  the Configuració page) go to the page from 701 px. **Under 701 px nothing
  changes:** the windows open from the Menu and already fill the screen.
- The Arxiu page is what the Arxiu button showed: archiving visits. Loading
  from the archive (`#arxBack`) is still the window it was.
- `nou/` only.

Checked in the preview, Google and Drive stubbed, at 1024 px: without a
session the alert and no page; Manuals and Arxiu as pages with their item
marked and no pop-up; a folder toggled, a tick kept through a sync; from the
Configuració page's button; back to Inici and into a visit and back, both
boxes home. At 375 px: both still open as full-screen windows from the Menu.
NOT checked: real Drive, archiving from the page to the end (it runs the same
`archiveSessions`), uploading a manual from the page.

### The report on a phone, in Revisa i signa; and the history window (2026-11-15, version `nou · 2026-11-15 · 15`)

"A la versió Android, a Revisa i signa el format d'informe no és el
correcte", followed by a screenshot of the **machine history** window on the
phone. Read as two things, both reproduced at 375 px; he was told so, in case
the screenshot meant something else.

**Revisa i signa (the report, `openReview("rep")`).** The frame is ~340 px and
the report needs ~700 (its tables), so `fitWidth` zoomed the body to 49 % —
and at that frame width the report's own `@media(max-width:640px)` stacked the
details box (`.meta`) in one column. Half-size text in a phone layout.

- The style injected into the frame forces `.meta` to its three columns: the
  page is shown as the page at any width. (The rule stays in the report file
  itself, where it is read at full size on a phone.)
- **− NN% +** in the window's title (`#pvZoom`, only when the fit is under
  100 %): `pv.mult` multiplies the fitted zoom, from 1 to real size
  (`pvZoomBy`, steps of 1.3; the label goes back to fit). `fitWidth` sets
  body zoom `z*m` and the frame's width `cw*m`, so the layout never changes
  and `#pvScroll` pans. `#pvDoc` takes the frame's width and `.pv-sign` keeps
  the box's (sticky, left 0): the pads do not pan away.
- `fit(true)` for a change of size: the frame is let go to 1 px before its
  height is read (scrollHeight never shrinks otherwise), and the place being
  read is kept by its share of the page. Also run when the box's width
  changes (ResizeObserver + window resize) — not on height alone, which is
  the keyboard. `html{overflow:hidden}` in the frame, so no scroll bar of its
  own changes the width while measuring.
- A redraw after "Desa la signatura" keeps the zoom (`pv.anchor`); opening
  again starts fitted.
- The timesheet and the validation report (PDF pages on canvases) are as they
  were: a whole A4 page across the phone, no zoom. Not asked; offered.
- `maximum-scale=1` in the viewport means there is no pinch in the app; the
  buttons are the only zoom. A pinch inside the frame was not built: it
  cannot be tried here.

**The machine history (`#mhBack`) under 701 px.** The recommended-parts table
kept "recomanat el 14/11/2026" on one line and was 21 px wider than the
phone, so the whole window slid sideways (the bar at the foot of his
screenshot). Cells wrap now and the window does not pan. And in **every**
window on the phone the buttons' bar stopped 14 px short of each side, with
the page showing past it: `body.m2 .modal>.modal-actions` is edge to edge
(12 px for the Més sheet, whose box has 12).

Checked in the preview at 375 px: history with no sideways scroll, bar from
edge to edge; the report at 49 % with its three columns, + to 64, 83, 100 %,
− and the label back, the place kept, the pads staying put while panned;
signing and saving keeps the zoom and shows the signature; validation report
unchanged. At 1024 px: no zoom control, report and history as before. Turning
the phone could only be tried by sending the resize event by hand (the pane
is hidden and fires none): it refits. NOT checked: a real phone — touch
panning of the enlarged page inside the frame, the rotation, how 49 % reads.

**That was not what he meant** ("No, una altra cosa"); both fixes stayed, he
committed them. What he meant is the next section.

### The machine history is a report (2026-11-15, version `nou · 2026-11-15 · 16`)

Asked what was wrong in the screenshot of the history, he chose: "L'historial
hauria de ser un informe" — it was drawn as a screen of the app (tiles, white
cards on a grey page, a timeline with dots) and it should have the reports'
format: header, details box, tables.

- `mhRender(cur,all,L,forPrint,stampLbl)` gathers the same facts as before and
  writes ONE document, `<div class="mhr">`:
  - **header** as on the service report: the machine in the blue tag, "Historial
    de la màquina" as the title, a grey line (client · n visits · first → last
    date), the navy rule;
  - **details box** (`.meta`), the reports' three groups: Client (client,
    location), Equip (machine, number, year) and Visites (total, period, and
    the hours / units of the newest visit that read the counters);
  - **counts** as the reports' tiles (visits, open, resolved, urgent parts);
  - **"Què queda obert"** and **"Visites"** as tables with the grey heads
    (Gravetat · Quan · Incidència). In Visites each visit is a band (like the
    day band of the log: dates, kind, project, Rev., Tancada, the counts, the
    counters line) with its problems as rows under it; where each stands sits
    under its text, the way "Com ha quedat" does in the report. On screen a
    band still opens its visit (`data-sess`; not written when `forPrint`);
  - **parts** as the reports' parts tables (QT. · REF. · RECANVI · Quan; the
    recommended ones with PRIORITAT first);
  - **footer**: "Generat el" / "Imprès el" (`stampLbl`), date, technician, the
    licensee, Field Service Log.
- **No new labels:** every word comes from the tables the reports already
  read (`L.gClient`, `L.total`, `L.pt.period`, `L.ctr.hours`, `L.incWhen`,
  `L.qty`…), so every report language has them.
- **`MHR_CSS`**, one string in the script, scoped to `.mhr`, the palette as
  literals (no theme variables: the sheet is white in the dark theme too). It
  is put in the page once and written into the ZIP's file, so the window, the
  print (`#mhPrintBox` is now just `v.body`) and `buildHistoryHTML` show the
  same document. The `#mhBody .mh-*` rules of the card look are gone; the
  stylesheet only keeps the sheet (`#mhBody .mhr`: padding, border, shadow).
- **On a phone it is NOT made smaller to fit**, unlike the report in Revisa i
  signa: it is read in front of the machine. Under 640 px the box is two
  columns, the word beside the severity mark is dropped (`.sl`), cells
  tighten. The window's own title stays "machine · client"; its note is only
  the hint about how visits are grouped.
- `mhLine` (unused) removed; `mhCardIssues`, `mhClosedHere` return rows.
- `nou/` only: the app in use keeps the cards.

Checked in the preview: at 375 px no sideways scroll, the four tables inside
the sheet, two-column box; at 1024 px three columns, the sheet inside the
window; a band opens its visit; Imprimeix (window.print stubbed) fills the
print box with the document, "Imprès el", no bands to click; the document
alone in an empty frame with only `MHR_CSS` keeps its looks (so the ZIP's
file does); the app in English writes it in English; no console errors.
NOT checked: the ZIP itself (it wants a Google session), printing on paper
or to PDF, a history of many visits or with archived ones, a real phone.

**The printed history: A4, and one language (version `nou · 2026-11-15 · 17`).**
He saved it as PDF from the computer and sent the file: "El tamany no és el
correcte". Read from the file itself (it could not be drawn here, no
pdftoppm): three pages of **612 × 792 pt — Letter**, his Chrome's default
paper, where every report the app makes is A4.

- `@page{size:A4;margin:14mm}` in the stylesheet (the reports' own sheet and
  margin, `buildPdfBlob`'s `M=14`). The history is the only thing the app
  prints, so the rule is not fenced. The ZIP's history file has the same rule.
- The same file showed a second fault he did not mention: the labels **half
  in English, half in Catalan** ("Machine history", "CUSTOMER", then "Què
  queda obert", "PRIORITAT"). His app is in English and that visit's report in
  Catalan: `#mhPrintBox` was not fenced with `data-noui`, so the pass that
  translates the interface rewrote every label it knew. It is fenced now, as
  `#mhBody` always was. (This was already so before the history became a
  report, with fewer words to catch.)

Checked in the preview: the `@page` rule is in the page; with the app in
English and the report in Catalan the print box is whole in Catalan and stays
so. NOT checked: an actual PDF — whether his Chrome now offers A4 by itself
(it follows `@page size` for "Save as PDF"; a real printer keeps its own
paper), and how the three pages break.

**His second PDF (version `nou · 2026-11-15 · 18`).** "Surt així": A4
(595 × 842 pt), 14 mm of margin, every label in Catalan — both fixes worked.
This time the pages were drawn and looked at (PyMuPDF is on his machine:
`fitz`, page → PNG in the scratchpad, read as an image; that is the way to
SEE a PDF he sends). What was wrong: **a grey band down the right of every
page and under the footer** — the window's own `box-shadow`, which the print
rules never took off. `body.print-mh #mhBack .modal` has `box-shadow:none`
now. Also `.mhr .vb{break-after:avoid}` on paper, so a visit's band is not
left alone at the foot of a page. Seen and left as they are: the blank at
the foot of pages 1 and 2 (rows are never cut), and the footer naming the
technician and then the licensee, which for him are the same name.

Checked in the preview by copying every rule inside `@media print` out so it
applies on screen: the window's shadow is `none`, the sheet has no padding
or shadow, only the print box shows. NOT checked: a third PDF.

**The history on a phone (version `nou · 2026-11-15 · 19`).** "La versió al
mòbil no és gaire llegible", with a screenshot of the recommended-parts
table. Two things in it:

- **The phone was still on version 15** (the card look, no white sheet, no
  table heads): the app had not been reloaded since. The worker is network
  first with 3 s of patience and the page is 1.2 MB, so on a slow line the
  old copy opens and the new one is kept for the NEXT opening. He was told to
  look at the version in the Menu.
- **The report version was no better there:** with his real references
  (`02.18.37.06C01`, `CA-192-00-100`, which cannot be broken) the
  recommended-parts table measured 392 px in a 317 px sheet, and the type was
  a printed report's (11–12.5 px).

So, on a phone's **screen** only (`@media screen and (max-width:640px)`;
paper is never that narrow, so the print is untouched):

- the type goes up: text and parts 15 px, where-it-stands 14, bands 15/13,
  dates 12.5, the box's values 15;
- in both parts tables the REF. and QUAN columns (`.wx`) are hidden and a
  second line under the part's name (`.nx`, written by `nx(ref,when)` in
  `mhRender`) carries the reference and the date. Three columns at most.
- the severity and date cells take their size from classes (`.sv`, `.dt`,
  `.pj`) instead of inline styles, so the phone can change it.

Checked in the preview at 375 px, with rows carrying his references put into
the table by hand: every table is exactly the sheet's width, no sideways
scroll; at 1024 px and in the print box the five columns are there and the
second line is hidden, sizes as before. NOT checked: his phone.

**Version 19 broke the history on the computer; fixed in `nou · 2026-11-15 · 20`.**
"Ara no surt bé a l'ordinador", with a PDF of six pages: in the two tables of
problems the severity cell had taken almost the whole width and stood as a
column of its own with a grey box under it, the text squeezed into 110 px.
The class given to that cell in version 19 was **`sv` — the app's own class
for the visit screen** (`.sv{…}` and some eighty rules under it), so the
cell was laid out as a screen. It was missed because the check at 1024 px
only measured the two parts tables.

- **Every class inside the sheet now starts with `mhr-`** (`mhr-meta`,
  `mhr-stat`, `mhr-vb`, `mhr-st`, `mhr-sv`, `mhr-dt`, `mhr-wx`, `mhr-nx`…),
  in `MHR_CSS` and in what `mhRender` and its helpers write. The names in
  the sections above are the old ones without the prefix.
- **The rule for anything new in there:** a class in the sheet must not be
  one the app's stylesheet knows. The check that would have caught it, and
  was run this time: list every class used inside `.mhr` and look for it in
  every rule of every stylesheet except `MHR_CSS` — none found.

Checked in the preview: at 1024 px and with the print rules applied on a
688 px sheet (A4 less its margins) the severity column is 71–89 px and the
text has the rest, in all four tables; at 375 px as in version 19. NOT
checked: a PDF from his Chrome.

### The drawings viewer pages through one group, and has an index (2026-11-15, version `nou · 2026-11-15 · 21`)

"Insereix dibuix només ha de mostrar les pàgines on hi hagi dibuixos, no tot
el manual. Amb l'elèctric ho vull igual, només el manual elèctric." And, sent
again on its own: "ha de mostrar també una llista amb el nom dels conjunts /
grups elèctrics / demés llistes que hi hagi agrupades per poder anar sense
anar passant pàgines." (There is no button called "Insereix dibuix": it is
the viewer, `#drawBack`, however it is opened.)

The PDF is the whole manual and the arrows walked all of it. The catalogue
(the splitter's JSON) already says which pages are which, so:

- **`buildViewerNav(cat,numPages)`** makes the manual's groups:
  - `mec` **Dibuixos** — every page of the conjunts: each grup's `pages`, its
    subgrups' `pages` and the pages its rows are on, **and what lies between
    the first and the last** (a drawing sheet has no rows and is often in
    nobody's list); a grup known only by its lists also gets the sheet before
    them. Items: conjunt (heading) › grup › drawing, each drawing at the sheet
    before its first list page when that sheet is in the section and is no
    one's list.
  - `elec` **Esquema elèctric** (+ the schematic's name and revision) — the
    pages of `sheets` and of the electrical tables. Items: each electrical
    list, each "Full N" with the tags of the devices drawn on it (from the
    electrical rows' `full`), and the manual's own headings (`sections`) that
    fall inside the schematic, as headings. **The sheets have no names in the
    catalogue**, only numbers: that is why a sheet is named by its devices.
  - `tab` **Llistes del manual** — the other `tables` (recommended spares,
    maintenance, format parts, specifications, signals, LOTO, parts lists,
    free tables), each by its name or its kind.
  - `ref` **Pàgines marcades** and `sec` **Índex del manual** — names to jump
    to, with no pages of their own.
  - `all` **Tot el manual** — always there.
  A group with no pages in this catalogue is not offered; a catalogue that
  says nothing, or would not load, leaves only `all` — the viewer as it was,
  with no selector and no index button.
- **The arrows, the keys and the swipe go through the group's pages**
  (`viewerStep`); the label reads "Pàg. 14 · 3 / 57" (the page's number in
  the manual, then which of the group's it is). A page typed by number
  (`viewerGoto`) can be any page: if the group does not have it, the viewer
  moves to the group that does (`viewerScopeOf`: schematic, drawings, lists,
  else the whole manual).
- **Which group it opens on** (`viewerStartScope`): a page that was asked for
  brings its own — a device's "Full" opens the schematic, a part's page the
  drawings; **picking a part always opens on the drawings**; otherwise the
  group this manual was last read in (`viewerScopeBy`), else the drawings.
- **`#drawScope`**, a selector in the toolbar, changes group; **`☰ Índex`**
  shows the index (`#drawIdx`): groups that fold, the one in use open, the
  name the page on screen falls under marked. Tapping a name goes to its page
  in its group. From 900 px the index is a column beside the sheet, open by
  default; under that it covers the sheet, opens shut every time and shuts
  itself once a name is tapped.
- `viewerLoad` reads the catalogue every time now: from Drive to pick (as
  before), from the copy on the device just to read.
- Words through `nvT` (added to `NV_T`), the index itself `data-noui`.
- `nou/` only.

Checked in the preview with a made-up 30-page manual and catalogue put in
IndexedDB (Drive stubbed): at 1024 px it opens on Dibuixos, 9 pages
(4-7, 9-10, 12-14 — 9 is the sheet before a list-only grup), the arrows stop
at both ends, typing 22 moves to the schematic and 17 to the whole manual,
the selector, the index (a drawing, a sheet, a marked page), the index shut
and open with the sheet redrawn to fit; picking a part opens on Dibuixos
after the schematic was the last one read; a device's "Full 520" opens the
schematic at its page; at 375 px the index opens shut and covers the sheet;
an empty catalogue gives the whole manual and no controls. NOT checked: his
real manuals — whether the conjunts' pages in them really cover every
drawing sheet (if one is missing it is still under "Tot el manual" and by
its page number), and how the real sheets and lists read in the index.

**The index said every drawing three times (version `nou · 2026-11-15 · 22`).**
"L'índex no és correcte", with a screenshot of a real manual
(`MANUAL_1527_10-2930_…`, 37 pages of drawings): "GRUPO GUIAS LATERALES"
as a heading, then again under it with the same number and page; "CONJUNTO
ASCENSOR (H=140mm) DCHA" three times. **In his manuals a conjunt is often a
single drawing**, and the splitter stores it three deep under one name —
conjunt, grup, subgrup — sometimes with a full stop of difference. The index
had been tried only on a made-up catalogue with a real hierarchy.

- A grup whose name is its conjunt's is not a line; a drawing that is the
  only one under a name it merely repeats is not a line either, and its
  number goes up to the line that stays. Names are compared through `nk()`:
  no capitals, accents or punctuation.
- When no conjunt has anything under it, the list is flat (no headings).
- A conjunt with real grups and drawings under it reads as before.

Checked in the preview with a catalogue shaped like his (five conjunts of
one drawing each, in the variants seen in the screenshot, and one with a real
hierarchy): one line for each of the five, with its number and page; the
hierarchy kept for the sixth; tapping a line goes to its page and "Conjunt
sencer" still offers it. NOT checked: his manual itself. He was asked whether
the repetition was what he meant ("Sí, era això").

### The photo of the machine's screen: camera or gallery, on the counters too (2026-11-15, version `nou · 2026-11-15 · 23`)

"Poder pujar directament foto de pantalla amb les hores de màquina pujada
des de la càmera del telèfon, no només des de la galeria." The counters
window (hours and total product, on arrival and on leaving) had **no photo at
all**; the only "Foto de la pantalla" was on the production test, one button
with `capture`. Asked where he wanted it: **"A tots dos llocs"**.

- **Comptadors (`#ctrBack`):** each reading's card has "Foto de la pantalla"
  with two buttons — **📷 Foto** (`#ctrCamIn`, `capture="environment"`) and
  **🖼 De la galeria** (`#ctrGalIn`, no `capture`) — and the photo under them
  with its ✕. One per reading: `counters.arr.shot`, `counters.dep.shot`, an
  image like an entry's (`{id,type,name,data,driveId,uploadStatus}`).
  `ctrShotTake` keeps a downscaled copy in the visit and uploads the file to
  the visit's photos on Drive under "<project> comptadors arribada|sortida.jpg";
  a second photo for the same reading sends the first to Drive's bin.
- **Saved as it is taken, not with Desa** (`ctrSetShot`): the file is already
  going to Drive, and a Cancel·la that left it there with nothing pointing at
  it would be a stray. `ctrCollect` reads the photo back from the visit, so
  saving the numbers never drops it; a reading may be a photo with no numbers
  yet (`ctrRead` gives null for it, so the sums ignore it).
- **Prova de producció (`#ptBack`):** the one button is now two per counter —
  **📷 Foto** (the input with `capture`, as before) and **🖼 De la galeria**
  (`#ptShotSGalIn`, `#ptShotEGalIn`) — both ending in `ptShotTake`. Buttons
  40 px tall (they were 22).
- **Why two buttons and not one:** with `capture` a phone goes straight to
  its camera and a photo already taken cannot be given; without it some
  phones only offer the gallery. Naming each leaves nothing to the browser.
- **The counters' photos are NOT in any report** (the production test's are
  in the validation report). Offered, not asked.
- `nou/` only.

Checked in the preview at 375 px, with no Google session: each button opens
its own input (camera with `capture`, gallery without); a picture given to
each reading shows under it with its name; Cancel·la keeps them; changing a
number and Desa keeps them; ✕ takes one off; on the production test the four
buttons open the four inputs and both ways store the photo. NOT checked: a
real phone (that 📷 opens the camera and 🖼 the gallery), the upload to Drive
and the rename there, a photo replaced while the first is still uploading.

**The photo's name turned into digits once uploaded (version `nou · 2026-11-15 · 24`).**
"Es canvia el nom en català, però després apareix un altre nom, però de
números i prou." `mediaUploaded(im,r)` takes the name the file WENT UP WITH
as the photo's own unless the photo is flagged `autoName` / `userNamed` —
flags that belong to an entry's photos — and the camera's name is a row of
digits. So the photo read "P-2026-061 comptadors arribada.jpg" while it
uploaded and "1000123456.jpg" once it had, and the line that then renamed
the Drive copy "to ours" renamed it to those digits. **The production test's
photos had done the same since 2026-11-08**; nobody had looked at the name.

- `shotUploaded(im,r)`: calls `mediaUploaded`, puts the name back and renames
  the Drive copy to it. Used by `ctrShotTake` and `ptShotTake`.
- `shotHealName(im,want)`: a photo kept under a camera's name (`camName`) by
  the versions before takes its own the next time it is shown
  (`ctrRenderShots`, `ptRenderShots`), on Drive too. Only camera-like names
  are touched.

Checked in the preview with Drive stubbed: the file goes up under the
camera's name, then Drive gets a PATCH with "P-2026-141 comptadors
arribada.jpg", and the photo keeps that name on screen and in the visit; a
counters photo and a test photo seeded under camera names take their own on
being shown, and it is saved. NOT checked: real Drive.

### The drawings viewer on a phone: room for the part's sheet (2026-11-15, version `nou · 2026-11-15 · 25`)

"Versió mòbil d'afegir recanvi no entra en vertical degut al banner
superior", with a screenshot: the navy title on three lines (the word, the
manual's long name wrapped, the ✕ alone), the toolbar on three, the hint on
three, and the part's sheet running off the bottom with "Cancel·la" and
"Només informatiu" cut. Under 701 px only:

- **The title is one line**: the manual's name is cut with an ellipsis, the ✕
  stays on it. 50 px instead of ~125.
- **The 14 px of white above the title are gone.** They were the window's own
  inline `padding:14px`, which the phone layout's `body.m2 .modal{padding}`
  could not override; `#drawBack .modal` now has it with `!important`.
- **The toolbar (`#drawBar`) is two rows**: index, group, zoom (− +, the
  percentage is hidden; pinching zooms anyway); then ◀ page ▶ and the page
  number. A zero-height `::after` ends the first row so the two arrows stay
  with the page between them.
- **While a part's sheet is up** the toolbar, the hint and the "conjunt
  sencer" buttons are hidden: `.picking` on the window, set by a
  MutationObserver on `#drawChoices` (the sheet is shown and hidden from a
  dozen places; it is watched rather than told). They come back when the
  sheet goes.
- On the computer the group's selector is capped at 280 px: at 46vw it had
  pushed the zoom onto a second row.

Checked in the preview at 375×745 (his phone's visible area, from the
screenshot) with a made-up manual of long name: title 50 px at the top edge;
before a part is picked the drawing's box is 435 px tall (it was ~170 in his
screenshot); with the sheet up the drawing is right under the title and the
sheet's last row ends at 729 of 745, whole; Cancel·la brings the rows back.
At 1024 px: the toolbar on one row, nothing hidden while the sheet is up.
NOT checked: his phone, a part with a longer name than the one tried (the
sheet grows upward over the drawing, which scrolls).

### A tapped number is coloured at once (2026-11-15, version `nou · 2026-11-15 · 26`)

"Quan marco un número al dibuix, vull que canviï de color al moment, no
esperar quan li hagi atribuït un estat. Si cancel·lo o no atribueixo estat no
s'ha de quedar marcat." The number took its green only in `addResolvedPart`,
when a state was chosen; between the tap and the choice nothing on the sheet
said which number the part's sheet was about.

- **`pendMark`**: the number just tapped, while its sheet (or the list of
  candidates) is up. `attemptPick` sets it and repaints before resolving;
  `paintPartMarks` paints it with `viewerMarks`, the same green (once only,
  if that number was already taken).
- **Never kept.** Choosing a state adds the mark to `viewerMarks` as before;
  the sheet going away any other way — Cancel·la, another page, another
  manual, closing the viewer, tapping another number — drops it. That is the
  observer on `#drawChoices` (the one that sets `.picking`): display none →
  `pendMark=null` and a repaint. A tap that brings nothing up (not in this
  drawing's list, no catalogue) clears it on the spot.
- "Conjunt sencer" asked for after a tap drops the pending number: the whole
  drawing was asked for, not that number.
- The picture of the sheet filed with the entry (`captureDrawingShot`) draws
  `viewerMarks` only: a pending number is never in it.

Checked in the preview with a made-up drawing carrying the numbers 1, 2, 3
and a catalogue listing 1 and 2: tap 1 → one mark and the sheet; Cancel·la →
none; tap 1 and "Urgent" → the mark stays; tap 2 → two marks; tapping 1
again with the sheet up → 2 is dropped; next page and back → only the kept
one; tap 3 (not in the list) → nothing pending; closing with a number
pending and opening again → only the kept one. NOT checked: his phone, a
real manual.

### The filter's days reach the production tests (2026-11-15, version `nou · 2026-11-15 · 27`)

"Al filtrar l'informe per dia de la setmana, només filtra les entrades, no
informe de validació." The filtered report (the log's filter, ticked in the
Informe menu) fed the builders the entries the filter left and **every**
production test: a report of Friday carried Friday's entries and the four
tests of the week, and the validation report — which is made of tests alone —
took no notice of the filter.

- **`testPasses(t)`**: a test is on the day it started (`t.start`, else
  `t.end`). The **when** of the filter applies to it — the range of dates and
  the days of the week (`logFilterTimed()`). The text and the severities do
  NOT: they are said of entries, and a test has neither. A test with no start
  is on no day, so a filter with dates leaves it out.
- `exportRep`: with the filter on, `prodTests` is narrowed beside `entries`
  (and again by id after the translation step, like the entries). So the
  service report's own table of tests follows, in every format.
- **The validation report** under a filter needs tests, not entries: it no
  longer stops at "Cap entrada coincideix amb el filtre" and has its own "Cap
  prova de producció coincideix amb el filtre." It carries the partial band
  too, counting what it is made of: "Informe parcial — filtre dv: 1 / 4 ·
  Proves de producció" (`PF.line`, read by `partialLine`), and FILTRAT in the
  file's name as before.
- The Informe menu's row says it: "…: dv (3/8) · proves 1/4".
- `nou/` only.

Checked in the preview, reading the PDFs' text in the page (nothing
downloaded): Friday → the validation report has Prova 1 only, with its band,
and the service report's table of tests has Prova 1 only; Thursday (no
tests) → the message, no file; Saturday → Prova 2 and Prova 3 (one started
at 23:51 local); no filter → the four, no band. NOT checked: a filter by
range of dates (the same test function), Word and HTML with the tests
narrowed (they read the same `prodTests`), a report in another language.

**"Al generar els reports, no respecta el filtre" (version `nou · 2026-11-15 · 28`).**
With version 27 on his device the reports still came out whole. The filter
only ever narrowed a report once **"Només les entrades del filtre" had been
ticked** in the Informe menu — a box that started unticked every time — and
the buttons that make a document from anywhere else had no box at all. He
filtered and generated; nothing told him there was a box.

- **Setting or changing the filter ticks the box** (`expFilterOn =
  logFilterActive()` in the text box's and the panel's handlers). It can be
  unticked in the menu for a whole report with the filter left on screen.
- **`exportRep(s,fmt,how)`** — where the document was asked for:
  - `"menu"` (the Informe menu): the box is in front of whoever taps; it
    decides, in silence.
  - `"whole"` (Revisa i signa → "Desa i genera el PDF"): that screen has just
    shown and signed the whole report; it is never a part of it.
  - anything else (the summary's documents, the tests' "Informe de
    validació", the visit's page): the filter is not in view there, so with
    one active the app **asks once** — Accept: only what the filter leaves,
    marked as partial; Cancel: whole.
- **A filter is a visit's.** `nvFilterReset()` clears dates, days, severities
  and the tick on leaving the visit (`nvGo`) and on opening another
  (`nvOpen`): now that a filter narrows reports by itself, one left from the
  last visit would make the next one's report partial without being seen.
  (The text was already cleared there.)

Checked in the preview at 375 px, reading the PDFs' text: filter Friday →
the menu's row is ticked by itself and its PDF is the partial one (3 of 8
entries, Prova 1), no question asked; the tests' own button asks — Accept
gives the partial validation report, Cancel the whole one; Revisa i signa →
"Desa i genera" gives the whole report with no question; to Inici and back
into the visit → no filter row, whole report. NOT checked: his device; the
summary's documents and the desktop page's button (same code path as the
tests' button); a text filter.

### The resolution has its own time; a new kind of visit, FAT (2026-11-16, version `nou · 2026-11-16 · 1`)

Two things in one message.

**1. "Poder afegir hores a la resolució d'incidències. Si hi ha media, la de
media. Si no, suggereix en el moment de generar la nota de resolució i que es
pugui canviar."** `fix.ts` was the moment the resolution was first SAVED and
could neither be seen nor changed while writing it: a problem fixed at 10:40
and written up at 17:00 read "resolt 17:00", and "resolt en …" was wrong.

- "Com ha quedat" in the edit window has **"Data i hora de la resolució"**
  (`#fTs`, with "Ara" beside it) and a line under it that says where the
  time comes from (`fixTsShow`).
- The rule is the entry's own (see ENTRY ORDER):
  - a time typed by hand wins for good — `fix.tsManual`;
  - else the earliest time of the resolution's own photos or videos —
    `fix.tsFromPhoto` (the field follows as each photo's time is read:
    `renderThumbs("fix")` calls `fixTsShow`);
  - else the time it already had; on a new one, the moment "Afegeix com ha
    quedat" was tapped (`fTsSug`), shown in the field to be changed.
- `saveEdit` settles it after the photos' times are in (the same wait the
  entry's own time has). A field left at the minute it already showed keeps
  the stored seconds.
- Everything that reads `fix.ts` follows by itself: the log, "resolt en", the
  incidents table, the reports.

**2. "A la fulla Edit the service visit, al globus TYPE, hi hagi també un que
sigui proves a l'empresa amb un vocabulari més tècnic."** Read as: one more
kind of visit, for the machine tested at the builder's before it ships, named
by its technical term — **FAT, factory acceptance test**. He was told that
reading.

- `type:"fat"`: the Tipus selector has "Acceptació en fàbrica (FAT)"; `TM.fat`
  (label "Acceptació en fàbrica", abbr FAT, teal); in the reports
  `types.fat` = "Prova d'acceptació en fàbrica (FAT)" / "Prueba de aceptación
  en fábrica (FAT)" / "Factory acceptance test (FAT)".
- **`typeLabel(R,type)`** replaces `R.types[x]||R.types.commissioning` in the
  five builders: a label table translated before a kind existed (the
  languages beyond ca/es/en are translated once and kept) does not have it —
  it gets the English name, never "Commissioning".
- A FAT visit's chip for the production tests reads as available, like a
  production-test visit's. It does not open the tests' list by itself on
  being created (that stays the production test's).
- `nou/` only: **a visit of kind `fat` opened in the app in use shows as
  "Posada en marxa"** there (its fallback) until the day of the switch.

Checked in the preview at 375 px: a new resolution proposes now, says so, and
keeps it on saving; opened again it shows its own time; a photo taken at
10:40 moves the field to 10:40 with the camera note and is saved as the
photo's; a time typed (11:05) is saved as hand-set and stays on reopening;
"Ara" after a photo wins over the photo; the HTML report reads "COM HA
QUEDAT · OK · 11:05:00 · resolt en 50 min". The selector has the fifth
kind; saved, the visit's card says "Acceptació en fàbrica" and the report's
tag "PROVA D'ACCEPTACIÓ EN FÀBRICA (FAT)". NOT checked: a real photo's EXIF
time (the test file's own date was used), a video, the PDF and Word with the
new kind, a report in a language beyond ca/es/en.

**Two more kinds: assembly, and set-up with format trials (version `nou · 2026-11-16 · 2`).**
He kept FAT ("Sí, FAT") and then said what he is actually doing now: "Més
aviat estic fent els ajustos i provant els diferents formats. El FAT vindrà
més tard, així que necessito un altre que reflecteixi el que estic fent.
També ha d'haver-hi un altre de muntatge." The work at the builder's has
three stages and each is a kind of visit:

| key | selector | reports ca / es / en |
|---|---|---|
| `assembly` | Muntatge (MUN) | Muntatge / Montaje / Assembly |
| `setup` | Posada a punt i proves de format (PAP) | Posada a punt i proves de format / Puesta a punto y pruebas de formato / Set-up and format trials |
| `fat` | Acceptació en fàbrica (FAT) | Prova d'acceptació en fàbrica (FAT) / … |

The names for `setup` are mine (he gave the description, not the name); he
was asked. A `setup` visit's chip for the production tests reads as
available, like FAT's: trying a format is a production test. Checked in the
preview: the seven kinds in the selector; saved as each of the two, the
visit's page and the HTML report's tag and line carry the name.

**The delete window's three buttons fit (version `nou · 2026-11-17 · 1`).**
On the desktop, "Elimina la visita de servei" with no current ZIP has three
buttons (Cancel·la · Primer exporta el ZIP · Elimina igualment). The
redesign's wider buttons (`padding:8px 18px`) add up to about 480 px and a
window has 420 inside; the row is `justify-content:flex-end` and did not
wrap, so it ran out past the LEFT edge, where a box cannot be scrolled, and
"Cancel·la" was cut. Two things: `#delBack .modal{max-width:580px}` from
701 px up, so the three sit in one row in ca/es/en; and the base
`.modal-actions` now has `flex-wrap:wrap`, so no row of buttons in any window
can be cut again — at worst it takes a second line. Checked in the preview at
1024 px with the three labels in the three languages (one row, all inside),
and a sweep of the 27 windows with their default buttons (none wraps, none
overflows). NOT checked: the windows whose extra buttons only appear in some
state, nor a real desktop window narrower than 1024 px.

**The Menú page: what is done most goes first (version `nou · 2026-11-17 · 2`).**
"La veig molt diferent de la resta." It was the old drawer's `#sideTools`
shown as a page: one card, an emoji in front of every line, and the drawer's
order (Compte · Aquest aparell · Dades · Ajuda), which left the manuals, the
archive and the import under the Gemini key and the licence. Three orders
were drawn on a Design canvas beside the page as it was; he chose **B**.

- **Order now:** the account in one strip (the sync chip every page has,
  `#driveInfo` under it, and "Entra amb Google" or "Sincronitza" at its
  side — on a phone, under it) · **Feina**: Manuals de recanvis, Arxiva
  visites…, Importa JSON o ZIP, Carpetes · **Preferències**: Idioma de l'app,
  Tema, Despeses, Còpia de les fotos al telèfon (handhelds only) ·
  **Aplicació**: Llicència, Clau de Gemini, Manual d'ús · at the foot the
  version and "Surt de Google".
- **Dress:** a card per group (`.nm-card`), each row `.nm-row` = a line icon
  in a tile (`.nm-ic`), the name and one line on what it does (`.nm-tx`),
  and at the right a chevron, the value, or a switch (`.nm-tog`).
- **Every button kept its id** and its listener; only the markup around them
  and the `#sideTools` rules changed. Three do something different to draw
  themselves: `exLabel()` and `camCopyLabel()` no longer rewrite the label
  ("Despeses: no") — they set the class `on` and `aria-pressed`, and the
  switch follows; `applyTheme()` writes "Clar" / "Fosc" into `#nmThemeVal`.
- **Words:** "Arxiva sessions…" is "Arxiva visites…" (the rest of the app
  says visites); "Canvia el tema" is the row "Tema"; "Sincronitza-ho tot" is
  "Sincronitza" with the old words as its tooltip. The headings are typed in
  lower case and capitalised by the stylesheet, so they translate as words.
  The labels that lost their emoji keep their translation through the core
  lookup; the new ones are in an NV_T block of their own.
- The chip in the strip is one more `.nv-chip`: `nvChipPaint()` fills every
  one on the page and the delegated click syncs, so it needed no code. It
  rewrites the element's whole class, which is why the strip styles it by
  place (`#sideTools .nv-chip`) and not with a class of its own.

Checked in the preview, signed out: desktop (1024) and phone (375) — the
order, no row out of the page, the switch (class, `aria-pressed`, colour and
knob with the transition off: a hidden pane does not advance one), the theme
row both ways, the three languages (every label, line and tooltip), no
console error, and the checker's count unchanged (33). With the sign-in
buttons forced as if signed in: "Sincronitza" in the strip and "Surt de
Google" in red at the foot. NOT checked: a real sign-in (the chip and
`#driveInfo` with an account, the queue lines), the dark theme by eye, and a
real phone.

**One way into Menú (version `nou · 2026-11-17 · 3`).** "Vull eliminar
l'opció de menú a la part superior, només a la cinta inferior." The top bar
had a ☰ (`#btnSide`) that opened the same Menú page as the fourth button of
the bar at the bottom — two buttons a thumb apart for one page. The button,
its listener and its mention in the stylesheet are gone; the top bar outside
a visit is the logo and the sync chip. Menú is reached from `#nvNav`: the
bar at the bottom on a phone, the side bar ("Configuració") from 701 px.
Inside a visit nothing changes: the ☰ was already hidden there. Checked in
the preview at 375, 760 and 1024 px: no `#btnSide`, the entry in `#nvNav`
visible at the three widths and it opens the page, no console error.

**A photo being added opens too (version `nou · 2026-11-17 · 4`).** "Quan
tinc una foto inclosa en una entrada, vull poder clicar-la i que s'obri a la
pantalla." The log's thumbnails already opened the viewer (`#mediaModal`);
the ones drawn by `renderThumbs` — the composer (`#pThumbs`), the edit window
(`#eThumbs`) and the resolution (`#fThumbs`) — only had the ✕ that takes
them out, so a photo just taken could not be looked at before saving. What
the log did on a tap is now `openAttachment(img)` (photo: the viewer; video:
from memory, from the queue, or from Drive, with the same messages), and both
places call it. In `renderThumbs` the ✕ stops the tap from reaching the
thumbnail, and the thumbnail takes the focus and opens with Enter. The
viewer sits over the edit window (z-index 200 over 100) and closing it leaves
the window as it was. Checked in the preview at 1024 px with a generated
JPEG: composer, log and edit window open it; closing returns to the edit
window; the ✕ takes it out without opening it; no console error. NOT
checked: a video in any of the three, the resolution's strip (same code,
not exercised), and a phone.

**The visit's menu, by the moment of the visit (version `nou · 2026-11-17 ·
5`).** After the Menú page he asked for the same on the window the ⋮ of a
visit opens (`openM2More`, `#m2MoreList`). It had two groups, INFORME with
four rows and VISITA with up to fourteen unrelated ones, emoji for icons, and
"Elimina la visita" right under "Tanca la visita". Three orders went on a
canvas (his, private) and he chose B. Now: **Durant la visita** (Comptadors,
Proves de producció, Despeses, Notes generals, Cerca al registre),
**Consulta** (Manual de recanvis, Dibuixos, Historial de la màquina, Carpeta
de Drive), **Informe** (Resum, Revisa i signa, Informe i exportació, Full
d'hores), **Visita** (Dades de la visita, Desa a Drive, Sincronitza ara,
Tanca / Reobre la visita), and "Elimina la visita" alone at the bottom, in
red. Every row does what it did and appears under the same conditions; a
group left with no rows is not drawn. A card per group (`.nm-card`, the
Menú page's), headings `.nv-msec`, rows `.m2-more-it` as a grid — icon tile
(`.nm-ic`, line icons from `NV_IC`; twelve were added: right, clip, dl,
receipt, note, ruler, folder, cloudup, sync, check, undo, trash), label, and
the state plus a chevron at the right (`.nm-go`, at most 46 % of the row; a
long label wraps to two lines on a phone). The headings are new strings only
for "Durant la visita" and "Consulta" (es/en added); "Informe" and "Visita"
already had theirs. "Resum de la visita" and "Tanca la visita" still open the
same window: I pointed it out, he has not said to merge them. Checked in the
preview, signed out, on the demo visit: at 1280 px and at 375 px the order,
the icons and the red row; Comptadors, Proves, Resum, Dades and Elimina each
close the menu and open their window; Despeses appears with the module on;
dark theme; Spanish and English; no console error; the translation checker
still at 33. NOT checked: a signed-in visit (Desa a Drive, Sincronitza ara,
a linked manual, Dibuixos), a closed visit ("Reobre la visita"), a real
phone.

**The app's own camera, for a Windows tablet (version `nou · 2026-11-17 ·
6`).** He installed `nou/` on a Surface Go and could not take photos or
videos: "com és un ordinador em porta a la galeria directament". Two causes.
`capture` on a file input opens the camera on Android and iOS only — Windows
ignores it and opens the file picker; and with the keyboard on, `handheld()`
is false (fine pointer), so the camera buttons were not even drawn. Now
`ownCam()` is true on a touch screen that is not Android/iOS and has
`getUserMedia`; `camHere()` (= `handheld()||ownCam()`) replaces `handheld()`
wherever a camera button is decided (composer, `showCaptureButtons`, the
quick 📷 `m2Foto`, expenses). One capturing `click` listener on the document
catches the click on ANY `<input type=file capture>` when `ownCam()`, stops
the picker and opens `#camWin` (z-index 300, over everything): live picture,
shutter, ✕, the other camera (`#camFlip`, when there are two; the choice is
kept in `fsln_v6_camdev`), and Foto / Vídeo where the input's handler takes
videos (`camIn`, `eCamIn`, `fCamIn`). The first time, the camera whose label
says rear/back is taken, because Windows rarely answers `facingMode`. A photo
is the video frame on a canvas → JPEG 0.92 (`foto_YYYYMMDD_HHMMSS.jpg`); a
video is `MediaRecorder`, MP4 if the browser can, WebM if not, with the
microphone asked for only then (refused: a silent video). What is shot goes
INTO that same input (`DataTransfer`) and its `change` fires, so every caller
goes on untouched — entry, edit window, resolution, counters, production
tests, expenses, and the quick 📷 still makes the entry by itself. One shot
and the window closes, like the phone's camera. ✕ or Esc closes and adds
nothing; closing while recording throws the recording away. On `ownCam()`
the composer shows 📷 and the gallery button only (the "pick a video" button
has nothing to add), and `eVid`/`fVid` stay hidden. A desktop with no touch
screen is as before: the picker. Checked in the preview with a simulated
touch screen and two fake cameras (a canvas stream): no camera button without
touch; with it, the rear one is chosen, flip switches and is remembered, a
photo and a 2.6 s MP4 land in the composer and the video plays in the viewer,
✕ / Esc / ✕-while-recording add nothing, a refused permission says so, the
quick 📷 makes an entry, the counters' 📷 opens it with no Vídeo; no console
error. The translation checker's count goes from 33 to 37: the four new ones
are not text (`SecurityError` and three MIME types in `camRecStart`), so 37
is the new baseline. NOT checked: a real Surface (the real cameras, which
one opens first, the permission prompt, the sound of a video, the picture
size, an installed app), Edge, and Spanish/English on screen.

**Modules granted by the licence, and the visit's own hours (version `nou ·
2026-11-18 · 1`).** Two things the user decided the same day, in `nou/` only
(the app in use is untouched and still shows both to everybody).

*Modules.* The licence payload's `f` — the issuing tool's "extres", which the
app had never read — is now the list of modules: `exp` Despeses, `ts` Full
d'hores, `cal` the bridge to the Calendari laboral app (the author's own tool:
it computes his payroll and travel allowances, it is **not** part of the
product and is not gated itself), `*` all of them and whatever comes later.
`licMods()` / `modOn(k)` / `licModWords()` / `licApply()` sit next to
`licState`. No licence, the 30-day trial, or a licence past its grace = the
base app. A module that is off only **hides its way in**; what a visit already
holds (expenses, hours, a saved or signed sheet) is never dropped and still
goes out in the ZIP, in "Revisa i signa" and in a closed visit's documents.
- Despeses: `exOn()` is now licence **and** the per-device switch; the switch
  row in Menú (`#btnExOn`) is hidden without the module.
- Full d'hores: its chip, the visit menu's row, the side-nav item, the row in
  the summary, the entry in the export menu, and `openTimesheet()` itself.
- `licApply()` runs after the licence is read at boot, pasted or removed, so
  the modules show or go at once with no reload. The licence window and the
  "saved" message name the modules.
- `tools/llicencies.html`: four ticks (Despeses, Full d'hores, Calendari
  laboral, Tots) that fill `f`, the free "altres extres" field kept beside
  them; modules shown when a licence is checked, in the register, the CSV and
  the mail text. **A licence issued before this has no `f`: it opens the base
  app only.** The user's own must be re-issued with "Tots" and pasted again on
  every device that runs `nou/`.
- Same honesty as the licence: the check is in the page of a public repo. It
  hides the feature from the honest case. The half that cannot be edited is
  the Worker: without `exp` it forwards no picture and no PDF to the model
  (see "The Worker" → "Modules"). The timesheet has no such half — it needs
  no server — so for `ts` the page's check is all there is.
- (`nou · 2026-11-18 · 2`) `exReadPending()` (tickets read by themselves) now needs the module, and
  runs with the Worker as well as with the user's own key: it used to wait
  for a key of its own, so a licensed device with none never read a ticket
  unless asked.

*The timesheet inside FSL.* It used to read the hours **only** from the
Calendari laboral Drive file, so for anyone but the author the window held an
error. The hours now live on the visit: `session.hours`, one record per day in
the calendar's own shape (`{vi,i,f,vf,p,d}`, and `h`,`v` for a day brought over
with no clock times), so `tsDayRow` reads both and the sheet, its PDF and the
frozen `session.timesheet` did not change.
- `tsHoursOf(s)`: `s.hours`, or — for a sheet saved before this — the rows of
  that sheet turned back into hours, so old visits open as they were.
- `tsSuggest(s)`: a day with entries and no hours is **proposed**, on site from
  its first entry to its last (local time). Marked `≈`, italic, unticked when
  it adds up to nothing; it becomes the visit's own when edited or when it
  goes onto a saved sheet.
- `tsBuild` / `tsRefresh` replace `tsLoad`. The window opens wide enough for
  every day with hours or entries.
- A row opens "Hores del dia" (`#tsDayBack`: four times, break in minutes,
  destination/note, live totals, "Treu el dia"); "+ Afegeix un dia" adds one
  that is not listed (a travel day) and widens the dates to hold it. A day is
  saved to the visit at once (`tsHoursSave`), whatever happens to the sheet.
- Only with `cal`: "↻ Omple des del Calendari laboral" and "↑ Importa JSON"
  (`tsCalFill`) **copy** the calendar's days of the range into the visit,
  asking first if that would overwrite hours typed here. Nothing is read from
  the calendar on its own any more.

The translation checker's baseline is **36** (was 37: "Total" got a
translation). Checked in the preview with a made-up licence and the signature
check stubbed in that tab: no licence → neither module anywhere; `ts` alone →
the timesheet appears with no reload, Despeses stays hidden; `*` → both, and
the calendar buttons; a proposed day, editing it, adding and removing a day,
the validation message, closing without saving the sheet (hours stay), saving
it, a reload (data intact, modules gone with the invalid licence), a made-up
calendar copied in (holiday skipped, totals-only day kept), Spanish, the day
window at 375 px, and the issuing tool with a throw-away key pair. **Not
checked:** a real licence signed with the real key, the PDF of a sheet made
from typed hours (its code did not change), the calendar read from Drive
signed in, a phone or the Surface.

**The company's own expense sheet, filled from the tickets (version `nou ·
2026-11-19 · 1`).** The template the expenses module had been waiting for
since October. `nou/` only. It helps fill the paperwork and never stands in
for the papers: every amount still needs its ticket.

- **The empty sheet is the company's document and is not in this repository.**
  The user picks it once in the Despeses window ("📄 Full de l'empresa") and it
  stays on that device — IndexedDB key `extpl` (`{name, at, buf}`), with
  "Canvia'l" / "Treu-lo" under the list. Each device needs it picked once.
  What the code holds is only where things go: `EX_TPL` (first and last row,
  the date column, one column per kind of expense, the cells for the sheet's
  date, the currency, the name and the reason, the formula cells that all come
  to the total, and two formula texts by which the sheet is recognised). A
  file that does not match is refused and not kept. Another company's sheet
  is another `EX_TPL`.
- **Filled by editing the .xlsx itself**, not by rebuilding it: JSZip opens it,
  `xlSet()` sets cell values inside the sheet's XML (style and formula left
  as they are; numbers as numbers, dates as day numbers, text as inline
  strings), `fullCalcOnLoad` is set in the workbook so Excel recalculates, and
  the totals are also written as the formulas' cached values for viewers that
  do not calculate. Only two parts of the package change (the sheet and
  `workbook.xml`); the logo, borders, print set-up, comment and notes are
  byte-identical. SheetJS or ExcelJS would have lost most of that.
- **The user's rules (2026-11-19):** every expense of the visit goes on it,
  whoever paid (what the company card already paid is his to put under the
  advance, by hand); "cargo imputable a" is left blank; a meal goes to
  breakfast, lunch or dinner by its time — before 11, 11 to 17, later; no
  time, lunch — and the expense form has "Àpat" (`x.meal`: `b`/`l`/`d`, empty
  = by the time) to say otherwise, shown only for a meal.
- One row per day (same day and column add up), fuel / taxi / parking in
  their columns, everything else under "otros". **One file per currency** (the
  sheet asks for that) and a second file past its twenty rows. An expense
  with no amount or no date is left out and the user is told how many.
- `exBuildTpl(s)` → `{files:[{name,blob}], n, noAmt, noDate}`; saved like every
  report (`saveReport`: the visit's Drive folder, or waiting on the device)
  and added to the project ZIP when the empty sheet is on the device. The
  earlier "📊 Excel" (one row per ticket + summary) stays: it is the numbered
  index to the papers.

The translation checker's baseline is **40** (four more non-text strings: two
formula texts, a path inside the .xlsx, the file name). Checked in the preview
with the real empty sheet (a temporary copy in the git-ignored `_visites/`,
removed afterwards) and twelve made-up expenses: a wrong file is refused; the
sheet is kept across a reload; the columns, the day sums, the meal by time and
by hand, the second file for a second currency and the "left out" message are
right; only the two parts change; and the EUR file, rebuilt on disk, **opens in
Excel with no repair**, with the formulas giving the same totals and the logo
and the comment in place. **Not checked:** saving to Drive signed in, more
than twenty days, a phone, and how the company wants the card's expenses
shown — that is the user's to settle with them.

**The timesheet's window in the look of the rest (version `nou · 2026-11-20 ·
1`).** "Flux 4" (2026-11-14) had already redrawn the expenses; the timesheet
window (`#tsBack`) and the day window added on 2026-11-18 (`#tsDayBack`) were
the last two in the old arrangement — flat, small buttons, a monospace table.
The user asked for both modules to look like the rest, **with the timesheet
document itself staying formal: the PDF and its builder are not touched.**

- Grey page, white cards (`.nv-card.ts-blk`, the counters' block under its own
  name): *Període i idioma* (with the Calendari laboral buttons when the `cal`
  module is there), *Dies*, *Columnes del full*, *Observacions*, *Signatures*.
  Every id is the one it was, so nothing else in the code moved.
- **The days are rows of a card, not a table** (`.ts-day`, built by
  `tsRenderRows`): the tick, the weekday and date in the APP's language, the
  four times and the break in words, the destination, the day's total with
  travel/work under it (hidden under 420 px), a chevron. The whole row opens
  the day, the tick's own cell does not; Enter on a focused row opens it too.
  A proposed day carries a "Proposta" tag (the `≈` is gone, and the note above
  the cards says so in the new words).
- **The column chips no longer change what the window shows** — a row always
  says everything the visit knows about its day. They are what the PDF prints,
  and the card's heading says so. This is the one change of behaviour.
- Totals are four boxes (`.ts-stats`, `tsStat()`): days, travel, work, total,
  always all four whatever columns are ticked. The day window ends with the
  same boxes for that day.
- "Tots" now ticks the days that have hours; a proposal that adds up to
  nothing is ticked by hand.
- Expenses: the card's last four digits and the company sheet's line sit in a
  card of their own, "En aquest aparell", at the foot of the list.

Checked in the preview: 800 px and 375 px, light and dark, Spanish, ticking
and the totals, a day opened by tap and by Enter, a day removed coming back as
a proposal, saving the sheet, no console errors. The checker's baseline stays
at **40**. **Not checked:** the signature pads with a finger, a real phone or
the Surface.

**A timesheet holds a month; a longer visit starts a new sheet (version `nou ·
2026-11-20 · 2`).** The user asked to check that a whole month and the
signatures fit on one sheet, and that a visit longer than a month starts a
new sheet with the same signature on both. `buildTimesheetBlob` only. (Changed on 2026-12-15 · 2: the
remarks and the signatures are on the last sheet only.)

- **Checked first, as it was:** 31 days, two lines of remarks and both
  signatures were already one page (7.5 pt, the table ending at 206 mm of
  297). What did NOT fit: a month where some days carry a destination or note
  long enough to wrap — the fit counted rows, not lines, so the table ran to
  273 mm and the signatures went alone to a second page.
- **`TS_PER = 31`.** The rows are cut in sheets of 31; each sheet is a whole
  sheet in the same PDF — header with "1 / 2", its own period, its own totals,
  the remarks, and **the same two signatures** (the visit is signed once). The
  last of several also has one line with the total of them all. The window
  says so under the totals when more than 31 days are ticked.
- **`fit(rows, y, extra)`** replaces the inline sum: it counts the LINES each
  destination will take at each size (7.5 pt down to 6 in quarter points) and
  shares the room out; if no size fits with the signatures where they always
  sit, it tries again letting them slide down to the last place that clears
  the page number.
- **`sigNeed` is `boxH + 20.5`** (was `boxH + 16`): the gap above the block,
  the box and the three lines under it. With the old number a block pushed to
  the very bottom could print its date over the page number.

Checked in the preview by catching the jsPDF document as the app makes it
(downloads stubbed in that tab): 31 short days → 1 page; 31 days with 6 long
notes → 1 page (6.75 pt), 2 pages before; 32 days → 2 sheets (31 + 1), 63 →
3 sheets, each with header, totals, remarks and signatures, the last with the
overall total; looked at in "Revisa i signa". **Still two pages:** a month in
which about a third of the days have a three-line note — at 6 pt it does not
fit, and the signatures go to a page of their own. **Not checked:** a sheet
in a non-Latin language, the PDF opened in a viewer outside the app.

**The week on the timesheet (version `nou · 2026-11-20 · 3`).** The user asked
for something that marks one week from the next, and the week number. Three
proposals on a design canvas — a band before each week, a week column, a
subtotal after each week — and he picked **B, the column**: it costs no rows,
and a month (five or six weeks) has to stay on one page with its signatures.

- `TSCOLS` gains `wk` as its FIRST column (10 mm, centred). In the PDF it
  carries the ISO week number (`isoWeek`, as the report's week bands) on the
  first day of each week on that sheet, is tinted all the way down
  (`didParseCell`), and a 0.45 mm navy rule is drawn above each new week
  (`didDrawCell`, on the row's last cell so no fill lands on it). A sheet that
  continues a week from the previous sheet repeats the number at its top.
- It is a column like the others: its chip in "Columnes del full" turns the
  number **and** the rules off. Destination gets the 10 mm less.
- **Its heading is not in `TSL`, on purpose.** A new key would change the
  shape of `TSL.en`, and `sameShape` would throw away every language Gemini
  translated earlier — a sheet that cannot be made at a plant with no signal.
  `TS_WK` holds the abbreviations by hand (29 languages; a missing one prints
  "Wk"), read through `tsColLab(k, t, lang)`.
- **Columns chosen before this existed get it.** A saved sheet with no
  `colsV` (`tsColsOf(T)`; `tsCommit` now writes `colsV: 2`) and a default list
  in this browser with no `…tscolsv` = "2" marker both gain `wk`: it is the
  date's own week, nothing anybody typed or signed. After that the lists are
  taken as they are.

The checker's baseline is **59** (was 40: the abbreviations in `TS_WK` are
not interface text). Checked in the preview: 17 days over three weeks look
like the proposal; a whole month is still one page (7.5 pt); 36 days make two
sheets, the second opening with the week it continues; the chip off gives 11
columns and no rules; the chip reads "Sem." with the sheet in Spanish.
**Not checked:** a PDF in Spanish or another language (the preview has no
Gemini key and the remarks wanted translating), non-Latin headings, a sheet
saved before today reopened on a real device. The window's list of days does
not show the week; only the document does.

**Roles: administrator, technician, owner (version `nou · 2026-11-21 · 1`).**
The user: "I want an administrator licence and a technician one, besides
mine, which opens everything." Asked whether an administrator could have more
control if everybody worked from the same Drive, he was given two ways — one
Google account for the whole company, or a shared folder with an account each
— and chose **one account**. That is what the design rests on: the app
already carries every visit of an account to every device signed in to it, so
on one account everybody HAS everything, and the role decides what each
device shows and lets its holder do.

- **The role is `r` in the licence payload**, signed with the rest: `tec`,
  `adm`, `own`. No `r` (a licence from before, the trial, no licence) counts
  as `adm`, so nothing that was there goes missing. `licRoleReal()`,
  `licRole()` (the one in force), `isTec()`, `LIC_ROLES`. `own` also returns
  `["*"]` from `licMods()` whatever `f` says.
- **A company gets two licences with the same holder**: the administrator's,
  and the technician's, which all its technicians share (`s` = the seats
  paid). One person working alone gets `adm`. `tools/llicencies.html` has the
  role selector; the register, the CSV, the mail text and the check show it.
- **Whose device this is**: `meName()`, kept in `…me`, set from the Menú row
  "Tècnic d'aquest aparell", asked for when a technician licence is pasted on
  a device with no name, and otherwise taken from the first technician name
  written in a new visit. New visits start with it in the Tècnic field.
- **A technician sees their own visits** (`sessShown()`, `sessMine()`): the
  visits list, the home page (its four visits, its counters) and the name in
  the greeting. "Mine" is the visit's `tech` compared loosely through
  `keyNorm` — one name containing the other, so "Joan" matches "Joan Pérez"
  and a visit signed by two matches both — or a visit created on this very
  device (`…mine`, ids), so a visit never vanishes from under whoever just
  made it. A visit with no technician is everybody's. With no name on the
  device nothing can be told apart, and every visit shows; the Menú row says
  so. The visit that is open is always listed, whoever it belongs to.
- **Not filtered, on purpose:** the Màquines page and a machine's history —
  what a colleague left open on a machine is what the next one in front of it
  needs. On the home page, "Què queda obert" shows a technician their own
  visits' open problems plus those on machines they have a visit on.
- **What a technician cannot do:** archive (the Menú row, the Arxiu page of
  the navigation and the link on the home page are gone; `openBulkArchive`
  refuses) and delete somebody else's visit (`openDelModal` refuses). Their
  own they can delete. Opening and writing in a colleague's visit reached
  through the machine history is NOT blocked.
- **The administrator** sees every visit, and each row of the list carries
  the technician's name once more than one name exists (`techMany()`).
- **The owner** has the Menú row "Veure com a" (`…viewas`): owner →
  administrator → technician → owner, to see what a customer sees without
  issuing test licences. The modules stay all on while doing so. The version
  line and the licence window say the role, and "(vista de prova)" when it is
  a borrowed one.

**It is order, not a lock.** The check lives in the page, and the Drive
behind it is one account whose password every technician holds: any of them
can open Drive itself and see or delete everything. Said to the user in those
words.

**Not built, and said so:** (1) the company's settings kept on Drive and
handed to every device (the expense template, the timesheet's columns, the
Gemini key) — until then nothing in the Menú is hidden from a technician but
the archive, because each device still has to be set up by hand; (2) two
people writing in the SAME visit at once — the app was made for one person
on several devices and nothing stops one save from overwriting the other;
(3) every device still downloads every visit of the account, whoever it
belongs to; (4) storage: all technicians' photos and videos go to one
account's quota.

Checked in the preview with made-up licences (signature check stubbed) and
five demo visits by two made-up technicians: trial and a licence with no role
show all five with names; `tec` shows three (own, no technician, signed by
two), no Arxiu, the archive refused, a colleague's open visit listed but not
deletable, new visits pre-filled; the name prompt on a nameless device;
`own` with "Veure com a" round the three; the rows in Spanish; the issuing
tool signing and checking with a throwaway key. Checker baseline still 59.
**Not checked:** a licence signed with the real key, two devices on one real
Google account, a phone, the 26 interface languages that are not ca/es/en.

**The company's settings, on Drive (version `nou · 2026-11-21 · 2`).** The
first item of "not built" above, done when the user said to go on. What was
set up by hand on every device is set once by the administrator and handed
to all of them: **the Gemini key, the timesheet's default columns and the
company's empty expense sheet.**

- **One JSON file** in the app's root folder on Drive, beside the history
  file: `field_service_log_empresa.json` (`…_nou.json` while `nou/` keeps its
  data apart; `CFG_FILE`). `{v:1, at, by, gem, tsCols:[…], tpl:{name,b64}}`.
  One Google account per company is what lets every device see it
  (`drive.file`: the app made it, under that account).
- **The Menú row "Configuració de l'empresa"** (`#btnCfg`, card "Aplicació").
  For the administrator and the owner it **publishes what that device
  holds**, after a confirm that lists the three things (`cfgBuild`,
  `cfgList`, `cfgPush`); it reads the file first, so a second administrator
  device has the current one before it replaces it. For a technician it
  reads the file again and says what it holds. It needs the Google session.
- **Every device reads it with the history** (`cfgPull`, called at the end of
  `histSync`, at most every ten minutes) and applies it (`cfgApply`) when the
  file's `at` is not the one applied last (`…cfg` remembers `{at, by,
  gem:bool, tsCols, tpl:name}` — no secret). So a setting the administrator
  changes locally stays until the next publish, and a publish reaches the
  administrator's other devices like anybody's. Two administrators
  publishing: the last wins. A file with no key or no sheet does not remove
  the device's own.
- **On a technician's device what came from the company cannot be changed
  there:** the "Clau de Gemini" row goes (`roleApply`), the expense sheet's
  note loses "Canvia'l / Treu-lo" (`exTplLabel`), and the timesheet's default
  columns are no longer rewritten by the last sheet made (`tsColSaveDef`
  returns; `tsColWrite` is the write itself). The chips still change the
  sheet in hand. What the company did not set stays the device's own.
- The sheet is applied without being opened to check it (that would load
  JSZip on every device): the administrator's device checked it when it was
  picked.
- **The Gemini key is a secret written in a file.** The company's own key, in
  the company's own Drive, read by this app under their account — and every
  technician already holds that account's password. Said to the user. With
  the Worker (`WK_URL`) no key is needed and it should be left out.

Checked in the preview against a stand-in for Drive (a `fetch` stub answering
for the one file, in a temporary copy of the page that exposed the app's
scope — deleted afterwards): the first publish creates the file, the second
replaces it; a device with nothing set up and a technician licence receives
the key, the columns and the sheet byte for byte, loses the key row and the
sheet's buttons, and keeps the company's columns after `tsColSaveDef`; the
same file read again does not undo a local change; an unforced read inside
ten minutes makes no request; no file and no session each say so. The
checker's baseline is **60** (was 59: `modifiedTime desc` is a Drive
parameter, not interface text). **Not checked:** real Drive, two real devices, the real
expense sheet travelling through it, a phone.

Still not built: every device downloading every visit; one account's storage
for everybody's photos.

**The technicians' licence travels with the company's settings (version `nou
· 2026-11-21 · 6`).** The user: "with ten technicians, if the company buys a
module, do I have to change every licence? Can I modify them in the
generator?" A licence cannot be modified (it is signed): a new one is issued,
and the old one keeps working until it expires. A company has two — the
administrator's and the technicians' — so it is two to issue, not ten; what
cost was pasting the technicians' one on every device. Now:

- **The administrator pastes the technicians' licence in the same licence
  window.** A `tec` licence pasted on a device that holds an administrator's
  (or the owner's, or one from before roles) is not installed: after a
  confirm it is **kept aside** (`…lictec`, `licTecGet`) and the device keeps
  its own. The window's note says whether one is kept (`licTecNote`,
  `licPeek` reads a licence without checking it, for showing only). To turn
  such a device into a technician's, take its licence out first.
- **"Configuració de l'empresa" publishes it** as `licTec` in the same file,
  and the confirm lists it as a fourth line.
- **`cfgLic(tok)`** runs on every device when the file is applied — and at
  every read while the file is unchanged, in case the device's own licence
  had not been read yet. On a technician's device, or one with **no licence
  at all**, it is checked like any pasted licence (`licCheck`, role `tec`)
  and installed; `licApply` shows the new modules at once. On an
  administrator's device it is only kept aside, to be published again. It is
  NOT installed over a licence that expires later: that one was pasted by
  hand after the file was written.
- Not asked for on arrival: the technician's name. A device that gets its
  licence this way shows every visit until the name is set ("Tècnic d'aquest
  aparell") or the first visit is created there.
- **`tools/llicencies.html`: "Reemet" on each row of the register** fills
  step 3 with that licence's holder, expiry, seats, role, modules and extras,
  so adding a module is one tick and one button. The register keeps both.
- A licence already out cannot be withdrawn: a device that never syncs keeps
  the old one, with its old modules, until it expires. That matters when a
  module is taken AWAY, not when one is added.

Checked on a temporary copy with Drive stubbed (deleted): the administrator's
device keeps the pasted `tec` licence aside and stays `adm`; the publish
carries it; a technician's device with the older licence gets the new module
with no reload; a device with no licence becomes a technician's; a second
administrator device keeps it aside and keeps its own; a technician's licence
that runs longer is left alone. The tool's "Reemet" with a throwaway key.
**Not checked:** real licences, real Drive, real devices.

**A profile in the address (version `nou · 2026-11-21 · 7`).** The user: "I
would like to simulate an administrator and two technicians." Without any
code that takes three browsers (or browser profiles) on one Google account;
he asked for the three in tabs of one browser. `?perfil=t1` at the end of the
address (`PERFIL`, read once beside `SEPARAT`: letters and digits, twelve at
most, lower-cased; anything else is no profile) is added to the localStorage
prefix (`fsln_v6_p_t1_…`) and to the IndexedDB name (`fsl-nou-p-t1`) — which
is everything the page keeps in the browser. So `?perfil=adm`, `?perfil=t1`
and `?perfil=t2` are three devices that know nothing of each other: own
licence, own sign-in, own name, own copy of the visits.
- **Drive is not separated, on purpose**: three devices of one company share
  the account, and that is what is being tried. A profile signed in to a real
  account writes real data — he was told to use a test account.
- A profile starts empty: the one-time copy of licence/key/language from the
  root app's keys is skipped, and its trial starts the day it is first
  opened.
- The tab's title starts with `[t1]`, and the version line and the foot of
  the navigation say "perfil t1", so the tabs can be told apart.
- Without the parameter nothing changes. `sw.js` is untouched: a profile's
  address is cached as its own entry and falls back to the shell offline.
- No way to delete a profile from the app: clear the site's data, or leave it.
Checked in the preview: a visit created in `?perfil=t1` is not in
`?perfil=T2` (read as `t2`) nor in the plain address, and is still in `t1` on
coming back; `?perfil=a-b!` is the plain app; the plain app's keys and
database are the usual ones. **Not checked:** signing in to Google from a
profile, three tabs syncing against a real account, an installed app.

**The company moves to another Google account (version `nou · 2026-11-21 ·
8`).** The user: "as the administrator I want to change the Drive address,
and all the technicians' apps to go there." Asked which — the folder inside
the account (which already follows by id if it is moved in Drive) or the
account — he said **the account**. That cannot be done FOR a device: signing
in is somebody choosing the account in Google's own window. What was built
is everything around that one tap.

- **The administrator names the new account**: Menú → "Canvia el compte de
  Google" (`#btnCfgMove`, hidden from technicians). After a confirm that says
  what goes and what stays, it is written as **`moveTo`** in the company's
  settings **on the account being left** — the one place every device still
  looks — and that device moves at once. The settings also carry `acct`, the
  account they were published in. Opening the row again while a move is
  pending shows the address; **left blank, the move is called off** (the
  notice is taken out; a device that has already gone stays where it went).
- **Every other device** reads it at its next sync and shows a red bar that
  stays (`#moveBar`, `moveCheck`, `movePending`): "the company has moved to
  X — this device still saves to Y", with the button that does the move.
- **The move, `acctSwitch(to)`**: `googleLogin(hint)` (it now takes the
  account as `login_hint`); `acctEmail` asks Drive who answered, and if it is
  not the named account **nothing changes** (token and ids put back). A
  cancelled window: the same. Otherwise the device forgets the old Drive ids
  (`driveFileId`, `rootFolderId`, `LS_ROOT`, `dataFileChecked`,
  `outputsProbed`, `histFileId`), runs `finishLogin` — which reads the new
  Drive and sends this device's visits up — and then **`acctCarry`**: the old
  "Sincronitza" pass (`syncSessionToDrive`) over every visit, which makes its
  folder again there and re-uploads the photos and voice notes from the copy
  the device keeps. **Videos** — whose bytes are nowhere but on Drive — are
  read from the old account with the token the device still holds for it
  (`oldAcct`, in memory only, good for an hour at most) and written to the
  new one (`acctCopy`, the new branch in `syncSessionToDrive`; counted as
  `res.copied`). An administrator's device then publishes the settings in the
  new account, without `moveTo`.
- A device that arrives second finds its visits already there with the new
  ids (the first device's copies are newer and win the merge) and uploads
  nothing twice.
- **The old account is only ever read.** Nothing is deleted or moved out of
  it; the worst a failed move leaves is a new account with less in it and the
  old one whole. Pressing "Sincronitza" again — within the hour, for the
  videos — picks up what a first run did not finish.
- Reports already issued, project ZIPs, the spare-parts manuals and the
  expense tickets were NOT carried in · 8; they are since · 9 — next
  paragraph.
- During the move `isLoggedIn` is false, so no background sync runs with one
  account's token and the other's ids.

Checked on a temporary copy (deleted), in address profiles, against a small
Drive emulator with two accounts (`fetch` stub: listing by query, folders,
multipart and resumable uploads, metadata, per-account ownership) and
`googleLogin` replaced: the device signs in to the old account and the app
builds its own tree there; the move publishes the notice, and the new account
ends up with the visit's folder, the photo and the voice note re-uploaded,
the video copied byte for byte, the data file, the history and the settings
without `moveTo`, while the old account has the same files, none trashed; a
technician's device shows the bar, moves, takes the new ids and uploads
nothing; another account answering changes nothing; a cancelled window leaves
the bar up; a blank address calls the move off. **Not checked:** anything
against real Google — the sign-in window with a hint, a real video of real
size, a token running out half-way, two real devices.

**The rest of the old Drive follows too (version `nou · 2026-11-21 · 9`).**
Offered at the end of · 8 and accepted. `acctCarry` moves what a visit's
entries point at; everything else the app ever wrote is plain files in its
folder — every revision's reports, the company expense sheets and the
tickets' pictures in each visit's folder, the manuals (a PDF and a catalogue
each, listed in `manuals_index.json`), the archive's ZIPs.
- **`acctRest(token)`**, run by `acctSwitch` after `acctCarry` and by
  "Sincronitza" (`syncAllToDrive`) for as long as `oldAcct` lives: walks the
  app's root folder in the old account (`acctTree`, `acctKids`) and rebuilds
  it in the new one. A folder is matched by name under its parent and made
  if missing — except a visit's folder, matched to that visit's NEW folder
  whatever either is called (`oldAcct.folders`, taken before the move: the
  first sync in the new account forgets the old ids). A file whose name is
  already there counts as the same file — which makes a second run, or a
  second device, cheap and safe; otherwise it is read with the old token and
  written with the new (`acctCopy`, now for any file). The three files the
  app keeps itself (data, history, settings) are left to their own code;
  Google's own document types cannot be read as bytes and are skipped and
  counted.
- An **archive folder outside the app's folder** (pointed at by hand, per
  device: `oldAcct.arx`) is copied into "Arxiu" in the new root. ZIPs keep
  `appProperties.fslSession`.
- **One map old id → new id**, filled on the way, and at the end every Drive
  id in the visits, the history and the manuals' index is rewritten through
  it in one pass (`acctRemap`, `acctRe`: an id is a run of 20+ letters,
  digits, `-`, `_`; a run not in the map — a word, a slice of base64 — is
  left alone). So expense pictures, manual references and archived visits'
  ZIPs follow without this code knowing each field. A visit rewritten this
  way is a new object, so its entries and fields are stamped as changed now.
- The closing message counts what was copied, what Google would not let be
  copied, and what failed (`acctRestWords`); the old account is still only
  read, the old token still lasts an hour, "Sincronitza" still retries.
Checked against the emulator (ids lengthened to look like Drive's): a visit
whose old folder had drifted to another name, with a report, an expense
sheet, a tickets folder, a Google Docs copy; a manual and its index; a ZIP
in an archive folder outside the root — all arrive, in the visit's own new
folder, the ZIP with its property, the index and every reference pointing at
the copies, the Docs file counted as left behind, the old account with the
same files and none trashed; a second run adds nothing; with the old token
refused the message says not everything was copied and nothing breaks.
**Not checked:** real Google, real sizes (a ZIP of hundreds of MB is read
whole into memory), thousands of files against Drive's rate limits.

**The company's people, and a visit sent to one of them (version
`nou · 2026-11-21 · 10`).** The user: "I want the administrator to see the
users in a list, to create and assign reports (start one, fill in the contact
and the rest and send it with the information of the trip, as the start of
the project), and the technician to get it on the phone." There are no user
accounts — one Google account per company — so "users" are devices with a
name and a licence:
- **The list** is `field_service_log_usuaris_nou.json` in the app's Drive
  folder: `{v, dev:{<device id>:{name, role, at, ver, plat}}, man:{m_<name
  key>:{name, at}}, gone:{<key>:at}}`. Every device writes its own row
  (`usrSync`, from `histSync`'s `finally`; at most every 10 min, written only
  when name/role/version changed or half an hour went by). Merged row by row,
  the later `at` wins (`usrMerge`); a row taken out stays out unless written
  again later, so a live device comes back by itself. The device id is
  `LSP+"devid"`, so each `?perfil=` is its own device. Menú row "Usuaris"
  (`#btnUsers`, hidden for a technician) opens `#usrBack`: people grouped by
  name (`usrPeople`), each with its devices, last seen, version and its OPEN
  visits (matched as loosely as `sessMine`). The administrator can add a name
  by hand, take a row out, and start a visit for somebody. A name that is on
  open visits but on no device is listed with a warning: nobody will see
  those visits as theirs.
- **Assigning** uses the data file as it is: the visit is created with the
  technician's name (the Tècnic field offers the list's names, `usrNames`)
  and is on their device at its next sync. New is `session.order` = `{by,
  dev, at, from, to, note}` — who sent it, from which device, the planned
  days, the instructions of the trip — filled in the "Encàrrec" part of the
  new-visit window (`#nOrdBox`, not shown to a technician). It is in
  `FLD_QUIET` and no report prints it (the reports were not touched). A visit
  counts as somebody else's when its name is not this device's; on a device
  with no name yet only a name from the list does, otherwise the first name
  typed is still adopted as the device's own.
- **On the technician's device** `ordState(s)` is "new" until the visit's
  card has been opened there, "chg" when the order was rewritten since
  (`LSP+"ordseen"`, by the order's `at`). Such visits head the home page
  ("Tens una visita encarregada") and carry a pill in the lists; the card
  shows the order ("Encàrrec"). A visit with an order and no entries shows
  its planned days instead of "day 1", "Per començar" instead of "En curs",
  and no "Inici" on its card.
- **Nothing rings.** There is no server to push from: it appears when the app
  is opened or comes back to the front (it syncs then, and every 30 s).
Checked in the preview with three profiles (adm, t1, t2) against a Drive
stand-in shared by the three: the three rows appear; a visit sent to t1 is
"new" on t1 and not listed on t2; opening its card takes the mark off; a
changed note shows "changed"; reassigned to t2 it leaves t1's lists and is
new on t2; a name nobody carries gets the warning; a row added by hand and a
row taken out reach Drive, and the device taken out is back after its next
sync; signed out, the list says so and the visit says it will be sent later;
English texts. **Not checked:** real Google, two real devices, a phone.
The translation checker's baseline is 65 since this change (the platform
names and the profile tag are data, not text).

**The technician's name on every visit row (version `nou · 2026-11-21 ·
11`).** The user: "in the administrator's view the technicians' names must
show on the visits, on the home page and in Visites." They did, but only as
the tail of the row's last line and only when the visits carried more than
one name (`techMany`, now gone): cut off on a phone, and absent in a company
whose visits were all one person's. Now `buildSitem` — the one row both the
home page and Visites draw — gives the name a line of its own with a person
icon (`.sitem-tec`) whenever the visit has one and the device is not a
technician's. A technician's rows are unchanged: they are all their own.
Checked in the preview: two visits under one name and one with none, on the
home page and in Visites, wide and at phone width; none with a technician
licence.

**Prepared now, sent later (version `nou · 2026-11-23 · 1`).** The user: "I
want to load old visits, or at least the administrator to be able to have it
prepared and then send it to the technician when the time comes." Read as:
keep a visit ready without the technician seeing it, and be able to send a
visit that already exists. (Whether "load old visits" also meant copying an
old visit's data into a new one was asked back, not built.)
- `order.hold` — the tick "Guarda-la preparada" in the window's "Encàrrec"
  part (`#nOrdHold`). The visit is written and synced like any other, with or
  without a technician's name, but `sessShown` leaves it out of every
  technician's lists (`ordHeld`: held AND still without entries — work
  already written is never hidden) and `ordState` is "" for it.
- Sending: the card's "Envia al tècnic" (`ordSend`: asks for a technician if
  there is none, then rewrites the order without `hold`, `at` = now), or the
  tick taken off in the window. That moment is when it becomes "new" on the
  technician's device.
- The administrator's side: pill "Preparada" on the rows, a "Preparades, per
  enviar" card on the home page, and the visit's "Encàrrec" card with "Envia
  al tècnic" / "Edita l'encàrrec".
- A visit with no order at all — an old one, or one the administrator began —
  shows an "Encàrrec" card with "Envia-la a un tècnic" (`ordEdit`: the edit
  window, scrolled to its assignment part) once the people list holds
  somebody else (`usrOthers`). Open visits only.
- Order, not a lock: every device still downloads the whole data file, and a
  prepared visit can still be reached through its machine's history.
Checked in the preview (adm + t1 on the Drive stand-in): a prepared visit is
absent from t1 and listed on the administrator's home page; sent, it is "new"
on t1; prepared without a technician, "Envia" asks for one first and no
technician sees it; an old visit sent from its card arrives as new.
**Not checked:** real Google, two real devices.

**A new visit from an old one (version `nou · 2026-11-23 · 2`).** Asked what
"loading old visits" meant, the user said yes to: a new visit that copies an
old one's data. The new-visit window (not the edit) has "Parteix d'una visita
anterior" (`#nFromBox`, `nFromFill`): one line per client + machine + machine
number, the LATEST visit of each, live or only in the history file, in the
client's alphabetical order. Picking one fills client, contact (name, role,
phone, e-mail), location, machine, number and year; the project number, the
technician, the dates and the type are left alone. Nothing links the two
visits — the machine's history joins them by name as always. The box is
hidden while there is no visit to start from.
`histRecord` now also keeps the four contact fields, so that a visit that is
only a history record (archived) can be the start too. Records of visits
archived BEFORE this version have no contact; and since `histSig` looks at
`at` only, a live visit's record reaches the Drive file with its contact at
the next write of that file, not at once.
Checked in the preview: two visits of one machine (the later one's contact is
the one copied), another machine, and a history-only record with a contact;
the visit created carries the copied data and its own project; no box when
editing or when there is nothing to copy. **Not checked:** real Google, a
real archived visit.

**"Exportant…" for ever in the delete window (fixed in `nou · 2026-11-23 ·
3`).** The user, deleting a visit: the middle button stayed on "Exportant…";
on cancelling, "Aquesta sessió ha canviat" was underneath. `#delBack` is the
last `.modal-back` in the page and all share one layer, so anything opened
FROM it — "Primer exporta el ZIP" goes through `ensureRevision`, and can also
ask for the labels or the archive folder — came up below it, and the export
waited for an answer nobody could give. Not a matter of roles: any visit
changed since its last revision did it. `#delBack` now sits one layer down
(z-index 99); nothing opens the delete window over another one. And when the
delete window is cancelled while the export is still asking, the handler no
longer sets `pendingDel` again behind the closed window. Checked in the
preview with a signed Rev. 02 changed since: the question is on top; cancelled,
the button is back; cancelled together with the delete window, nothing is
left pending. The root `index.html` has the same structure and was NOT
touched.

**Two people, one visit (version `nou · 2026-11-21 · 3`).** A company on one
account puts two technicians in the same visit, and every merge kept "the
later copy of the WHOLE visit": what the other one wrote in between was
thrown away, first on Drive and then on their own device. Only the expenses
merged one by one (`exMergeVisit`). Now the rest does too.

- **A change is noted down piece by piece, in one place.** `stampChanged`
  already ran on every local save and compared each visit with the object it
  replaced (`seenObj`); `stampParts(x, prev, t)` now does three more things
  with that comparison, so none of the forty places that change a visit had
  to be touched:
  - an entry that is a new object (added or edited — entries are replaced,
    like visits) gets **`mAt`** (`seenEnt`, a WeakSet, says which were seen);
  - an entry the old object had and the new one lacks leaves a tombstone in
    **`session.entGone`** (`{id, at}`, last 500);
  - every other field whose value is not the one it was gets its time in
    **`session.fAt`** (`FLD_SKIP` lists what is not a field of this kind).
  `markSeen` marks the entries too, so what arrives from Drive is not taken
  for a change of ours.
- **`visitMerge(w, o)`** replaces `exMergeVisit` in `mergeSessionLists` and in
  `loadFromDrive`: expenses as before, then `entMergeVisit`, then
  `fldMergeVisit`. `w` is the copy with the later stamp and still decides
  whatever nobody noted a change to.
  - Entries: one only the other copy has is kept **if it carries `mAt`** and
    no tombstone names it; one both have, the later `mAt` (`entAt`); a
    deletion always wins.
  - Fields: where the other copy's `fAt[k]` is later, its value.
  - A merge that took something from the other copy sets `modAt` to now (and
    `updatedAt` to the later of the two), so the screen redraws and the other
    devices take it. Merging the result again with either copy finds nothing
    to take — it settles.
- **Why "only if it carries `mAt`".** An entry with no `mAt` missing from the
  later copy is one deleted before tombstones existed. Keeping it would let a
  phone opened after a week bring back what was deleted meanwhile.
- **The limits, said to the user.** Inside ONE entry or one field the later
  change wins whole: two people rewording the same entry, or both editing the
  general notes, the hours or the production tests, leaves the later one. A
  change made by a copy of the app from before this is not noted down. A
  change made by mutating in place (none known at the top level of a visit)
  would not be seen.

Checked in the preview, on a temporary copy that exposed the app's scope
(deleted afterwards): from one base, A adds an entry, deletes one and closes
the visit while B adds another, rewords a third and rewrites the notes — the
merge holds both new entries, B's wording and notes, A's deletion and the
closed status, the same in either order, and settles; a stale copy with an
unstamped entry does not bring it back; through `syncTick` with Drive
replaced by a `fetch` stub, the file written holds it all and the open visit
redraws with the other one's entry. **Not checked:** two real devices on a
real account, media attached to entries merged this way, a long real visit.

**The report's revision after a merge (version `nou · 2026-11-21 · 4`).** The
user: "but if the administrator changes or adds data to the report, does it
make a new revision?" The answer as the app stands: **an edit never makes a
revision.** The next export asks (`ensureRevision` → `askRevision`: "+ Rev.
02", with a note that is compulsory, or "↻ Reemet la Rev. 01") whenever
`updatedAt` is later than the current revision's `issuedAt`
(`changedSinceRev`). Whoever changed the visit, on whichever device: the
change travels with the sync, and the question is asked wherever the report
is exported next.

That made `updatedAt` after a merge the thing to get right, and · 3 had it
wrong in one case: it took the later of the two copies' `updatedAt`, so an
entry the other person wrote BEFORE this copy issued Rev. 01 — but which
only arrives now — came in with a date earlier than the revision's, and the
report would have been re-issued under the old number with content it never
had. `visitMerge` now:
- sets `updatedAt` to **now** when content was taken from the other copy (an
  entry, a deletion, any field not in `FLD_QUIET` — the two languages, the
  base name, the folder);
- does the same when the current **revision** was taken from the other copy
  while this one holds content that copy lacks (`visitAhead`): that revision
  was issued without it;
- otherwise keeps the later `updatedAt` of the two, as before.
It errs towards asking: an unneeded question costs one tap on "re-issue the
same"; a missed one sends out, under the old number and the client's
signature, a report that is not the one they signed.

Known and left as it is (said to the user): the question says "hi has tocat
alguna cosa" and not who or what; a revision does not record who issued it.

**A signed revision is not re-issued with other content (version `nou ·
2026-11-21 · 5`).** "↻ Reemet la Rev. 01" kept the number and, with it, the
signature: the client's name under text they never read — and on a shared
account the change may not be the signer's own. Offered to the user, who
said yes. In `askRevision`, when the current revision carries a signature
actually drawn (`revSigned(r)`: `sign.techSig` or `sign.cliSig`; names typed
alone do not count) the "Reemet" button is hidden and the note says why:
only "+ Rev. NN" is left, with its compulsory note, and the new revision
comes up unsigned. Every export goes through `ensureRevision`, so there is
no way round it. The way out for a signature made too soon is the old one:
clear it in "Revisa i signa" — and the report then goes out unsigned, which
is what it is. The window opened from the menu ("Revisions de l'informe") is
as it was. Checked on a temporary copy (deleted): signed by the client or by
the technician alone → one button, and Rev. 02 unsigned beside a Rev. 01 that
keeps its signature; names only → both buttons; the menu's window unchanged.

Checked on a temporary copy (deleted): the administrator adds an entry after
Rev. 01 → asked; adds it before Rev. 01 was issued elsewhere, merged after →
asked, in either order and also when the administrator's copy has the later
stamp; a language picked on the other device, or a stale identical copy → not
asked; a merge merged again does not move the date.

Verified 2026-11-13 in the preview: `/nou/` opens under its own worker with no
console errors, a visit created there lands in `fsl-nou` and the root app does
not show it, and the root's keys are untouched. NOT verified: anything on
Drive (needs a Google sign-in), and installing both on a phone.

## The move to a private repository and Cloudflare — PREPARED 2026-12-19, NOT DONE

Decided by the user on 2026-12-19: no more public repositories; the app is to
be served by Cloudflare from the private repo, on a domain of his own (not
bought yet). Nothing has been touched at GitHub, Google or Cloudflare. Until
the move is done the live URL above is still the app.

**What is in the repo for it:**
- `tools/publica.py` — the publishing step. Builds `_site/` (git-ignored) with
  the app and nothing else, from two lists in the file: `PUBLICA` (served) and
  `PRIVAT` (stays in the repo: this file, `tools/`, `worker/`, `classic/`,
  `nou/`…). **A new top-level file or folder that is in neither list stops the
  build** — add it to one. It also refuses to publish with stale CSP hashes, a
  `version.json` that lags, a file `sw.js` precaches that is missing, or a
  missing manifest icon; a failed build leaves the previous version live.
  Files are copied byte for byte, nothing is minified. `--check` writes nothing.
- `wrangler.toml` (root) + `tools/lloc.js` — a Worker with static assets, name
  `fsl-app`. Cloudflare's own docs now send new static sites to Workers, not
  Pages. `html_handling = "none"` on purpose: the default (and Pages, where it
  cannot be turned off) redirects `/manual.html` to `/manual`, and `sw.js`
  would then hold a *redirected* response under `manual.html`, which a browser
  refuses for a navigation — the offline manual would break. With "none" the
  root stops meaning `index.html`, and `tools/lloc.js` puts that back.
  **Not run on Cloudflare yet** (no Node here, no account): the first deploy
  to the `workers.dev` address is the test of exactly this.
- Cloudflare build settings: root `/`, build `python3 tools/publica.py`,
  deploy `npx wrangler deploy`. A Worker's custom domain must be a zone on
  Cloudflare's nameservers.
- Local check of the published folder: the `publicat` entry in
  `.claude/launch.json` serves `_site/` on port 8421 (checked 2026-12-19: app
  boots, worker active, all 17 libraries and fonts cached, manuals and their
  pictures load, `CONTEXT.md`/`tools/`/`worker/` answer 404).

**What names the old address and changes on the day** (the app's own code
names it nowhere — every path is relative):
- `manual.html`, `manual-es.html`, `manual-en.html`, line 99 (link + its text).
- `worker/src/index.js`, `ALLOWED_ORIGINS`.
- Google Cloud, project field-service-log-500615: the OAuth client's
  Authorised JavaScript origins; Branding (home page, privacy, terms,
  authorised domain); the website restriction on `PICKER_KEY`. The calendar
  app shares the OAuth client, so its origin has to stay listed for as long as
  it lives at github.io.
- This file: the Live URL at the top and every github.io mention.

**Order:** new site up and checked on `workers.dev` → domain → add (not
replace) the new origin at Google → sign in and sync from the new address →
manuals and `ALLOWED_ORIGINS` → reinstall on each device → only then make the
repo private (on the free plan that switches GitHub Pages off at once) →
remove the old origins at Google.
