import type { JSX } from 'react';

const MOTES = [
  { left: '12%', bottom: '18%', delay: '0s', size: 'w-1.5 h-1.5', color: 'bg-cyan-300' },
  { left: '24%', bottom: '32%', delay: '1.6s', size: 'w-1 h-1', color: 'bg-amber-300' },
  { left: '38%', bottom: '14%', delay: '2.9s', size: 'w-1.5 h-1.5', color: 'bg-sky-300' },
  { left: '53%', bottom: '26%', delay: '0.8s', size: 'w-1 h-1', color: 'bg-amber-400' },
  { left: '67%', bottom: '19%', delay: '3.4s', size: 'w-1.5 h-1.5', color: 'bg-cyan-400' },
  { left: '79%', bottom: '28%', delay: '2.1s', size: 'w-1 h-1', color: 'bg-amber-300' },
  { left: '90%', bottom: '22%', delay: '4.2s', size: 'w-1.5 h-1.5', color: 'bg-sky-400' },
] as const;

const TOWER_BEACONS = [
  { left: '21%', top: '28%', delay: '0s', glow: 'bg-cyan-400/25' },
  { left: '50%', top: '18%', delay: '1.2s', glow: 'bg-amber-400/25' },
  { left: '78%', top: '24%', delay: '2.3s', glow: 'bg-sky-400/25' },
] as const;

/**
 * Viewport-locked multi-layer animated Band Towers vista behind the Title Screen.
 * Uses only GPU-composited transform/opacity properties and respects prefers-reduced-motion.
 */
export function AnimatedTowersBackdrop(): JSX.Element {
  return (
    <div
      data-testid="animated-towers-backdrop"
      className="fixed inset-0 pointer-events-none select-none overflow-hidden bg-slate-950"
    >
      {/* Layer 1: Band Towers Artwork with ultra-slow atmospheric drift */}
      <img
        src="/assets/concepts/band_towers_map.jpg"
        alt=""
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover object-top opacity-40 animate-backdrop-drift"
      />

      {/* Layer 2: Drifting multi-depth mist/cloud ribbons */}
      <div
        aria-hidden="true"
        className="absolute inset-x-[-10%] top-[18%] h-44 bg-gradient-to-r from-transparent via-cyan-400/12 to-transparent blur-2xl animate-cloud-glide"
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-[-10%] top-[44%] h-52 bg-gradient-to-r from-transparent via-amber-400/10 to-transparent blur-3xl animate-cloud-reverse"
      />

      {/* Layer 3: Tower Spire Beacons */}
      {TOWER_BEACONS.map((beacon, idx) => (
        <div
          key={String(idx)}
          aria-hidden="true"
          style={{ left: beacon.left, top: beacon.top, animationDelay: beacon.delay }}
          className={`absolute w-28 h-28 -translate-x-1/2 -translate-y-1/2 rounded-full blur-2xl ${beacon.glow} animate-beacon-pulse`}
        />
      ))}

      {/* Layer 4: Rising Arcane Particles */}
      {MOTES.map((mote, idx) => (
        <span
          key={String(idx)}
          aria-hidden="true"
          style={{ left: mote.left, bottom: mote.bottom, animationDelay: mote.delay }}
          className={`absolute rounded-full ${mote.size} ${mote.color} shadow-[0_0_8px_currentColor] animate-mote-rise`}
        />
      ))}

      {/* Measured contrast scrim ensuring WCAG AA readability and smooth bottom fade */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/55 via-slate-950/78 to-slate-950" />
    </div>
  );
}
