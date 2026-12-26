/**
 * The address of a picture in public/. Browsers and our host keep these for a year, so the address has to change when the
 * pictures do, or people get last week's door. __PICS__ is a stamp of everything in there, made by vite.config.ts.
 */
export const pic = (path: string) => `${path}?v=${__PICS__}`;
