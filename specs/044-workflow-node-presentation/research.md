# Research — Compact workflow node cards

- Reuse the native selection button and existing element-reference naming. Existing Button and Workflow Node are better precedents than adding a second control over the card surface.
- Reuse the library icon registry and the decorative `ocelle-icon` convention. Use `iconOf` to omit the square when a runtime name does not resolve.
- Use an optional `type-label` for presentation-specific provider wording, with `kind` as its default. This lets a host keep its semantic kind and display a short provider name.
- Use existing semantic background tokens for neutral, accent, info, success and warning. Theme-dependent color remains supplementary to type text and the icon.
