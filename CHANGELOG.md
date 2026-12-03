# Changelog

## 0.9.14

- Add themed table-cell action menus, content-based Visual column widths, and draggable column borders. Column alignment is saved in Markdown; manual widths are editing-session layout only.
- Use 14 px Segoe UI text with 22 px line spacing in Visual and Preview.
- Gate publication on the genuine published 0.9.13 -> 0.9.14 installer upgrade, rollback, running-app recheck, same-version rejection and repair on a GitHub-hosted Windows runner.

## 0.9.13

- Present Mermaid diagrams in theme-matched cards in Visual and Preview, with an editable source toggle in Visual and light-background PDF/Word exports.
- Render Mermaid labels that use `<br>`/`<br/>` line breaks, as GitHub does, instead of rejecting the whole diagram. Other HTML remains blocked, and the error now quotes the blocked text.
- Validate the genuine published 0.9.12 -> 0.9.13 installer upgrade, rollback, running-app recheck, same-version rejection and repair on a GitHub-hosted Windows runner.

## 0.9.12

- Render HTML `<details>`/`<summary>` blocks as collapsible dropdowns in Visual, Split, Preview and HTML export, and add a **Collapsible section** insert in the toolbar, right-click menu, slash menu and command palette. Preserve unedited source and summary markup when editing the body.
- Validate the genuine published 0.9.11 -> 0.9.12 installer upgrade, rollback, running-app recheck, same-version rejection and repair on a GitHub-hosted Windows runner.

## 0.9.11

- Apply coordinated Light/Dark colors to interface icons, including toolbar, right-click, slash-menu and inline publishing controls, with readable disabled/filled states and high-contrast support.
- Replace application message boxes with themed, queued dialogs for shared-folder permission, unsaved changes, external links, Save As warnings and About; preserve safe defaults and cancel requests on reload or window closure.
- Unify editing dialogs with colored headers, themed detail cards, responsive fields, scrolling and consistent actions. Windows file/folder pickers remain native.
- Validate the genuine published 0.9.10 -> 0.9.11 installer upgrade, rollback, running-app recheck, same-version rejection and repair on a GitHub-hosted Windows runner.

## 0.9.10

- Add a repository-independent, permission-scoped local Markdown include relationship index.
- Show focused consumers from Visual include-header checkboxes, with grouped source lines, collapsed indirect chains, include selection, filtering, refresh and explicit workspace revocation across editing views.
- Expose include relationships in the Review toolbar, More tools, command palette, View and right-click menus without changing document source.
- Validate the genuine published 0.9.9 -> 0.9.10 installer upgrade, rollback, running-app recheck, same-version rejection and repair on a GitHub-hosted Windows runner.

## 0.9.9

- Add an optional Learn checks panel across Visual, Markdown, Split and Preview, with source-line navigation, alt-text and metadata suggestions, scoped image/include path checks, and publishing-block diagnostics.
- Expose Learn checks through the toolbar, command palette, View and right-click menus, with explicit folder-access recovery and no automatic source changes.
- Keep implicit DocFX tabs nested in numbered lists editable and consistent across editing views.
- Preserve both variant zones when tabbed examples immediately follow a nested numbered step, including steps after fenced code.
- Guard the genuine 0.9.8 -> 0.9.9 hosted upgrade matrix.

## 0.9.8

- Retry editable directive images immediately after project-folder access is granted, including in Split view.
- Accept closing directive markers with trailing colons, including `:::image-end:::`, without losing complex image descriptions or following content.
- Preserve complex image descriptions through Visual edits and reopening.
- Guard the genuine 0.9.7 -> 0.9.8 hosted upgrade matrix.

## 0.9.7

- Keep variant content and code editable in Visual and Split, including zones following list text and nested tab examples.
- Add Azure CLI to the code-language picker and preserve its syntax highlighting in previews and exports.
- Explain when an export destination may be open or locked, with guidance for retrying or choosing another filename.
- Guard the genuine 0.9.6 -> 0.9.7 hosted upgrade matrix.

## 0.9.6

