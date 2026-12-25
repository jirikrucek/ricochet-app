import { Outlet } from '@tanstack/react-router';
import { AppFooter } from './AppFooter';
import { CookiePolicy } from './CookiePolicy';
import { TopNav } from './TopNav';

export function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <TopNav />
      <CookiePolicy />
      <main className="mx-auto w-full max-w-app-shell flex-1 px-base py-section">
        <Outlet />
      </main>
      <AppFooter />
    </div>
  );
}
