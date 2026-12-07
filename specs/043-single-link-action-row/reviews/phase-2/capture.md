# Record state capture

Both pinned engines agreed on the eight new 1280 × 800 images for the four record stories. The isolated capture job took 138 seconds. The capture used source commit `147b916c4788952755d1c2e3a34839ea30ef3c14`. The uploaded bytes and captured manifest were independently checked before ingestion. The integrated tree contains 870 tracked light and dark baseline PNGs, and Storybook built 435 stories.

[Scoped capture](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46545185635) · [Artifact verification](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46545855781) · [Measured Storybook inventory](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46545399037/job/142294672724)

Chromium exposed a trailing space in each rendered link name from the indented story template. The story now joins its elements without inter-slot whitespace. All four built iframe tests passed after that correction, and Docker and Podman reproduced the exact eight PNGs with zero baseline changes. The independent ordinary and strict package runs passed 97 and 88 tests respectively. The repository Axe run found zero serious or critical issues across 870 story-theme runs and retained all 132 existing exceptions.

[Built preview and byte-identical recapture](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46546793449) · [Ordinary and packaged browser verification](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46546564037) · [Repository Axe](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46545399037/job/142294672206)

The revised source reproduced the same eight images on both pinned engines with zero file changes. [Latest pinned capture check](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46553082186)
