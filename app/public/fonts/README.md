# Fonts served by the site

| File | What it is | Licence |
|---|---|---|
| `OpenDyslexic-Regular.otf`, `OpenDyslexic-Bold.otf` | OpenDyslexic, unmodified | SIL Open Font License 1.1 — see `OpenDyslexic-OFL.txt` |
| `LexiCipher-BWGT-VF.ttf` | LexiCipher bottom-weight variable font; a copy of `fonts/output/LexiCipher-BWGT-VF.ttf` at the repo root | — |
| `RobotoFlex-VariableFont.ttf` | Roboto Flex | — |

## Where the OpenDyslexic files come from

Repository `antijingoist/opendyslexic`, commit
`1824da5c0e41dc3e13ffc7f3a636dcaf695d61b7`, folder `compiled/`.

| File | Bytes | SHA-256 |
|---|---|---|
| `OpenDyslexic-Regular.otf` | 175872 | `32f5840fb2bf844bdabafe372591ddfb9286e98117f5b21950aaf54ea856919a` |
| `OpenDyslexic-Bold.otf` | 184472 | `5d690ea4c87ccb0d5d5d81487826a395e9b20a6c1d606f1f262c060d2bef4f03` |

To refresh them, download the raw files (not the GitHub page that shows them):

```bash
curl -L -o OpenDyslexic-Regular.otf https://raw.githubusercontent.com/antijingoist/opendyslexic/1824da5c0e41dc3e13ffc7f3a636dcaf695d61b7/compiled/OpenDyslexic-Regular.otf
curl -L -o OpenDyslexic-Bold.otf https://raw.githubusercontent.com/antijingoist/opendyslexic/1824da5c0e41dc3e13ffc7f3a636dcaf695d61b7/compiled/OpenDyslexic-Bold.otf
```

`__tests__/lib/fontAssets.test.ts` fails if any file here is not a real font, or if app
source references a `/fonts/...` path that does not exist.
