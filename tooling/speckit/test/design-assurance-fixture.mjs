const categories = ["public-api", "build-packaging", "stories-visual-accessibility", "mutation",
  "manifest-registration", "governance-evidence", "dependencies-ownership", "docs-consumers"];
export function sampleAssurance(base) {
  return {
    schema:"ocelle-design-assurance/v1", base, scope:"synthetic fixture", discovery:"synthetic consumer search",
    invariants:[{id:"INV-001", ...Object.fromEntries(["rule","authority","enforcement","transitive","exceptions",
      "positive","negative","error","lifecycle"].map(k=>[k,"synthetic invariant evidence"]))}],
    impact:categories.map((id,i)=>({id,status:i===0?"impacted":"not-applicable",evidence:"synthetic search",
      obligations:i===0?[{id:"IMP-001",consumer:"fixture public entry",baseline:"fixture baseline",source:"source.txt:1",
        decision:"preserve",decisionEvidence:"fixture FR-001",verification:"Compare fixture baseline"}]:[]})),
    assumptionScope:"synthetic assumption discovery", assumptions:[]
  };
}
