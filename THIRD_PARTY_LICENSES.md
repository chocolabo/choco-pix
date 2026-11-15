# Third-party licenses

This inventory is based on `package.json` and `package-lock.json` (lockfile version 3), checked on 15 November 2026. The lockfile contains 364 package entries, including optional platform-specific packages. Every entry has a declared `license` field. Counts below are lockfile entries, not a count of unique upstream projects. Recheck the lockfile and upstream package notices whenever dependencies are updated. This document is an inventory, not legal advice.

| Package | License | Purpose |
| --- | --- | --- |
| Astro | MIT | Framework |
| @lucide/astro | ISC | Lucide icons |
| @astrojs/check | MIT | Diagnostics |
| @astrojs/sitemap | MIT | Sitemap generation |
| @astrojs/rss | MIT | RSS feed generation |
| exifr | MIT | EXIF metadata extraction |
| PhotoSwipe | MIT | Lightbox |
| @fontsource/kosugi-maru | Apache-2.0 | Japanese web font (Kosugi Maru) |
| @fontsource-variable/montserrat | OFL-1.1 | Latin web font (Montserrat) |
| Sharp | Apache-2.0 | Image processing |
| TypeScript | Apache-2.0 | Type checking |

Font license texts are included in the published site at:

- Kosugi Maru (Apache License 2.0): `/licenses/Apache-2.0.txt`
- Montserrat (SIL Open Font License 1.1): `/licenses/OFL-1.1-Montserrat.txt`

Attribution:

- Kosugi Maru: Copyright 2010 The Kosugi Maru Project Authors
- Montserrat: Copyright 2024 The Montserrat.Git Project Authors

The direct-dependency table above is supplemented by the lockfile-wide audit below.

## npm dependency license audit

The following counts are based on the SPDX license expressions declared in the lockfile. Combined expressions are shown separately.

| SPDX license expression | Lockfile entries |
| --- | ---: |
| MIT | 285 |
| Apache-2.0 | 18 |
| ISC | 15 |
| MPL-2.0 | 12 |
| LGPL-3.0-or-later | 10 |
| BSD-2-Clause | 8 |
| BSD-3-Clause | 4 |
| BlueOak-1.0.0 | 3 |
| Apache-2.0 AND LGPL-3.0-or-later | 3 |
| Apache-2.0 AND LGPL-3.0-or-later AND MIT | 2 |
| CC0-1.0 | 2 |
| 0BSD | 1 |
| OFL-1.1 | 1 |

### Additional transitive and platform-specific notices

These packages are in the lockfile in addition to the direct dependencies listed above. Platform-specific packages marked optional are selected by the package manager for the target operating system and CPU; they are not all installed together.

