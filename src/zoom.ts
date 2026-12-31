// Factors are relative to the original view. Each renderer applies the change in data space.
export function zoomControl(
  canvas: HTMLCanvasElement,
  min: number,
  max: number,
  apply: (factor: number, previous: number, point?: number[]) => void,
) {
  let factor = 1;
  function setZoom(value: number, point?: number[]) {
    if (!Number.isFinite(value) || value <= 0)
      throw Error("Zoom must be positive and finite");
    const next = Math.max(min, Math.min(max, value));
    if (next !== factor) {
      const previous = factor;
      factor = next;
      apply(next, previous, point);
      canvas.dispatchEvent(
        new CustomEvent("fieldplot-zoom", { bubbles: true, detail: next }),
      );
    }
  }
  const local = (x: number, y: number) => {
    const r = canvas.getBoundingClientRect();
    return [
      ((x - r.left) * canvas.clientWidth) / r.width,
      ((y - r.top) * canvas.clientHeight) / r.height,
    ];
  };
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (!e.ctrlKey && !e.shiftKey) return;
      e.preventDefault();
      const unit =
        e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? canvas.clientHeight : 1;
      setZoom(
        factor * Math.exp(Math.max(-4, Math.min(4, -e.deltaY * unit * 0.002))),
        local(e.clientX, e.clientY),
      );
    },
    { passive: false },
  );
  let lastDistance = 0;
  function distance(t: TouchList) {
    return Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  }
  canvas.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length === 2) {
        e.preventDefault();
        lastDistance = distance(e.touches);
      }
    },
    { passive: false },
  );
  canvas.addEventListener(
    "touchmove",
    (e) => {
      if (e.touches.length !== 2 || !lastDistance) return;
      e.preventDefault();
      const a = e.touches[0],
        b = e.touches[1],
        d = distance(e.touches);
      if (d > 0) {
        setZoom(
          (factor * d) / lastDistance,
          local((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2),
        );
        lastDistance = d;
      }
    },
    { passive: false },
  );
  for (const type of ["touchend", "touchcancel"])
    canvas.addEventListener(type, () => (lastDistance = 0));
  return { setZoom, getZoom: () => factor, zoomRange: [min, max] as const };
}
