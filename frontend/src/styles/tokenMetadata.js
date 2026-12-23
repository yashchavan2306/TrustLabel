export const CORE_COLOR_TOKENS = [
  { name: 'ink', cssVar: '--color-ink', use: 'Primary text, navy bands, scan card' },
  { name: 'ink-2', cssVar: '--color-ink-2', use: 'Chips on navy' },
  { name: 'text-2', cssVar: '--color-text-2', use: 'Secondary body text' },
  { name: 'muted', cssVar: '--color-muted', use: 'Captions, placeholders (14px)' },
  { name: 'page', cssVar: '--color-page', use: 'Page background' },
  { name: 'card', cssVar: '--color-card', use: 'Card surface' },
  { name: 'border', cssVar: '--color-border', use: 'Card border (1px)' },
  { name: 'divider', cssVar: '--color-divider', use: 'Row separators' },
  {
    name: 'indigo',
    cssVar: '--color-indigo',
    use: 'Links, active nav, secondary button, focus ring',
  },
  {
    name: 'indigo-tint',
    cssVar: '--color-indigo-tint',
    use: 'Desktop hero band, active tab pill, indigo tile',
  },
  {
    name: 'indigo-wash',
    cssVar: '--color-indigo-wash',
    use: 'Personal compatibility card background',
  },
  { name: 'hero-border', cssVar: '--color-hero-border', use: 'Search field border on hero' },
  { name: 'saffron', cssVar: '--color-saffron', use: 'Single primary button per view (text ink)' },
  { name: 'on-dark-muted', cssVar: '--color-on-dark-muted', use: 'Secondary text on navy' },
  { name: 'on-dark-soft', cssVar: '--color-on-dark-soft', use: 'Soft copy on navy cards' },
  {
    name: 'on-dark-soft-strong',
    cssVar: '--color-on-dark-soft-strong',
    use: 'Soft copy on navy chips',
  },
  { name: 'on-dark-line', cssVar: '--color-on-dark-line', use: 'Outline button border on navy' },
  {
    name: 'step-indigo-text',
    cssVar: '--color-step-indigo-text',
    use: 'How-it-works step 2 badge ink',
  },
  { name: 'mobile-scan-icon', cssVar: '--color-mobile-scan-icon', use: 'Mobile scan icon tint' },
]

export const CHIP_TOKEN_PAIRS = [
  {
    name: 'amber',
    bgVar: '--color-chip-amber-bg',
    textVar: '--color-chip-amber-text',
    borderVar: null,
    sample: 'Above threshold / May contain',
  },
  {
    name: 'teal',
    bgVar: '--color-chip-teal-bg',
    textVar: '--color-chip-teal-text',
    borderVar: null,
    sample: 'Within threshold / Complete',
  },
  {
    name: 'coral',
    bgVar: '--color-chip-coral-bg',
    textVar: '--color-chip-coral-text',
    borderVar: null,
    sample: 'Contains / Match',
  },
  {
    name: 'slate',
    bgVar: '--color-chip-slate-bg',
    textVar: '--color-chip-slate-text',
    borderVar: null,
    sample: 'Not declared / Limited data',
  },
  {
    name: 'violet',
    bgVar: '--color-chip-violet-bg',
    textVar: '--color-chip-violet-text',
    borderVar: null,
    sample: 'Conflicting',
  },
  {
    name: 'dashed',
    bgVar: '--color-chip-dashed-bg',
    textVar: '--color-chip-dashed-text',
    borderVar: '--color-chip-dashed-border',
    sample: 'Unknown / Unmatched term',
  },
  {
    name: 'ink',
    bgVar: '--color-chip-ink-bg',
    textVar: '--color-chip-ink-text',
    borderVar: null,
    sample: 'Source / Updated chip on navy',
  },
]

export const TILE_TOKEN_GROUPS = [
  {
    name: 'amber',
    bgVar: '--color-tile-amber-bg',
    iconBoxVar: '--color-tile-amber-icon-box',
    iconVar: '--color-tile-amber-icon',
    label: 'Nutrition',
  },
  {
    name: 'coral',
    bgVar: '--color-tile-coral-bg',
    iconBoxVar: '--color-tile-coral-icon-box',
    iconVar: '--color-tile-coral-icon',
    label: 'Allergens',
  },
  {
    name: 'indigo',
    bgVar: '--color-tile-indigo-bg',
    iconBoxVar: '--color-tile-indigo-icon-box',
    iconVar: '--color-tile-indigo-icon',
    label: 'Ingredients',
  },
  {
    name: 'teal',
    bgVar: '--color-tile-teal-bg',
    iconBoxVar: '--color-tile-teal-icon-box',
    iconVar: '--color-tile-teal-icon',
    label: 'Data completeness',
  },
]

