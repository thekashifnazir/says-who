/** Little drawings for the buttons, all in the same thick line. */
const Icon = ({ children }: { children: React.ReactNode }) => <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">{children}</svg>;
export const Voice = () => <Icon><rect x="8.500" y="2" width="7" height="12" rx="3.500" /><path d="M5 11a7 7 0 0014 0M12 18v4" /></Icon>;
export const Keys = () => <Icon><rect x="1.500" y="5" width="21" height="14" rx="2.500" /><path d="M6 9.500h.01M10 9.500h.01M14 9.500h.01M18 9.500h.01M8 14.500h8" /></Icon>;
export const Chats = () => <Icon><path d="M3 3.500h12v8H8l-3 3v-3H3zM18 8.500h3v9h-2v3l-3-3h-6" /></Icon>;
export const Bulb = () => <Icon><path className="lit" d="M8.500 16c0-2.500-3-4-3-7.500a6.500 6.500 0 0113 0c0 3.500-3 5-3 7.500z" /><path d="M9 19h6M10.500 22h3" /></Icon>;
export const Pencil = () => <Icon><path d="M4 20l1-5L16 4l4 4L9 19z" /></Icon>;