- Hide Markdown comments in reader Preview, including included content, while keeping source and code examples unchanged.
- Remove the extra variant-label loading control and align shared selectors with the document body.
- Remember a document's chosen shared file, labels and selected variant across Visual, Markdown, Split and Preview.
- Resize Visual and Markdown in Split, or Preview and Markdown, by dragging the divider or using the keyboard.
- Guard the genuine 0.9.5 -> 0.9.6 hosted upgrade matrix.

## 0.9.5

- Create shared variant groups in a user-selected existing file, review the group and article metadata before writing, and remember that file for the article.
- Suggest a project folder for relative Includes outside the document folder, with per-document consent and contextual recovery when access is declined.
- Remove the global Include folder access commands from the More, View and right-click menus.

## 0.9.4

- Restore **Structure > Include** with title and file path, read-only local content in Visual and Preview, and expansion in HTML, Word and PDF exports. Include files keep their source unchanged and their opening YAML stays out of article content.
- Resolve nested includes relative to their containing files, with separate, per-document folder authorization, bounded reads and explicit errors for unavailable or unauthorized content. Interactive content in an include requires HTML export.
- Rename tab and selector options directly in place; use **+** to add and **×** to remove them. Removing the last tab or selector option removes its block, and undo restores it.
- Place variant content independently through **Interactive > Add variant content**, with matching native and right-click commands. Preserve a selected block when inserting content after it and place the caret in the new variant.
- Offer distinct **Visual**, **Markdown** and **Split** editing views, plus interactive **Preview** with optional editable Markdown on the right. Returning to editing restores the previous view.
- Keep Preview read-only for image paste and drop, while allowing image insertion in the optional Markdown pane.
- Offer contextual project-folder access for external images and variant labels, separate from local Include permissions.
- Guard the genuine 0.9.3 -> 0.9.4 hosted upgrade matrix.

## 0.9.3

- Use 1.15 line spacing consistently in Word exports instead of the larger editor-oriented spacing.
- Show blank-document guidance for slash commands in Visual and command search in Source, without changing saved or exported content.
- Group Image, Table, Code, Alerts, Structure and Interactive beneath one Insert toolbar caption. Structure and Interactive stay visible and replace the old Blocks insertion category.
- Refine tabbed examples and variant controls with inline editing guidance, clearer variant-content cards and quieter continuation actions.
- Make selector prompts visibly editable and start new prompts, tab examples and variant bodies empty, using focus-dismissed placeholders instead of sample text to delete.
- Keep the new-document + immediately after the rightmost visible document tab.
- Simplify right-click to eight quick tools and grouped menus, keeping all options; move/duplicate/remove are under Edit rather than a separate Block menu.
- Guard the genuine 0.9.2 -> 0.9.3 hosted upgrade matrix.

## 0.9.2

- Use the provided tab names as Markdown tab headings and identifiers (for example, `# [Service Principal](#tab/serviceprincipal)`).
- Remove Structured steps from the block toolbar and menus.
- Simplify Document metadata to a single YAML editing box.
- Remove local include loading and authorization entirely. Existing include directives stay in the source and display as not loaded; they are never read or exported.
- Show only the heading text, not linked URLs, in generated tables of contents.
- Combine Insert and Refresh table of contents into one action that inserts a table of contents or refreshes the existing one.
- Tighten Word export typography to match the Visual editor: 12 pt body text, 1.75 line spacing, and spacing only after paragraphs.
- Group the toolbar into labeled sections with **Blocks** and **Alerts** menus; whole groups move into **More** in narrow windows.
- Add a command palette (**Ctrl+Shift+P** or header search), a Visual slash menu with icons and descriptions, and a floating block toolbar (move, duplicate, remove).
- Add block commands to **Edit > Block**, right-click **Block** and **Alt+Shift+Up/Down**.
- Let the outline collapse/expand and move top-level sections by drag or **Alt+Up/Down** without splitting zones, tabs or lists.
- Show format previews in the export panel and recommend HTML for tabs/variants.
- Make the status bar word count (document statistics) and save state clickable.
- Soften menu shadows and add subtle transitions that respect reduced-motion settings.
- Guard the genuine 0.9.1 -> 0.9.2 hosted upgrade matrix.

