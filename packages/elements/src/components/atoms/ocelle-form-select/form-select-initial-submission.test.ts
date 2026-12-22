import { expect, it } from "vitest";
import "./ocelle-form-select.ts";
import { initialSubmissionCases, selectSubmissionInConnectionTask } from "../../../../test/scenarios/form-select-initial-submission.ts";

it.each(initialSubmissionCases)("matches native form data before rendering with $name", ({ nameAttribute, disabled, options, value, initial, reset }) => {
  const setup = {
    options,
    ...(nameAttribute === undefined ? {} : { nameAttribute }),
    ...(disabled === undefined ? {} : { disabled }),
    ...(value === undefined ? {} : { value }),
  };
  const native = selectSubmissionInConnectionTask({ native: true, ...setup });
  const custom = selectSubmissionInConnectionTask({ native: false, ...setup });
  expect(native).toEqual({ beforeRender: [true, true], initial, reset, errors: [], events: [] });
  expect(custom).toEqual(native);
});
