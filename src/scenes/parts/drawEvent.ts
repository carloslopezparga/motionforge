/**
 * Bubbles from the <canvas> once its first complete picture is drawn. Loading
 * the scene and compiling its shaders takes seconds on some machines; the
 * website keeps a poster on top until it hears this.
 */
export const FIRST_DRAW_EVENT = "mf:first-draw";
