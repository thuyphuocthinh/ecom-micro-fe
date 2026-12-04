import { describe, it, expect } from "vitest";
import { computePopoverPosition } from "./popover-position.ts";

describe("computePopoverPosition", () => {
  it("returns empty object when anchor box is unmeasured", () => {
    expect(
      computePopoverPosition({
        anchorRect: { left: 0, right: 0, width: 0, height: 0 },
        viewportWidth: 1024,
        preferredWidth: 420,
      }),
    ).toEqual({});
  });

  it("right-aligns flush with the anchor on desktop when enough space exists on the left", () => {
    const pos = computePopoverPosition({
      anchorRect: { left: 1100, right: 1144, width: 44, height: 44 },
      viewportWidth: 1280,
      preferredWidth: 420,
      edgeMargin: 12,
    });

    expect(pos).toEqual({
      width: 420,
      left: -376, // 1100 - 376 = 724; 724 + 420 = 1144 === anchor.right
    });
  });

  it("clamps inside left viewport margin when tablet header wraps bell near left edge", () => {
    const pos = computePopoverPosition({
      anchorRect: { left: 170, right: 214, width: 44, height: 44 },
      viewportWidth: 768,
      preferredWidth: 420,
      edgeMargin: 12,
    });

    expect(pos).toEqual({
      width: 420,
      left: -158, // 170 - 158 = 12px margin instead of overflowing at -206px
    });
  });

  it("shrinks width on narrow mobile viewports and keeps symmetric horizontal margins", () => {
    const pos = computePopoverPosition({
      anchorRect: { left: 260, right: 304, width: 44, height: 44 },
      viewportWidth: 360,
      preferredWidth: 420,
      edgeMargin: 12,
    });

    expect(pos).toEqual({
      width: 336, // 360 - 24
      left: -248, // 260 - 248 = 12; 12 + 336 = 348 = 360 - 12
    });
  });
});
