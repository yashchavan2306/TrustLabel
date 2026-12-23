# Frontend design spec (approved). Build exactly this.

Names, brands and numbers in the design are placeholders; real content comes from the API.

## 1. Principles

- Calm, professional, colourful but never alarming. Colour labels a STATE; it never gives a verdict. No good-or-bad scoring, no stars, no grades.
- Colour is never the only signal: every status has a text label, and allergen states also differ by icon or outline.
- Flat colour blocks only. No gradients, no glow. One soft shadow is allowed on the mobile scan card.
- Mobile-first, fluid layouts, three layouts: desktop (861px and up), tablet (641-860px, stacked, top bar), mobile (640px and below: navy header band + bottom tab bar, top bar hidden).

## 2. Tokens (tailwind.config and CSS variables; never hard-code hex in components)

| Token         | Value               | Use                                             |
| ------------- | ------------------- | ----------------------------------------------- |
| ink           | #14213D             | primary text, navy bands, scan card             |
| ink-2         | #2A3B66             | chips on navy                                   |
| text-2        | #2F3A52             | secondary body text                             |
| muted         | #4F5B76             | captions, placeholders (14px)                   |
| page          | #F3F6FB             | page background                                 |
| card          | #FFFFFF             | cards                                           |
| border        | #DDE3F0             | card border (1px)                               |
| divider       | #E8ECF5             | row separators                                  |
| indigo        | #3D4FE0             | links, active nav, secondary button, focus ring |
| indigo-tint   | #E4E9FE             | desktop hero band, active tab pill, indigo tile |
| indigo-wash   | #EEF0FD             | personal compatibility card background          |
| hero-border   | #C9D2EE             | search field border on hero                     |
| saffron       | #FCA311             | the single primary button per view (text ink)   |
| on-dark-muted | #B9C3E3             | secondary text on navy                          |
| on-dark-soft  | #C9D2EE and #DCE3F7 | text on navy cards and chips                    |
| on-dark-line  | #6F7FB5             | outline button border on navy                   |

Status chips (background / text): amber #FFE9BF / #6B4400, teal #D5F2EC / #0B5A4D, coral #FFDCD2 / #8A2410, slate #E6EAF2 / #2F3A52, violet #E6DEFB / #43298A, dashed = white background, 1px dashed #4F5B76, text #2F3A52, ink = #2A3B66 / #DCE3F7.
Tiles (background / icon box / icon colour): amber #FFF0D1 / #FCA311 / ink, coral #FFE3DB / #E4572E / white, indigo #E4E9FE / #3D4FE0 / white, teal #D9F3EE / #0F9D8A / white.
Thumbnail placeholders: #FFD99A, #BFE9DF, #D8CCF7.

## 3. Type

Headings: Sora 600. Body: Inter 400/500/600. Self-host with @fontsource packages (check current docs), system-ui fallbacks.
Sizes: mobile home h1 28; mobile report h1 21; desktop home h1 46 (line-height 1.1); desktop report h1 32; section h2 16 mobile and 18-22 desktop; body 15; caption 14 (muted); chip 12 (line-height 18, padding 2px 10px, weight 500); tile value 17 weight 600; tile label 14.

## 4. Shape and spacing

Radii: cards and tiles 18, desktop scan card 24, buttons 12, inputs 12-14, thumbnails 14, icon boxes 12, chips 99, navy header band bottom corners 28 on mobile (0 on desktop).
Container: max-width 1160, horizontal padding 32 (20 at 860px and below). Card padding 20 (16 on mobile). Gaps: 16 (tiles, small cards), 24 (stacked cards), 32 (page columns). Rows: padding 12px 0, 1px top divider, label left and chip right.
Buttons: primary = saffron background, ink text, weight 600, height 48 (52 for the scan button), radius 12. Secondary = white background, 1px indigo border, indigo text, height 44. On navy: outline = transparent, white text, border on-dark-line. Minimum touch target 44px. Focus ring: 2px indigo outline, 2px offset.

## 5. Icons

lucide-react, strokeWidth 2: scan (ScanLine), search (Search), home (House), compare (ArrowLeftRight), profile (User), back (ChevronLeft), nutrition (Droplet), allergens (TriangleAlert), ingredients (List), data (Info). Decorative icons are aria-hidden.

## 6. Components (src/components/ui)

Chip (amber, teal, coral, slate, violet, dashed, ink), Card, Tile (variant + icon + label + value), Row (label + Chip), Button (primary, secondary, onDark, link), Field (label + input), Skeleton, IconBox, StatusNotice. All driven by tokens.

## 7. Screens

### Desktop home

