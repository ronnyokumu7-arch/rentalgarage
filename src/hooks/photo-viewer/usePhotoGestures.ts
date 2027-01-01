// src/hooks/photo-viewer/usePhotoGestures.ts
// The finger work of the full-screen photo viewer:
//   swipe sideways → next / previous photo (with a soft pull at the ends)
//   drag up or down → the photo follows; let go far enough and the viewer closes
//   pinch or double-tap → zoom in (up to 4x); drag to look around while zoomed
//   single tap → show or hide the controls
// Works the same with a mouse, so it can be tried on a computer too.
"use client";

import { useCallback, useRef, useState, type PointerEvent } from "react";

const SWIPE_SHARE = 0.18; // of the screen width
const SWIPE_SPEED = 0.5; // px per ms, a quick flick counts too
const DISMISS_PX = 110;
const MAX_ZOOM = 4;
const DOUBLE_TAP_ZOOM = 2.5;
const TAP_MS = 260;
const SLOP_PX = 8;

export interface PhotoMotion {
  /** Sideways drag of the photo strip, px. */
  offsetX: number;
  /** Up/down drag of the photo while closing by swipe, px. */
  dragY: number;
  scale: number;
  /** Pan while zoomed, px. */
  tx: number;
  ty: number;
  /** A finger is down: follow it without easing. */
  dragging: boolean;
}

const REST: PhotoMotion = { offsetX: 0, dragY: 0, scale: 1, tx: 0, ty: 0, dragging: false };

interface Options {
  count: number;
  index: number;
  onIndex: (next: number) => void;
  onDismiss: () => void;
  onTap: () => void;
}

type Axis = null | "x" | "y" | "pan" | "pinch";

