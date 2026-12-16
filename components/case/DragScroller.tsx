"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

/** A press that travels less than this is a click, not a drag. */
const DRAG_THRESHOLD = 6;

function Chevron({ dir }: { dir: "left" | "right" }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {dir === "left" ? <path d="M12 4l-6 6 6 6" /> : <path d="M8 4l6 6-6 6" />}
    </svg>
  );
}

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * A strip that scrolls sideways, three ways at once:
 *
 *  - A mouse presses anywhere on the strip and drags it left or right. A press
 *    that barely moves is still a click on the card under it; a real drag
 *    swallows the click that would follow it, so letting go never opens a page.
 *  - The rail under the strip is a scrollbar: grab the thumb and drag it, or
 *    press the rail to bring the thumb there. Touch can use it too.
 *  - The arrow buttons step a screen at a time, for the keyboard. Tab moves
 *    through the cards and the browser scrolls each into view.
 *
 * Touch scrolls the strip natively, so a finger keeps its momentum. The rail
 * repeats what the buttons and the strip already do, so it is hidden from
 * screen readers rather than made a second control for them.
 */
export function DragScroller({ label, children }: { label: string; children: ReactNode }) {
  const viewRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);
  const [scrollable, setScrollable] = useState(false);

  // Draw the thumb from the strip's position, and note whether either end is reached.
  const sync = useCallback(() => {
    const view = viewRef.current;
    const rail = railRef.current;
    const thumb = thumbRef.current;
    if (!view || !rail || !thumb) return;
    const max = view.scrollWidth - view.clientWidth;
    const railWidth = rail.clientWidth;
    const thumbWidth = Math.max(48, railWidth * (view.clientWidth / Math.max(view.scrollWidth, 1)));
    const left = max > 0 ? (view.scrollLeft / max) * (railWidth - thumbWidth) : 0;
    thumb.style.width = `${thumbWidth}px`;
    thumb.style.transform = `translateX(${left}px)`;
    setScrollable(max > 1);
    setAtStart(view.scrollLeft <= 1);
    setAtEnd(view.scrollLeft >= max - 1);
  }, []);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    let frame = 0;
    const queue = () => {
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0;
          sync();
        });
    };
    view.addEventListener("scroll", queue, { passive: true });
    const observer = new ResizeObserver(queue);
    observer.observe(view);
    if (view.firstElementChild) observer.observe(view.firstElementChild);
    queue();
    return () => {
      view.removeEventListener("scroll", queue);
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [sync]);

  // A link to a card in the strip (the Index, a shared address) scrolls the
  // page to the strip; line the card up at its start as well, rather than
  // leave the sideways scroll to the browser, which can stop a card short.
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const reveal = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      const target = id ? document.getElementById(id) : null;
      if (!target || !view.contains(target)) return;
      const pad = parseFloat(getComputedStyle(view).scrollPaddingInlineStart) || 0;
      const left = target.getBoundingClientRect().left - view.getBoundingClientRect().left + view.scrollLeft - pad;
      view.scrollTo({ left, behavior: reducedMotion() ? "auto" : "smooth" });
    };
    window.addEventListener("hashchange", reveal);
    reveal();
    return () => window.removeEventListener("hashchange", reveal);
  }, []);

  // Dragging the strip with a mouse.
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    let press: { id: number; x: number; left: number } | null = null;
    let dragged = false;

    const down = (ev: PointerEvent) => {
      if (ev.pointerType !== "mouse" || ev.button !== 0) return;
      press = { id: ev.pointerId, x: ev.clientX, left: view.scrollLeft };
      dragged = false;
    };
    const move = (ev: PointerEvent) => {
      if (!press || ev.pointerId !== press.id) return;
      const dx = ev.clientX - press.x;
      if (!dragged) {
        if (Math.abs(dx) < DRAG_THRESHOLD) return;
        dragged = true;
        view.dataset.dragging = "true";
        view.setPointerCapture(ev.pointerId);
      }
      view.scrollLeft = press.left - dx;
    };
    const up = (ev: PointerEvent) => {
      if (!press || ev.pointerId !== press.id) return;
      press = null;
      if (view.hasPointerCapture(ev.pointerId)) view.releasePointerCapture(ev.pointerId);
      delete view.dataset.dragging;
    };
    // A drag ends in a click on whatever card is under the pointer. Swallow it.
    const click = (ev: MouseEvent) => {
      if (!dragged) return;
      dragged = false;
      ev.preventDefault();
      ev.stopPropagation();
    };
    // Links and pictures start the browser's own drag-and-drop; the strip's drag wins.
    const dragstart = (ev: DragEvent) => ev.preventDefault();

    view.addEventListener("pointerdown", down);
    view.addEventListener("pointermove", move);
    view.addEventListener("pointerup", up);
    view.addEventListener("pointercancel", up);
    view.addEventListener("click", click, true);
    view.addEventListener("dragstart", dragstart);
    return () => {
      view.removeEventListener("pointerdown", down);
      view.removeEventListener("pointermove", move);
      view.removeEventListener("pointerup", up);
      view.removeEventListener("pointercancel", up);
      view.removeEventListener("click", click, true);
      view.removeEventListener("dragstart", dragstart);
    };
  }, []);

  // The rail: grab the thumb, or press the rail to bring the thumb there.
  useEffect(() => {
    const rail = railRef.current;
    const thumb = thumbRef.current;
    const view = viewRef.current;
    if (!rail || !thumb || !view) return;
    let grab: { id: number; x: number; left: number } | null = null;

    const ratio = () => {
      const max = view.scrollWidth - view.clientWidth;
      const travel = rail.clientWidth - thumb.offsetWidth;
      return travel > 0 ? max / travel : 0;
    };
    const down = (ev: PointerEvent) => {
      if (ev.button !== 0) return;
      ev.preventDefault();
      if (ev.target !== thumb) {
        // Centre the thumb on the press, then keep dragging from there.
        const box = rail.getBoundingClientRect();
        const target = ev.clientX - box.left - thumb.offsetWidth / 2;
        view.scrollLeft = target * ratio();
      }
      grab = { id: ev.pointerId, x: ev.clientX, left: view.scrollLeft };
      rail.dataset.dragging = "true";
      rail.setPointerCapture(ev.pointerId);
    };
    const move = (ev: PointerEvent) => {
      if (!grab || ev.pointerId !== grab.id) return;
      view.scrollLeft = grab.left + (ev.clientX - grab.x) * ratio();
    };
    const up = (ev: PointerEvent) => {
      if (!grab || ev.pointerId !== grab.id) return;
      grab = null;
      delete rail.dataset.dragging;
      if (rail.hasPointerCapture(ev.pointerId)) rail.releasePointerCapture(ev.pointerId);
    };

    rail.addEventListener("pointerdown", down);
    rail.addEventListener("pointermove", move);
    rail.addEventListener("pointerup", up);
    rail.addEventListener("pointercancel", up);
    return () => {
      rail.removeEventListener("pointerdown", down);
      rail.removeEventListener("pointermove", move);
      rail.removeEventListener("pointerup", up);
      rail.removeEventListener("pointercancel", up);
    };
  }, []);

  const step = (dir: -1 | 1) => {
    const view = viewRef.current;
    if (!view) return;
    view.scrollBy({ left: dir * view.clientWidth * 0.8, behavior: reducedMotion() ? "auto" : "smooth" });
  };

  return (
    <div className="cs-scroller">
      <div ref={viewRef} className="cs-scroller__view">
        {children}
      </div>
      <div className={`druid-container cs-scroller__bar${scrollable ? "" : " is-idle"}`}>
        <div ref={railRef} className="cs-scroller__rail" aria-hidden="true">
          <div ref={thumbRef} className="cs-scroller__thumb" />
        </div>
        <div className="cs-scroller__btns">
          <button
            type="button"
            className="cs-scroller__btn"
            aria-label={`Previous ${label}`}
            aria-disabled={atStart}
            onClick={() => !atStart && step(-1)}
          >
            <Chevron dir="left" />
          </button>
          <button
            type="button"
            className="cs-scroller__btn"
            aria-label={`Next ${label}`}
            aria-disabled={atEnd}
            onClick={() => !atEnd && step(1)}
          >
            <Chevron dir="right" />
          </button>
        </div>
      </div>
    </div>
  );
}