export const THUMBNAIL_TOKENS = [
  { name: 'thumb-amber', cssVar: '--color-thumb-amber' },
  { name: 'thumb-teal', cssVar: '--color-thumb-teal' },
  { name: 'thumb-violet', cssVar: '--color-thumb-violet' },
]

export const TYPE_SIZE_TOKENS = [
  {
    name: 'home-desktop',
    cssVar: '--text-home-desktop',
    spec: '46px · Sora 600 · lh 1.1',
    heading: true,
  },
  {
    name: 'report-desktop',
    cssVar: '--text-report-desktop',
    spec: '32px · Sora 600',
    heading: true,
  },
  { name: 'home-mobile', cssVar: '--text-home-mobile', spec: '28px · Sora 600', heading: true },
  { name: 'report-mobile', cssVar: '--text-report-mobile', spec: '21px · Sora 600', heading: true },
  {
    name: 'section-desktop',
    cssVar: '--text-section-desktop',
    spec: '18-22px (20px) · Sora 600',
    heading: true,
  },
  { name: 'tile-value', cssVar: '--text-tile-value', spec: '17px · Inter 600', heading: false },
  {
    name: 'section-mobile',
    cssVar: '--text-section-mobile',
    spec: '16px · Sora 600',
    heading: true,
  },
  { name: 'body', cssVar: '--text-body', spec: '15px · Inter 400/500', heading: false },
  { name: 'caption', cssVar: '--text-caption', spec: '14px · Inter 400 muted', heading: false },
  { name: 'chip', cssVar: '--text-chip', spec: '12px · Inter 500 · lh 18px', heading: false },
]

export const RADIUS_TOKENS = [
  { name: 'card', cssVar: '--radius-card', spec: '18px' },
  { name: 'tile', cssVar: '--radius-tile', spec: '18px' },
  { name: 'scan-card', cssVar: '--radius-scan-card', spec: '24px' },
  { name: 'button', cssVar: '--radius-button', spec: '12px' },
  { name: 'input', cssVar: '--radius-input', spec: '14px' },
  { name: 'input-sm', cssVar: '--radius-input-sm', spec: '12px' },
  { name: 'thumb', cssVar: '--radius-thumb', spec: '14px' },
  { name: 'iconbox', cssVar: '--radius-iconbox', spec: '12px' },
  { name: 'chip', cssVar: '--radius-chip', spec: '99px' },
  { name: 'band', cssVar: '--radius-band', spec: '28px' },
  { name: 'logo', cssVar: '--radius-logo', spec: '9px' },
]

export const SPACING_AND_BREAKPOINT_TOKENS = [
  { name: 'container-max', cssVar: '--container-max', value: '1160px' },
  { name: 'space-container-x', cssVar: '--space-container-x', value: '32px' },
  { name: 'space-container-x-tablet', cssVar: '--space-container-x-tablet', value: '20px' },
  { name: 'space-card-pad', cssVar: '--space-card-pad', value: '20px' },
  { name: 'space-card-pad-mobile', cssVar: '--space-card-pad-mobile', value: '16px' },
  { name: 'space-gap-tile', cssVar: '--space-gap-tile', value: '16px' },
  { name: 'space-gap-stack', cssVar: '--space-gap-stack', value: '24px' },
  { name: 'space-gap-col', cssVar: '--space-gap-col', value: '32px' },
  { name: 'space-row-y', cssVar: '--space-row-y', value: '12px' },
  { name: 'size-btn-primary', cssVar: '--size-btn-primary', value: '48px' },
  { name: 'size-btn-scan', cssVar: '--size-btn-scan', value: '52px' },
  { name: 'size-btn-secondary', cssVar: '--size-btn-secondary', value: '44px' },
  { name: 'size-touch-min', cssVar: '--size-touch-min', value: '44px' },
  { name: 'size-tab-bar', cssVar: '--size-tab-bar', value: '76px' },
  { name: 'bp-mobile-max', cssVar: '--bp-mobile-max', value: '640px' },
  { name: 'bp-tablet-min', cssVar: '--bp-tablet-min', value: '641px' },
  { name: 'bp-tablet-max', cssVar: '--bp-tablet-max', value: '860px' },
  { name: 'bp-desktop-min', cssVar: '--bp-desktop-min', value: '861px' },
]
