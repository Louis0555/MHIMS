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
const addDocumentListener = EventTarget.prototype.addEventListener.bind(document);

function isRequiredControl(target: EventTarget | null): target is RequiredControl {
  return target instanceof HTMLInputElement
    || target instanceof HTMLSelectElement
    || target instanceof HTMLTextAreaElement;
}

function getRelatedControls(control: RequiredControl): RequiredControl[] {
  if (!(control instanceof HTMLInputElement)) {
    return [control];
  }

  if (control.type === "radio" && control.name && control.form) {
    return Array.from(control.form.elements).filter(
      (element): element is HTMLInputElement =>
        element instanceof HTMLInputElement
        && element.type === "radio"
        && element.name === control.name,
    );
  }

  if (control.type === "checkbox") {
    const requiredGroup = control.closest<HTMLElement>("[data-required-group]");
    if (requiredGroup) {
      return Array.from(requiredGroup.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'));
    }
  }

  return [control];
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

export function showRequiredMessage(control: RequiredControl): void {
  const relatedControls = getRelatedControls(control);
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
  const relatedControls = getRelatedControls(control);
  const requiredGroup = control instanceof HTMLInputElement && control.type === "checkbox"
    ? control.closest<HTMLElement>("[data-required-group]")
    : null;
  const isSatisfied = control instanceof HTMLInputElement && control.type === "radio"
    ? relatedControls.some((radio) => radio instanceof HTMLInputElement && radio.checked)
    : requiredGroup
      ? relatedControls.some((checkbox) => checkbox instanceof HTMLInputElement && checkbox.checked)
      : !control.validity.valueMissing && !control.validity.customError;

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

addDocumentListener("invalid", (event) => {
  const control = event.target;
  if (!isRequiredControl(control)) return;
  if (!control.validity.customError && (!control.required || !control.validity.valueMissing)) return;

  event.preventDefault();
  showRequiredMessage(control);
}, true);

addDocumentListener("submit", (event) => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement) || !form.noValidate) return;

  form.querySelectorAll<RequiredControl>("input[required], select[required], textarea[required]").forEach((control) => {
    if (control.willValidate && control.validity.valueMissing) showRequiredMessage(control);
  });
}, true);

function handleFieldChange(event: Event): void {
  const control = event.target;
  if (!isRequiredControl(control)) return;
  const requiredGroup = control instanceof HTMLInputElement && control.type === "checkbox"
    ? control.closest("[data-required-group]")
    : null;
  if (control.required || control.validity.customError || requiredGroup) clearRequiredMessage(control);
}

addDocumentListener("input", handleFieldChange);
addDocumentListener("change", handleFieldChange);

addDocumentListener("reset", (event) => {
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
