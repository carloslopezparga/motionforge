import { useCallback, useMemo, useRef } from "react";
import { patchLook, resolvePalette } from "../../formats/palette";
import {
  PERFIL_COLORS,
  PERFIL_THEMES,
  type PerfilTheme,
} from "../../perfil/look";
import {
  INPUTS,
  NETWORK_LOOP,
  NODES,
  OUTPUTS,
} from "../../scenes/perfil/network";
import { Red } from "../../scenes/perfil/Red";
import { buildRed, type PerfilThree } from "../../timelines/perfil";
import { collectSceneDom } from "../../timelines/shared";
import { ReelShell, resolveAsset } from "../lib/ReelShell";

/**
 * The hero of the GitHub profile: 1200×480, a 9-second loop.
 *
 * Only the 3D and the labels pinned to it are drawn here. The name, the
 * tagline and the frame of the card are drawn by the profile's own SVG kit
 * and laid on top when the frames are turned into a WebP
 * (scripts/motion.py in carloslopezparga/carloslopezparga), so the card keeps
 * exactly the typography of the rest of the page.
 */
/** On the light set the cyan and the orange go a shade deeper, so words and glows still read. */
const LIGHT_COLORS = { colorPrincipal: "#0E97A6", colorSecundario: "#E4521B" };

export const PerfilHero: React.FC<{ tema: PerfilTheme }> = ({ tema }) => {
  const set = PERFIL_THEMES[tema];
  const palette = useMemo(() => {
    const colors = tema === "light" ? LIGHT_COLORS : PERFIL_COLORS;
    return resolvePalette(
      { ...colors, fondo: set.background },
      { ...colors, fondo: set.background },
    );
  }, [tema, set]);
  // A shallower lens than the set's default: the labels sit on the outer beads.
  const look = useMemo(
    () => patchLook(set.look, { post: { dof: { bokehScale: 2.3 } } }),
    [set],
  );
  const three = useRef<PerfilThree | null>(null);
  const overlay = useRef<HTMLDivElement>(null);

  const build = useCallback(
    (timeline: gsap.core.Timeline) => {
      buildRed(
        timeline,
        { three: three.current, dom: collectSceneDom(overlay.current) },
        NETWORK_LOOP,
        {
          input: palette.primary,
          output: palette.secondary,
          rest: set.ink.ink2,
        },
      );
    },
    [palette, set],
  );

  const placement = useMemo<[number, number]>(() => [0.47, -0.07], []);
  const fill = useMemo<[number, number]>(() => [0.36, 0.8], []);

  let input = 0;
  let output = 0;
  return (
    <ReelShell
      palette={palette}
      build={build}
      deps={[build]}
      overlay={overlay}
      scene={
        <Red
          palette={palette}
          look={look}
          refs={three}
          set={set}
          placement={placement}
          fill={fill}
          quality="max"
          anchors={overlay}
          resolveAsset={resolveAsset}
        />
      }
    >
      {NODES.map((node, i) => {
        if (node.layer !== 0 && node.layer !== 3) return null;
        const isInput = node.layer === 0;
        const text = isInput ? INPUTS[input] : OUTPUTS[output];
        const name = isInput ? `in-${input++}` : `out-${output++}`;
        return (
          <div
            key={i}
            data-mf-anchor={`node-${i}`}
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: 0,
              height: 0,
            }}
          >
            <span
              data-mf={name}
              style={{
                position: "absolute",
                top: 0,
                ...(isInput ? { right: 18 } : { left: 20 }),
                transform: "translateY(-50%)",
                fontFamily: "var(--font-mf-mono), monospace",
                fontSize: isInput ? 13.5 : 15,
                letterSpacing: "0.01em",
                whiteSpace: "nowrap",
                color: set.ink.ink2,
                textShadow: `0 0 6px ${set.ink.halo}, 0 0 2px ${set.ink.halo}`,
              }}
            >
              {text}
            </span>
          </div>
        );
      })}
    </ReelShell>
  );
};
