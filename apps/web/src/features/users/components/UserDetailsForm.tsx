import type { UseFormReturn } from 'react-hook-form';
import type { UserDetails } from '../schemas';
import { FieldLabel } from './FieldLabel';

interface Props {
  form: UseFormReturn<UserDetails>;
  isNew: boolean;
  /** Saving also creates an HRMS employee, which needs a mobile number. */
  createsEmployee: boolean;
}

export function UserDetailsForm({ form, isNew, createsEmployee }: Props) {
  const { register, formState: { errors } } = form;
  const mobileRequired = isNew || createsEmployee;
  return (
    <div>
      <p className="s-muted s-m0"><span className="s-req">*</span> Required</p>
      <div className="s-grid-2">
        <label className="s-field">
          <FieldLabel text="Full name" required />
          <input className="s-input" {...register('fullName')} aria-required aria-invalid={!!errors.fullName} />
          {errors.fullName && <span className="s-field__error">{errors.fullName.message}</span>}
        </label>
        <label className="s-field">
          <FieldLabel text="Email" required />
          <input className="s-input" type="email" disabled={!isNew} {...register('email')} aria-required aria-invalid={!!errors.email} />
          {!isNew && <span className="s-field__hint">Email is the identity key and cannot be changed here.</span>}
          {errors.email && <span className="s-field__error">{errors.email.message}</span>}
        </label>
        <label className="s-field">
          <span className="s-field__label">Username (optional)</span>
          <input className="s-input" autoComplete="off" {...register('username')} aria-invalid={!!errors.username} />
          <span className="s-field__hint">{createsEmployee ? 'Leave empty to use the employee code.' : 'HRMS staff usually sign in with their employee code.'}</span>
          {errors.username && <span className="s-field__error">{errors.username.message}</span>}
        </label>
        <label className="s-field">
          <FieldLabel text={mobileRequired ? 'Mobile' : 'Mobile (optional)'} required={mobileRequired} />
          <input className="s-input" inputMode="tel" maxLength={isNew ? 10 : 20} {...register('mobile')} aria-required={mobileRequired} aria-invalid={!!errors.mobile} />
          {errors.mobile && <span className="s-field__error">{errors.mobile.message}</span>}
        </label>
      </div>
      {isNew && <p className="s-muted s-m0">A temporary password is generated and shown once after you create the user.</p>}
    </div>
  );
}
