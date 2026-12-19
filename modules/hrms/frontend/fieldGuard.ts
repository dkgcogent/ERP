// Basic field validation for every HRMS form (MUI), without touching any form's code or workflow.
// On blur a field is checked by its name / id / label; a mandatory field left empty, a wrong format
// (Aadhaar, PAN, mobile, email, IFSC, ...) or an impossible date gets MUI's red error look and a message.
// On submit every empty mandatory field is marked and the first one is scrolled into view.
// It never blocks saving and never changes a value: the forms' own validation still decides.

type Rule = { test: RegExp; max?: number; upper?: boolean; msg: string };

const RULES: Array<[RegExp, Rule]> = [
  [/aadha?ar/i, { test: /^\d{4}\s?\d{4}\s?\d{4}$/, max: 14, msg: 'Aadhaar must be 12 digits' }],
  [/\bpan\b|pan_?(no|number|card)|pancard/i, { test: /^[A-Z]{5}\d{4}[A-Z]$/i, max: 10, upper: true, msg: 'PAN format: ABCDE1234F' }],
  [/ifsc/i, { test: /^[A-Z]{4}0[A-Z\d]{6}$/i, max: 11, upper: true, msg: 'IFSC format: SBIN0001234' }],
  [/\buan\b|uan_?(no|number)/i, { test: /^\d{12}$/, max: 12, msg: 'UAN must be 12 digits' }],
  [/esic?_?(no|number)|\besic\b/i, { test: /^\d{10,17}$/, max: 17, msg: 'ESIC number must be 10–17 digits' }],
  [/passport/i, { test: /^[A-Z][0-9]{7}$/i, max: 8, upper: true, msg: 'Passport format: A1234567' }],
  [/account_?(no|number)|acc(ount)?\s?(no|number)|bank\s?account/i, { test: /^\d{9,18}$/, max: 18, msg: 'Account number must be 9–18 digits' }],
  [/(pin_?code|pincode|postal|zip)/i, { test: /^[1-9]\d{5}$/, max: 6, msg: 'Enter a 6-digit PIN code' }],
  [/(mobile|phone|contact_?(no|number)|alternate|whatsapp|emergency_?(no|number|contact_?number))/i,
    { test: /^[6-9]\d{9}$/, max: 10, msg: 'Enter a 10-digit mobile number starting with 6–9' }],
  [/e-?mail/i, { test: /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i, max: 100, msg: 'Enter a valid email, e.g. name@company.com' }],
  [/(first|middle|last|full|father|mother|spouse|nominee|candidate|employee|contact|holder|emergency)_?\s?name/i,
    { test: /^[A-Za-z][A-Za-z .'-]{1,99}$/, max: 100, msg: 'Use letters only (at least 2 characters)' }],
];

const SKIP_TYPES = new Set(['hidden', 'file', 'checkbox', 'radio', 'submit', 'button', 'search', 'password', 'range', 'color']);
const DATE_TYPES = new Set(['date', 'datetime-local', 'month']);

function labelOf(el: HTMLElement): string {
  const id = el.id;
  const byFor = id ? document.querySelector(`label[for="${CSS.escape(id)}"]`) : null;
  const lab = byFor || el.closest('.MuiFormControl-root')?.querySelector('label');
  return (lab?.textContent || el.getAttribute('aria-label') || el.getAttribute('placeholder') || '').replace(/\*/g, '').trim();
}
function keyOf(el: HTMLElement): string {
  return `${(el as HTMLInputElement).name || ''} ${el.id || ''} ${labelOf(el)}`;
}
function ruleFor(el: HTMLInputElement): Rule | null {
  if (el.type === 'number' || DATE_TYPES.has(el.type) || isPicker(el)) return null;
  const k = keyOf(el);
  for (const [re, rule] of RULES) if (re.test(k)) return rule;
  return null;
}
function isRequired(el: HTMLElement): boolean {
  if ((el as HTMLInputElement).required || el.getAttribute('aria-required') === 'true') return true;
  const lab = el.closest('.MuiFormControl-root')?.querySelector('label');
  return !!lab?.querySelector('.MuiFormLabel-asterisk');
}

function boxOf(el: HTMLElement): HTMLElement | null {
  return el.closest('.MuiFormControl-root') as HTMLElement | null;
}
function ownError(box: HTMLElement): boolean {
  // The form already shows its own MUI error here (error prop / helperText) — don't add a second one.
  return !!box.querySelector('.Mui-error:not([data-hv])') && !box.classList.contains('hv-error');
}
function setState(el: HTMLElement, msg: string | null) {
  const box = boxOf(el);
  if (!box) return;
  let p = box.querySelector(':scope > p[data-hv]') as HTMLParagraphElement | null;
  if (msg && ownError(box)) msg = null;
  box.classList.toggle('hv-error', !!msg);
  if (!msg) { if (p) p.remove(); return; }
  if (!p) {
    p = document.createElement('p');
    p.dataset.hv = '1';
    p.className = 'hv-msg';
    box.appendChild(p);
  }
  p.textContent = msg;
}

// MUI X date pickers render a text input formatted like DD-MM-YYYY (sections, not a native date input).
function isPicker(el: HTMLElement): boolean {
  return !!el.closest('.MuiPickersTextField-root, .MuiPickersInputBase-root');
}
function parseDate(v: string): Date | null {
  const dmy = v.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (dmy) {
    const [, dd, mm, yy] = dmy.map(Number) as unknown as number[];
    const d = new Date(yy, mm - 1, dd);
    return d.getFullYear() === yy && d.getMonth() === mm - 1 && d.getDate() === dd ? d : null;
  }
  const d = new Date(v.length === 7 ? `${v}-01` : v);
  return Number.isNaN(d.getTime()) ? null : d;
}

function checkDate(el: HTMLInputElement): string | null {
  const v = el.value.trim();
  if (!v || /^[DMY]{2,4}([-/.][DMY]{2,4}){2}$/i.test(v)) return null; // empty picker mask
  if (/[DMY]/.test(v)) return 'Enter a complete date (DD-MM-YYYY)';
  if (!isPicker(el) && !el.validity.valid && el.validity.badInput) return 'Enter a complete, valid date';
  const d = parseDate(v);
  if (!d) return 'Enter a valid date';
  if (Number.isNaN(d.getTime())) return 'Enter a valid date';
  const y = d.getFullYear();
  if (y < 1900 || y > 2100) return 'Year must be between 1900 and 2100';
  if (/(birth|dob)/i.test(keyOf(el)) && d.getTime() > Date.now()) return 'Date of birth cannot be in the future';
  return null;
}

function check(el: HTMLInputElement | HTMLTextAreaElement): string | null {
  let v = el.value.trim();
  if (isPicker(el) && /^[DMY]{2,4}([-/.][DMY]{2,4}){2}$/i.test(v)) v = '';
  let msg: string | null = null;
  if (v === '') msg = isRequired(el) ? `${labelOf(el) || 'This field'} is required` : null;
  else if (el instanceof HTMLInputElement && (DATE_TYPES.has(el.type) || isPicker(el))) msg = checkDate(el);
  else if (el instanceof HTMLInputElement && el.type === 'number') msg = Number(v) < 0 ? 'Value cannot be negative' : null;
  else if (el instanceof HTMLInputElement) {
    const r = ruleFor(el);
    msg = r ? (r.test.test(v) ? null : r.msg) : (v.length > 255 ? 'Too long (max 255 characters)' : null);
  }
  setState(el, msg);
  return msg;
}

// MUI Select keeps its value in a hidden native input next to the visible combobox.
function checkSelect(native: HTMLInputElement): string | null {
  const msg = native.value === '' && isRequired(native) ? `${labelOf(native) || 'This field'} is required` : null;
  setState(native, msg);
  return msg;
}

function inScope(t: EventTarget | null): t is HTMLInputElement | HTMLTextAreaElement {
  if (!(t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement)) return false;
  if (!t.closest('.mod-hrms') || t.readOnly || t.disabled) return false;
  if (t instanceof HTMLInputElement && SKIP_TYPES.has(t.type)) return false;
  if (t.classList.contains('MuiSelect-nativeInput')) return false;
  return !t.closest('[data-no-guard], .MuiAutocomplete-popper, header, [role="search"]');
}

if (typeof document !== 'undefined' && !(window as unknown as { __hrmsGuard?: boolean }).__hrmsGuard) {
  (window as unknown as { __hrmsGuard?: boolean }).__hrmsGuard = true;

  // Cap typed length for known formats (never changes existing values).
  document.addEventListener('focusin', (e) => {
    const t = e.target;
    if (!inScope(t) || !(t instanceof HTMLInputElement)) return;
    const r = ruleFor(t);
    if (r?.max && !t.hasAttribute('maxlength')) t.maxLength = r.max;
    if (r?.upper) t.style.textTransform = 'uppercase';
  });

  document.addEventListener('focusout', (e) => {
    const t = e.target;
    if (inScope(t)) { check(t); return; }
    if (t instanceof HTMLElement && t.closest('.mod-hrms') && isPicker(t)) {
      const box = boxOf(t);
      const inp = box?.querySelector('input') as HTMLInputElement | null;
      const rel = (e as FocusEvent).relatedTarget as Node | null;
      if (inp && !(rel && box!.contains(rel))) setTimeout(() => check(inp), 0);
      return;
    }
    // Leaving a required MUI Select.
    if (t instanceof HTMLElement && t.getAttribute('role') === 'combobox' && t.closest('.mod-hrms')) {
      const native = boxOf(t)?.querySelector('input.MuiSelect-nativeInput') as HTMLInputElement | null;
      if (native) setTimeout(() => checkSelect(native), 0);
    }
  });

  // Once marked, re-check while typing / picking so the error clears as soon as it's fixed.
  const recheck = (e: Event) => {
    const t = e.target;
    if (inScope(t) && boxOf(t)?.classList.contains('hv-error')) check(t);
    if (t instanceof HTMLInputElement && t.classList.contains('MuiSelect-nativeInput') && boxOf(t)?.classList.contains('hv-error')) checkSelect(t);
  };
  document.addEventListener('input', recheck);
  document.addEventListener('change', recheck);

  // On submit: mark every empty mandatory field and bring the first into view. Does not stop the submit.
  document.addEventListener('submit', (e) => {
    const form = e.target;
    if (!(form instanceof HTMLFormElement) || !form.closest('.mod-hrms')) return;
    let first: HTMLElement | null = null;
    form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea').forEach((el) => {
      if (el.offsetParent === null && !el.classList.contains('MuiSelect-nativeInput')) return; // hidden tab / step
      const msg = el.classList.contains('MuiSelect-nativeInput') ? checkSelect(el as HTMLInputElement) : inScope(el) ? check(el) : null;
      if (msg && !first) first = boxOf(el);
    });
    if (first) (first as HTMLElement).scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, true);
}

export {};
