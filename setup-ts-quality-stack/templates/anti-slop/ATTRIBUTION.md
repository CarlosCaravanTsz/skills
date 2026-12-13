# Attribution

Eight files here are byte-identical copies of rule sources from
[K-Mistele/anti-slop](https://github.com/K-Mistele/anti-slop) at commit
`82550e3682368fc31b4490c3891f6c6c8e07436c` (11 Dec 2026), MIT license. That repository is a fork of
[dmmulroy/anti-slop](https://github.com/dmmulroy/anti-slop). [LICENSE](./LICENSE) is its license file
(Copyright (c) 2026 Dillon Mulroy). Keep it next to these files. The skills repository has no root license,
so the license lives in this folder.

| Vendored file | Upstream path | SHA-256 |
| --- | --- | --- |
| `effect/rules/no-unbounded-retry.ts` | `src/effect/rules/no-unbounded-retry.ts` | `e9dacacdea16e83faa77cd573857a6100182546fca05b4ae68377d8df26bd920` |
| `effect/rules/require-cause-when-narrowing.ts` | `src/effect/rules/require-cause-when-narrowing.ts` | `05469d7a8a55d9d21b1b806bf91809ae3531bda3318c51f16061957491e83336` |
| `effect/rules/throw-in-effect-gen.ts` | `src/effect/rules/throw-in-effect-gen.ts` | `d5b9a6c6bb5b5ca98eab1d133e9ea7955ff06099409c5b428de5d287ced03aa8` |
| `effect/rules/no-ordie-in-service-construction.ts` | `src/effect/rules/no-ordie-in-service-construction.ts` | `9574fce92a5af3dcd3691885595eb902d7fbdc5d715e46871604b1328d29f5d1` |
| `effect/rules/no-service-parameters.ts` | `src/effect/rules/no-service-parameters.ts` | `403e1d852f620bd43ef444939c9e89e219f56660afd5f463a80b4114219c64a3` |
| `effect/rules/prefer-yield-service.ts` | `src/effect/rules/prefer-yield-service.ts` | `a0753c2833ee6086b01e5d2ccb7c34a915e122768566606ee7285547253a7b17` |
| `effect/shared/effect-modules.ts` | `src/effect/shared/effect-modules.ts` | `e7a4b411946e27a2508134deec4a6ce82b20678bc9dad40b1bed2b8ae3ecf877` |
| `rules/no-reprovide-ambient-service.ts` | `src/rules/no-reprovide-ambient-service.ts` | `00cde3de250b156d8af567c5f33e753d362081e02e4e1d0d8220a2bc12d2365a` |

`index.ts` and `effect/index.ts` are written for this skill. They register only the files above and omit
upstream's `withModes` wrapper (`mode: "changed"`), Jev rules and diff rules.

Upstream ports, as stated in the upstream file headers and README:

- `no-unbounded-retry.ts` is ported from [cevr/effect-oxlint](https://github.com/cevr/effect-oxlint)
  `noUnboundedRetry` (`oxlint-plugin-effect` 0.32.4, MIT per its npm metadata).
- `throw-in-effect-gen.ts` is ported from [mpsuesser/enfect](https://github.com/mpsuesser/enfect)
  `throw-in-effect-gen` (`@enfect/oxlint` 0.10.0, MIT, Copyright (c) 2026 Marc Suesser).

Verify a vendored copy: `cd tools/oxlint/anti-slop && sha256sum -c UPSTREAM.sha256`. To update, diff upstream at a newer commit,
rerun the probes in `references/toolchain-notes.md#adopted-effect-rules` and update this table.
