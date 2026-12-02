# Brand assets

Optimised creatives for the site live in `public/brand/<client>/`, one folder per client, as WebP.
Originals (PNG, PDF) go in `brand-source/`, which is git-ignored and never deployed.

## Adding a file

1. Drop the original into `brand-source/`.
2. Convert it to WebP into `public/brand/<client-slug>/<what-it-is>.webp`:
   - logos and icons: lossless (`sharp(...).webp({ lossless: true })`)
   - cards, mockups, banners, posters: `quality: 80`, at most 1800px on the long side
3. Use lowercase, hyphenated names that say what the file is (`logo`, `icon`, `visiting-card`, `stall-banner`).
4. Reference it from code as `/brand/<client-slug>/<file>.webp`.

## Current files

| Client | Files |
| --- | --- |
| alusea | visiting-card |
| future-glass-house | logo (white wordmark), icon, visiting-card |
| kandangi-sarees | logo |
| meetmypets | logo, icon, tshirt-mockup, stall-banner |
| msr-properties | logo (used on /work) |
| pratyagra-silks | logo, visiting-card, stall-banner-big, stall-banner-small |
| suriya-valluvar-astrology | logo |
| truckbuck | logo (used on /work) |
| xlevelsup | wordmark, visiting-card, wall-posters/ (10 posters, named by headline) |

## Marketing videos

Reels live in `public/marketing/<client-slug>/` as `reel-<what-it-shows>.webm` (VP9, max 720px wide), each with a `.webp` poster of the same name.
Convert with: `ffmpeg -i in.mp4 -vf "scale='min(720,iw)':-2" -c:v libvpx-vp9 -crf 37 -b:v 0 -c:a libopus -b:a 64k out.webm`.
Add the slug to `REELS` in `components/service/MarketingView.tsx` to show it on /solutions/digital-marketing.

| Client | Reels |
| --- | --- |
| alusea | reel-window-showcase |
| sakthi-chains | reel-ring-collection |
| meetmypets | reel-every-pet-welcome, reel-cat-attention |
