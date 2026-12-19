import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Check, ChevronLeft, ChevronRight, CircleAlert, Building2, Handshake, ReceiptText, ChartColumn, Users, Headset, ClipboardCheck, FileText } from 'lucide-react';

// Step icons (presentation only). A step may pass icon: 'building' | 'handshake' | ...
const STEP_ICONS = { building: Building2, handshake: Handshake, receipt: ReceiptText, chart: ChartColumn, users: Users, headset: Headset, review: ClipboardCheck, doc: FileText };
const iconOf = (k) => STEP_ICONS[k] || FileText;
import './FormWizard.css';
import { markFieldError } from '@/lib/formErrorNav';

/**
 * Reusable multi-step wizard for long TMS forms.
 *
 * - `children` are the form's existing section blocks, in order. `steps` groups them:
 *     [{ title: 'Basic information', sections: 1 }, { title: 'Contacts', sections: 2 }, ...]
 * - Every section stays MOUNTED; inactive steps are only hidden. So typed values, auto-generated values,
 *   conditional fields and selected files are never lost when moving between steps.
 * - A final "Review & submit" step summarises what was entered (read from the rendered fields).
 * - The form's own submit handler and validation are unchanged. The parent passes:
 *     validate()          -> runs the form's existing validation, returns { fieldName: message }
 *     stepOfField(name)   -> optional explicit field -> step map (falls back to finding the field in the DOM)
 *
 * Next validates the current step only. Submit (last step) validates everything; on errors it jumps to the
 * step with the first error, focuses the field and marks every step that has errors.
 */
