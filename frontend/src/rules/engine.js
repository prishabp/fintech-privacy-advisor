import { Engine } from "json-rules-engine"
import rules from "./rules.json"

export function createRulesEngine() {
  const engine = new Engine()

  rules.forEach(rule => {
    engine.addRule(rule)
  })

  return engine
}
