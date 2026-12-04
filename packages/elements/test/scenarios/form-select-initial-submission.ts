export const initialSubmissionCases = [
  {
    name: "the marked option in a group",
    markup: 'name="lane"',
    options: '<option value="first">First</option><optgroup label="Group"><option value="marked" selected>Marked</option></optgroup>',
    initial: [["lane", "marked"]],
    reset: [["lane", "marked"]],
  },
  {
    name: "the first enabled option",
    markup: 'name="lane"',
    options: '<optgroup label="Disabled" disabled><option value="grouped">Grouped</option></optgroup><option value="disabled" disabled>Disabled</option><option value="enabled">Enabled</option>',
    initial: [["lane", "enabled"]],
    reset: [["lane", "enabled"]],
  },
  {
    name: "the empty selected value",
    markup: 'name="lane"',
    options: '<option value="" selected>Choose</option><option value="ready">Ready</option>',
    initial: [["lane", ""]],
    reset: [["lane", ""]],
  },
  { name: "no options", markup: 'name="lane"', options: "", initial: [], reset: [] },
  {
    name: "the disabled selected option",
    markup: 'name="lane"',
    options: '<optgroup label="Disabled" disabled><option value="marked" selected>Marked</option></optgroup><option value="enabled">Enabled</option>',
    initial: [],
    reset: [],
  },
  {
    name: "the disabled control",
    markup: 'name="lane" disabled',
    options: '<option value="ready">Ready</option>',
    initial: [],
    reset: [],
  },
  {
    name: "the control without a name",
    markup: "",
    options: '<option value="ready">Ready</option>',
    initial: [],
    reset: [],
  },
  {
    name: "the value set before connection",
    markup: 'name="lane"',
    options: '<option value="default">Default</option><option value="written">Written</option>',
    value: "written",
    initial: [["lane", "written"]],
    reset: [["lane", "default"]],
  },
];

// Playwright also evaluates this function on the built fixture. Keep all reads in the insertion task.
export function selectSubmissionInConnectionTask({ native, markup, options, value }: {
  native: boolean;
  markup: string;
  options: string;
  value?: string;
}): {
  beforeRender: boolean[];
  initial: [string, FormDataEntryValue][];
  reset: [string, FormDataEntryValue][];
  errors: string[];
  events: string[];
} {
  const form = document.createElement("form");
  const tag = native ? "select" : "ocelle-form-select";
  form.innerHTML = `<${tag} ${markup}>${options}</${tag}>`;
  const control = form.querySelector(tag);
  if (control === null) throw new Error(`missing ${tag} fixture`);
  if (value !== undefined) control.value = value;
  const errors: string[] = [];
  const events: string[] = [];
  const onError = (event: ErrorEvent): void => { errors.push(event.message); };
  const onChange = (event: Event): void => { events.push(event.type); };
  window.addEventListener("error", onError);
  control.addEventListener("change", onChange);
  control.addEventListener("ocelle-form-select-change", onChange);
  try {
    document.body.append(form);
    const beforeInitialRender = control.shadowRoot?.querySelector("select") == null;
    const initial = [...new FormData(form)];
    form.reset();
    const beforeResetRender = control.shadowRoot?.querySelector("select") == null;
    const reset = [...new FormData(form)];
    return { beforeRender: [beforeInitialRender, beforeResetRender], initial, reset, errors, events };
  } finally {
    form.remove();
    window.removeEventListener("error", onError);
  }
}
