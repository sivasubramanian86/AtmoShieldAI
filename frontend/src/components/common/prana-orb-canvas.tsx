/**
 * @file prana-orb-canvas.tsx
 * @description HTML5 Canvas 3D Particle Orb Renderer and Floating Trigger Button for Prana Assistant.
 * Renders an interactive, rotating spherical particle cloud that visually shifts colors
 * between safe (emerald), warning (amber), and hazard (rose) based on live air quality.
 *
 * @module components/common/prana-orb-canvas
 * @version 1.2.0
 */

import React, { useEffect, useRef } from 'react';
import { Activity, Sparkles } from 'lucide-react';
import { Particle3D } from './prana-constants';

/**
 * Props contract for the 3D particle canvas component.
 */
interface PranaOrbCanvasProps {
  /** Atmospheric health visual indicator state controlling particle tinting. */
  visualState: 'safe' | 'warning' | 'hazard';
}

/**
 * PranaOrbCanvas Functional Component.
 * Animates a 3D point cloud projected onto a 2D canvas with orbital rotation,
 * dynamic perspective projection, and health-state color transitions.
 *
 * @param props - PranaOrbCanvasProps with visualState.
 * @returns Canvas JSX element.
 */
export const PranaOrbCanvas: React.FC<PranaOrbCanvasProps> = ({
  visualState,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const canvas = canvasRef.current!;

    const particles: Particle3D[] = [];
    for (let i = 0; i < 120; i++) {
      const theta = Math.acos(2 * Math.random() - 1);
      const phi = 2 * Math.PI * Math.random();
      const radius = 60 + Math.random() * 25;
      particles.push({
        x: radius * Math.sin(theta) * Math.cos(phi),
        y: radius * Math.sin(theta) * Math.sin(phi),
        z: radius * Math.cos(theta),
        radius: 1.5 + Math.random() * 2,
        baseColor: '#10B981',
        angleX: 0.005 + Math.random() * 0.01,
        angleY: 0.008 + Math.random() * 0.01,
        speed: 0.01 + Math.random() * 0.015,
        orbitRadius: radius,
      });
    }

    let rotX = 0;
    let rotY = 0;
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;

      const orbGlow =
        visualState === 'hazard'
          ? 'rgba(239, 68, 68, '
          : visualState === 'warning'
          ? 'rgba(245, 158, 11, '
          : 'rgba(16, 185, 129, ';

      const radialGradient = ctx.createRadialGradient(centerX, centerY, 15, centerX, centerY, 95);
      radialGradient.addColorStop(0, orbGlow + '0.45)');
      radialGradient.addColorStop(0.5, orbGlow + '0.18)');
      radialGradient.addColorStop(1, orbGlow + '0.0)');
      ctx.fillStyle = radialGradient;
      ctx.beginPath();
      ctx.arc(centerX, centerY, 95, 0, Math.PI * 2);
      ctx.fill();

      rotX += 0.008;
      rotY += 0.012;
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);

      particles.forEach((p) => {
        const x1 = p.x * cosY + p.z * sinY;
        const z1 = -p.x * sinY + p.z * cosY;
        const y2 = p.y * cosX - z1 * sinX;
        const z2 = p.y * sinX + z1 * cosX;
        const scale = 200 / (200 + z2 + 100);
        const alpha = Math.max(0.15, Math.min(0.95, (z2 + 80) / 160));
        ctx.fillStyle = orbGlow + `${alpha})`;
        ctx.beginPath();
        ctx.arc(centerX + x1 * scale, centerY + y2 * scale, p.radius * scale, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.strokeStyle = orbGlow + '0.8)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(centerX, centerY, 28 + Math.sin(rotX * 3) * 3, 0, Math.PI * 2);
      ctx.stroke();

      animFrameRef.current = requestAnimationFrame(render);
    };

    render();
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [visualState]);

  return (
    <div className="relative flex flex-col items-center justify-center p-4 rounded-2xl bg-slate-950/70 border border-slate-800 shadow-inner">
      <canvas
        ref={canvasRef}
        width={280}
        height={220}
        className="cursor-grab active:cursor-grabbing max-w-full drop-shadow-[0_0_20px_rgba(16,185,129,0.3)]"
      />
      <div className="absolute bottom-2 flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900/90 border border-slate-700 text-xs text-slate-200 backdrop-blur">
        <Activity aria-hidden="true"
          className={`h-3.5 w-3.5 ${
            visualState === 'hazard'
              ? 'text-rose-400 animate-pulse'
              : visualState === 'safe'
              ? 'text-emerald-400'
              : 'text-amber-400'
          }`}
        />
        <span>
          {visualState === 'hazard'
            ? 'Nocturnal Smog Lid (Trapping)'
            : visualState === 'safe'
            ? 'Thermal Lift Valley (Clear)'
            : 'Boundary Layer Transition'}
        </span>
      </div>
    </div>
  );
};

/**
 * Props contract for the floating orb trigger button.
 */
interface PranaFloatingOrbButtonProps {
  /** Click handler to launch the full-screen Prana assistant modal. */
  onOpen: () => void;
  /** Optional visual health state determining the button glow effect. */
  visualState?: 'safe' | 'warning' | 'hazard';
}

/**
 * PranaFloatingOrbButton Functional Component.
 * Fixed-position floating action button in the bottom-right viewport with
 * glowing radial gradients and pulsating indicators.
 *
 * @param props - PranaFloatingOrbButtonProps with onOpen and visualState.
 * @returns Button JSX element.
 */
export const PranaFloatingOrbButton: React.FC<PranaFloatingOrbButtonProps> = ({
  onOpen,
  visualState = 'safe',
}) => {
  const glowShadow =
    visualState === 'hazard'
      ? 'shadow-[0_0_25px_rgba(239,68,68,0.5)]'
      : 'shadow-[0_0_25px_rgba(16,185,129,0.5)]';

  return (
    <button
      onClick={onOpen}
      className={`fixed bottom-6 right-6 z-40 p-3.5 rounded-full bg-gradient-to-tr from-emerald-600 via-teal-500 to-cyan-400 text-slate-950 ${glowShadow} hover:scale-105 active:scale-95 transition-all flex items-center gap-2.5 font-bold group border border-emerald-300/40`}
      aria-label="Open Prana Live Hologram Assistant"
    >
      <div className="relative">
        <Sparkles className="h-5 w-5 animate-spin-slow text-slate-950" />
        <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-white"></span>
        </span>
      </div>
      <span className="text-xs tracking-wide hidden sm:inline-block pr-1 text-slate-950">
        Prana Live
      </span>
    </button>
  );
};
