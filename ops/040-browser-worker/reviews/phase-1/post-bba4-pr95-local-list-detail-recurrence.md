# Local full-replay list-detail error

Independent review verified that #95's exact current head `20986f737b2ee0ae14130434f7678dce5ba0c841` reproduced the generic browser-pool run error on `elements (chromium) / packages/elements/test/list-detail.test.ts`. The selection uses the same source blob as the historical hosted failures and includes the file at zero-based index 370. The exact stock report has head exit 2 after 4,593.124 seconds, with a single overall run problem naming that file.

The local planned selection contains 428 project/file pairs, including 168 Chromium pairs and all assignments from the historical failing shard. The stock replay retained the selected list and its classified first run error. It retained no completed case inventory, full runner error array, error cause, or stack. The original symptom's 18 completed cases, 37 pending cases and seven missing files cannot be compared to this receipt. The three Lit optimization warnings also appeared in passing historical controls.

The local run used Node 26.13.0, pnpm 12.16.1 and the executor's system Chromium, while the historical shards used hosted Playwright Chromium with a smaller workload. The head log SHA-256 is `a1ac748e3c716f765d995c1ed8cb3a623b537f19a8cad51d6db4d9a475a14e43` and the stock report SHA-256 is `072ca15077a3e49abd7224093823586b4c1e0bbf9cf380379f2994ec7d94e873`. A separate external receipt classifier error happened after the stock report was emitted.

The next exact diagnostic should capture the pinned browser-pool debug channel at the point where it records the error cause, along with exact native input selection and runtime identity. Root cause and a targeted fix remain open.
