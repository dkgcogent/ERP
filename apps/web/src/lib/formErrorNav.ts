// Central form-error navigation for every module (TMS, HRMS, Finance).
//
// Two ways to use it:
//  1. Stepper / tabbed forms (state-driven validation): build FieldError[] with the step each field lives on,
//     then call goToFirstError(errors, { setStep }). It switches to the step, waits for it to render, scrolls to
//     the field, focuses it, outlines it red and shows the message under it.
//  2. Single-page section forms (TMS): installSectionFormGuard() validates required, visible fields on submit,
//     jumps to the first problem and shows a red error count on every section heading that has errors.
//
// Presentation only: it never changes values, field names, payloads or the forms' own rules. It finds fields by
// [data-field], [name], #id or aria-label, and marks them with data attributes (React leaves unknown attributes it
// did not set alone, so re-renders don't wipe the marks).

export interface FieldError {
  field: string;     // key used to find the element: data-field / name / id
  message: string;   // shown under the field
  step?: number;     // tab / step index (stepper forms)
  label?: string;    // human label, used to map server messages back to a field
}

const MSG_ATTR = 'data-fe-msg';

function cssEscape(s: string) {
  return typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(s) : s.replace(/["\\]/g, '\\$&');
}

const norm = (t: string | null | undefined) => (t || '').replace(/\*/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

function isShown(el: Element) {
  return !!((el as HTMLElement).offsetParent || el.getClientRects().length);
}

/** Find a field by data-field / name / id, then by its visible label text (MUI labels, legends, headings). */
export function findField(field: string, root: ParentNode = document, label?: string): HTMLElement | null {
  const f = cssEscape(field);
  const direct =
    root.querySelector<HTMLElement>(`[data-field="${f}"]`) ||
    root.querySelector<HTMLElement>(`[name="${f}"]`) ||
    root.querySelector<HTMLElement>(`#${f}`);
  if (direct) return direct;
  if (!label) return null;
  const want = norm(label);
  // 1. A form label with exactly that text -> its form control.
  for (const lab of Array.from(root.querySelectorAll<HTMLElement>('label, legend, .MuiFormLabel-root, .MuiInputLabel-root'))) {
    if (!isShown(lab) || norm(lab.textContent) !== want) continue;
    const box = lab.closest<HTMLElement>('.MuiFormControl-root, .MuiTextField-root, .form-field, .form-group, fieldset') || lab.parentElement;
    if (box) return box.querySelector<HTMLElement>('input:not([type=hidden]), textarea, select, [role=combobox]') || box;
  }
  // 2. Any visible element whose own text is that label (e.g. a document-type row) -> its row/card.
  const walker = document.createTreeWalker(root as Node, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement;
    if (!el || !isShown(el) || norm(n.nodeValue) !== want) continue;
    return el.closest<HTMLElement>('tr, li, .MuiListItem-root, .MuiCard-root, .MuiPaper-root, .MuiGrid-root') || el;
  }
  return null;
}

/** The box to outline: MUI FormControl / TMS .form-field / upload area / the element itself. */
function containerOf(el: HTMLElement): HTMLElement {
  return (
    el.closest<HTMLElement>('[data-field]') ||
    el.closest<HTMLElement>('.MuiFormControl-root, .MuiAutocomplete-root') ||
    el.closest<HTMLElement>('.form-field, .form-group, .document-upload, .upload-container') ||
    el
  );
}

/** Something focusable inside the container (MUI Select keeps its value in a hidden input). */
function focusTarget(box: HTMLElement, el: HTMLElement): HTMLElement {
  if (el.tabIndex >= 0 && !(el instanceof HTMLInputElement && el.type === 'hidden') && el.offsetParent) return el;
  return (
    box.querySelector<HTMLElement>('input:not([type=hidden]):not([disabled]), textarea, select, [role=combobox], [role=button], button') ||
    box
  );
}

export function clearFieldError(box: HTMLElement) {
  box.removeAttribute('data-fe-error');
  const next = box.nextElementSibling;
  if (next instanceof HTMLElement && next.hasAttribute(MSG_ATTR)) next.remove();
}

export function clearAllFieldErrors(root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>('[data-fe-error]').forEach(clearFieldError);
}

export function markFieldError(el: HTMLElement, message: string) {
  const box = containerOf(el);
  box.setAttribute('data-fe-error', '1');
  let msg = box.nextElementSibling as HTMLElement | null;
  if (!msg || !msg.hasAttribute(MSG_ATTR)) {
    msg = document.createElement('div');
    msg.setAttribute(MSG_ATTR, '1');
    msg.setAttribute('role', 'alert');
    msg.className = 'fe-msg';
    box.insertAdjacentElement('afterend', msg);
  }
  msg.textContent = message;
  // Clear as soon as the user works on that field.
  const clear = () => { clearFieldError(box); box.removeEventListener('input', clear, true); box.removeEventListener('change', clear, true); };
  box.addEventListener('input', clear, true);
  box.addEventListener('change', clear, true);
  return box;
}

function waitFrames(n = 2): Promise<void> {
  return new Promise((r) => { const tick = (k: number) => (k <= 0 ? r() : requestAnimationFrame(() => tick(k - 1))); tick(n); });
}

/** Scroll to, focus and highlight one field. Returns false if it isn't on screen. */
export function revealField(err: FieldError, root: ParentNode = document): boolean {
  const el = findField(err.field, root, err.label);
  if (!el) return false;
  // Open a collapsed <details> / accordion around it.
  const det = el.closest('details');
  if (det && !det.open) det.open = true;
  const box = markFieldError(el, err.message);
  box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  setTimeout(() => focusTarget(box, el).focus({ preventScroll: true }), 250);
  return true;
}

/**
 * Stepper forms: go to the step holding the first error (in the given order), then reveal the field.
 * Every error on the visible step is outlined; the first one gets focus.
 */
export async function goToFirstError(
  errors: FieldError[],
  opts: { setStep?: (step: number) => void; currentStep?: number; root?: ParentNode } = {},
): Promise<FieldError | null> {
  if (!errors.length) return null;
  const first = errors[0];
  clearAllFieldErrors(opts.root);
  if (first.step !== undefined && opts.setStep && first.step !== opts.currentStep) {
    opts.setStep(first.step);
  }
  // Wait for the step to render (a few frames, then retry briefly for lazy content).
  for (let i = 0; i < 10; i++) {
    await waitFrames(2);
    if (findField(first.field, opts.root, first.label)) break;
  }
  errors.filter((e) => e.step === first.step).forEach((e, i) => {
    const el = findField(e.field, opts.root, e.label);
    if (!el) return;
    if (i === 0) revealField(e, opts.root);
    else markFieldError(el, e.message);
  });
  return first;
}

export function countByStep(errors: FieldError[]): Record<number, number> {
  const out: Record<number, number> = {};
  for (const e of errors) if (e.step !== undefined) out[e.step] = (out[e.step] || 0) + 1;
  return out;
}

/**
 * Map a server error message to a field by matching field labels / keys in the text
 * (e.g. "Email already exists" -> email). Returns null when it can't be mapped.
 */
export function mapServerError(message: string, fields: Array<Pick<FieldError, 'field' | 'label' | 'step'>>): FieldError | null {
  if (!message) return null;
  const m = message.toLowerCase();
  const hit = fields
    .map((f) => ({ f, keys: [f.label, f.field].filter(Boolean).map((k) => String(k).toLowerCase().replace(/([a-z])([A-Z])/g, '$1 $2')) }))
    .sort((a, b) => Math.max(...b.keys.map((k) => k.length)) - Math.max(...a.keys.map((k) => k.length))) // most specific label wins ("Work Email" before "Email")
    .find(({ keys }) => keys.some((k) => k.length > 2 && m.includes(k.toLowerCase())));
  return hit ? { field: hit.f.field, step: hit.f.step, label: hit.f.label, message } : null;
}

// ---------------------------------------------------------------------------------------------------------------
// Section forms (single page, many sections): submit-time guard.
// ---------------------------------------------------------------------------------------------------------------

function visible(el: HTMLElement) {
  return !!(el.offsetParent || el.getClientRects().length);
}

function labelFor(el: HTMLElement): string {
  const box = el.closest('.form-field, .form-group, .MuiFormControl-root');
  const lab = (el.id && document.querySelector(`label[for="${cssEscape(el.id)}"]`)) || box?.querySelector('label');
  const t = (lab?.textContent || el.getAttribute('aria-label') || el.getAttribute('placeholder') || el.getAttribute('name') || 'This field')
    .replace(/\*/g, '').replace(/\(optional\)/i, '').trim();
  return t;
}

function isEmpty(el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement, form: HTMLElement): boolean {
  if (el instanceof HTMLInputElement && (el.type === 'radio')) {
    return !form.querySelector(`input[type=radio][name="${cssEscape(el.name)}"]:checked`);
  }
  if (el instanceof HTMLInputElement && el.type === 'checkbox') return !el.checked;
  if (el instanceof HTMLInputElement && el.type === 'file') return !el.files || el.files.length === 0;
  return !String(el.value ?? '').trim();
}

/** Required + visible + enabled fields that are empty, in document order (one per radio group). */
export function collectRequiredErrors(form: HTMLElement): Array<{ el: HTMLElement; message: string }> {
  const seenRadio = new Set<string>();
  const out: Array<{ el: HTMLElement; message: string }> = [];
  form.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('input[required], select[required], textarea[required], [aria-required="true"]')
    .forEach((el) => {
      if (!(el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement)) return;
      if (el.disabled || (el as HTMLInputElement).readOnly) return;
      if (el instanceof HTMLInputElement && el.type === 'hidden') return;
      if (el instanceof HTMLInputElement && el.type === 'file') {
        // Hidden file inputs sit behind a styled button: judge visibility by their upload box.
        const box = el.closest<HTMLElement>('.document-upload, .upload-container, .form-field') || el;
        if (!visible(box)) return;
      } else if (!visible(el)) return;
      if (el instanceof HTMLInputElement && el.type === 'radio') {
        if (seenRadio.has(el.name)) return;
        seenRadio.add(el.name);
      }
      if (!isEmpty(el, form)) return;
      const name = labelFor(el);
      const msg = el instanceof HTMLInputElement && el.type === 'file' ? `${name} is required. Please upload a file.`
        : el instanceof HTMLSelectElement || (el instanceof HTMLInputElement && el.type === 'radio') ? `Please select ${name}.`
        : `${name} is required.`;
      out.push({ el, message: msg });
    });
  return out;
}

const SECTION = '.form-section, .section-card, fieldset, [data-section]';

function updateSectionBadges(form: HTMLElement, errs: Array<{ el: HTMLElement }>) {
  form.querySelectorAll<HTMLElement>('[data-fe-count]').forEach((h) => h.removeAttribute('data-fe-count'));
  const counts = new Map<HTMLElement, number>();
  for (const { el } of errs) {
    const sec = el.closest<HTMLElement>(SECTION);
    if (sec) counts.set(sec, (counts.get(sec) || 0) + 1);
  }
  counts.forEach((n, sec) => {
    const head = sec.querySelector<HTMLElement>('h2, h3, h4, legend, .section-title, .form-section-title');
    head?.setAttribute('data-fe-count', `${n} error${n > 1 ? 's' : ''}`);
  });
}

/** Re-check a form after an error was fixed so section counts disappear when the section is clean. */
function refreshForm(form: HTMLElement) {
  if (!form.hasAttribute('data-fe-checked')) return;
  updateSectionBadges(form, collectRequiredErrors(form));
}

let guardInstalled = false;
/**
 * Installs one capture-phase submit listener for all forms inside `scopeSelector`.
 * Empty required fields stop the submit; otherwise the form's own handler runs exactly as before.
 */
export function installSectionFormGuard(scopeSelector: string) {
  if (guardInstalled || typeof document === 'undefined') return;
  guardInstalled = true;

  document.addEventListener('submit', (e) => {
    const form = e.target as HTMLElement;
    if (!(form instanceof HTMLFormElement) || !form.closest(scopeSelector) || form.hasAttribute('data-no-guard')) return;
    clearAllFieldErrors(form);
    const errs = collectRequiredErrors(form);
    form.setAttribute('data-fe-checked', '1');
    updateSectionBadges(form, errs);
    if (!errs.length) return; // valid: let the form's own submit handler run unchanged
    // Forms marked noValidate run their own (conditional) validation and navigation: only mark the fields and
    // section counts, never block them, so their rules stay the authority.
    if (form.noValidate) {
      errs.forEach(({ el, message }) => markFieldError(el, message));
      return;
    }
    // Other forms were already blocked by the browser's native `required` check; we replace its tooltip with
    // in-page navigation. Same outcome, better guidance.
    e.preventDefault();
    e.stopPropagation();
    errs.forEach(({ el, message }, i) => {
      if (i === 0) {
        const box = markFieldError(el, message);
        const det = el.closest('details');
        if (det && !det.open) det.open = true;
        box.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(() => focusTarget(box, el).focus({ preventScroll: true }), 250);
      } else markFieldError(el, message);
    });
  }, true);

  // Forms without noValidate: the browser blocks the submit itself and fires "invalid" on each bad field
  // (no submit event). Replace its tooltip with the same in-page navigation, once per attempt.
  let pending = false;
  document.addEventListener('invalid', (e) => {
    const el = e.target as HTMLElement;
    const form = el?.closest?.('form');
    if (!(form instanceof HTMLFormElement) || !form.closest(scopeSelector) || form.hasAttribute('data-no-guard')) return;
    e.preventDefault(); // hide the native bubble; we show the message under the field
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      clearAllFieldErrors(form);
      form.setAttribute('data-fe-checked', '1');
      let errs = collectRequiredErrors(form);
      // Also include fields the browser rejected for format (pattern, type=email, min/max).
      form.querySelectorAll<HTMLInputElement>('input:invalid, select:invalid, textarea:invalid').forEach((bad) => {
        if (!errs.some((x) => x.el === bad) && visible(bad)) errs.push({ el: bad, message: bad.validationMessage || `${labelFor(bad)} is invalid.` });
      });
      errs = errs.sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
      updateSectionBadges(form, errs);
      errs.forEach(({ el: f, message }, i) => {
        const box = markFieldError(f, message);
        if (i === 0) {
          const det = f.closest('details');
          if (det && !det.open) det.open = true;
          box.scrollIntoView({ behavior: 'smooth', block: 'center' });
          setTimeout(() => focusTarget(box, f).focus({ preventScroll: true }), 250);
        }
      });
    });
  }, true);

  const onEdit = (e: Event) => {
    const form = (e.target as HTMLElement)?.closest?.('form');
    if (form instanceof HTMLElement && form.closest(scopeSelector)) requestAnimationFrame(() => refreshForm(form));
  };
  document.addEventListener('input', onEdit, true);
  document.addEventListener('change', onEdit, true);
}
