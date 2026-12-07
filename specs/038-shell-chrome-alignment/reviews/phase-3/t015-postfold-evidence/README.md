# Phase 3 post-fold canonical replay

The cold stock replay passed on folded review head `6f806232874407a0efbd3c6c5327b2564f9e7718`. The original phase base and RED producer map to `518c7814ad88e3c392bdb4598f50a54af8aa55bd` and `eb597196ae10e448a0a1dcd7730e14999efcd3ce`. The folded replay selected 10 RED files, four base files and 10 HEAD files. All seven original assertions reproduced on RED and base, and HEAD passed.

The independent verifier matched the official GitHub run, all ten before and after ref pins, and every artifact checksum. These four native result files are the exact bytes produced by the stock workflow. The signed pre-fold receipts remain in the preceding archive.

[Official post-fold replay](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47716424147)
