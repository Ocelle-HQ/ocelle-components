# T008 integrated stock both-engine Visual comparison

GitHub Actions run 47515401744 attempt 1 job 145659696912 passed on exact combined subject `48580fd146fb02800acaaa6334f31d840c000940` and tree `f92de991595c0ca5f12ba29f2569fd53d7323415`, based on committed Phase 2 base `dc1028234733773ff2b9faee26164d052920407b`. The carrier was `a9d9ae2274c008d90ca64a37eb3c282881a85658` and workflow blob `e13f14f1f75186d78a272b7d70083fea73791ca5`. All six live refs, including selection archive, matched before and after the stock gate. The tracked index, before/after status and nonignored untracked records agree with exact clean custody.

The ordinary stock `pnpm run gate:visual -- --engine both` returned zero and reported `visual: 840 captures match their baselines (docker+podman)`. The built index has the same 420 story IDs as the actual committed light/dark pair tree, including the corrected personal-rail story. Both actual Linux/amd64 image records were independently checked against the Git pin and its raw manifest. Both image IDs match OCI config digest `sha256:a0d7b2b49ffa0e99787a00b7ec2af46eca58020082713f002ca9f0f1cfd1a017`.

Official artifact 15931780549 has 420,239 bytes and SHA-256 `508ebde6c2bc8c473fd53d77829a9dc13025d9ae1d2f7aa2f907d0ed5fa5a4fd`. All 30 producer-listed checksums match. The full official decoded job log SHA-256 is `49662ebae7e7fda23fa62835151fa9d7e294489dd404f297812d67b9ddddf4c0`. This is supplemental phase evidence. The landing candidate's required CI remains separate.

[Official job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47515401744/job/145659696912)
