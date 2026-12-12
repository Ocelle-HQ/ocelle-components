# Historical fix-1 replay for affected Plants

The [declaration](replay-resolutions.json) combines the parent of signed producer `7277670c` (`8d9f15e2`) with main `92203a6e`. Git returned four conflicts and twelve stages. The proposed tree replaces only those four paths. All other paths retain the raw merge bytes. The eight changed gate paths relative to main have the same insertion and deletion counts as the original phase relative to `b8969c59`.

- The CLI retains the original manifest and Vitest comparison functions alongside main’s registry input reader and contract checks. The opened file still lacks the later checkout binding. The two fix witnesses can therefore detect an unbound descriptor for a manifest and for the Vitest configuration.
- The runner imports both the old manifest classifier and main’s CI contract path. It still filters available families without requiring every registered release family to have a case. The third fix witness can therefore detect the missing fallback.
- The integration suite retains both selection and contract fixtures, their filesystem imports and their complete test groups. The runner suite counts the actual merged inventory of 48 visual, 25 accessibility and 262 other cases, including the phase’s additional selector plant.

The five original selector assertions cover manifest metadata, exports, mixed path order, release consumers and conservative fallback. Three CLI assertions cover staged versus effective bytes, Vitest readers and unproved inputs. These eight belong to the separate phase-base check. I matched all eleven signed test names and source occurrences against the final test overlay. The stock replay must still demonstrate the failures and the independent passing head.
