import { useThree } from "@react-three/fiber";
import { useCallback } from "react";

/**
 * Asks for a new picture on a canvas that only draws when it is told to
 * (`frameloop="demand"`). R3F notices what React changes; what the timeline
 * changes, it does not. Anywhere else this does nothing: a render draws by
 * hand, and a canvas that is always drawing needs no asking.
 */
export const useNudge = () => {
  const get = useThree((state) => state.get);
  return useCallback(() => {
    const { frameloop, invalidate } = get();
    if (frameloop === "demand") invalidate();
  }, [get]);
};
