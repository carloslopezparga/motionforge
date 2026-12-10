import { useCallback, useMemo, useRef, type CSSProperties } from "react";
import { patchLook, resolvePalette } from "../../formats/palette";
import { mix } from "../../formats/palette";
import { PERFIL_THEMES, type PerfilTheme } from "../../perfil/look";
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
export type PerfilCardProps = { proyecto: SubjectId; tema: PerfilTheme };

/** A gentle sway and push unless the subject asks for something else. */
const MOTION = { sway: 0.06, tilt: 0.014, push: 0.1 };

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
    case "center":
      return { top: 0, left: 0, transform: "translate(-50%, -50%)" };
  }
};

export const PerfilCard: React.FC<PerfilCardProps> = ({ proyecto, tema }) => {
  const subject = SUBJECTS[proyecto];
  const set = PERFIL_THEMES[tema];
  const palette = useMemo(() => {
    const colors =
      tema === "light"
        ? (subject.lightColors ?? {
            colorPrincipal: mix(subject.colors.colorPrincipal, "#000000", 0.22),
            colorSecundario: mix(
              subject.colors.colorSecundario,
              "#000000",
              0.22,
            ),
          })
        : subject.colors;
    const fondo = set.background;
    return resolvePalette({ ...colors, fondo }, { ...colors, fondo });
  }, [subject, tema, set]);
  const look = useMemo(
    () =>
      subject.bokeh !== undefined
        ? patchLook(set.look, { post: { dof: { bokehScale: subject.bokeh } } })
        : set.look,
    [subject, set],
  );
  const three = useRef<PerfilThree | null>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const params = useMemo(() => ({ subject, set }), [subject, set]);
  // Labels over a dark panel (a screen in the scene) keep the dark set's ink.
  const ink = subject.panelLabels ? PERFIL_THEMES.dark.ink : set.ink;

  const build = useCallback(
    (timeline: gsap.core.Timeline) => {
      buildPerfilLoop(
        timeline,
        { three: three.current, dom: collectSceneDom(overlay.current) },
        { loop: subject.loop, ...MOTION, ...subject.motion },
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
              lineHeight: 1.25,
              letterSpacing: "0.01em",
              whiteSpace: "nowrap",
              textAlign:
                label.side === "left"
                  ? "right"
                  : label.side === "right"
                    ? "left"
                    : "center",
              color: label.accent ? palette.primary : ink.ink2,
              textShadow: `0 0 6px ${ink.halo}, 0 0 2px ${ink.halo}`,
            }}
          >
            {label.sub ? (
              <>
                <span
                  style={{
                    display: "block",
                    fontFamily: "var(--font-mf-sans), sans-serif",
                    fontWeight: 600,
                    fontSize: 18,
                    color: ink.ink,
                  }}
                >
                  {label.text}
                </span>
                <span style={{ display: "block", fontSize: 13 }}>
                  {label.sub}
                </span>
              </>
            ) : (
              label.text
            )}
          </span>
        </div>
      ))}
    </ReelShell>
  );
};
