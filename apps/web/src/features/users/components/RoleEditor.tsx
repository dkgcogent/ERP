import type { ModuleCode, ModuleRole } from '@cogent/shared';
import type { ReactNode } from 'react';
import { useAuth } from '@/features/auth';
import type { RolesCatalogue } from '../types';
import { HrmsEmployeePicker } from './HrmsEmployeePicker';

const ORDER: ModuleCode[] = ['tms', 'hrms', 'finance', 'suite'];

interface Props {
  catalogue: RolesCatalogue;
  value: ModuleRole[];
  onChange: (roles: ModuleRole[]) => void;
  hrmsEmployeeId: number | null;
  onHrmsEmployeeChange: (id: number | null) => void;
  /** HRMS login already exists for this user (then linking an employee is optional). */
  hasHrmsLogin?: boolean;
  /** Replaces the plain employee picker (New user form: link or create an employee). */
  hrmsSection?: ReactNode;
}

/** One block per module; a user can hold several roles per module (e.g. HRMS_ADMIN + FINANCE_VIEWER). */
export function RoleEditor({ catalogue, value, onChange, hrmsEmployeeId, onHrmsEmployeeChange, hasHrmsLogin, hrmsSection }: Props) {
  const { me } = useAuth();
  const isSelected = (module: ModuleCode, role: string) => value.some((r) => r.module === module && r.role === role);
  const toggle = (module: ModuleCode, role: string) =>
    onChange(isSelected(module, role) ? value.filter((r) => !(r.module === module && r.role === role)) : [...value, { module, role }]);

  const label = (m: ModuleCode) => catalogue.modules.find((x) => x.code === m)?.label ?? m;
  const wantsHrms = value.some((r) => r.module === 'hrms');

  return (
    <div className="s-rolegrid">
      {ORDER.map((m) => {
        const options = (catalogue.assignable[m] ?? []).filter((o) => o.name !== 'Super Admin' || me?.superAdmin);
        if (!options.length) return null;
        const count = value.filter((r) => r.module === m).length;
        return (
          <fieldset key={m} className="s-rolemod">
            <legend className="s-rolemod__title">
              <span>{label(m)}</span>
              <span className="s-muted">{count ? `${count} selected` : 'No access'}</span>
            </legend>
            <div className="s-rolemod__opts">
              {options.map((o) => (
                <label key={o.name} className="s-check" title={o.code}>
                  <input type="checkbox" checked={isSelected(m, o.name)} onChange={() => toggle(m, o.name)} />
                  <span>{o.name}</span>
                </label>
              ))}
            </div>
            {m === 'hrms' && wantsHrms && (hrmsSection ??
              <HrmsEmployeePicker value={hrmsEmployeeId} onChange={onHrmsEmployeeChange} optional={hasHrmsLogin} />
            )}
          </fieldset>
        );
      })}
    </div>
  );
}
