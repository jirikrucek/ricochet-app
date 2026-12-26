import { useRef } from 'react';
import { Outlet } from '@tanstack/react-router';
import { AppFooter } from './AppFooter';
import { CookiePrompt } from './CookiePolicy';
import { TopNav } from './TopNav';

export function AppLayout() {
  const contentRef = useRef<HTMLElement>(null);

  return (
    <div className="flex min-h-screen flex-col">
      <TopNav />
      <CookiePrompt contentRef={contentRef} />
      <main
        ref={contentRef}
        tabIndex={-1}
        className="mx-auto w-full max-w-app-shell flex-1 px-base py-section outline-none"
      >
        <Outlet />
      </main>
      <AppFooter />
    </div>
  );
}
