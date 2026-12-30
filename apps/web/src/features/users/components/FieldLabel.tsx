/** Field label with a red star when the field is mandatory (the input itself carries aria-required). */
export function FieldLabel({ text, required }: { text: string; required?: boolean }) {
  return (
    <span className="s-field__label">
      {text}
      {required && <span className="s-req" aria-hidden="true"> *</span>}
    </span>
  );
}