export function usePhotoGestures({ count, index, onIndex, onDismiss, onTap }: Options) {
  const [motion, setMotion] = useState<PhotoMotion>(REST);
  const live = useRef(motion);
  const update = useCallback((next: Partial<PhotoMotion>) => {
    live.current = { ...live.current, ...next };
    setMotion(live.current);
  }, []);

  const points = useRef(new Map<number, { x: number; y: number }>());
  const g = useRef({
    axis: null as Axis,
    sx: 0,
    sy: 0,
    st: 0,
    left: 0,
    top: 0,
    w: 1,
    h: 1,
    startDist: 1,
    startScale: 1,
    startTx: 0,
    startTy: 0,
    moved: false,
  });
  const lastTap = useRef<{ t: number; x: number; y: number } | null>(null);
  const tapTimer = useRef<number | undefined>(undefined);

  /** Keep a zoomed photo from being dragged off screen. */
  const clampPan = (tx: number, ty: number, scale: number) => {
    const maxX = (g.current.w * (scale - 1)) / 2;
    const maxY = (g.current.h * (scale - 1)) / 2;
    return { tx: Math.max(-maxX, Math.min(maxX, tx)), ty: Math.max(-maxY, Math.min(maxY, ty)) };
  };

  const spread = () => {
    const [a, b] = Array.from(points.current.values());
    return Math.hypot(a.x - b.x, a.y - b.y) || 1;
  };

  /** Start measuring from where the fingers are now. */
  const rebase = (x: number, y: number) => {
    Object.assign(g.current, {
      sx: x,
      sy: y,
      st: performance.now(),
      startTx: live.current.tx,
      startTy: live.current.ty,
    });
  };

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    points.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (points.current.size === 1) {
      const r = e.currentTarget.getBoundingClientRect();
      Object.assign(g.current, { axis: null, left: r.left, top: r.top, w: r.width, h: r.height, moved: false });
      rebase(e.clientX, e.clientY);
    } else if (points.current.size === 2) {
      Object.assign(g.current, {
        axis: "pinch",
        moved: true,
        startDist: spread(),
        startScale: live.current.scale,
        startTx: live.current.tx,
        startTy: live.current.ty,
      });
      update({ offsetX: 0, dragY: 0 });
    }
    update({ dragging: true });
  };

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    if (!points.current.has(e.pointerId)) return;
    points.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const s = g.current;

    if (s.axis === "pinch") {
      if (points.current.size < 2) return;
      const scale = Math.max(1, Math.min(MAX_ZOOM, (s.startScale * spread()) / s.startDist));
      update({ scale, ...clampPan(s.startTx, s.startTy, scale) });
      return;
    }

    let dx = e.clientX - s.sx;
    const dy = e.clientY - s.sy;
    if (!s.moved && Math.hypot(dx, dy) < SLOP_PX) return;
    s.moved = true;
    if (s.axis === null) s.axis = live.current.scale > 1 ? "pan" : Math.abs(dx) > Math.abs(dy) ? "x" : "y";

    if (s.axis === "x") {
      const atEdge = (index === 0 && dx > 0) || (index === count - 1 && dx < 0);
      if (atEdge) dx /= 3;
      update({ offsetX: dx });
    } else if (s.axis === "y") {
      update({ dragY: dy });
    } else {
      update(clampPan(s.startTx + dx, s.startTy + dy, live.current.scale));
    }
  };

  const handleTap = (x: number, y: number) => {
    const now = performance.now();
    const prev = lastTap.current;
    if (prev && now - prev.t < TAP_MS && Math.hypot(x - prev.x, y - prev.y) < 30) {
      // Double tap: zoom in on that spot, or back out.
      window.clearTimeout(tapTimer.current);
      lastTap.current = null;
      if (live.current.scale > 1) {
        update({ scale: 1, tx: 0, ty: 0 });
      } else {
        const s = g.current;
        const lx = x - s.left;
        const ly = y - s.top;
        update({
          scale: DOUBLE_TAP_ZOOM,
          ...clampPan((s.w / 2 - lx) * (DOUBLE_TAP_ZOOM - 1), (s.h / 2 - ly) * (DOUBLE_TAP_ZOOM - 1), DOUBLE_TAP_ZOOM),
        });
      }
      return;
    }
    lastTap.current = { t: now, x, y };
    tapTimer.current = window.setTimeout(() => {
      lastTap.current = null;
      onTap();
    }, TAP_MS);
  };

  const finish = (e: PointerEvent<HTMLElement>, cancelled: boolean) => {
    if (!points.current.has(e.pointerId)) return;
    points.current.delete(e.pointerId);
    const s = g.current;

    if (s.axis === "pinch") {
      const rest = Array.from(points.current.values())[0];
      if (rest) {
        // One finger still down: carry on as a pan from here.
        s.axis = "pan";
        rebase(rest.x, rest.y);
        return;
      }
      if (live.current.scale < 1.05) update({ scale: 1, tx: 0, ty: 0 });
      update({ dragging: false });
      return;
    }
    if (points.current.size > 0) return;

    const dx = e.clientX - s.sx;
    const dy = e.clientY - s.sy;
    const dt = Math.max(1, performance.now() - s.st);

    if (!s.moved) {
      if (!cancelled) handleTap(e.clientX, e.clientY);
    } else if (s.axis === "x") {
      const v = dx / dt;
      if ((dx < -s.w * SWIPE_SHARE || v < -SWIPE_SPEED) && index < count - 1) goTo(index + 1);
      else if ((dx > s.w * SWIPE_SHARE || v > SWIPE_SPEED) && index > 0) goTo(index - 1);
      update({ offsetX: 0 });
    } else if (s.axis === "y") {
      // Far or fast enough closes; the photo then flies back from where it is.
      if (Math.abs(dy) > DISMISS_PX || Math.abs(dy / dt) > 0.6) onDismiss();
      else update({ dragY: 0 });
    }
    update({ dragging: false });
  };

  /** Move to another photo; a zoomed photo zooms back out first. */
  const goTo = (next: number) => {
    if (next < 0 || next >= count) return;
    update({ scale: 1, tx: 0, ty: 0, offsetX: 0 });
    onIndex(next);
  };

  return {
    motion,
    goTo,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: (e: PointerEvent<HTMLElement>) => finish(e, false),
      onPointerCancel: (e: PointerEvent<HTMLElement>) => finish(e, true),
    },
  };
}
