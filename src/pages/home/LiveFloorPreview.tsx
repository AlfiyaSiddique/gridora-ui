import { useReducedMotion } from '@mantine/hooks';
import { useEffect, useState } from 'react';

import { COLUMNS } from '../../features/floor/floorUtils';
import classes from './HomePage.module.css';

const INITIAL_OCCUPIED = [2, 3, 6, 7, 9, 12, 13, 16, 18, 19, 21, 23];
const MIN_OCCUPIED = 9;
const MAX_OCCUPIED = 17;

const codeOf = (index: number) => `${COLUMNS[index % 5]}${Math.floor(index / 5) + 1}`;
const pick = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)];

/**
 * Decorative, self-running illustration of the floor map for the home page.
 * It uses no API data: every 1.8 s one storage cell is loaded or unloaded so
 * visitors see what "live" means. Occupancy stays within a plausible band, and
 * the animation is disabled for users who prefer reduced motion.
 */
export function LiveFloorPreview() {
  const reducedMotion = useReducedMotion();
  // One state object so the highlighted cell always matches the cell that changed.
  const [{ occupied, changed }, setFloor] = useState(() => ({
    occupied: new Set(INITIAL_OCCUPIED),
    changed: null as number | null,
  }));

  useEffect(() => {
    if (reducedMotion) return;
    const timer = window.setInterval(() => {
      setFloor(({ occupied: current }) => {
        const storage = Array.from({ length: 24 }, (_, i) => i + 1);
        const full = storage.filter((i) => current.has(i));
        const empty = storage.filter((i) => !current.has(i));
        const load = full.length <= MIN_OCCUPIED || (full.length < MAX_OCCUPIED && Math.random() < 0.5);
        const target = load ? pick(empty) : pick(full);
        const next = new Set(current);
        if (load) next.add(target);
        else next.delete(target);
        return { occupied: next, changed: target };
      });
    }, 1800);
    return () => window.clearInterval(timer);
  }, [reducedMotion]);

  return (
    <div className={classes.preview} aria-hidden="true">
      <div className={classes.previewHeader}>
        <span className={classes.previewTitle}>Floor · Zone A</span>
        <span className={classes.livePill}>
          <span className={classes.liveDot} />
          Live
        </span>
      </div>
      <div className={classes.previewGrid}>
        {Array.from({ length: 25 }, (_, index) => {
          const state = index === 0 ? 'transfer' : occupied.has(index) ? 'occupied' : 'free';
          return (
            <span key={index} className={classes.previewCell} data-state={state} data-changed={changed === index || undefined}>
              <span className={classes.previewCode}>{codeOf(index)}</span>
            </span>
          );
        })}
      </div>
      <div className={classes.previewFooter}>
        <span>
          <b className={classes.countOccupied}>{occupied.size}</b> occupied
        </span>
        <span>
          <b className={classes.countFree}>{24 - occupied.size}</b> free
        </span>
        <span className={classes.previewHint}>A1 transfer point</span>
      </div>
    </div>
  );
}