## 0.9.1

- Remove Local include from the block insertion menus; existing include directives and their explicit access controls continue to work.
- Add self-contained interactive HTML export for offline review, with keyboard-accessible tabs, document-wide variants, embedded images and diagrams, and an all-alternatives fallback when JavaScript is disabled. Documents containing tabs or variants, including through authorized includes, require HTML instead of Word/PDF.
- Follow links into nested tabs and variants, keep duplicate tab IDs independently editable, and export JPEG images that contain valid marker padding.
- Reject stale project-folder grants during include-backed exports, including when the same folder is allowed again.
- Make variant content a follow-on action on its selector, rather than an independent block option. After creating a selector, the same Blocks/native/right-click menu entry adds its content at the current selection.
- Correct variant-dialog checkbox sizing and adjacent labels.
- Edit example names on their tabs, with inline **+** and per-tab **×** controls and immediate typing in added examples. Rename variant choices in place, remove duplicate name forms, and simplify metadata, block titles, include fields and image captions into direct editing surfaces with secondary settings tucked away.
- Keep Alerts and publishing-block icons next to their names on the left of right-click submenu rows; reserve right alignment for shortcuts and submenu arrows. Add measured Light/Dark menu layout regressions.
- Start fresh installations and upgrades of a closed older Lekh automatically, without an extra Install or save/close prompt. Show the previous and target versions during upgrade preparation.
- Prompt to save and close only when the installed editor is running; one **Check again** after closing proceeds directly to removal and installation.
- Report **already installed** for the same version, even when the editor is open, without offering reinstall. Continue to block downgrades.
- Keep Windows Installer's no-data progress notifications from falsely showing a stopped upgrade, and surface genuine callback problems even if Windows reports installation completed.
- Retain transactional removal-before-new-payload, cancellation rollback, profile preservation and native completion checks. Add native startup/retry regressions and a guarded genuine 0.9.0 -> 0.9.1 hosted EXE matrix for idle/running upgrades and same-version rejection.

