# T008 stock Accessibility recovery failure

GitHub Actions run 47510918655 attempt 1 job 145645751870 used recovery carrier `3bc36b4e462e3df9fea0938d1c2541f4556c3689` and workflow blob `701af9857de2db3bc9c6b317f6ef170d5cc00f1f`. The bound subject was `a7b3b757e825742dfc8e8e1aca6fbeeb4c56e2b2`, tree `2d9e99658d4a6d875b9d14f208d7f52d0892e624`, with main, archive, mission and peer refs matching the recovery contract at bind time.

The unmodified stock Accessibility command exited 1 after auditing 840 story-theme runs. It reported exactly two serious label-content-name-mismatch findings, both on `a[href$="#settings"]` in the divider-at-end story, one in light and one in dark. The source renders the visible text `Se` and supplies `aria-label="Settings"` for this link. The successful-outcome browser and final ref check steps were skipped. This evidence diagnoses the failure and awards no green verdict.

The provider diagnostic ZIP 15929016996 has 14,542 bytes and SHA-256 `f88eba79016f098429114919ba84d252260fc1a55f3528c56b6695a7e79ce9c8`. All seven producer-listed checksums match. The complete native stdout, stderr and exit are retained within it. The original decoded job log SHA-256 is `06f0ef86fd3f9055cbc1c3f8d4fd5f179cbcda1ddb68ced8b81e2b223809ad8b`.

[Official job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47510918655/job/145645751870)
