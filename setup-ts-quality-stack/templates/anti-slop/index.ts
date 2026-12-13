// Written for this skill, not copied from upstream. Registers only the vendored core rule.
import { eslintCompatPlugin } from "@oxlint/plugins"

import { noReprovideAmbientServiceRule } from "./rules/no-reprovide-ambient-service.ts"

export default eslintCompatPlugin({
  meta: { name: "anti-slop" },
  rules: {
    "no-reprovide-ambient-service": noReprovideAmbientServiceRule,
  },
})
