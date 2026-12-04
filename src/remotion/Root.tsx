import { Composition, Folder, type CalculateMetadataFunction } from "remotion";
import { ObjectRevealVideo } from "./ObjectRevealVideo";
import { SceneBackdrop, backdropSchema } from "./SceneBackdrop";
import { OBJECT_REVEAL_WEB_SECONDS as WEB_SECONDS } from "../timelines/objectReveal";
import { loadVoiceTrack } from "./lib/voice";
import {
  FPS,
  SILENT_SECONDS,
  VOICE_TAIL_SECONDS,
  reelSchema,
  type ReelProps,
} from "./schema";

/**
 * Looks for the voice of the chosen script. With voice, the video lasts as
 * long as the narration (plus a short hold); without it, a fixed length.
 */
const calculateMetadata: CalculateMetadataFunction<ReelProps> = async ({
  props,
  abortSignal,
}) => {
  const voz = await loadVoiceTrack(props.guion, abortSignal);
  const seconds = voz ? voz.duracionMs / 1000 + VOICE_TAIL_SECONDS : SILENT_SECONDS;
  return {
    durationInFrames: Math.ceil(seconds * FPS),
    props: { ...props, voz },
    defaultOutName: `${props.guion || "reel"}-${props.estilo}`,
  };
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/*
        defaultProps are written inline (not imported) on purpose: that is what
        lets Remotion Studio save the values you edit in its sidebar.
      */}
      <Folder name="Plantillas">
        {/* Instagram / TikTok / Shorts */}
        <Composition
          id="Reel"
          component={ObjectRevealVideo}
          width={1080}
          height={1920}
          fps={FPS}
          durationInFrames={SILENT_SECONDS * FPS}
          schema={reelSchema}
          defaultProps={{
            titulo: "Esto es MotionForge",
            subtitulo: "Una sola timeline para la web y para el vídeo.",
            guion: "demo",
            narrador: "epico" as const,
            estilo: "forja" as const,
            colorPrincipal: null,
            guias: false,
          }}
          calculateMetadata={calculateMetadata}
        />
        {/* Same scene, same timeline, 16:9 */}
        <Composition
          id="Showcase"
          component={ObjectRevealVideo}
          width={1920}
          height={1080}
          fps={FPS}
          durationInFrames={SILENT_SECONDS * FPS}
          schema={reelSchema}
          defaultProps={{
            titulo: "Esto es MotionForge",
            subtitulo: "Una sola timeline para la web y para el vídeo.",
            guion: "demo",
            narrador: "epico" as const,
            estilo: "forja" as const,
            colorPrincipal: null,
            guias: false,
          }}
          calculateMetadata={calculateMetadata}
        />
      </Folder>

      <Folder name="Web">
        <Composition
          id="FondoHorizontal"
          component={SceneBackdrop}
          width={1280}
          height={720}
          fps={FPS}
          durationInFrames={WEB_SECONDS * FPS}
          schema={backdropSchema}
          defaultProps={{ estilo: "forja" as const, grano: true }}
        />
        <Composition
          id="FondoVertical"
          component={SceneBackdrop}
          width={720}
          height={1280}
          fps={FPS}
          durationInFrames={WEB_SECONDS * FPS}
          schema={backdropSchema}
          defaultProps={{ estilo: "forja" as const, grano: true }}
        />
      </Folder>
    </>
  );
};
