# Local fonts

These Latin variable WOFF2 files are sourced from Fontsource 5.3.0 and loaded
with `next/font/local` from `src/app/layout.tsx`:

| Family | Fontsource package | Weight range | License |
| --- | --- | --- | --- |
| Inter | `@fontsource-variable/inter` | 300–900 | `OFL-Inter.txt` |
| Space Grotesk | `@fontsource-variable/space-grotesk` | 400–700 | `OFL-Space-Grotesk.txt` |
| JetBrains Mono | `@fontsource-variable/jetbrains-mono` | 400–700 | `OFL-JetBrains-Mono.txt` |

`figtree-wordmark-700.woff2` is Figtree (google/fonts, `ofl/figtree`) fixed at
weight 700 and cut to basic Latin plus the dotless "ı", for the text logo only
(components/brand/TextWordmark). License: `OFL-Figtree.txt`.

`rg-wordmark-400.woff2` and `rg-wordmark-600.woff2` are the Rental Garage logo
("Rental" 400 + "Garage" 600): Outfit (google/fonts, `ofl/outfit`) fixed at those
weights, cut to the letters of "RentalGarage" (about 3 KB each), renamed
"Rental Garage Wordmark", and in the 400 weight the R has no upright stick, like
the official logo. Built by `scripts/brand/build-rg-wordmark-font.py`.
License: `OFL-Outfit.txt`.

The Latin subset matches the previous Google Fonts configuration. Keep each
font's SIL Open Font License with its redistributed font files when updating
or replacing these assets.