export default function FormWizard({
  steps,
  children,
  validate,
  stepOfField,
  submitLabel = 'Submit',
  isSubmitting = false,
  onSubmitClick,
  resetKey,
  extraActions = null,
}) {
  const sections = React.Children.toArray(children).filter(Boolean);
  const total = steps.length + 1; // + review
  const reviewIndex = steps.length;
  const [active, setActive] = useState(0);
  const [dir, setDir] = useState('fwd'); // slide direction for the step transition
  const [stepErrors, setStepErrors] = useState({});
  const [visited, setVisited] = useState({ 0: true });
  const [completed, setCompleted] = useState({}); // steps that passed validation via Next
  const panelsRef = useRef(null);
  const topRef = useRef(null);

  // Reset to step 1 when the parent form is reset (e.g. after save / cancel edit).
  useEffect(() => { setActive(0); setStepErrors({}); setVisited({ 0: true }); setCompleted({}); }, [resetKey]);

  // Which step renders a field: explicit map first, then look it up in the mounted panels.
  const findStep = useCallback((field) => {
    const explicit = stepOfField?.(field);
    if (explicit !== undefined && explicit !== null) return explicit;
    const root = panelsRef.current;
    if (!root) return 0;
    const esc = window.CSS?.escape ? CSS.escape(field) : field;
    const el = root.querySelector(`[name="${esc}"], [data-field="${esc}"], #${esc}`);
    const panel = el?.closest('[data-wizard-step]');
    return panel ? Number(panel.getAttribute('data-wizard-step')) : 0;
  }, [stepOfField]);

  // Browser-native rules already declared on the form (required, pattern, type=email, min/max...).
  // checkValidity() works on hidden steps too, so every step can be checked without showing it.
  const domErrors = useCallback(() => {
    const root = panelsRef.current;
    const out = {};
    if (!root) return out;
    let n = 0;
    root.querySelectorAll('[data-wizard-step] input, [data-wizard-step] select, [data-wizard-step] textarea').forEach((el) => {
      if (el.disabled || el.type === 'hidden' || el.type === 'button' || el.type === 'submit' || !el.validity) return;
      if (el.validity.valid) return; // (validity, not checkValidity(): no 'invalid' event, so no duplicate marking)
      let key = el.name || el.id || el.getAttribute('data-field');
      if (!key) { key = `fw-field-${n++}`; el.setAttribute('data-field', key); }
      if (out[key]) return;
      const label = (el.closest('.form-group, .form-field')?.querySelector('label, .form-field-label')?.textContent || '').replace(/\*/g, '').replace(/\(.*?\)/g, '').trim();
      out[key] = el.validity.valueMissing ? (label ? `${label} is required` : 'This field is required') : (el.validationMessage || 'Please check this value');
      // Show the message unless the form already shows its own error for this field.
      const box = el.closest('.form-group, .form-field');
      if (box && !box.querySelector('.error-message:not([data-fw-msg]), .form-field-error, .fe-msg')) {
        // Message inside the field box (a sibling would take its own cell in the grid).
        let msg = box.querySelector('[data-fw-msg]');
        if (!msg) { msg = document.createElement('div'); msg.className = 'error-message'; msg.setAttribute('data-fw-msg', '1'); msg.setAttribute('role', 'alert'); box.appendChild(msg); }
        msg.textContent = out[key];
        box.classList.add('has-error');
        const clear = () => { msg.remove(); box.classList.remove('has-error'); box.removeEventListener('input', clear, true); box.removeEventListener('change', clear, true); };
        box.addEventListener('input', clear, true); box.addEventListener('change', clear, true);
      } else if (!box) markFieldError(el, out[key]);
    });
    return out;
  }, []);

  const runValidation = useCallback(() => ({ ...domErrors(), ...(validate ? validate() || {} : {}) }), [domErrors, validate]);

  const groupErrors = useCallback((errs) => {
    const byStep = {};
    Object.keys(errs || {}).forEach((k) => {
      const s = findStep(k);
      (byStep[s] = byStep[s] || []).push(k);
    });
    return byStep;
  }, [findStep]);

  const focusField = (field) => {
    // Wait for the step to become visible, then scroll to + focus the field (or its upload control).
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const root = panelsRef.current;
      if (!root) return;
      const esc = window.CSS?.escape ? CSS.escape(field) : field;
      const el = root.querySelector(`[data-wizard-step="${active}"] [name="${esc}"], [name="${esc}"], [data-field="${esc}"]`);
      const box = el?.closest('.form-group, .form-field, .document-upload') || el;
      if (!box) { topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      box.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const target = el.type === 'hidden' || el.type === 'file' || el.offsetParent === null
        ? box.querySelector('input:not([type=hidden]):not([type=file]), select, textarea, button') : el;
      setTimeout(() => target?.focus({ preventScroll: true }), 250);
    }));
  };

  const goTo = (i) => {
    setDir(i < active ? 'back' : 'fwd');
    setActive(i);
    setVisited((v) => ({ ...v, [i]: true }));
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleNext = () => {
    const errs = runValidation();
    const byStep = groupErrors(errs);
    // Only the current step blocks "Next"; counts for other steps appear once they've been visited.
    setStepErrors(Object.fromEntries(Object.entries(byStep).filter(([s]) => visited[s] || Number(s) === active).map(([s, k]) => [s, k.length])));
    const here = byStep[active];
    if (here && here.length) { setCompleted((c) => ({ ...c, [active]: false })); focusField(here[0]); return; }
    setCompleted((c) => ({ ...c, [active]: true }));
    goTo(Math.min(active + 1, reviewIndex));
  };

  const handleSubmit = (e) => {
    // Enter key on an earlier step = Next, never a premature submit.
    if (active !== reviewIndex) { e.preventDefault(); e.stopPropagation(); handleNext(); return false; }
    const errs = runValidation();
    const byStep = groupErrors(errs);
    const counts = Object.fromEntries(Object.entries(byStep).map(([s, k]) => [s, k.length]));
    setStepErrors(counts);
    const firstStep = Object.keys(byStep).map(Number).sort((a, b) => a - b)[0];
    if (firstStep !== undefined) {
      e.preventDefault(); e.stopPropagation();
      setActive(firstStep);
      setVisited((v) => ({ ...v, [firstStep]: true }));
      // Field order inside the step = document order.
      const keys = byStep[firstStep];
      const root = panelsRef.current;
      const ordered = [...keys].sort((a, b) => {
        const ea = root?.querySelector(`[name="${a}"]`); const eb = root?.querySelector(`[name="${b}"]`);
        if (!ea || !eb) return 0;
        return ea.compareDocumentPosition(eb) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
      });
      focusField(ordered[0]);
      return false;
    }
    return true; // valid: the form's own submit handler runs
  };

  // Expose the submit gate to the parent <form onSubmit>.
  useEffect(() => { if (onSubmitClick) onSubmitClick.current = handleSubmit; });

  // Forms that don't wire the gate themselves: the wizard guards the <form> directly. A listener on the
  // form runs before React's onSubmit (dispatched at the root), so stopping it here blocks the save.
  const submitRef = useRef(null);
  submitRef.current = handleSubmit;
  useEffect(() => {
    const form = topRef.current?.closest('form');
    if (!form) return undefined;
    form.noValidate = true; // hidden steps can't show native bubbles; the wizard checks the same rules itself
    if (onSubmitClick) return undefined;
    const onSubmit = (e) => {
      if (submitRef.current(e) === false) return;
      // Valid for the wizard: the form's own handler runs. If it then shows an error on a hidden step, go there.
      setTimeout(() => {
        const root = panelsRef.current;
        const bad = root?.querySelector('[data-wizard-step] .error-message, [data-wizard-step] .form-field-error, [data-wizard-step] .has-error, [data-wizard-step] input.error, [data-wizard-step] select.error');
        const panel = bad?.closest('[data-wizard-step]');
        if (panel && panel.hidden) {
          const step = Number(panel.getAttribute('data-wizard-step'));
          setActive(step); setVisited((v) => ({ ...v, [step]: true })); setStepErrors((c) => ({ ...c, [step]: c[step] || 1 }));
          requestAnimationFrame(() => requestAnimationFrame(() => {
            const box = bad.closest('.form-group, .form-field') || bad;
            box.scrollIntoView({ behavior: 'smooth', block: 'center' });
            box.querySelector?.('input, select, textarea')?.focus({ preventScroll: true });
          }));
        }
      }, 400);
    };
    form.addEventListener('submit', onSubmit);
    return () => form.removeEventListener('submit', onSubmit);
  }, [onSubmitClick]);

  // ---- Review: read labels + values from the mounted (hidden) steps ----
  const reviewData = () => {
    const root = panelsRef.current;
    if (!root) return [];
    return steps.map((s, i) => {
      const panel = root.querySelector(`[data-wizard-step="${i}"]`);
      const rows = [];
      panel?.querySelectorAll('.form-group, .form-field').forEach((g) => {
        if (g.parentElement?.closest('.form-group, .form-field')) return; // skip nested groups
        const label = (g.querySelector('label, .form-field-label')?.textContent || '').replace(/\*/g, '').replace(/\s+/g, ' ').trim();
        if (!label) return;
        let value = '';
        const radio = g.querySelector('input[type=radio]:checked');
        const select = g.querySelector('select');
        const file = g.querySelector('.file-name, .file-name-display');
        const dd = g.querySelector('.searchable-dropdown .dropdown-text');
        const input = g.querySelector('input:not([type=radio]):not([type=checkbox]):not([type=file]):not([type=hidden]), textarea');
        if (dd) value = dd.classList.contains('placeholder') ? '' : dd.textContent.trim();
        else if (radio) value = radio.value;
        else if (select) value = select.options[select.selectedIndex]?.text || '';
        else if (file) value = file.textContent.trim();
        else if (input) value = input.value;
        if (/^select\b/i.test(value)) value = '';
        rows.push({ label, value });
      });
      return { title: s.title, step: i, rows };
    });
  };

  const progress = Math.round((active / (total - 1)) * 100);

  // Distribute section blocks to steps.
  let cursor = 0;
  const panels = steps.map((s, i) => {
    const n = s.sections ?? 1;
    const blocks = sections.slice(cursor, cursor + n);
    cursor += n;
    return (
      <div key={i} className="fw-panel" data-wizard-step={i} hidden={active !== i} aria-hidden={active !== i}>
        <div className="fw-panel-head">
          <span className="fw-panel-icon">{React.createElement(iconOf(s.icon), { size: 20, strokeWidth: 1.8 })}</span>
          <div className="fw-panel-headtext">
            <div className="fw-panel-title" role="heading" aria-level={3}>{s.title}</div>
            {s.description && <p className="fw-panel-desc">{s.description}</p>}
          </div>
          <span className="fw-panel-step">Step {i + 1} of {total}</span>
        </div>
        {blocks}
      </div>
    );
  });

  const allSteps = [...steps.map((s) => s.title), 'Review & submit'];
  const allIcons = [...steps.map((s) => s.icon), 'review'];

  return (
    <div className="fw" ref={topRef} data-dir={dir}>
      <nav className="fw-stepper" aria-label="Form steps">
        <ol>
          {allSteps.map((title, i) => {
            const err = stepErrors[i];
            const state = err ? 'error' : i === active ? 'active' : completed[i] ? 'done' : 'todo';
            return (
              <li key={title} className={`fw-step fw-step--${state}`}>
                <button type="button" onClick={() => goTo(i)} aria-current={i === active ? 'step' : undefined}>
                  <span className="fw-step-dot">
                    {err ? <CircleAlert size={16} /> : state === 'done' ? <Check size={16} strokeWidth={2.5} /> : React.createElement(iconOf(allIcons[i]), { size: 16, strokeWidth: 1.9 })}
                  </span>
                  <span className="fw-step-text">
                    <span className="fw-step-title">{title}</span>
                    <span className="fw-step-num">Step {i + 1}</span>
                    <span className="fw-step-sub">{err ? `${err} error${err > 1 ? 's' : ''}` : state === 'done' ? 'Completed' : state === 'active' ? 'In progress' : 'Pending'}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <div className="fw-progress"><span style={{ width: `${progress}%` }} /></div>
      </nav>

      <div className="fw-card">
      <div className="fw-body" ref={panelsRef}>
        {panels}
        <div className="fw-panel" data-wizard-step={reviewIndex} hidden={active !== reviewIndex}>
          <div className="fw-panel-head">
            <span className="fw-panel-icon"><ClipboardCheck size={20} strokeWidth={1.8} /></span>
            <div className="fw-panel-headtext">
              <div className="fw-panel-title" role="heading" aria-level={3}>Review & submit</div>
              <p className="fw-panel-desc">Check the details below. Use Edit to change a section, then submit.</p>
            </div>
            <span className="fw-panel-step">Step {total} of {total}</span>
          </div>
          {active === reviewIndex && reviewData().map((sec) => (
            <section key={sec.step} className="fw-review">
              <header>
                <h4>{sec.title}{stepErrors[sec.step] ? <span className="fw-review-err">{stepErrors[sec.step]} to fix</span> : null}</h4>
                <button type="button" className="fw-link" onClick={() => goTo(sec.step)}>Edit</button>
              </header>
              <dl>
                {sec.rows.length === 0 && <div className="fw-review-empty">Nothing entered in this section.</div>}
                {sec.rows.map((r, k) => (
                  <div key={k} className="fw-review-row"><dt>{r.label}</dt><dd>{r.value || <span className="fw-muted">—</span>}</dd></div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </div>

      <footer className="fw-footer">
        <button type="button" className="fw-btn fw-btn--ghost" onClick={() => goTo(Math.max(active - 1, 0))} disabled={active === 0}>
          <ChevronLeft size={16} /> Previous
        </button>
        <span className="fw-footer-meta">{extraActions}<span>Step {active + 1} of {total}</span></span>
        {active < reviewIndex ? (
          <button key="fw-next" type="button" className="fw-btn fw-btn--primary" onClick={(e) => { e.preventDefault(); handleNext(); }}>
            {active === reviewIndex - 1 ? 'Review' : 'Next'} <ChevronRight size={16} />
          </button>
        ) : (
          <button key="fw-submit" type="submit" className="fw-btn fw-btn--primary" disabled={isSubmitting}>
            {isSubmitting ? 'Processing…' : submitLabel}
          </button>
        )}
      </footer>
      </div>
    </div>
  );
}
