# WebKit 17.4 baseline

Both shipped overlays reverse-tabbed to a hidden link in three closed-details rows. The direct closed-shadow `display: contents` rows passed. Each overlay passed 29 of 32 rows, including the first-summary controls. Every row kept the overlay open and modal with one top-layer entry. The fixture recorded no CSP violations, unexpected requests, failed requests, or console messages.

- Phase source `b02181df321238a96421db44b263cb4034b2bbd4` and browser bundle SHA-256 `cadb272fc6ceae6fbcdd0c2e7080789de1e542974ef19073f09277ff7054870d`.
- Official Linux x64 Playwright image `mcr.microsoft.com/playwright@sha256:c5ac43242674b2ae56bf2c91aaee3b188f2ffdb7b242c11ffeeeea6e994fd7b3` and Playwright Core 1.43.1, WebKit revision 1992. The browser reported version 17.4 and `CSS.supports("selector(details::details-content)")` returned false. Node reported `v26.13.0`.
- Network-isolated container with the fixture server on its loopback. The baseline used the existing Vite browser build and `overlays.html`, the standard stand-ins and fixture driver, and both keyboard directions from the shared `detailsRows`. Each row used a fresh browser context.
- A separate two-state DOM probe on the same runtime showed that the closed and open link both reported `checkVisibility() === true`, computed `visibility: visible`, and accepted scripted focus. The closed and open `details` both reported `checkVisibility() === true` and an empty CSSOM `::details-content` visibility value.

The dialog and drawer observations match each other row for row. A path is the focus target after each trusted keypress. The table gives the starting target and the complete expected and observed paths.

