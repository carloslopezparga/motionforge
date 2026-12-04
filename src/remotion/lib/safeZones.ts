/**
 * Instagram Reels safe zones for a 1080×1920 frame, in pixels.
 *
 * Instagram draws its interface on top of the video: the header at the top,
 * the caption / audio / username at the bottom and a column of buttons on the
 * right. It also crops the reel when it is shown in the feed (4:5) and in the
 * profile grid (3:4). Keep titles and captions inside `safe`, and the hook of
 * the video inside the 3:4 crop.
 *
 * Instagram does not publish exact numbers and moves them from time to time,
 * so these are deliberately conservative. Check a real upload now and then.
 */
export const REEL = { width: 1080, height: 1920 } as const;

export const REEL_SAFE = {
  top: 250,
  bottom: 440,
  left: 64,
  /** The like / comment / share column sits here in the lower half. */
  right: 150,
} as const;

/** Centre crops Instagram applies outside the full-screen player. */
export const REEL_CROPS = {
  feed4x5: { top: (1920 - 1350) / 2, height: 1350 },
  grid3x4: { top: (1920 - 1440) / 2, height: 1440 },
} as const;

/** Classic 5% title-safe margin for 16:9. */
export const WIDE_SAFE = { x: 96, y: 54 } as const;

/** Scales the 1080×1920 numbers to any 9:16 size. */
export const scaleReelSafe = (width: number) => {
  const k = width / REEL.width;
  return {
    top: REEL_SAFE.top * k,
    bottom: REEL_SAFE.bottom * k,
    left: REEL_SAFE.left * k,
    right: REEL_SAFE.right * k,
  };
};
