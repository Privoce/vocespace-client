import { useEffect, useState, type CSSProperties } from 'react';
import { fullscreenLayout } from '@vocespace/ui';

export function useFullscreenViewport(id: string | undefined, landscape?: boolean) {
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [override, setOverride] = useState<{ id: string; landscape: boolean }>();
  const direction = override?.id === id ? override?.landscape : landscape;
  useEffect(() => {
    if (!id) { setOverride(undefined); return; }
    const measure = () => setViewport({
      width: window.visualViewport?.width || window.innerWidth,
      height: window.visualViewport?.height || window.innerHeight,
    });
    measure();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('resize', measure);
    window.visualViewport?.addEventListener('resize', measure);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('resize', measure);
      window.visualViewport?.removeEventListener('resize', measure);
    };
  }, [id]);
  const frame = fullscreenLayout(viewport.width, viewport.height, direction);
  const outer: CSSProperties = id ? {
    position: 'fixed', inset: 0, width: '100%', height: '100dvh', zIndex: 1000,
    background: '#111', overflow: 'hidden',
  } : { display: 'flex', flex: 1, minHeight: 0, width: '100%' };
  const inner: CSSProperties = id && viewport.width ? {
    display: 'flex', position: 'absolute', width: frame.width, height: frame.height,
    left: (viewport.width - frame.width) / 2, top: (viewport.height - frame.height) / 2,
    transform: frame.rotated ? 'rotate(90deg)' : undefined,
  } : { display: 'flex', flex: 1, minHeight: 0, width: '100%' };
  return { outer, inner, rotate: () => { if (id) setOverride({ id, landscape: !direction }); } };
}
