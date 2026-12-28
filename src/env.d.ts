declare module '*.css' {
  const css: string;
  export default css;
}

declare module '*.html' {
  const html: Bun.HTMLBundle;
  export default html;
}
