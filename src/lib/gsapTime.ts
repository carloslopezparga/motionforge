/** Second of the whole timeline at which something inside it starts. */
export const startOnOwnClock = (child: gsap.core.Animation, root: gsap.core.Timeline) => {
  let time = child.startTime();
  let parent = child.parent;
  while (parent && parent !== root) {
    time = parent.startTime() + time / (parent.timeScale() || 1);
    parent = parent.parent;
  }
  return time;
};
