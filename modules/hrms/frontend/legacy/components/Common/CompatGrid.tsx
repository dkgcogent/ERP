// MUI v7 Grid ignores the legacy `item` / `xs` / `sm` / `md` / `lg` / `xl` props, so pages written for the old API
// collapse every column to its content width. This wrapper translates them to the v7 `size` prop. Layout only.
import { Grid as MuiGrid, type GridProps } from '@mui/material';

type Bp = number | boolean | 'auto';
type CompatGridProps = GridProps & { item?: boolean; xs?: Bp; sm?: Bp; md?: Bp; lg?: Bp; xl?: Bp };

const toSize = (v: Bp) => (v === true ? 'grow' : v);

export default function Grid(props: CompatGridProps) {
  const { item, xs, sm, md, lg, xl, size, ...rest } = props as any;
  if (size !== undefined) return <MuiGrid size={size} {...rest} />;
  if (item || xs !== undefined || sm !== undefined || md !== undefined || lg !== undefined || xl !== undefined) {
    const s: Record<string, any> = {};
    if (xs !== undefined) s.xs = toSize(xs);
    if (sm !== undefined) s.sm = toSize(sm);
    if (md !== undefined) s.md = toSize(md);
    if (lg !== undefined) s.lg = toSize(lg);
    if (xl !== undefined) s.xl = toSize(xl);
    return <MuiGrid component="div" size={s} {...rest} />;
  }
  return <MuiGrid {...rest} />;
}
