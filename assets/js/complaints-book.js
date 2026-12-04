document.addEventListener('DOMContentLoaded', () => {
  const form = document.querySelector('[data-preview-form]');
  if (!form) return;

  const status = form.querySelector('[data-claims-status]');
  const consumerOptions = form.querySelectorAll('input[name="consumerType"]');
  const minorCheckbox = form.querySelector('#consumerMinor');
  const minorFields = form.querySelector('[data-minor-fields]');
  const attachment = form.querySelector('input[type="file"]');
  const submitButton = form.querySelector('button[type="submit"]');

  function setGroupVisibility(group, visible) {
    if (!group) return;
    group.hidden = !visible;
    group.querySelectorAll('[data-required]').forEach((field) => {
      field.required = visible;
    });
  }

  function updateConsumerFields() {
    const selectedType = form.querySelector('input[name="consumerType"]:checked')?.value;
    form.querySelectorAll('[data-consumer-fields]').forEach((group) => {
      setGroupVisibility(group, group.dataset.consumerFields === selectedType);
    });

    const showMinorFields = selectedType === 'natural' && minorCheckbox?.checked;
    setGroupVisibility(minorFields, Boolean(showMinorFields));
    if (minorCheckbox) minorCheckbox.disabled = selectedType !== 'natural';
  }

  function validateAttachment() {
    if (!attachment) return true;
    const file = attachment.files?.[0];
    if (!file) {
      attachment.setCustomValidity('');
      return true;
    }

    const allowedExtensions = ['jpg', 'jpeg', 'png', 'pdf', 'doc', 'docx', 'xls', 'xlsx'];
    const extension = file.name.split('.').pop()?.toLowerCase();
    let error = '';

    if (file.size > Number(attachment.dataset.maxSize)) {
      error = 'El archivo no debe superar los 20 MB.';
    } else if (!extension || !allowedExtensions.includes(extension)) {
      error = 'Elige un archivo JPG, PNG, PDF, DOC o XLS.';
    }

    attachment.setCustomValidity(error);
    return !error;
  }

  consumerOptions.forEach((option) => option.addEventListener('change', updateConsumerFields));
  minorCheckbox?.addEventListener('change', updateConsumerFields);
  attachment?.addEventListener('change', validateAttachment);
  updateConsumerFields();

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    validateAttachment();
    if (!form.reportValidity()) return;

    const claimType = form.querySelector('input[name="claimType"]:checked')?.value;
    const claimLabel = claimType === 'reclamo' ? 'reclamo' : 'queja';
    status.textContent = `Vista previa: el formulario está completo, pero esta demo no envía ni guarda la ${claimLabel}. No se generó una constancia.`;
    status.hidden = false;
  });

  submitButton.disabled = false;
});
