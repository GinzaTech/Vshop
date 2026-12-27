# Signal phone layout and DotScope

Scope Android/iOS phones, native source only. Preserve account operations, routes, scroll state, ownership, localized labels, haptics and long press. Move appearance before shortcuts, make update a full row, enforce readable paired colors and 44 dp targets, adapt shop, crosshair, gallery, equipment and scoreboard to narrow screens and large text.

Adapt the local OpenJarvis recording DotField into a deterministic 43 by 9 dot pulse on tab press. Use a local alpha strip, UI-thread translation, no microphone or looping, no input capture, immediate selection under Reduce Motion. Check actual tab routing, repeated taps, contrast and layout in Jest. Run source and Android export checks. Native screen-reader, visual and frame timing acceptance require a connected phone.

## Verification

- Primary navigation replays the pulse on repeat presses, keeps a single navigation action and skips it under Reduce Motion. Secondary crosshair filters tested at 320 dp and 1.5 font scale in both modes. The strip contains 24 distinct frames.
- Calculated contrast for selected labels is 6.42:1 in light mode and 6.22:1 in dark mode. Retry text is 5.96:1. Component tests exercise both color pairs.
- TypeScript, ESLint and 241 Jest suites passed (3273 tests). Two additional crosshair cases passed separately. Android export passed, 9.67 MB total and 7.95 MB JS/Hermes. Production audit blocked the combined check with 49 unexpected advisories. No audit exceptions added.
- Device acceptance remains open. Verify 320/360/390 dp, both themes, long Riot IDs, large text, keyboard, overlay position and frame times, screen reader and reduced motion. No ADB device was attached.
