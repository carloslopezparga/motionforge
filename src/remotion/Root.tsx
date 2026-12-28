import { Composition, Folder, type CalculateMetadataFunction } from "remotion";
import { BocetoVideo } from "./BocetoVideo";
import { DatosVideo } from "./DatosVideo";
import { ExplotadaVideo } from "./ExplotadaVideo";
import { MaquetaVideo } from "./MaquetaVideo";
import { PasosVideo } from "./PasosVideo";
import { ObjectRevealVideo } from "./ObjectRevealVideo";
import { ProductoVideo } from "./ProductoVideo";
import { SceneBackdrop, backdropSchema } from "./SceneBackdrop";
import { PerfilHero } from "./perfil/PerfilHero";
import { PerfilCard } from "./perfil/PerfilCard";
import { SUBJECTS } from "../scenes/perfil/subjects";
import { PERFIL_FPS } from "../perfil/look";
import { NETWORK_LOOP } from "../scenes/perfil/network";
import { OBJECT_REVEAL_WEB_SECONDS as WEB_SECONDS } from "../timelines/objectReveal";
import { loadVoiceTrack } from "./lib/voice";
import {
  FPS,
  SILENT_SECONDS,
  VOICE_TAIL_SECONDS,
  bocetoSchema,
  datosSchema,
  explotadaSchema,
  maquetaSchema,
  pasosSchema,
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
    const seconds = voz
      ? voz.duracionMs / 1000 + VOICE_TAIL_SECONDS
      : silentSeconds;
    return {
      durationInFrames: Math.ceil(seconds * FPS),
      props: { ...props, voz },
    };
  };

const reveladoMetadata =
  withVoice<React.ComponentProps<typeof ObjectRevealVideo>>();
const productoMetadata =
  withVoice<React.ComponentProps<typeof ProductoVideo>>();
const datosMetadata = withVoice<React.ComponentProps<typeof DatosVideo>>();
const explotadaMetadata =
  withVoice<React.ComponentProps<typeof ExplotadaVideo>>();
