# Operator decision: Sigstore access for the install-check inputs (030, phase 4)

Asked by the run, answered by the operator (multiple choice), 2026-11-30.

**Situation.** T049 needs two recorded `npm audit signatures --json` outputs, one passing and one failing.
npm always fetches Sigstore's TUF trust root from `tuf-repo-cdn.sigstore.dev`, and the cloud environment's network
policy refused that host (403), so the phase stopped before its red commit. The registry itself was reachable:
`semver@7.7.2` (with provenance) and `lodash@4.17.21` (without provenance) were verified by hand.

**Options asked:** allow the host / the operator supplies the outputs / redesign the check to use the registry keys
endpoint.

**Decision: allow the host.** `tuf-repo-cdn.sigstore.dev` was added to the environment's allowed hosts through an
approval card, and a request to it now returns 200. The two outputs are recorded for real. The failing one comes from
a deliberately tampered input (a tampered signature served by a local stub registry), and `fixtures.md` documents
that.
