# Signal native fonts

Promoted on 2026-11-13 from the reviewed `web-demo/signal/assets/fonts/` assets.
Only `archivo-display-900.ttf` and `plex-medium.ttf` are included here, along with their OFL licenses. Runtime families: SignalDisplay and SignalMono. Font bytes are unchanged; the original source, license and hashes are recorded below. Other files described in the original manifest remain in the web demo only.

## Original web provenance

# Signal preview fonts

Downloaded on 2026-10-23 for the standalone VShop web prototype. These assets
are not imported by the Expo/native runtime. No song, lyrics, video frames or
other media from the reference project are included.

All four TTF files are byte-for-byte copies from
[`mexicat/pdoom-video` at `fa164b74fd0b26a99375715b619c55b4a0fb3d05`](https://github.com/mexicat/pdoom-video/tree/fa164b74fd0b26a99375715b619c55b4a0fb3d05/app/public/fonts).
Only their local filenames changed; their font data and internal names did not.
The reference's [font generation script](https://github.com/mexicat/pdoom-video/blob/fa164b74fd0b26a99375715b619c55b4a0fb3d05/analysis/make_fonts.py)
creates the static Archivo and Cormorant instances without subsetting glyphs.

| Local file | Source path under reference commit | CSS face | Bytes |
| --- | --- | --- | ---: |
| `archivo-display-900.ttf` | `app/public/fonts/Archivo-w750-900.ttf` | `Archivo Display`, normal, weight 900; static width 75% | 120588 |
| `plex-regular.ttf` | `app/public/fonts/src/IBMPlexMono-Regular.ttf` | `IBM Plex Mono`, normal, weight 400 | 135580 |
| `plex-medium.ttf` | `app/public/fonts/src/IBMPlexMono-Medium.ttf` | `IBM Plex Mono`, normal, weight 500 | 136704 |
| `cormorant-italic.ttf` | `app/public/fonts/CormorantItalic-400.ttf` | `Cormorant Garamond`, italic, weight 400 | 454392 |

Font payload total: **847264 bytes**. Each face is loaded from local files by
the web stylesheet; no remote font service or font package is required.

## Licenses and authorship

All fonts retain the **SIL Open Font License 1.1**. The reference project's MIT
license does not replace their licenses. Keep these notices beside the assets
when distributing the prototype:

- `OFL-Archivo.txt`: Copyright 2020 The Archivo Project Authors. Copied from
  [`app/public/fonts/src/OFL.txt`](https://github.com/mexicat/pdoom-video/blob/fa164b74fd0b26a99375715b619c55b4a0fb3d05/app/public/fonts/src/OFL.txt).
- `OFL-IBMPlexMono.txt`: Copyright 2017 IBM Corp.; Reserved Font Name **Plex**.
  Copied from
  [`google/fonts/ofl/ibmplexmono/OFL.txt`](https://github.com/google/fonts/blob/e7db6ca603fd4862010383ff17ffd6cc4ffac1c0/ofl/ibmplexmono/OFL.txt).
- `OFL-CormorantGaramond.txt`: Copyright 2015 The Cormorant Project Authors.
  Copied from
  [`google/fonts/ofl/cormorantgaramond/OFL.txt`](https://github.com/google/fonts/blob/e7db6ca603fd4862010383ff17ffd6cc4ffac1c0/ofl/cormorantgaramond/OFL.txt).

Google Fonts license snapshot: `e7db6ca603fd4862010383ff17ffd6cc4ffac1c0`.
These are original/previously instanced font files, not new modified fonts.

## Integrity

| File | SHA-256 |
| --- | --- |
| `archivo-display-900.ttf` | `E544DC863D11D50B6B159F2459204B4F994FECF46F75D428C8EBFC118CC9E00F` |
| `plex-regular.ttf` | `6A3412F058C7D8DFD9170C41E85ADE48E5156ECB89356110CA57A0A27734AF46` |
| `plex-medium.ttf` | `A9B4C49BB299E05B5F6C481E7FB5E78943D2793249A0C8874AB574A2D1EA6755` |
| `cormorant-italic.ttf` | `272BAE4BECDD77C6F8CF3A252A775212B88C1C8C5A28A0CF8EF799D6887CACDA` |
| `OFL-Archivo.txt` | `108B4E57C9C796D3D38D0428CA7EE39DE47AD93187302718D9B2D8864B9B716B` |
| `OFL-IBMPlexMono.txt` | `7E6B2818EDBD8F6A01AE80641CC8F16A51080D08FB4E532BE3A0B6F74ADB07DA` |
| `OFL-CormorantGaramond.txt` | `60700D351CAC4650C51F3F9DB318D2A420F8B45052DBA2715EB5FEC41F0F6956` |

## Vietnamese coverage check

The actual downloaded TTF `cmap` tables were parsed offline for
`CỬA HÀNG BỘ SƯU TẬP CHỢ ĐÊM HỒ SƠ Vũ khí yêu thích`: **no missing glyphs** in
any of the four faces. This checks character coverage, not rendered shaping,
line fit or device appearance; browser screenshots and font loading are
verified separately by the prototype's UI review.
