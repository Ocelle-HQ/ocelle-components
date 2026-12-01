# Run inspection captures

The pinned Docker and Podman runs agreed on both 1280 × 947 images for `workflow-studio-run-inspection--journey`. The capture used the older mission checkout and the merged, scoped capture driver at `34c2fe11f9a68d1fde43b3f9d5dff13a29782bd5`. The driver was applied only to the hosted capture copy. Both uploaded files passed independent byte and Git identity checks before ingestion. The candidate built 421 stories and now tracks 842 light and dark PNGs.

[Scoped capture](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46552470191/job/142319082892) · [Artifact verification](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46552771665) · [Structured receipt](capture.json)

The first capture exposed an overlap of the two workflow cards. Chromium reproduced it at the real rendered bounds. Moving the review card below the interview and increasing the canvas height passed the new non-overlap assertion. The corrected captures replaced just the two run-inspection PNGs. The full affected plant and accessibility checks are required on the corrected layout.

[First Axe gate](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46549071921/job/142307400353) · [Built interactions after the locator corrections](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46550706696/job/142313004535)

The later run isolated the remaining contrast findings to the vertical connector's overlap with the card. The horizontal arrangement kept the same read-only edge and moved the connector beside both cards. A dedicated built audit found zero color-contrast violations or incomplete checks in both themes. All six built iframe cases and the ten original assertion identities cleared on the same captured source.

[Connector diagnosis](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46552124566) · [Both themes and behavior](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46552470191)

The full repository Axe run passed with zero serious or critical findings across 842 story-theme runs and retained all 132 existing exceptions. The separately seeded audit reported exactly the two expected unlabelled-button findings across 844 runs. [Repository and seeded Axe](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46552559132)
