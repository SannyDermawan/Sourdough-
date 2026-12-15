# Sourdough design

**Thesis.** One dark loaf, three slices, three live apps. A slice lifts out, and the app is yours. The loaf is the only
spectacle; everything else is quiet, black and usable.

A visitor understands the product in 10 seconds, has tried it in 30, and has seen on-chain proof within 2 minutes.

## Tokens

| Group | Values |
|---|---|
| Background | `#000000` page, `#0A0A0A` panel, `#111113` raised, `#18181B` control |
| Border | `#212225`, strong `#303236` |
| Text | `#F0F0F0`, secondary `#A1A4A5`, muted `#7C8083` |
| Accent | `#FF7A1A`, hover `#FF9345`, text on accent `#0A0A0A` |
| Status | success `#3DD68C`, waiting `#F5B83D`, failed `#FF6369`, always with text or an icon |
| Radius | button 16, panel 24, card 16, control 8 |
| Space | multiples of 4; sections 160 to 200 desktop, 96 phone; content 1232; margin 24, phone 20 |

Accent is allowed in three places only: one headline phrase, the primary button, and a success moment.
Never use cream, beige or off-white backgrounds, purple gradients, general glow, emoji icons, or cards inside cards.

## Type

Self-hosted, SIL OFL: Instrument Serif for the hero, Geist for UI and headings, Geist Mono for code only.

| Role | Desktop | Phone |
|---|---|---|
| H1 serif 400, -0.96 px | 96/96 | 52/54 |
| H2 400, -2.8 px (phone -1.4 px) | 56/64 | 36/42 |
| H3 400 | 20/26 | 20/26 |
| Lead | 18/28 | 18/28 |
| Body | 16/24 | 16/24 |
| Code | 14/20 | 14/20 |

## Landing

```
desktop                                    phone
[mark]   Templates How GitHub  [net][wallet] [mark]        [menu]
                                              [ loaf, 240 high ]
Copy a live app.          /  /  /             Copy a live app.
Make it yours.           | loaf  |            Make it yours.
One sentence.            |3 slices|           One sentence.
[Try it now] [command]    \  \  \             [Try it now]
                                              [command]
```

Left aligned from x 168 at 1440. The loaf occupies about 648x550 on the right.

| Section | The one interaction | What it explains |
|---|---|---|
| Hero | Point at a slice: it lifts, its edge lights, its name and live count appear. Click opens it | Three real apps |
| Try it | Sign the guestbook; the handling Gno lines light up | The app is its code |
| Make it yours | Edit name, title, accent; preview and command update while typing | What you get |
| How it works | Sticky panel: Live on-chain, Copied, Yours. Steps are also clickable | Where files go |
| Templates | Hover runs a short preview using live data | Choice |
| Verify | Verify now fetches and hashes each file | Proof |
| Close | Copy the command | Next step |

Phone: the loaf is a still image with three tappable slice names. How it works becomes three ordinary steps. Wallet
actions are explained as desktop-only until Adena mobile support is verified.

## Gallery and template page

`/templates`: large left heading, three 448 px columns with 24 px gaps, 235 px preview, title, one sentence. One column on phones.

`/templates/:slug`: toolbar in this order: Preview and Code tabs, name, desktop/tablet/phone, reload, copy command.
Below it, the running app. Code shows the file list and highlighted source read from the chain. A narrow side panel lists
network, path, version, hash, explorer and deploy estimate. The tab is stored in the URL and works with arrow keys.
`Matches on-chain source` appears only after the hash has been computed.

## States

| Component | States |
|---|---|
| Button | rest, hover, focus, pressed, disabled, busy |
| Copy | Copy, Copied (fixed width), failed with selectable text |
| Chain data | loading, live, empty, `Cached at block N`, unavailable |
| Transaction | preparing, waiting for approval, sent, confirmed, rejected, failed |
| Wallet | missing, locked, disconnected, connected, wrong network, mainnet warning |
| Verify | idle, fetching, hashing per file, match, mismatch, RPC unavailable |
| Guestbook | empty, too long, cooldown, simulation, live |

Simulated entries always carry `Simulation, not saved on-chain`.

## Motion

Easing is `cubic-bezier(0.4, 0, 0.2, 1)` unless stated.

| Moment | Spec |
|---|---|
| Hover | colour only, 150 to 200 ms |
| Tab or size change | 220 ms, no layout shift |
| Section entry | opacity and 16 px, 600 ms, once |
| Loaf entry | scale 0.7 to 1 with opacity, 1000 ms, after the text |
| Loaf idle | slow rotation; the render loop stops off screen |
| Loaf pointer | tilt up to 8 degrees, damped, eases back when the pointer leaves |
| Slice hover | lifts along its normal, edge turns accent, 200 ms |
| Verify success | one tick per file, then one short accent sweep |

Hero text and buttons never wait for the 3D bundle. The page never takes over scrolling or the cursor. With
`prefers-reduced-motion`, rotation, tilt, reveals and the sticky sequence are removed and all content stays visible.

## Quality floor

WCAG AA contrast, visible focus, 44 px touch targets, semantic tabs and forms, chain text rendered as plain text.
Phone Lighthouse: Performance 85+, Accessibility 95+. LCP under 2.5 s, CLS under 0.05.

## Where the PRD overrides general design advice

- One accent phrase in the headline stays, because the PRD specifies it.
- Section reveals stay, limited to one 16 px entry per section.
- Near-black surfaces stay, because the palette is fixed.
