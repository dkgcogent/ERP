import type { ModuleRole, SuiteUser } from '@cogent/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { ConfirmDialog, Dialog, Spinner } from '@/components/ui';
import { useAuth } from '@/features/auth';
import { errorMessage, useUserMutations } from '../hooks/useUserMutations';
import { emptyEmployee, newEmployeeSchema, newUserDetailsSchema, userDetailsSchema, type NewEmployee, type UserDetails } from '../schemas';
import { usersKeys, usersService } from '../services/usersService';
import { NewUserEmployeeSection, type EmployeeMode } from './NewUserEmployeeSection';
import { RoleEditor } from './RoleEditor';
import { TempPasswordDialog } from './TempPasswordDialog';
import { UserDetailsForm } from './UserDetailsForm';
import { UserSecurityPanel } from './UserSecurityPanel';

type Tab = 'details' | 'access' | 'security';
type Confirm = null | 'deactivate' | 'activate' | 'reset';

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'details', label: 'Details' },
  { id: 'access', label: 'Access' },
  { id: 'security', label: 'Security' },
];

const sameRoles = (a: ModuleRole[], b: ModuleRole[]) =>
  a.length === b.length && a.every((x) => b.some((y) => y.module === x.module && y.role === x.role));

/** Create (user = null) or edit a suite user. Shows a one-time temporary password after create/reset. */
export function UserDialog({ user, onClose }: { user: SuiteUser | null; onClose: () => void }) {
  const isNew = !user;
  const { me, can } = useAuth();
  const [tab, setTab] = useState<Tab>('details');
  const [roles, setRoles] = useState<ModuleRole[]>(user?.roles ?? []);
  const [savedRoles, setSavedRoles] = useState<ModuleRole[]>(user?.roles ?? []);
  const [hrmsEmployeeId, setHrmsEmployeeId] = useState<number | null>(null);
  const [employeeMode, setEmployeeMode] = useState<EmployeeMode>(can('hrms.employee.create') ? 'new' : 'existing');
  const [employeeError, setEmployeeError] = useState<string | null>(null);
  const [rolesError, setRolesError] = useState(false);
  const [tempPassword, setTempPassword] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<Confirm>(null);

  const catalogue = useQuery({ queryKey: usersKeys.roles, queryFn: usersService.rolesCatalogue, staleTime: 5 * 60_000 });
  const linked = useQuery({
    queryKey: usersKeys.linkedEmployee(user?.id ?? 0),
    queryFn: () => usersService.linkedEmployee(user!.id),
    enabled: !isNew,
  });
  const form = useForm<UserDetails>({
    resolver: zodResolver(isNew ? newUserDetailsSchema : userDetailsSchema),
    mode: 'onBlur',
    defaultValues: { fullName: user?.name ?? '', email: user?.email ?? '', username: user?.username ?? '', mobile: user?.mobile ?? '' },
  });

  const employeeForm = useForm<NewEmployee>({ resolver: zodResolver(newEmployeeSchema), mode: 'onBlur', defaultValues: emptyEmployee });

  const m = useUserMutations(user?.id ?? null, {
    onCreated: (pwd) => setTempPassword(pwd),
    onDetailsSaved: () => form.reset(form.getValues()),
    onRolesSaved: (r) => {
      setRoles(r);
      setSavedRoles(r);
      setHrmsEmployeeId(null);
      employeeForm.reset(emptyEmployee);
    },
    onActiveChanged: onClose,
    onPasswordReset: (pwd) => setTempPassword(pwd),
    onSettled: () => setConfirm(null),
  });

  const rolesDirty = !sameRoles(roles, savedRoles) || hrmsEmployeeId !== null || employeeForm.formState.isDirty;
  const dirty = form.formState.isDirty || rolesDirty;
  const busy = m.create.isPending || m.saveDetails.isPending || m.saveRoles.isPending;
  const confirmDiscard = () => !dirty || window.confirm('Discard unsaved changes?');

  // An HRMS role needs an employee record, otherwise the person never shows in HRMS > Employees.
  const needsEmployee = roles.some((r) => r.module === 'hrms') && (isNew || linked.data === null);
  const createsEmployee = needsEmployee && employeeMode === 'new';

  const submit = async () => {
    const detailsOk = !isNew || (await form.trigger(undefined, { shouldFocus: true }));
    const employeeOk = !createsEmployee || (await employeeForm.trigger(undefined, { shouldFocus: detailsOk }));
    const details = form.getValues();
    let personOk = true;
    // New users: the mobile number is already checked by newUserDetailsSchema.
    if (!isNew && createsEmployee && !/^[0-9]{10}$/.test((details.mobile ?? '').trim())) {
      form.setError('mobile', { message: 'Enter a 10-digit mobile number' });
      personOk = false;
    }
    let error: string | null = null;
    if (needsEmployee && employeeMode === 'existing' && !hrmsEmployeeId) error = 'Choose the employee to link';
    // Existing user: the server uses the saved name and mobile, which live on the Details tab.
    else if (!isNew && createsEmployee && (!personOk || form.formState.isDirty)) error = 'Save the mobile number in the Details tab first, then save access.';
    setEmployeeError(error);
    const noRoles = isNew && !roles.length;
    setRolesError(noRoles);
    if (!isNew && employeeOk && !personOk) setTab('details');
    if (!detailsOk || !employeeOk || !personOk || error || noRoles) return;

    const access = {
      roles,
      hrmsEmployeeId: createsEmployee ? null : hrmsEmployeeId,
      newEmployee: createsEmployee ? employeeForm.getValues() : null,
    };
    if (isNew) m.create.mutate({ details, ...access });
    else m.saveRoles.mutate(access);
  };

  if (tempPassword) return <TempPasswordDialog password={tempPassword} onClose={onClose} />;

  const access = catalogue.isLoading ? (
    <div className="s-fullpage s-fullpage--sm"><Spinner /></div>
  ) : catalogue.error ? (
    <div className="s-alert s-alert--error">Could not load roles. {errorMessage(catalogue.error)}</div>
  ) : (
    <RoleEditor
      catalogue={catalogue.data!}
      value={roles}
      onChange={setRoles}
      hrmsEmployeeId={hrmsEmployeeId}
      onHrmsEmployeeChange={setHrmsEmployeeId}
      hasHrmsLogin={!isNew && savedRoles.some((r) => r.module === 'hrms')}
      hrmsSection={
        needsEmployee ? (
          <NewUserEmployeeSection
            mode={employeeMode}
            onModeChange={(mode) => { setEmployeeMode(mode); setEmployeeError(null); }}
            canCreate={can('hrms.employee.create')}
            form={employeeForm}
            employeeId={hrmsEmployeeId}
            onEmployeeChange={(id) => { setHrmsEmployeeId(id); setEmployeeError(null); }}
            error={employeeError}
          />
        ) : undefined
      }
    />
  );

  const footer = (
    <>
      <button type="button" className="s-btn s-btn--ghost" onClick={() => confirmDiscard() && onClose()}>
        {isNew ? 'Cancel' : 'Close'}
      </button>
      {isNew && (
        <button
          type="button"
          className="s-btn s-btn--primary"
          disabled={busy}
          onClick={() => void submit()}
        >
          {m.create.isPending ? <><Spinner size={16} /> Creating…</> : 'Create user'}
        </button>
      )}
      {!isNew && tab === 'details' && can('suite.user.edit') && (
        <button type="button" className="s-btn s-btn--primary" disabled={busy || !form.formState.isDirty} onClick={form.handleSubmit((v) => m.saveDetails.mutate(v))}>
          {m.saveDetails.isPending ? <><Spinner size={16} /> Saving…</> : 'Save details'}
        </button>
      )}
      {!isNew && tab === 'access' && can('suite.role.edit') && (
        <button type="button" className="s-btn s-btn--primary" disabled={busy || !rolesDirty || linked.isLoading} onClick={() => void submit()}>
          {m.saveRoles.isPending ? <><Spinner size={16} /> Saving…</> : 'Save access'}
        </button>
      )}
    </>
  );

  return (
    <>
      <Dialog title={isNew ? 'New user' : user.name} onClose={onClose} footer={footer} confirmClose={confirmDiscard}>
        {isNew ? (
          <>
            <UserDetailsForm form={form} isNew createsEmployee={createsEmployee} />
            <h3 className="s-subhead">Module access<span className="s-req" aria-hidden="true"> *</span></h3>
            {rolesError && !roles.length && <p className="s-field__error" role="alert">Choose at least one role</p>}
            {access}
          </>
        ) : (
          <>
            <div className="s-tabs" role="tablist">
              {TABS.map((t) => (
                <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={`s-tab${tab === t.id ? ' is-active' : ''}`} onClick={() => setTab(t.id)}>
                  {t.label}
                </button>
              ))}
            </div>
            {tab === 'details' && <UserDetailsForm form={form} isNew={false} createsEmployee={createsEmployee} />}
            {tab === 'access' && access}
            {tab === 'security' && (
              <UserSecurityPanel
                user={user}
                canEdit={can('suite.user.edit')}
                isSelf={user.id === me?.user.id}
                onReset={() => setConfirm('reset')}
                onDeactivate={() => setConfirm('deactivate')}
                onActivate={() => setConfirm('activate')}
              />
            )}
          </>
        )}
      </Dialog>

      {confirm && user && (
        <ConfirmDialog
          title={confirm === 'reset' ? 'Reset password?' : confirm === 'deactivate' ? 'Deactivate user?' : 'Activate user?'}
          message={
            confirm === 'reset' ? (
              <>A new temporary password will replace <strong>{user.name}</strong>’s current password in the suite and the old TMS, HRMS and Finance apps.</>
            ) : confirm === 'deactivate' ? (
              <><strong>{user.name}</strong> will no longer be able to sign in. Their records stay in place, and you can activate them again later.</>
            ) : (
              <><strong>{user.name}</strong> will be able to sign in again with their current password.</>
            )
          }
          confirmLabel={confirm === 'reset' ? 'Reset password' : confirm === 'deactivate' ? 'Deactivate' : 'Activate'}
          danger={confirm === 'deactivate'}
          busy={m.resetPassword.isPending || m.setActive.isPending}
          onCancel={() => setConfirm(null)}
          onConfirm={() => (confirm === 'reset' ? m.resetPassword.mutate() : m.setActive.mutate(confirm === 'activate'))}
        />
      )}
    </>
  );
}
