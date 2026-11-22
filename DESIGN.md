---
name: Sovereign Vault
colors:
  surface: '#16130e'
  surface-dim: '#16130e'
  surface-bright: '#3d3932'
  surface-container-lowest: '#110e09'
  surface-container-low: '#1e1b16'
  surface-container: '#231f1a'
  surface-container-high: '#2d2924'
  surface-container-highest: '#38342e'
  on-surface: '#e9e1d8'
  on-surface-variant: '#d5c4ae'
  inverse-surface: '#e9e1d8'
  inverse-on-surface: '#34302a'
  outline: '#9d8f7a'
  outline-variant: '#504534'
  surface-tint: '#feba38'
  primary: '#ffbb39'
  on-primary: '#432c00'
  primary-container: '#e0a01b'
  on-primary-container: '#573b00'
  inverse-primary: '#7e5700'
  secondary: '#ffb59e'
  on-secondary: '#5e1700'
  secondary-container: '#fe581b'
  on-secondary-container: '#521300'
  tertiary: '#61de97'
  on-tertiary: '#00391e'
  tertiary-container: '#42c27e'
  on-tertiary-container: '#004a29'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#ffdeac'
  primary-fixed-dim: '#feba38'
  on-primary-fixed: '#281900'
  on-primary-fixed-variant: '#5f4100'
  secondary-fixed: '#ffdbd0'
  secondary-fixed-dim: '#ffb59e'
  on-secondary-fixed: '#3a0b00'
  on-secondary-fixed-variant: '#852400'
  tertiary-fixed: '#7efbb0'
  tertiary-fixed-dim: '#60dd96'
  on-tertiary-fixed: '#00210f'
  on-tertiary-fixed-variant: '#00522e'
  background: '#16130e'
  on-background: '#e9e1d8'
  surface-variant: '#38342e'
typography:
  headline-xl:
    fontFamily: Plus Jakarta Sans
    fontSize: 36px
    fontWeight: '700'
    lineHeight: 44px
  headline-xl-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 34px
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 30px
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 26px
  title-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 22px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
  label-xs:
    fontFamily: Inter
    fontSize: 10px
    fontWeight: '600'
    lineHeight: 12px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1rem
  margin: 1.25rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
---

## Brand & Style

This design system expresses the permanence, discretion, and monumental weight of cryptographic proof. Tailored for founders, inventors, and venture syndicates, it trades in the visual vernacular of an archival secure vault rather than a speculative crypto-casino. 

The interface draws upon dark-mode tactile minimalism infused with precision micro-details: rich obsidian surfaces warmed by earthen undertones, balanced against the refined brilliance of amber-gilt highlights. The emotional outcome must feel indisputable, immutable, and premium—evoking the confidence of an iron-clad patent deed sealed under physical wax, executed through modern cryptographic protocols.

## Colors

The palette is anchored by deep, heat-treated darks rather than cold, clinical blued-blacks:
- **Base Canvas (`#14110C`)**: Deep earthen obsidian with warm carbon undertones. Provides zero eye fatigue and sets a low-reflectance ground plane.
- **Card Tier 1 (`#1C1813`)**: Recessed/resting state for groupings, lists, and standard container modules.
- **Surface Tier 2 (`#25211B`)**: Raised utility layers, modal sheets, and active panels.
- **Structural Outlines (`#35302A`)**: Restrained low-contrast line work defining containers without visual clutter.
- **Primary Sovereign Amber (`#E0A01B`)**: The canonical verification accent, applied to prime actions, timestamp badges, and proof anchors. Pressed state locks to deep ochre (`#B97F0F`).
- **Hero Catalyst Gradient (`#F04E0F` → `#E8A010`)**: Reserved strictly for high-yield moments: investment raises, round closures, genesis idea declarations, and primary hero states.
- **Category Identifiers**: Blue (`#4F6BED`), Yellow (`#F2B01E`), Red (`#E0414B`), Teal (`#25C2C2`). Always present on 10% opacity fills when paired with text labels.
- **Cryptographic State Flags**: Verified Minted (`#3DBE7A`), Pending Confirmation (`#E0A01B`), Reverted/Disputed (`#E0414B`).

## Typography

The typographic hierarchy relies on a calibrated dual pairing: **Plus Jakarta Sans** lends geometric clarity and structural modernity to headlines, ledger amounts, and IP titles; **Inter** handles high-density cryptographic data, hash strings, metadata fields, and body documentation with neutral, legibility-first cadence.

Hash identifiers and block IDs must render with tabular figures and a tracked-out profile to maximize readability across varying light situations. Tracking for uppercase status badges (`label-xs`) is expanded to `+0.05em` to maintain legibility against dark pill containers.