Published as **[Lekh 0.9.1](https://github.com/dennispadia/lekh/releases/tag/v0.9.1)** with independently verified Windows EXE, source ZIP and checksums matching the [official build](https://github.com/dennispadia/lekh/actions/runs/41269204614). Fresh installation and the genuine 0.9.0 -> 0.9.1 idle/running upgrades, same-version rejection, cancellation rollback, repair and profile-preserving uninstall passed. Earlier published assets remain unchanged.

## 0.9.0

- Make supported tabs, selector prompts/options, distributed variant content, structured steps, image descriptions, metadata and include fields editable directly in Visual, with source-safe serialization and undo/redo.
- Split **Alerts** and **Blocks** into separate toolbar and contextual Insert menus. Insert selectors independently; gate **Variant content** on existing choices and allow placement anywhere with stable option assignments.
- Preserve inactive alternatives as **Show and edit** cards; retain every tab/variant in Word and PDF. Keep unknown syntax editable inline without forcing Source.
- Open authorized shared Markdown as its own Visual document, preserving per-document grants, bounded UTF-8 reads and parent directives. Refresh authorized previews after explicit saves.
- Synchronize Visual + Source scrolling by default in both directions using document anchors and measured wrapped lines; keep paired documents isolated.
- Fix nested right-click flyout ancestry/placement, match toolbar icons/help, and include view/writing tools.
- Detect previous Lekh registration before installation, show version/save-close guidance, visibly remove the old payload before installing the new one inside a rollback-safe Windows Installer transaction. Preserve repair, downgrade safeguards and user profiles.
- Add exact-source, reference, metadata, export, native editing/shortcut/scroll/menu tests and genuine hosted 0.8.1 -> 0.9.0 removal/cancellation-rollback/upgrade/repair validation.

Published as **[Lekh 0.9.0](https://github.com/dennispadia/lekh/releases/tag/v0.9.0)** with independently verified Windows EXE, source ZIP and checksums. The [official build](https://github.com/dennispadia/lekh/actions/runs/41245290389) passed real fresh installation and genuine 0.8.1 -> 0.9.0 removal-before-new, cancellation restoring the entire old payload, upgrade, repair and profile-preserving uninstall. Earlier published assets remain unchanged.

## 0.8.1

- Make all five alert types directly editable in Visual, including rich body content, type changes, natural paragraph entry/exit and undo/redo. Preserve unchanged source syntax and safely serialize edits.
- Refine alerts with GitHub/Learn-like leading borders, semantic icons, readable labels and theme-aware surfaces.
- Group Note, Tip, Important, Caution and Warning under **Alerts**. Add icons and descriptive help to all other Blocks tools.
- Keep variant controls inside their document's Visual or read-only Preview surface instead of spanning Visual + Source.
- Fix Dark tab-header and unresolved-content contrast; verify at least 4.5:1 for normal text in both themes.
- Update feature documentation and application screenshots. Welcome questions, bugs and enhancement requests through GitHub issues.
- Add guarded hosted validation for a genuine 0.8.0 upgrade and repair, with profile and installed-payload checks before publishing.

Published as **[Lekh 0.8.1](https://github.com/dennispadia/lekh/releases/tag/v0.8.1)** with independently verified offline Windows EXE, source ZIP and checksums. Fresh installation and the genuine 0.8.0 -> 0.8.1 upgrade, repair and profile-preserving uninstall passed the official Windows build. Earlier published assets remain unchanged.

## 0.8.0

- Add universal publication-quality rendering with protected, source-preserving blocks, collapsed metadata, colored callouts, tabbed examples, document-wide variant selectors, structured steps, and described image directives. No platform-specific editor mode is required.
- Add **Blocks** toolbar shortcuts and matching Insert-menu commands. Formatting selected content into a callout, tab or variant preserves that content.
- Resolve bounded local includes only after a per-document project-folder grant; support explicit revocation. Keep all alternatives in static Word/PDF exports and visibly identify unsupported or unresolved directives.

- Add opt-in, on-device English grammar and punctuation checking with the bundled Harper engine. Review suggestions in Visual and Source, apply an undoable correction, or ignore it once or throughout the current document. Code, protected syntax, stale results and other tabs are guarded; no text is sent online.

- Establish independent Lekh application (`com.lekh.desktop`), npm (`lekh`), installer, and `%APPDATA%\Lekh` profile identities. No migration aliases or automatic removal of another product are included.
- Use a new stable MSI upgrade code, `DCBCF7FA-11DA-4F35-8D27-D066EEC6C582`, for future Lekh upgrades, with application files under `%LOCALAPPDATA%\lekh`.
- Use Lekh-only renderer storage keys, image protocol, diagram partition, preload bridge, and table-of-contents markers.
- Define explicit Segoe UI Heading 1–6 typography rather than relying on document-consumer defaults. Preserve bold, italic, strikethrough, and colored, underlined hyperlinks in DOCX/PDF exports.
- Add Word heading bookmarks and clickable internal heading/table-of-contents links; generate PDF document bookmarks and tagged accessibility.
- Export page-width fixed tables with Markdown column alignments, shaded repeating header rows, nested-list continuation paragraphs and numbering starts, and rendered task boxes.
- Preserve code syntax colors, blank lines, and tabs; constrain images to page bounds while preserving aspect ratio. Use A4 pages, 20 mm margins, and readable light print colors independently of the editor theme.
- Keep Word documents editable: Word reflow can differ from PDF pagination and is not pixel-identical. Math and footnotes remain without formatted rendering or structured export support; YAML is preserved as metadata rather than article text.
- Start with a fresh standalone profile and installation directory. Existing drafts/preferences are not automatically imported; saved Markdown files can be opened normally.
- Invite GitHub issues for bugs, enhancements, and requests. Preserve the MIT license.
- Update first-party attribution and current documentation; remove obsolete screenshots and compatibility narratives.

Published as **[Lekh 0.8.0](https://github.com/dennispadia/lekh/releases/tag/v0.8.0)** with an offline Windows EXE, matching source ZIP and checksums. The release includes the grammar engine and publishing improvements above; earlier published assets remain unchanged.