| Case | Initial focus | Expected | Observed |
|---|---|---|---|
| a closed `details` last, no footer, from its summary: its link is no stop, Tab | `s` | `dlg[button] b1 s dlg[button] b1` | `dlg[button] b1 s dlg[button] b1` |
| a closed `details` last, no footer, from its summary: its link is no stop, Shift+Tab | `s` | `b1 dlg[button] s b1 dlg[button]` | `b1 dlg[button] l s b1` |
| a closed `details` last, no footer, from the close control, Tab | `dlg[button]` | `b1 s dlg[button] b1 s` | `b1 s dlg[button] b1 s` |
| a closed `details` last, no footer, from the close control, Shift+Tab | `dlg[button]` | `s b1 dlg[button] s b1` | `l s b1 dlg[button] l` |
| an open `details` last, no footer, from its summary: its link is a stop, Tab | `s` | `l dlg[button] b1 s l dlg[button]` | `l dlg[button] b1 s l dlg[button]` |
| an open `details` last, no footer, from its summary: its link is a stop, Shift+Tab | `s` | `b1 dlg[button] l s b1 dlg[button]` | `b1 dlg[button] l s b1 dlg[button]` |
| a closed `details` before a footer f1, from its summary, Tab | `s` | `f1 dlg[button] b1 s f1 dlg[button]` | `f1 dlg[button] b1 s f1 dlg[button]` |
| a closed `details` before a footer f1, from its summary, Shift+Tab | `s` | `b1 dlg[button] f1 s b1 dlg[button]` | `b1 dlg[button] f1 s b1 dlg[button]` |
| a closed `details` holding a closed shadow root last, no footer, from its summary: the host is no candidate, Tab | `s` | `dlg[button] b1 s dlg[button] b1` | `dlg[button] b1 s dlg[button] b1` |
| a closed `details` holding a closed shadow root last, no footer, from its summary: the host is no candidate, Shift+Tab | `s` | `b1 dlg[button] s b1 dlg[button]` | `b1 dlg[button] s b1 dlg[button]` |
| a closed `details` holding a light-DOM custom element around a link last, no footer, from its summary: the element is no candidate, Tab | `s` | `dlg[button] b1 s dlg[button] b1` | `dlg[button] b1 s dlg[button] b1` |
| a closed `details` holding a light-DOM custom element around a link last, no footer, from its summary: the element is no candidate, Shift+Tab | `s` | `b1 dlg[button] s b1 dlg[button]` | `b1 dlg[button] l s b1` |
| an open `details` holding a closed shadow root last, no footer, from its summary: Tab enters the root, Tab | `s` | `xc[c1] xc[c2] dlg[button] b1 s xc[c1] xc[c2]` | `xc[c1] xc[c2] dlg[button] b1 s xc[c1] xc[c2]` |
| an open `details` holding a closed shadow root last, no footer, from its summary: Tab enters the root, Shift+Tab | `s` | `b1 dlg[button] xc[c2] xc[c1] s b1 dlg[button]` | `b1 dlg[button] xc[c2] xc[c1] s b1 dlg[button]` |
| an open `details` holding a light-DOM custom element around a link last, no footer, from its summary: its link is a stop, Tab | `s` | `l dlg[button] b1 s l dlg[button]` | `l dlg[button] b1 s l dlg[button]` |
| an open `details` holding a light-DOM custom element around a link last, no footer, from its summary: its link is a stop, Shift+Tab | `s` | `b1 dlg[button] l s b1 dlg[button]` | `b1 dlg[button] l s b1 dlg[button]` |
| a display: contents closed shadow root last, no footer: the rendered host stays a candidate, Tab | `dlg[button]` | `b1 xc[c1] xc[c2] dlg[button] b1 xc[c1] xc[c2]` | `b1 xc[c1] xc[c2] dlg[button] b1 xc[c1] xc[c2]` |
| a display: contents closed shadow root last, no footer: the rendered host stays a candidate, Shift+Tab | `dlg[button]` | `xc[c2] xc[c1] b1 dlg[button] xc[c2] xc[c1] b1` | `xc[c2] xc[c1] b1 dlg[button] xc[c2] xc[c1] b1` |
| an open `details` holding a display: contents closed shadow root last, no footer, from its summary: Tab enters the root, Tab | `s` | `xc[c1] xc[c2] dlg[button] b1 s xc[c1] xc[c2]` | `xc[c1] xc[c2] dlg[button] b1 s xc[c1] xc[c2]` |
| an open `details` holding a display: contents closed shadow root last, no footer, from its summary: Tab enters the root, Shift+Tab | `s` | `b1 dlg[button] xc[c2] xc[c1] s b1 dlg[button]` | `b1 dlg[button] xc[c2] xc[c1] s b1 dlg[button]` |
| a closed `details` holding a display: contents closed shadow root last, no footer, from its summary: the host is no candidate, Tab | `s` | `dlg[button] b1 s dlg[button] b1` | `dlg[button] b1 s dlg[button] b1` |
| a closed `details` holding a display: contents closed shadow root last, no footer, from its summary: the host is no candidate, Shift+Tab | `s` | `b1 dlg[button] s b1 dlg[button]` | `b1 dlg[button] s b1 dlg[button]` |
| a closed `details` holding a `div` around a display: contents closed shadow root last, no footer, from its summary: the host is no candidate, Tab | `s` | `dlg[button] b1 s dlg[button] b1` | `dlg[button] b1 s dlg[button] b1` |
| a closed `details` holding a `div` around a display: contents closed shadow root last, no footer, from its summary: the host is no candidate, Shift+Tab | `s` | `b1 dlg[button] s b1 dlg[button]` | `b1 dlg[button] s b1 dlg[button]` |
| a content-visibility: hidden `div` around a display: contents closed shadow root last, no footer: the host is no candidate, Tab | `dlg[button]` | `b1 dlg[button] b1 dlg[button]` | `b1 dlg[button] b1 dlg[button]` |
| a content-visibility: hidden `div` around a display: contents closed shadow root last, no footer: the host is no candidate, Shift+Tab | `dlg[button]` | `b1 dlg[button] b1 dlg[button]` | `b1 dlg[button] b1 dlg[button]` |
| a hidden closed shadow root last, no footer: the host is no candidate, Tab | `dlg[button]` | `b1 dlg[button] b1 dlg[button]` | `b1 dlg[button] b1 dlg[button]` |
| a hidden closed shadow root last, no footer: the host is no candidate, Shift+Tab | `dlg[button]` | `b1 dlg[button] b1 dlg[button]` | `b1 dlg[button] b1 dlg[button]` |
| a visibility: hidden closed shadow root last, no footer: the host is no candidate, Tab | `dlg[button]` | `b1 dlg[button] b1 dlg[button]` | `b1 dlg[button] b1 dlg[button]` |
| a visibility: hidden closed shadow root last, no footer: the host is no candidate, Shift+Tab | `dlg[button]` | `b1 dlg[button] b1 dlg[button]` | `b1 dlg[button] b1 dlg[button]` |
| direct first-summary opaque control remains rendered forward | `s` | `xs[c1] xs[c2] dlg[button] b1 s` | `xs[c1] xs[c2] dlg[button] b1 s` |
| direct first-summary opaque control remains rendered backward | `dlg[button]` | `xs[c2] xs[c1] s b1 dlg[button]` | `xs[c2] xs[c1] s b1 dlg[button]` |
