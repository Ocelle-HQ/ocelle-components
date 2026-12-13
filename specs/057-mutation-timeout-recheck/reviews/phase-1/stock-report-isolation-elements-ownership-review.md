# Ordinary Elements report ownership

The exact same integration test blob `72367239957e02892fea851a4a2066ec87f7e87d` runs on stock main `172d233c8c2fdedb93b4b97921147bfe4fb68a0b` in signed test checkpoint `05abe72db7c01b3fb742b2c975c630a592020c43` and on the report ownership change in `07c5652d05baa323a5cc25d8e3c72cc6f16a41b0`.

The stock run exited 1. Its one selected case reached the expected public alias assertion before the ordinary Elements child closed. All ten unselected cases were skipped. The raw report SHA-256 is `fe7b90ae8c43a4ec9fa87236ccee17be39a55995af0ece6698b4ce3d6ef10a7f`. The updated run exited 0 with the same one selected case passing and the same ten skipped. The raw report SHA-256 is `a7b6ad0b6138db8d77abdbed974d1892e7e22a1411d8f6336ba5fdbd76707bdf`.

Independent review verified that both runs use the same test bytes. The fixed case verifies the seeded survivor and the three original compact comparisons, the held child's single complete private report, the absence of the public alias before child close, publication of the exact report bytes at close, the normal blocking verdict and diagnostic, and cleanup of the private directory.

The separate full native integration run passed all 11 existing cases. The in-process report and split checks passed all 222 cases. Required CI and independent landing review remain open for the proposed PR. Protected rerun eligibility, timeout recheck, and T009/T010 remain part of the wider issue.
