# Stock product checks on the corrected candidate

The six jobs below ran on the exact GitHub merge candidate `65479d515baa884e2633f1e1aa2ad1a9adb94d30`. The provider log for each job records that checkout and its stock summary.

Storybook built 448 stories, and all 896 light and dark captures matched in Docker and Podman. Accessibility checked the same 896 story-theme runs and found zero serious or critical violations. Strict CSP checked 94 files, the custom-elements manifest checked 52 elements, and the sandbox path check scanned 7,979 tracked files. All three checks reported zero findings.

[Required CI](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47726526222)
