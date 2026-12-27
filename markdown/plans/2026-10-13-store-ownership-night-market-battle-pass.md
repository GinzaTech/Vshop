# Store ownership, conditional Night Market and Battle Pass

Status: active. User requested all three changes and authorized autonomous review/execution.

## Design

- Store and Night Market use the existing account-scoped inventory matcher from Bundle. Purchased artwork is faded with a non-interactive overlay and a visible check; preview and prices remain available. Screen reader labels announce ownership.
- Floating navigation renders four slots without Night Market offers, five when offers exist. Slot/lens positions use visible route order; retained scene indices keep their existing canonical order. Removing an active Night Market returns to Shop. A network failure alone must not erase cached inventory.
- More exposes a Battle Pass secondary route using real Contracts progress and public contract metadata. No guessed UUID prefixes or XP denominators; show unavailable/empty/loading states and retry/refresh. No purchase or contract activation.

## Work and acceptance

- [ ] Wire ownership matcher once per screen and refresh it with storefront refresh; verify owned/unowned and preview behavior in component tests.
- [ ] Filter navigation and recompute lens slots; test empty/nonempty transitions, active removal, More index and interrupted navigation.
- [ ] Add Battle Pass screen and More shortcut, localized English/Vietnamese copy, real-data selection tests and screen state tests.
- [ ] Run targeted tests, typecheck, lint, full `pnpm run check` and Android export; inspect live UI if runtime/device available.
- [ ] Review integrated diff and record source/build vs runtime evidence separately. No commit or release requested.
