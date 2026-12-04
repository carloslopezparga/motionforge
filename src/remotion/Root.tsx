import { Composition, Folder, type CalculateMetadataFunction } from "remotion";
import { ObjectRevealVideo } from "./ObjectRevealVideo";
import { ProductoVideo } from "./ProductoVideo";
import { SceneBackdrop, backdropSchema } from "./SceneBackdrop";
import { OBJECT_REVEAL_WEB_SECONDS as WEB_SECONDS } from "../timelines/objectReveal";
import { loadVoiceTrack } from "./lib/voice";
import {
  FPS,
  SILENT_SECONDS,
  VOICE_TAIL_SECONDS,
  productoSchema,
  reveladoSchema,
  type BaseInput,
  type VideoExtras,
} from "./schema";

/**
 * Looks for the voice of the chosen script. With voice, the video lasts as
 * long as the narration (plus a short hold); without it, a fixed length.
 * Shared by every format.
 */
const withVoice =
  <Props extends BaseInput & VideoExtras>(
    silentSeconds: number = SILENT_SECONDS,
  ): CalculateMetadataFunction<Props> =>
  async ({ props, abortSignal }) => {
    const voz = await loadVoiceTrack(props.guion, abortSignal);
    const seconds = voz ? voz.duracionMs / 1000 + VOICE_TAIL_SECONDS : silentSeconds;
    return {
      durationInFrames: Math.ceil(seconds * FPS),
      props: { ...props, voz },
    };
  };

const reveladoMetadata = withVoice<React.ComponentProps<typeof ObjectRevealVideo>>();
const productoMetadata = withVoice<React.ComponentProps<typeof ProductoVideo>>();

/**
 * One composition per format and aspect ratio:
 *   <Formato>            1080×1920, Instagram / TikTok / Shorts
 *   <Formato>Horizontal  1920×1080, same scene, same timeline
 *
 * defaultProps are written inline (not imported) on purpose: that is what
 * lets Remotion Studio save the values you edit in its sidebar.
 */
export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Folder name="Formatos">
        <Composition
          id="Revelado"
          component={ObjectRevealVideo}
          width={1080}
          height={1920}
          fps={FPS}
          durationInFrames={SILENT_SECONDS * FPS}
          schema={reveladoSchema}
          defaultProps={{
            titulo: "Esto es MotionForge",
            subtitulo: "Una sola timeline para la web y para el vídeo.",
            guion: "demo",
            narrador: "epico" as const,
            colorPrincipal: "#ff5a1f",
            colorSecundario: "#c9c4bd",
            fondo: "#0b0a09",
            guias: false,
          }}
          calculateMetadata={reveladoMetadata}
        />
        <Composition
          id="Producto"
          component={ProductoVideo}
          width={1080}
          height={1920}
          fps={FPS}
          durationInFrames={SILENT_SECONDS * FPS}
          schema={productoSchema}
          defaultProps={{
            titulo: "Burbujas\ncon carácter",
            subtitulo: "Agua con gas y limón de verdad. Sin azúcar.",
            guion: "",
            narrador: "cercano" as const,
            colorPrincipal: "#2f6df6",
            colorSecundario: "#ffd84a",
            fondo: "#0d1a3a",
            guias: false,
            producto: "lata" as const,
            nombre: "NIMBO",
            eslogan: "Agua con gas · limón",
            detalle: "330 ml",
            logo: "gota",
            pantalla: "inicio",
          }}
          calculateMetadata={productoMetadata}
        />
      </Folder>

      <Folder name="Horizontal">
        <Composition
          id="ReveladoHorizontal"
          component={ObjectRevealVideo}
          width={1920}
          height={1080}
          fps={FPS}
          durationInFrames={SILENT_SECONDS * FPS}
          schema={reveladoSchema}
          defaultProps={{
            titulo: "Esto es MotionForge",
            subtitulo: "Una sola timeline para la web y para el vídeo.",
            guion: "demo",
            narrador: "epico" as const,
            colorPrincipal: "#ff5a1f",
            colorSecundario: "#c9c4bd",
            fondo: "#0b0a09",
            guias: false,
          }}
          calculateMetadata={reveladoMetadata}
        />
        <Composition
          id="ProductoHorizontal"
          component={ProductoVideo}
          width={1920}
          height={1080}
          fps={FPS}
          durationInFrames={SILENT_SECONDS * FPS}
          schema={productoSchema}
          defaultProps={{
            titulo: "Burbujas\ncon carácter",
            subtitulo: "Agua con gas y limón de verdad. Sin azúcar.",
            guion: "",
            narrador: "cercano" as const,
            colorPrincipal: "#2f6df6",
            colorSecundario: "#ffd84a",
            fondo: "#0d1a3a",
            guias: false,
            producto: "lata" as const,
            nombre: "NIMBO",
            eslogan: "Agua con gas · limón",
            detalle: "330 ml",
            logo: "gota",
            pantalla: "inicio",
          }}
          calculateMetadata={productoMetadata}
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
          defaultProps={{ grano: true }}
        />
        <Composition
          id="FondoVertical"
          component={SceneBackdrop}
          width={720}
          height={1280}
          fps={FPS}
          durationInFrames={WEB_SECONDS * FPS}
          schema={backdropSchema}
          defaultProps={{ grano: true }}
        />
      </Folder>
    </>
  );
};
