import { useCallback, useMemo, useRef, type CSSProperties } from "react";
import { patchLook, resolvePalette } from "../../formats/palette";
import { PERFIL_COLORS, PERFIL_INK, PERFIL_LOOK } from "../../perfil/look";
import { Card } from "../../scenes/perfil/Card";
import type { SubjectLabel } from "../../scenes/perfil/subject";
import { SUBJECTS, type SubjectId } from "../../scenes/perfil/subjects";
import { buildPerfilLoop, type PerfilThree } from "../../timelines/perfil";
import { collectSceneDom } from "../../timelines/shared";
import { ReelShell, resolveAsset } from "../lib/ReelShell";

/**
 * The 3D strip at the top of a project card (600×236, the card's picture
 * area). The card's title, text and tags are drawn by the profile's SVG kit
 * and laid under it when the frames become a WebP.
 */
export type PerfilCardProps = { proyecto: SubjectId };

const OFFSET = 10;

const place = (side: SubjectLabel["side"]): CSSProperties => {
  switch (side) {
    case "left":
      return { right: OFFSET, top: 0, transform: "translateY(-50%)" };
    case "right":
      return { left: OFFSET, top: 0, transform: "translateY(-50%)" };
    case "above":
      return { bottom: OFFSET, left: 0, transform: "translateX(-50%)" };
    case "below":
      return { top: OFFSET, left: 0, transform: "translateX(-50%)" };
  }
};

export const PerfilCard: React.FC<PerfilCardProps> = ({ proyecto }) => {
  const subject = SUBJECTS[proyecto];
  const palette = useMemo(
    () =>
      resolvePalette(
        { ...subject.colors, fondo: PERFIL_COLORS.fondo },
        PERFIL_COLORS,
      ),
    [subject],
  );
  const look = useMemo(
    () =>
      subject.bokeh !== undefined
        ? patchLook(PERFIL_LOOK, {
            post: { dof: { bokehScale: subject.bokeh } },
          })
        : PERFIL_LOOK,
    [subject],
  );
  const three = useRef<PerfilThree | null>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const params = useMemo(() => ({ subject }), [subject]);

  const build = useCallback(
    (timeline: gsap.core.Timeline) => {
      buildPerfilLoop(
        timeline,
        { three: three.current, dom: collectSceneDom(overlay.current) },
        { loop: subject.loop, sway: 0, tilt: 0, push: 0 },
      );
    },
    [subject],
  );

  return (
    <ReelShell
      palette={palette}
      build={build}
      deps={[build]}
      overlay={overlay}
      scene={
        <Card
          palette={palette}
          look={look}
          refs={three}
          params={params}
          quality="max"
          anchors={overlay}
          resolveAsset={resolveAsset}
        />
      }
    >
      {subject.labels.map((label) => (
        <div
          key={label.name}
          data-mf-anchor={label.name}
          style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0 }}
        >
          <span
            style={{
              position: "absolute",
              ...place(label.side),
              fontFamily: "var(--font-mf-mono), monospace",
              fontSize: 15,
              letterSpacing: "0.01em",
              whiteSpace: "nowrap",
              color: label.accent ? palette.primary : PERFIL_INK.ink2,
              textShadow: "0 0 6px #070B12, 0 0 2px #070B12",
            }}
          >
            {label.text}
          </span>
        </div>
      ))}
    </ReelShell>
  );
};