- **MPL-2.0:** `lightningcss@1.33.0` and its optional platform packages: `lightningcss-android-arm64`, `lightningcss-darwin-arm64`, `lightningcss-darwin-x64`, `lightningcss-freebsd-x64`, `lightningcss-linux-arm-gnueabihf`, `lightningcss-linux-arm64-gnu`, `lightningcss-linux-arm64-musl`, `lightningcss-linux-x64-gnu`, `lightningcss-linux-x64-musl`, `lightningcss-win32-arm64-msvc`, and `lightningcss-win32-x64-msvc` (all version `1.33.0`). See the [MPL 2.0 text](https://www.mozilla.org/en-US/MPL/2.0/).
- **LGPL-3.0-or-later:** the optional `@img/sharp-libvips-*` packages, version `1.3.4`, for Darwin, Linux, and Linux musl architectures. These are prebuilt libvips binaries used by Sharp. See the [GNU LGPL 3.0 text](https://www.gnu.org/licenses/lgpl-3.0.html).
- **Apache-2.0 AND LGPL-3.0-or-later:** optional `@img/sharp-win32-arm64`, `@img/sharp-win32-ia32`, and `@img/sharp-win32-x64` (version `0.35.5`).
- **Apache-2.0 AND LGPL-3.0-or-later AND MIT:** the optional nested `@img/sharp-wasm32@0.35.5` packages under `@img/sharp-freebsd-wasm32` and `@img/sharp-webcontainers-wasm32`.
- **BlueOak-1.0.0:** `common-ancestor-path@2.0.0`, `lru-cache@11.5.3`, and `sax@1.6.1`. The license requires recipients to receive the license text or a link; this inventory provides the [Blue Oak Model License 1.0.0](https://blueoakcouncil.org/license/1.0.0).

The `@img/sharp-libvips-linux-x64@1.3.4` package notice also lists licenses for third-party libraries bundled inside its prebuilt binary, including LGPLv3, MPL 1.1, BSD-family, MIT, zlib, and other notices. The package's own component-level notice is the authoritative list for that binary; see the [package's published license information](https://www.npmjs.com/package/@img/sharp-libvips-linux-x64/v/1.3.4). The top-level SPDX value in the lockfile does not enumerate each library bundled inside the binary.

Sharp/libvips and Lightning CSS are build-time dependencies in this project. The repository does not commit `node_modules` or platform binaries; they are fetched by npm during installation. The static site output does not include those executables. If you redistribute an installed `node_modules` tree or the native binaries themselves, retain the package-specific notices and review the corresponding license/source requirements for that distribution.

## Sample images

The following sample photographs are stored in `src/images/samples/` in WebP format and are listed here for license and source tracking. Their original Wikimedia Commons file pages are linked for provenance. Each corresponding Wikimedia Commons file page identifies the image as being available under the Creative Commons CC0 1.0 Universal Public Domain Dedication.

| File | Original source | License |
| --- | --- | --- |
| `Alone_in_the_unspoilt_wilderness_(Unsplash).webp` | [Wikimedia Commons](<https://commons.wikimedia.org/wiki/File:Alone_in_the_unspoilt_wilderness_(Unsplash).jpg>) | CC0 1.0 |
| `Zapata_Falls,_United_States_(Unsplash).webp` | [Wikimedia Commons](<https://commons.wikimedia.org/wiki/File:Zapata_Falls,_United_States_(Unsplash).jpg>) | CC0 1.0 |
| `Wild_angelica_-_first_bud.webp` | [Wikimedia Commons](<https://commons.wikimedia.org/wiki/File:Wild_angelica_-_first_bud.jpg>) | CC0 1.0 |
| `Clitoria_ternatea.webp` | [Wikimedia Commons](<https://commons.wikimedia.org/wiki/File:Clitoria_ternatea.jpg>) | CC0 1.0 |
| `Fox_by_a_field_(Unsplash).webp` | [Wikimedia Commons](<https://commons.wikimedia.org/wiki/File:Fox_by_a_field_(Unsplash).jpg>) | CC0 1.0 |
| `CN_Tower,_Toronto,_Canada_(Unsplash_DJ_kOgH5u0o).webp` | [Wikimedia Commons](<https://commons.wikimedia.org/wiki/File:CN_Tower,_Toronto,_Canada_(Unsplash_DJ_kOgH5u0o).jpg>) | CC0 1.0 |
| `California_Street,_San_Francisco,_United_States_(Unsplash).webp` | [Wikimedia Commons](<https://commons.wikimedia.org/wiki/File:California_Street,_San_Francisco,_United_States_(Unsplash).jpg>) | CC0 1.0 |
| `At_Wollaton_Hall_2023_046.webp` | [Wikimedia Commons](<https://commons.wikimedia.org/wiki/File:At_Wollaton_Hall_2023_046.jpg>) | CC0 1.0 |
| `Rocky_Mountain_chocolates.webp` | [Wikimedia Commons](<https://commons.wikimedia.org/wiki/File:Rocky_Mountain_chocolates.jpg>) | CC0 1.0 |
| `Pancake_Breakfast_(Unsplash).webp` | [Wikimedia Commons](<https://commons.wikimedia.org/wiki/File:Pancake_Breakfast_(Unsplash).jpg>) | CC0 1.0 |

CC0 does not require attribution, but the original source links are retained here for provenance. For the Unsplash-origin files listed above, the Wikimedia Commons file pages identify them as having been published before 5 June 2017 under the former CC0 license. This statement applies only to those specific files and should not be generalized to newer Unsplash uploads.

