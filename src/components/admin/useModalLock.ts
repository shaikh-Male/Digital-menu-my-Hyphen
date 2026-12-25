import { useEffect } from 'react';

let activeLockCount = 0;
let prevHtmlOverflow = '';
let prevBodyOverflow = '';
let prevHtmlOverscroll = '';
let prevBodyOverscroll = '';
let prevRootInert = false;

/**
 * Freezes background page scrolling, pointer clicks, and keyboard focus
 * while a portal modal is mounted. Uses a reference counter so stacked
 * modals never unlock the page prematurely.
 */
export function useModalLock(isLocked = true) {
  useEffect(() => {
    if (!isLocked) return;

    const html = document.documentElement;
    const body = document.body;
    const root = document.getElementById('root');

    if (activeLockCount === 0) {
      prevHtmlOverflow = html.style.overflow;
      prevBodyOverflow = body.style.overflow;
      prevHtmlOverscroll = html.style.overscrollBehavior;
      prevBodyOverscroll = body.style.overscrollBehavior;
      prevRootInert = root ? root.hasAttribute('inert') : false;

      html.style.overflow = 'hidden';
      body.style.overflow = 'hidden';
      html.style.overscrollBehavior = 'none';
      body.style.overscrollBehavior = 'none';
      if (root) {
        root.setAttribute('inert', '');
      }
    }

    activeLockCount += 1;

    return () => {
      activeLockCount = Math.max(0, activeLockCount - 1);
      if (activeLockCount === 0) {
        html.style.overflow = prevHtmlOverflow;
        body.style.overflow = prevBodyOverflow;
        html.style.overscrollBehavior = prevHtmlOverscroll;
        body.style.overscrollBehavior = prevBodyOverscroll;
        if (root && !prevRootInert) {
          root.removeAttribute('inert');
        }
      }
    };
  }, [isLocked]);
}
