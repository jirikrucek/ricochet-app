import type { RouterHistory } from '@tanstack/react-router';
import { useEffect, useState } from 'react';

// Clear the live region before setting it again so repeated messages are heard.
const speakDelay = 50;
const announcementLifetime = 10_000;

export function useFilterAnnouncement({
  history,
  href,
  resultText,
  isShowingPreviousPage,
}: {
  history: RouterHistory;
  href: string;
  resultText: string;
  isShowingPreviousPage: boolean;
}) {
  const [request, setRequest] = useState<{ href: string }>();
  const [announcement, setAnnouncement] = useState('');
  const isFilterDestination = request?.href === href;

  useEffect(
    () =>
      history.subscribe(({ action, location }) => {
        // A pushed entry can be the filter link or Apply destination. History
        // traversal abandons the request, even if it returns to the same URL.
        setRequest((pending) =>
          action.type === 'PUSH' && pending?.href === location.href
            ? pending
            : undefined,
        );
        setAnnouncement('');
      }),
    [history],
  );

  useEffect(() => {
    if (!isFilterDestination || isShowingPreviousPage) return;

    const timer = setTimeout(() => {
      setAnnouncement(resultText);
      setRequest(undefined);
    }, speakDelay);
    return () => clearTimeout(timer);
  }, [request, isFilterDestination, isShowingPreviousPage, resultText]);

  useEffect(() => {
    if (!announcement) return;
    const timer = setTimeout(() => setAnnouncement(''), announcementLifetime);
    return () => clearTimeout(timer);
  }, [announcement]);

  function announceDestination(destination: string) {
    setAnnouncement('');
    // A repeat Apply to the same URL restarts the pending announcement.
    setRequest({ href: destination });
  }

  return { announcement, announceDestination, isFilterDestination };
}
