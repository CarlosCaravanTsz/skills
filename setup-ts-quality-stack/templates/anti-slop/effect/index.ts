// Written for this skill, not copied from upstream. Registers only the vendored Effect rules.
import { eslintCompatPlugin } from "@oxlint/plugins"

import { noOrDieInServiceConstructionRule } from "./rules/no-ordie-in-service-construction.ts"
import { noServiceParametersRule } from "./rules/no-service-parameters.ts"
import { noUnboundedRetryRule } from "./rules/no-unbounded-retry.ts"
import { preferYieldServiceRule } from "./rules/prefer-yield-service.ts"
import { requireCauseWhenNarrowingRule } from "./rules/require-cause-when-narrowing.ts"
import { throwInEffectGenRule } from "./rules/throw-in-effect-gen.ts"

export default eslintCompatPlugin({
  meta: { name: "anti-slop-effect" },
  rules: {
    "no-ordie-in-service-construction": noOrDieInServiceConstructionRule,
    "no-service-parameters": noServiceParametersRule,
    "no-unbounded-retry": noUnboundedRetryRule,
    "prefer-yield-service": preferYieldServiceRule,
    "require-cause-when-narrowing": requireCauseWhenNarrowingRule,
    "throw-in-effect-gen": throwInEffectGenRule,
  },
})
