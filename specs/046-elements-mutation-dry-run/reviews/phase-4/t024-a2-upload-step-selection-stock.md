# T024 upload-step selection focused stock proof

The reviewed wrapper exited zero on private tests-only candidate `5ee87efbea65be3ba54402288ea21b7e2ca964ba`. The actual stock Gates report passed all 110 exact names in the provenance file without skips, failures or runtime errors. It includes the three new upload-step selection cases and retains all 107 previously verified names.

The corrected preflight independently resolved `5b47bcdf3f8d8ba9f696b7d41bb56ecdccf24e72` with ordered parents `bba4a28db59585c8eebb9ee4ab8c306666359428` and `d4d2b4287046559e420dfdecde300150094efd8d` and the public head tree. Offline setup, the stock command and supervisor each exited zero. Input blobs, live refs, sparse selection and package metadata matched before and after the run. The supervisor drained its processes and cleanup removed the private checkout and runtime. [Machine receipt and raw hashes](t024-a2-upload-step-selection-stock.json).

Fresh canonical replay and required hosted checks are separate.
