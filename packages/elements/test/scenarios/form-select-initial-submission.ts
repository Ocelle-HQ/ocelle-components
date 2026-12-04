export const initialSubmissionCases = [
  {
    name: "the marked option in a group",
    nameAttribute: "lane",
    options: '<option value="first">First</option><optgroup label="Group"><option value="marked" selected>Marked</option></optgroup>',
    initial: [["lane", "marked"]],
    reset: [["lane", "marked"]],
  },
  {
    name: "the first enabled option",
    nameAttribute: "lane",
    options: '<optgroup label="Disabled" disabled><option value="grouped">Grouped</option></optgroup><option value="disabled" disabled>Disabled</option><option value="enabled">Enabled</option>',
    initial: [["lane", "enabled"]],
    reset: [["lane", "enabled"]],
  },
  {
    name: "the empty selected value",
    nameAttribute: "lane",
    options: '<option value="" selected>Choose</option><option value="ready">Ready</option>',
    initial: [["lane", ""]],
    reset: [["lane", ""]],
  },
  { name: "no options", nameAttribute: "lane", options: "", initial: [], reset: [] },
  {
    name: "the disabled selected option",
    nameAttribute: "lane",
    options: '<optgroup label="Disabled" disabled><option value="marked" selected>Marked</option></optgroup><option value="enabled">Enabled</option>',
    initial: [],
    reset: [],
  },
  {
    name: "the disabled control",
    nameAttribute: "lane",
    disabled: true,
    options: '<option value="ready">Ready</option>',
    initial: [],
    reset: [],
  },
  {
    name: "the control without a name",
    options: '<option value="ready">Ready</option>',
    initial: [],
    reset: [],
  },
  {
    name: "the value set before connection",
    nameAttribute: "lane",
    options: '<option value="default">Default</option><option value="written">Written</option>',
    value: "written",
    initial: [["lane", "written"]],
    reset: [["lane", "default"]],
  },
];

// Playwright also evaluates this function on the built fixture. Keep all reads in the insertion task.
export function selectSubmissionInConnectionTask({ native, nameAttribute, disabled, options, value }: {
  native: boolean;
  nameAttribute?: string;
  disabled?: boolean;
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
  // Construct the control before its options are present. Only connection can supply the initial default.
  const control = document.createElement(tag);
  if (nameAttribute !== undefined) control.setAttribute("name", nameAttribute);
  if (disabled === true) control.setAttribute("disabled", "");
  control.innerHTML = options;
  form.append(control);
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