const bocetoMetadata = withVoice<React.ComponentProps<typeof BocetoVideo>>();
const maquetaMetadata = withVoice<React.ComponentProps<typeof MaquetaVideo>>();
const pasosMetadata = withVoice<React.ComponentProps<typeof PasosVideo>>();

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
            idioma: "es" as const,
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
            idioma: "es" as const,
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
            notas: ["Lata 100 % reciclable", "Sin azúcar"],
          }}
          calculateMetadata={productoMetadata}
        />
        <Composition
          id="Datos"
          component={DatosVideo}
          width={1080}
          height={1920}
          fps={FPS}
          durationInFrames={SILENT_SECONDS * FPS}
          schema={datosSchema}
          defaultProps={{
            titulo: "Cada año,\nmás alto",
            subtitulo: "De 2021 a 2025, sin dejar de crecer.",
            guion: "",
            narrador: "cercano" as const,
            idioma: "es" as const,
            colorPrincipal: "#ff6a4a",
            colorSecundario: "#4fd6ff",
            fondo: "#0d1440",
            guias: false,
            datos: [1200, 1900, 3400, 6100, 12800],
            etiquetas: ["2021", "2022", "2023", "2024", "2025"],
            unidad: "clientes",
            contador: "ultimo" as const,
            nota: "×10 en cuatro años",
          }}
          calculateMetadata={datosMetadata}
        />
        <Composition
          id="Explotada"
          component={ExplotadaVideo}
          width={1080}
          height={1920}
          fps={FPS}
          durationInFrames={SILENT_SECONDS * FPS}
          schema={explotadaSchema}
          defaultProps={{
            titulo: "Cinco capas,\nun móvil",
            subtitulo: "Lo que hay entre el cristal y tu mano.",
            guion: "",
            narrador: "cercano" as const,
            idioma: "es" as const,
            colorPrincipal: "#3d5afe",
            colorSecundario: "#1b2230",
            fondo: "#e4e8ee",
            guias: false,
            capas: [
              {
                nombre: "Cristal",
                detalle: "templado, 0,6 mm",
                tipo: "cristal" as const,
              },
              {
                nombre: "Pantalla",
                detalle: "OLED de 6,1 pulgadas",
                tipo: "pantalla" as const,
              },
              {
                nombre: "Placa base",
                detalle: "el cerebro del móvil",
                tipo: "placa" as const,
              },
              {
                nombre: "Batería",
                detalle: "4 500 mAh",
                tipo: "bateria" as const,
              },
              {
                nombre: "Carcasa",
                detalle: "aluminio reciclado",
                tipo: "tapa" as const,
              },
            ],
            marca: "ORBE",
          }}
          calculateMetadata={explotadaMetadata}
        />
        <Composition
          id="Boceto"
          component={BocetoVideo}
          width={1080}
          height={1920}
          fps={FPS}
          durationInFrames={SILENT_SECONDS * FPS}
          schema={bocetoSchema}
          defaultProps={{
            titulo: "De la idea\na tu mano",
            subtitulo: "Así nace un producto: primero, un lápiz.",
            guion: "",
            narrador: "cercano" as const,
            idioma: "es" as const,
            colorPrincipal: "#17a077",
            colorSecundario: "#f2b441",
            fondo: "#13171c",
            guias: false,
            objeto: "botella" as const,
            acabado: "mate" as const,
            alto: "24 cm",
            ancho: "Ø 7 cm",
            plano: "TERMO 500 · V3",
          }}
          calculateMetadata={bocetoMetadata}
        />
        <Composition
          id="Maqueta"
          component={MaquetaVideo}
          width={1080}
          height={1920}
          fps={FPS}
          durationInFrames={SILENT_SECONDS * FPS}
          schema={maquetaSchema}
          defaultProps={{
            titulo: "Abierto\nhasta tarde",
            subtitulo: "El café de la esquina, a un paso.",
            guion: "",
            narrador: "cercano" as const,
            idioma: "es" as const,
            colorPrincipal: "#ff3d7f",
            colorSecundario: "#35d6c4",
            fondo: "#0c1028",
            guias: false,
            rotulo: "NOVA",
            local: "cafe" as const,
            lluvia: true,
            antetitulo: "Café de especialidad",
            direccion: "Calle Luna, 12",
            horario: "cada día, de 8:00 a 2:00",
          }}
          calculateMetadata={maquetaMetadata}
        />
        <Composition
          id="Pasos"
          component={PasosVideo}
          width={1080}
          height={1920}
          fps={FPS}
          durationInFrames={SILENT_SECONDS * FPS}
          schema={pasosSchema}
          defaultProps={{
            titulo: "Cuatro pasos,\nnada más",
            subtitulo: "De la idea a tu primer pedido, sin sorpresas.",
            guion: "",
            narrador: "cercano" as const,
            idioma: "es" as const,
            colorPrincipal: "#a6ff4d",
            colorSecundario: "#59c3ff",
            fondo: "#0e1117",
            guias: false,
            pasos: [
              { nombre: "Elige tu plan", detalle: "en menos de un minuto" },
              {
                nombre: "Cuéntanos qué buscas",
                detalle: "cinco preguntas, nada más",
              },
              { nombre: "Recibe tu propuesta", detalle: "en 24 horas" },
              { nombre: "Empieza", detalle: "sin permanencia" },
            ],
            antetitulo: "Cómo funciona",
          }}
          calculateMetadata={pasosMetadata}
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
            idioma: "es" as const,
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
            idioma: "es" as const,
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
            notas: ["Lata 100 % reciclable", "Sin azúcar"],
          }}
          calculateMetadata={productoMetadata}
        />
        <Composition
          id="DatosHorizontal"
          component={DatosVideo}
          width={1920}
          height={1080}
          fps={FPS}
          durationInFrames={SILENT_SECONDS * FPS}
          schema={datosSchema}
          defaultProps={{
            titulo: "Cada año,\nmás alto",
            subtitulo: "De 2021 a 2025, sin dejar de crecer.",
            guion: "",
            narrador: "cercano" as const,
            idioma: "es" as const,
            colorPrincipal: "#ff6a4a",
            colorSecundario: "#4fd6ff",
            fondo: "#0d1440",
            guias: false,
            datos: [1200, 1900, 3400, 6100, 12800],
            etiquetas: ["2021", "2022", "2023", "2024", "2025"],
            unidad: "clientes",
            contador: "ultimo" as const,
            nota: "×10 en cuatro años",
          }}
          calculateMetadata={datosMetadata}
        />
        <Composition
          id="ExplotadaHorizontal"
          component={ExplotadaVideo}
          width={1920}
          height={1080}
          fps={FPS}
          durationInFrames={SILENT_SECONDS * FPS}
          schema={explotadaSchema}
          defaultProps={{
            titulo: "Cinco capas,\nun móvil",
            subtitulo: "Lo que hay entre el cristal y tu mano.",
            guion: "",
            narrador: "cercano" as const,
            idioma: "es" as const,
            colorPrincipal: "#3d5afe",
            colorSecundario: "#1b2230",
            fondo: "#e4e8ee",
            guias: false,
            capas: [
              {
                nombre: "Cristal",
                detalle: "templado, 0,6 mm",
                tipo: "cristal" as const,
              },
              {
                nombre: "Pantalla",
                detalle: "OLED de 6,1 pulgadas",
                tipo: "pantalla" as const,
              },
              {
                nombre: "Placa base",
                detalle: "el cerebro del móvil",
                tipo: "placa" as const,
              },
              {
                nombre: "Batería",
                detalle: "4 500 mAh",
                tipo: "bateria" as const,
              },
              {
                nombre: "Carcasa",
                detalle: "aluminio reciclado",
                tipo: "tapa" as const,
              },
            ],
            marca: "ORBE",
          }}
          calculateMetadata={explotadaMetadata}
        />
        <Composition
          id="BocetoHorizontal"
          component={BocetoVideo}
          width={1920}
          height={1080}
          fps={FPS}
          durationInFrames={SILENT_SECONDS * FPS}
          schema={bocetoSchema}
          defaultProps={{
            titulo: "De la idea\na tu mano",
            subtitulo: "Así nace un producto: primero, un lápiz.",
            guion: "",
            narrador: "cercano" as const,
            idioma: "es" as const,
            colorPrincipal: "#17a077",
            colorSecundario: "#f2b441",
            fondo: "#13171c",
            guias: false,
            objeto: "botella" as const,
            acabado: "mate" as const,
            alto: "24 cm",
            ancho: "Ø 7 cm",
            plano: "TERMO 500 · V3",
          }}
          calculateMetadata={bocetoMetadata}
        />
        <Composition
          id="MaquetaHorizontal"
          component={MaquetaVideo}
          width={1920}
          height={1080}
          fps={FPS}
          durationInFrames={SILENT_SECONDS * FPS}
          schema={maquetaSchema}
          defaultProps={{
            titulo: "Abierto\nhasta tarde",
            subtitulo: "El café de la esquina, a un paso.",
            guion: "",
            narrador: "cercano" as const,
            idioma: "es" as const,
            colorPrincipal: "#ff3d7f",
            colorSecundario: "#35d6c4",
            fondo: "#0c1028",
            guias: false,
            rotulo: "NOVA",
            local: "cafe" as const,
            lluvia: true,
            antetitulo: "Café de especialidad",
            direccion: "Calle Luna, 12",
            horario: "cada día, de 8:00 a 2:00",
          }}
          calculateMetadata={maquetaMetadata}
        />
        <Composition
          id="PasosHorizontal"
          component={PasosVideo}
          width={1920}
          height={1080}
          fps={FPS}
          durationInFrames={SILENT_SECONDS * FPS}
          schema={pasosSchema}
          defaultProps={{
            titulo: "Cuatro pasos,\nnada más",
            subtitulo: "De la idea a tu primer pedido, sin sorpresas.",
            guion: "",
            narrador: "cercano" as const,
            idioma: "es" as const,
            colorPrincipal: "#a6ff4d",
            colorSecundario: "#59c3ff",
            fondo: "#0e1117",
            guias: false,
            pasos: [
              { nombre: "Elige tu plan", detalle: "en menos de un minuto" },
              {
                nombre: "Cuéntanos qué buscas",
                detalle: "cinco preguntas, nada más",
              },
              { nombre: "Recibe tu propuesta", detalle: "en 24 horas" },
              { nombre: "Empieza", detalle: "sin permanencia" },
            ],
            antetitulo: "Cómo funciona",
          }}
          calculateMetadata={pasosMetadata}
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

      {/* Loops for a GitHub profile README: `npm run perfil` turns them into animated WebP. */}
      <Folder name="Perfil">
        {(["dark", "light"] as const).map((tema) => (
          <Composition
            key={tema}
            id={`PerfilHero-${tema}`}
            component={PerfilHero}
            width={1200}
            height={480}
            fps={PERFIL_FPS}
            durationInFrames={NETWORK_LOOP * PERFIL_FPS}
            defaultProps={{ tema }}
          />
        ))}
        {Object.entries(SUBJECTS).flatMap(([id, subject]) =>
          (["dark", "light"] as const).map((tema) => (
            <Composition
              key={`${id}-${tema}`}
              id={`PerfilCard-${id}-${tema}`}
              component={PerfilCard}
              width={subject.size?.[0] ?? 600}
              height={subject.size?.[1] ?? 236}
              fps={PERFIL_FPS}
              durationInFrames={subject.loop * PERFIL_FPS}
              defaultProps={{ proyecto: id as keyof typeof SUBJECTS, tema }}
            />
          )),
        )}
      </Folder>
    </>
  );
};
