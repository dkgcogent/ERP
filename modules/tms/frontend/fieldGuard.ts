// Basic field validation for every TMS form, without touching any form's code or workflow.
// It works on the DOM inside .mod-tms: when a field loses focus it is checked by its name,
// gets a red/green border and a short message under it. It never blocks saving and never
// changes the field's value (the forms' own validation still decides what can be saved).

type Rule = { test: RegExp; max?: number; msg: string };

const RULES: Array<[RegExp, Rule]> = [
  [/(mobile|phone|contact_?no|alternate_?no|alternateno|driverno|number_?mobile)/i,
    { test: /^[6-9]\d{9}$/, max: 10, msg: 'Enter a 10-digit mobile number starting with 6–9' }],
  [/email/i, { test: /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i, max: 100, msg: 'Enter a valid email, e.g. name@company.com' }],
  [/(pin_?code|pincode)/i, { test: /^[1-9]\d{5}$/, max: 6, msg: 'Enter a 6-digit PIN code' }],
  [/aadha?ar/i, { test: /^\d{12}$/, max: 12, msg: 'Aadhaar must be 12 digits' }],
  [/(?:^|[_\s])pan(?:_?(?:no|number))?(?:[_\s]|$)|PAN/, { test: /^[A-Z]{5}\d{4}[A-Z]$/i, max: 10, msg: 'PAN format: ABCDE1234F' }],
  [/gst/i, { test: /^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/i, max: 15, msg: 'GSTIN must be 15 characters, e.g. 22AAAAA0000A1Z5' }],
  [/ifsc/i, { test: /^[A-Z]{4}0[A-Z\d]{6}$/i, max: 11, msg: 'IFSC format: SBIN0001234' }],
  [/account_?number|accountno/i, { test: /^\d{9,18}$/, max: 18, msg: 'Account number must be 9–18 digits' }],
  [/(licen[cs]e_?(no|number)|licen[cs]enumber|dl_?no)/i,
    { test: /^[A-Z]{2}[-\s]?\d{2}[-\s]?\d{4}[-\s]?\d{7}$|^[A-Z0-9-]{8,16}$/i, max: 16, msg: 'Licence number: 8–16 letters/digits, e.g. UP14 20110012345' }],
  [/(vehicle_?(reg|registration|number|no)|registrationno)/i,
    { test: /^[A-Z]{2}[-\s]?\d{1,2}[-\s]?[A-Z]{0,3}[-\s]?\d{4}$/i, max: 13, msg: 'Vehicle number format: UP32AB1234' }],
  [/(driver|holder|person|father|employee|contact)_?name/i, { test: /^[A-Za-z][A-Za-z .'-]{1,99}$/, max: 100, msg: 'Use letters only (at least 2 characters)' }],
  [/name/i, { test: /^[A-Za-z0-9][A-Za-z0-9 .,'&()\/-]{1,149}$/, max: 150, msg: "At least 2 characters; letters, numbers and . , ' & ( ) - / only" }],
];

const NUMERIC = /(km|amount|charges?|freight|rate|price|cost|expenses?|deliver(y|ies)|qty|quantity|experience)/i;
const SKIP_TYPES = new Set(['hidden', 'file', 'checkbox', 'radio', 'date', 'time', 'datetime-local', 'month', 'submit', 'button', 'search', 'password']);

function ruleFor(el: HTMLInputElement): Rule | null {
  const key = `${el.name || ''} ${el.id || ''}`;
  if (!key.trim()) return null;
  if (el.type === 'number' || NUMERIC.test(key)) return null; // numbers handled separately
  for (const [re, rule] of RULES) if (re.test(key)) return rule;
  return null;
}

function hintFor(el: HTMLElement): HTMLDivElement {
  const next = el.nextElementSibling;
  if (next instanceof HTMLDivElement && next.dataset.tmsHint) return next;
  const d = document.createElement('div');
  d.dataset.tmsHint = '1';
  d.className = 'tms-field-hint';
  el.insertAdjacentElement('afterend', d);
  return d;
}

function setState(el: HTMLInputElement, msg: string | null) {
  // Skip fields the form already marks itself, so messages don't appear twice.
  const own = el.parentElement?.querySelector('.form-field-error, .error-message, .validation-error, .field-error');
  el.classList.toggle('tms-invalid', !!msg);
  el.classList.toggle('tms-valid', !msg && !!el.value.trim());
  if (own && !(own as HTMLElement).dataset.tmsHint) return;
  const h = hintFor(el);
  h.textContent = msg ?? '';
  h.style.display = msg ? 'block' : 'none';
}

function check(el: HTMLInputElement) {
  const v = el.value.trim();
  if (el.type === 'number' || (NUMERIC.test(`${el.name} ${el.id}`) && el.type !== 'text')) {
    if (v !== '' && Number(v) < 0) return setState(el, 'Value cannot be negative');
    return setState(el, null);
  }
  if (v === '') {
    return setState(el, el.required ? 'This field is required' : null);
  }
  const rule = ruleFor(el);
  if (!rule) return setState(el, v.length > 255 ? 'Too long (max 255 characters)' : null);
  setState(el, rule.test.test(v) ? null : rule.msg);
}

function inScope(t: EventTarget | null): t is HTMLInputElement | HTMLTextAreaElement {
  return (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement)
    && !!t.closest('.mod-tms') && !SKIP_TYPES.has((t as HTMLInputElement).type)
    && !t.readOnly && !t.disabled && !t.closest('[data-no-guard], .data-table, .search-box, .table-search');
}

if (typeof document !== 'undefined' && !(window as unknown as { __tmsGuard?: boolean }).__tmsGuard) {
  (window as unknown as { __tmsGuard?: boolean }).__tmsGuard = true;

  // Cap the length the browser lets you type for known formats (doesn't change existing values).
  document.addEventListener('focusin', (e) => {
    if (!inScope(e.target) || !(e.target instanceof HTMLInputElement)) return;
    const r = ruleFor(e.target);
    if (r?.max && !e.target.hasAttribute('maxlength')) e.target.maxLength = r.max;
  });

  document.addEventListener('focusout', (e) => {
    if (inScope(e.target)) check(e.target as HTMLInputElement);
  });

  // Once a field shows an error, re-check while typing so the message clears as soon as it's fixed.
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (inScope(t) && (t.classList.contains('tms-invalid') || t.classList.contains('tms-valid'))) check(t as HTMLInputElement);
  });
}

export {};
