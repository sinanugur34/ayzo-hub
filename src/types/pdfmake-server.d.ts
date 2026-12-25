declare module "pdfmake" {
  const pdfmake: {
    addFonts(fonts: unknown): void;
    setUrlAccessPolicy(policy: (url: string) => boolean): void;
    createPdf(definition: Record<string, unknown>): { getBuffer(): Promise<Buffer> };
  };
  export default pdfmake;
}
declare module "pdfmake/fonts/Roboto" {
  const fonts: unknown;
  export default fonts;
}
