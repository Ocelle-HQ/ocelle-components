# T029 SVG ellipse physical sensitivity

The exact test-only candidate `71f952a70318c1fe601c1f0558e8f60307e163fd` passed the named SVG ellipse case before and after the single source substitution. The substituted arm changed the `"cx"` lookup at source line 720 to `""`, matching historical ID 98 from the [hosted diagnostic](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47468080936/attempts/1).

The edited arm failed only the final measured containment assertion. The earlier native paint and computed ellipse assertions passed, and the exterior outline remained outside. Measured containment changed from `[true,false]` to `[false,false]`. Each arm had 117 skips.

Independent review re-derived exact edited bytes from the official ZIP and matched the reports, source restoration, process drainage, original clean checkout and unchanged live refs. The private terminal record SHA-256 is `f222d3ce04d93b2b2e68cf60db7ddeb1e84505c16daba54046682558fbe0d7ae`. This is a local physical witness. The archived native `NoCoverage` record and required CI remain distinct.
