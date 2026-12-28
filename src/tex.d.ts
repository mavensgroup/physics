/** Set in vite.config.ts. */
declare const __BUILD__: string;

declare module "*.tex" {
  const questions: import("./studio/types").QuestionSet;
  export default questions;
}
