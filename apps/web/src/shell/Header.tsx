import { Link } from 'react-router-dom';
import { Icon } from '@/components/ui';
import logo from '@/assets/logo.jpg';
import { ModuleSwitcher } from './ModuleSwitcher';
import { UserMenu } from './UserMenu';

export function Header({ drawerOpen, onOpenDrawer }: { drawerOpen: boolean; onOpenDrawer: () => void }) {
  return (
    <header className="s-header">
      <button type="button" className="s-iconbtn s-header__burger" aria-label="Open menu" aria-expanded={drawerOpen} onClick={onOpenDrawer}>
        <Icon name="menu" size={22} />
      </button>
      <Link to="/dashboard" className="s-brand" aria-label="Cogentes home">
        <img src={logo} alt="Cogentes" className="s-brand__logo" />
      </Link>
      <ModuleSwitcher />
      <div className="s-header__spacer" />
      <UserMenu />
    </header>
  );
}
