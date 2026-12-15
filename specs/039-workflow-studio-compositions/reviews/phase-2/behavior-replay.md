# Run inspection browser verification

The canonical ten assertions replayed against the neutral scaffold and passed on `87466d5865ecaa6ac51e3843a63f7c255e59dd74`. Chromium exercised the in-process host, six real Storybook iframe cases and the strict-CSP fixture. The iframe tests locate the form's light-DOM controls in their actual native form and verify that the rendered controls belong to the open native dialog. Timeline checks follow each visible list item's assigned event.

The first changed-source Mutation pass reported 102 findings on the earlier host, before the geometry and in-process coverage corrections. The affected cases now also verify the accepted named evidence, status and semantic snapshot, the native save state, and Step and Back navigation in a narrow recipe. The exact changed-source gate must pass before review.

[Behavior replay and built checks](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46550706696) · [Earlier Mutation findings](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46548802491/job/142306466270) · [Structured receipt](behavior-replay.json)