## Layout & Spacing

Engineered natively around the mobile view canvas (390pt × 844pt):
- **Base Grid**: 4-column system on mobile with `16px` gutters and `20px` safe canvas edge margins.
- **Rhythm**: All paddings, internal item distances, and section breaks align strictly to an 8-point base unit (interspersed with 4-point micro-adjustments for tight tags and metadata inline stacks).
- **Responsive Handling**: When scaling from mobile viewport to tablet or split-screen views, horizontal margins expand from `20px` to `32px`, transitioning from a single full-width vertical feed to a two-column asymmetrical ledger layout (Metadata Panel 4 columns / Ideation Feed 8 columns).

## Elevation & Depth

Visual hierarchy is constructed through tonal layering and targeted micro-radiance, completely eschewing high-contrast, muddy drop-shadows.

1. **Ground Plane**: Canvas sits at `#14110C` without depth.
2. **First Tier (Cards & Grouped Records)**: Built on `#1C1813` with a 1px uniform perimeter stroke of `#35302A`.
3. **Second Tier (Action Modals, Floating Bottom Bars & Tooltips)**: Elevated to `#25211B`, bounded by `#35302A`, accompanied by an ambient warm blur: `0px 12px 32px rgba(0, 0, 0, 0.45)`.
4. **Primary Focus & Highlight Glow**: High-priority interactive states and verified blockchain ledger badges cast a localized, diffuse amber luminescence: `0px 0px 20px rgba(224, 160, 27, 0.16)`.

## Shapes

The geometry utilizes a deliberate hierarchy of corner curvature to distinguish large content vessels from interactive utilities:
- **Card Containers & Vault Holders**: Set to `16px` curvature (`rounded-lg`), delivering structural framing without looking overly casual.
- **Inputs, Trigger Elements, and Buttons**: Uniformly set to `12px` curvature, providing a tactile, thumb-friendly touch target.
- **Status Badges, Category Tags, and Filter Chips**: Cut as full pills (`9999px`), demarcating metadata elements instantly from actionable cards.

## Components

### Buttons
- **Primary Sovereign**: Solid `#E0A01B` background, `#14110C` bold text, `12px` radius, height `48px`. Active state transitions to `#B97F0F`. Focus state introduces a `2px` amber ring offset by `2px` canvas color.
- **Hero / Funding Action**: Directional linear gradient (`135deg`, `#F04E0F` to `#E8A010`), crisp `#FFFFFF` text, subtle upward inner border highlight `rgba(255, 255, 255, 0.2)`.
- **Secondary Vault**: Surface `#25211B`, `1px` border `#35302A`, text `#FFFFFF`. Pressed state lightens surface to `#2E2922`.

### Cards & Proof Modules
- **Idea / IP Card**: `#1C1813` background, `16px` radius, `1px` border `#35302A`, `16px` internal padding. Card headers anchor category folder tags alongside relative timestamp metadata.
- **Hash Ledger Strip**: Sub-container nested inside card with `#14110C` fill, `8px` radius, housing truncated SHA-256 / smart contract strings in `#A39B8F` monospaced format.

### Chips & Status Badges
- **Status Pills**: Full pill (`9999px`), `4px 10px` padding.
  - *Verified*: Faded emerald background (`rgba(61, 190, 122, 0.12)`), text `#3DBE7A`, leading `6px` solid dot.
  - *Pending*: Faded amber background (`rgba(224, 160, 27, 0.12)`), text `#E0A01B`, trailing micro-spinner.
  - *Disputed / Failed*: Faded crimson background (`rgba(224, 65, 75, 0.12)`), text `#E0414B`.
- **Category Folder Indicator**: Pill form with matching border and low-opacity background derived from folder tokens (Blue `#4F6BED`, Yellow `#F2B01E`, Red `#E0414B`, Teal `#25C2C2`).

### Input Fields
- **Container**: `48px` height, `12px` corner radius, `#1C1813` background with `1px` `#35302A` border. Placeholder text set in `#70695E`.
- **Focused State**: Border shifts directly to `#E0A01B` with a localized `0 0 0 1px #E0A01B` inner ring and low ambient halo.

### Additional Specialized Components
- **Collaborator Split Avatar Stack**: Overlapping `28px` circular profile images bounded by a `2px` `#1C1813` boundary rim, finished with an amber numeric overflow counter (`+3`).
- **Escrow Funding Meter**: Track height `6px`, background `#25211B`, inner bar with gradient `#F04E0F` to `#E8A010`, corner radius `3px`.