# Verify custom canvas clips

1. Run the focused viewport, Fit and interaction suites under the pinned Node/pnpm and Chromium versions. Include a polygon control, a narrow curved notch, an enclosed hole and valid and invalid local SVG references.
2. Use the built strict-CSP canvas fixture. Test capture-time clipping, then change only a source path at rest and read the raw accessibility tree before interacting. Confirm the same native action disappears and returns, with no host-only requests.
3. Activate Reveal and Follow on visible, clipped, unverified and unpositioned named destinations. Capture every request and verify focus ownership and host scroll under rejection, acceptance and cancellation.
4. Run the pinned small and larger canvas benchmark and record the baseline and candidate timing on matching geometry and runtime inputs. Run required hosted CI before landing.
