# PR #149 repeated exact-plan Chromium control

The second PR #149 control ran on `9c7bc0ce` at synthetic checkout `b3414de7028bdcaaf7534912699708d1f39b54b8`. Independent review matched all 430 ordered plan identities across six shards to the preceding exact PR #149 control. The plan retained list-detail at shard 1 index 17 with the same project and source blob. [Plan artifact 15917733446](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47485390763/artifacts/15917733446) is 5,122 bytes with SHA-256 `f08da80ea8cf66a39ccaf08acc66e232e5a9b181776564825d24709d02a1c982`.

The [exact shard](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47485390763/job/145565879209) passed all 1,701 tests and had all 66 planned files, with no pending tests in list-detail or file and runner errors. The affected file passed the same 55 ordered historical case names in 28.199 seconds. Its ordered case-name digest is `9d0241f6dc61837e35cc7e609f33841ca28eb3c02996d8a37f3086db91810572`. [Result artifact 15919095786](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47485390763/artifacts/15919095786) is 40,221 bytes with SHA-256 `e311140605c5ed106f2fcf16b91bcb07cf1a44c079540f408013fac4a934ac12`.

The #97 symptom did not recur in this later matched-plan observation. The original historical shard had a different workload, and its worker-lifecycle failure remains unexplained.
