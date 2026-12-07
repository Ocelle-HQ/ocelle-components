await customElements.whenDefined("ocelle-app-shell");
const shell = document.getElementById("shell");
const skip = document.getElementById("skip");
await shell.updateComplete;
skip.target = shell.contentTarget;
document.getElementById("resize").addEventListener("click", () => {
  document.getElementById("frame").classList.add("narrow");
});

const showAccessory = document.getElementById("show-accessory");
showAccessory.addEventListener("click", () => {
  const specimen = document.getElementById("accessory-specimen");
  const content = specimen.content.cloneNode(true);
  const settings = content.querySelector("#settings");
  const activations = [];
  let hostActivations = 0;
  settings.setAttribute("data-host-activations", "0");
  settings.addEventListener("ocelle-button-activate", () => {
    hostActivations += 1;
    settings.setAttribute("data-host-activations", String(hostActivations));
  });
  settings.setAttribute("data-activations", "[]");
  settings.addEventListener("click", (event) => {
    activations.push({ trusted: event.isTrusted, detail: event.detail });
    settings.setAttribute("data-activations", JSON.stringify(activations));
  });
  document.getElementById("frame").replaceWith(content);
  document.getElementById("resize").remove();
  showAccessory.remove();
  document.getElementById("accessory-start").focus();
});
