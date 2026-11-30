import { useEffect, useRef, useState, type ReactNode } from 'react';

import classes from './HomePage.module.css';

/** Fades its children in the first time they scroll into view (CSS handles reduced motion). */
export function Reveal({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || !('IntersectionObserver' in window)) return setVisible(true);
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={classes.reveal} data-visible={visible || undefined} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}
