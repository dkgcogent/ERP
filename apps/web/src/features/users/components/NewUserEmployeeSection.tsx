import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { Spinner } from '@/components/ui';
import { usePincodeAutofill } from '../hooks/usePincodeAutofill';
import { errorMessage } from '../hooks/useUserMutations';
import type { NewEmployee } from '../schemas';
import { usersKeys, usersService } from '../services/usersService';
import { FieldLabel } from './FieldLabel';
import { HrmsEmployeePicker } from './HrmsEmployeePicker';

export type EmployeeMode = 'new' | 'existing';

interface Props {
  mode: EmployeeMode;
  onModeChange: (mode: EmployeeMode) => void;
  /** Needs hrms.employee.create; without it only linking is offered. */
  canCreate: boolean;
  form: UseFormReturn<NewEmployee>;
  employeeId: number | null;
  onEmployeeChange: (id: number | null) => void;
  error: string | null;
}

/** HRMS role without an employee record yet: create the employee record with the login, or link one that already exists. */
export function NewUserEmployeeSection({ mode, onModeChange, canCreate, form, employeeId, onEmployeeChange, error }: Props) {
  return (
    <div className="s-rolemod__extra">
      {canCreate && (
        <div className="s-rolemod__opts" role="radiogroup" aria-label="HRMS employee record">
          <label className="s-check">
            <input type="radio" name="employee-mode" checked={mode === 'new'} onChange={() => onModeChange('new')} />
            <span>New employee</span>
          </label>
          <label className="s-check">
            <input type="radio" name="employee-mode" checked={mode === 'existing'} onChange={() => onModeChange('existing')} />
            <span>Existing employee</span>
          </label>
        </div>
      )}
      {mode === 'new' ? (
        <EmployeeFields form={form} />
      ) : (
        <HrmsEmployeePicker value={employeeId} onChange={onEmployeeChange} />
      )}
      {error && <span className="s-field__error" role="alert">{error}</span>}
    </div>
  );
}

function EmployeeFields({ form }: { form: UseFormReturn<NewEmployee> }) {
  const { register, setValue, watch, formState: { errors } } = form;
  const options = useQuery({ queryKey: usersKeys.employeeFormOptions, queryFn: usersService.employeeFormOptions, staleTime: 60_000 });
  const departmentId = watch('departmentId');
  const { onPincodeChange, hint } = usePincodeAutofill(form);

  if (options.isLoading) return <Spinner />;
  if (!options.data) return <div className="s-alert s-alert--error">Could not load the HRMS lists. {errorMessage(options.error)}</div>;
  const { manpowerTypes, departments, designations, workLocations, shifts } = options.data;

  const field = (name: keyof NewEmployee, label: string, control: ReactNode) => (
    <label className="s-field">
      <FieldLabel text={label} required />
      {control}
      {errors[name] && <span className="s-field__error">{errors[name]?.message}</span>}
    </label>
  );
  const input = (name: keyof NewEmployee, label: string, type = 'text') =>
    field(name, label, <input className="s-input" type={type} {...register(name)} aria-required aria-invalid={!!errors[name]} />);
  const select = (name: keyof NewEmployee, label: string, list: Array<{ id: number | string; name: string }>, onChange?: () => void) =>
    field(
      name,
      label,
      <select className="s-select" {...register(name, { onChange })} aria-required aria-invalid={!!errors[name]}>
        <option value="">Choose…</option>
        {list.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
      </select>,
    );

  return (
    <>
      <p className="s-muted">
        Creates the person in HRMS → Employees too. The employee code is generated, and becomes the username if you leave that empty.
      </p>
      <div className="s-grid-2">
        {input('dateOfBirth', 'Date of birth', 'date')}
        {select('gender', 'Gender', [{ id: 'MALE', name: 'Male' }, { id: 'FEMALE', name: 'Female' }, { id: 'OTHER', name: 'Other' }])}
        {select('departmentId', 'Department', departments, () => setValue('designationId', ''))}
        {select('designationId', 'Designation', designations.filter((d) => String(d.departmentId) === departmentId))}
        {select('manpowerTypeId', 'Manpower type', manpowerTypes)}
        {select('shiftId', 'Shift', shifts)}
        {select('workLocationId', 'Work location', workLocations)}
        {input('joiningDate', 'Joining date', 'date')}
        {input('address', 'Address')}
        {field(
          'pincode',
          'Pincode',
          <>
            <input
              className="s-input"
              inputMode="numeric"
              maxLength={6}
              {...register('pincode', { onChange: () => void onPincodeChange() })}
              aria-required
              aria-invalid={!!errors.pincode}
            />
            <span className="s-field__hint" aria-live="polite">{hint}</span>
          </>,
        )}
        {input('city', 'City')}
        {input('state', 'State')}
      </div>
    </>
  );
}