Top bar (white, 1px bottom border, padding 14 32): logo square 30px indigo radius 9 + 'Food Intelligence' (Sora 17); links Home (active: indigo, 600), Compare, History, Profile; 'Sign in' secondary button.
Hero band (background indigo-tint, padding 56 0), two columns 1.15fr / 1fr, centre aligned. Left: h1 'Know what is on the label'; paragraph (18px, text-2, max 520): 'Scan a barcode to see the ingredients, nutrition and declared allergens, with the data source and what is missing.'; search field (height 52, white, border hero-border, radius 14, search icon, placeholder 'Search a product or brand'). Right: navy card (radius 24, padding 32): h2 'Scan a barcode' (white 22), text 'Use your camera, or type the number printed under the bars.' (on-dark soft), label 'Barcode number', input (height 52, white, placeholder 8901234567890), buttons side by side: saffron 'Open scanner' and outline 'Look up'.
Below: 'Recent scans' (h2 20) as a 3-column grid of cards (thumb 56, name weight 500, brand muted, status chip on the right). 'How it works' (h2 20): 3 step cards with a 36px number badge (1 background #FFE9BF text #6B4400, 2 background #E4E9FE text #2F3FB5, 3 background #D5F2EC text #0B5A4D), bold title and muted line: 'Scan' / 'Scan the barcode or type the number.'; 'Read the label' / 'See ingredients, nutrition and allergens.'; 'Check yours' / 'Add your allergies for a personal check.'

### Mobile home

No top bar. Navy header (padding 32 20 60, bottom radius 28): 'Welcome back' (13, on-dark-muted), h1 'Check a label' (28, white), search field (height 50, white, radius 14). The scan card overlaps the header by 36px: white card, shadow 0 6px 18px rgba(20,33,61,.08), icon box 44 (background #FFE9BF, icon #8A5200, scan icon), h2 'Scan a barcode' 18, caption 'Camera or manual entry', full-width saffron button 'Open scanner' (52), centred indigo link 'Enter barcode instead'. Then 'Recent scans' (16) in one card with rows (thumb 44). Fixed bottom tab bar (height 76, white, top border): Home, Compare, Profile; the active tab is indigo 600 with an indigo-tint pill (padding 4 16) behind the icon.

### Desktop product report

Top bar as above. Navy band (padding 32 0 88): breadcrumb 'Home / Product' (14, on-dark-muted); row: thumb 96, h1 32 white (product name), brand and size (on-dark-muted), two ink chips (source name, 'Updated N days ago'); right side buttons: 'Add to compare' (onDark outline) and 'Scan another' (saffron).
Label Snapshot: 4 Tiles in one row, pulled up 56px over the band: Nutrition (amber, Droplet), Allergens (coral, TriangleAlert), Ingredients (indigo, List), Data completeness (teal, Info). Below, two columns 1.15fr / 1fr with 24px gaps. Left: Nutrition card 'Nutrition, per 100 g' (use the basis from the data) with rows and chips, then the link 'Why these appeared' (expands the evidence for each finding); Ingredients card with the source text and a dashed chip per unmatched term. Right: Allergens card 'Allergens on the label' with rows; Personal compatibility card (1px dashed indigo border, indigo-wash background): caption 'Personal compatibility', h3 result, one-line reason, secondary button 'Update my allergies'; Data quality card listing missing fields in plain language. Footer line (muted): 'Information from label data. Not medical advice or a safety guarantee. Missing data is not zero.'

### Mobile product report

Navy header (padding 28 20 56, bottom radius 28): back chevron + 'Product'; thumb 72, h1 21 white, brand (13), ink chips. Tiles in a 2x2 grid pulled up 28px. Then single-column cards in this order: Nutrition, Allergens, Personal compatibility, Ingredients, Data quality, limitations line. Bottom tab bar as on home.

## 8. Mapping API data to UI (never invent states)

- Nutrition finding status: above_threshold -> amber 'Above threshold'; within_threshold -> teal 'Within threshold'; not_available -> slate 'Not available'.
- Allergen state: contains -> coral 'Contains'; may_contain -> amber 'May contain'; not_declared -> slate 'Not declared'; unknown -> dashed 'Unknown'; conflicting -> violet 'Conflicting'.
- Personal result: match -> coral chip 'Match'; cannot_confirm -> the dashed indigo card with 'Cannot confirm' (never reassuring); no_match_found -> slate 'No match found in available data'.
- Data quality: complete -> teal 'Complete'; partial -> amber 'Partial data'; poor -> slate 'Limited data'.
- Tile values: Nutrition 'N above threshold' or 'Not available'; Allergens 'Contains <names>', or 'Allergens unknown' when unknown; Ingredients 'N unmatched term(s)' or 'All terms matched'; Data 'Partial, N missing' or 'Complete'.
- null values anywhere render 'Not available'. Show the measurement basis and data source. If assessment.status is not_scored, show no score.
- Never use the words safe, healthy, harmful, toxic, allergen-free or good for you.

## 9. Behaviour and quality

- Check at 360, 390, 768, 1280 and 1440 px: no horizontal scroll, no clipped text, tiles collapse 4 to 2 columns at 860px and below.
- Accessibility: contrast at least 4.5:1, real buttons and links, labelled inputs, visible focus, aria-live for async results, respect prefers-reduced-motion.
- States for every data view: loading (skeletons shaped like the final layout), empty, not found, invalid barcode, stale (amber notice with fetched date), API error with retry, partial data.
