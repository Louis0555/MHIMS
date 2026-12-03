type RequiredControl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

const fieldContainerSelector = [
  ".resident-form-group",
  ".resident-choice-group",
  ".form-field",
  ".form-group",
  ".prenatal-field",
].join(", ");
const messageClass = "mhims-required-message";
const targetClass = "mhims-required-field";

function isRequiredControl(target: EventTarget | null): target is RequiredControl {
  return target instanceof HTMLInputElement
    || target instanceof HTMLSelectElement
    || target instanceof HTMLTextAreaElement;
}

function getRadioGroup(control: RequiredControl): RequiredControl[] {
  if (!(control instanceof HTMLInputElement) || control.type !== "radio" || !control.name || !control.form) {
    return [control];
  }

  return Array.from(control.form.elements).filter(
    (element): element is HTMLInputElement =>
      element instanceof HTMLInputElement
      && element.type === "radio"
      && element.name === control.name,
  );
}

function getFieldTarget(control: RequiredControl): HTMLElement {
  if (control instanceof HTMLInputElement && control.type === "radio") {
    const fieldset = control.closest("fieldset");
    if (fieldset) return fieldset;
  }

  const fieldContainer = control.closest<HTMLElement>(fieldContainerSelector);
  if (fieldContainer) return fieldContainer;

  const label = control.labels?.item(0);
  if (label) return label;

  return control.parentElement ?? control.form ?? document.body;
}

function showRequiredMessage(control: RequiredControl): void {
  const relatedControls = getRadioGroup(control);
  const target = getFieldTarget(control);
  const existingMessage = Array.from(target.children).find(
    (child) => child.classList.contains(messageClass),
  );

  if (existingMessage) return;

  const message = document.createElement("span");
  message.className = messageClass;
  message.textContent = "Required!";
  message.setAttribute("role", "alert");
  target.classList.add(targetClass);
  target.append(message);

  relatedControls.forEach((relatedControl) => {
    if (!relatedControl.hasAttribute("aria-invalid")) {
      relatedControl.dataset.mhimsRequiredInvalid = "true";
      relatedControl.setAttribute("aria-invalid", "true");
    }
  });
}

function clearRequiredMessage(control: RequiredControl): void {
  const relatedControls = getRadioGroup(control);
  const isSatisfied = control instanceof HTMLInputElement && control.type === "radio"
    ? relatedControls.some((radio) => radio instanceof HTMLInputElement && radio.checked)
    : !control.validity.valueMissing;

  if (!isSatisfied) return;

  const target = getFieldTarget(control);
  target.querySelector(`.${messageClass}`)?.remove();
  target.classList.remove(targetClass);

  relatedControls.forEach((relatedControl) => {
    if (relatedControl.dataset.mhimsRequiredInvalid === "true") {
      relatedControl.removeAttribute("aria-invalid");
      delete relatedControl.dataset.mhimsRequiredInvalid;
    }
  });
}

document.addEventListener("invalid", (event) => {
  const control = event.target;
  if (!isRequiredControl(control) || !control.required || !control.validity.valueMissing) return;

  event.preventDefault();
  showRequiredMessage(control);
}, true);

document.addEventListener("submit", (event) => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement) || !form.noValidate) return;

  form.querySelectorAll<RequiredControl>("input[required], select[required], textarea[required]").forEach((control) => {
    if (control.willValidate && control.validity.valueMissing) showRequiredMessage(control);
  });
}, true);

function handleFieldChange(event: Event): void {
  const control = event.target;
  if (isRequiredControl(control) && control.required) clearRequiredMessage(control);
}

document.addEventListener("input", handleFieldChange);
document.addEventListener("change", handleFieldChange);

document.addEventListener("reset", (event) => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement)) return;

  window.setTimeout(() => {
    form.querySelectorAll(`.${messageClass}`).forEach((message) => {
      const target = message.parentElement;
      target?.classList.remove(targetClass);
      message.remove();
    });
    form.querySelectorAll<RequiredControl>("[aria-invalid='true'][data-mhims-required-invalid='true']").forEach((control) => {
      control.removeAttribute("aria-invalid");
      delete control.dataset.mhimsRequiredInvalid;
    });
  }, 0);
}, true);
