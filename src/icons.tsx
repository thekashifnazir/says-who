/** Little drawings for the buttons, all in the same thick line. */
const Icon = ({ children }: { children: React.ReactNode }) => <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">{children}</svg>;
export const Voice = () => <Icon><rect x="8.500" y="2" width="7" height="12" rx="3.500" /><path d="M5 11a7 7 0 0014 0M12 18v4" /></Icon>;
export const Keys = () => <Icon><rect x="1.500" y="5" width="21" height="14" rx="2.500" /><path d="M6 9.500h.01M10 9.500h.01M14 9.500h.01M18 9.500h.01M8 14.500h8" /></Icon>;
export const Chats = () => <Icon><path d="M3 3.500h12v8H8l-3 3v-3H3zM18 8.500h3v9h-2v3l-3-3h-6" /></Icon>;
export const Bulb = () => <Icon><path className="lit" d="M8.500 16c0-2.500-3-4-3-7.500a6.500 6.500 0 0113 0c0 3.500-3 5-3 7.500z" /><path d="M9 19h6M10.500 22h3" /></Icon>;
export const Pencil = () => <Icon><path d="M4 20l1-5L16 4l4 4L9 19z" /></Icon>;
export const Again = () => <Icon><path d="M20 12a8 8 0 11-2.500-5.800M20 3v5h-5" /></Icon>;
export const Else = () => <Icon><circle cx="12" cy="8" r="4.500" /><path d="M3.500 21c.5-4.500 4-6.500 8.500-6.500s8 2 8.500 6.500" /></Icon>;
export const Pair = () => <Icon><circle cx="8" cy="8.500" r="3.700" /><circle cx="17" cy="9.500" r="2.800" /><path d="M1.500 20c.4-3.800 3-5.500 6.500-5.500s6.100 1.700 6.500 5.500M17 15c3 0 5 1.400 5.500 4.500" /></Icon>;
export const Notes = () => <Icon><path d="M5 2.500h14v19H5zM9 8h6M9 12h6M9 16h3.500" /></Icon>;
export const Send = () => <Icon><path d="M12 15V3M7.500 7L12 2.500 16.500 7M5 11.500v9h14v-9" /></Icon>;
export const Film = () => <Icon><rect x="2.500" y="5" width="13" height="14" rx="2.500" /><path d="M15.500 10.500l6-3.500v10l-6-3.500z" /></Icon>;
export const Post = () => <Icon><path d="M4 3h16v18H4zM12 7l1.400 2.900 3.100.4-2.300 2.200.6 3.100-2.800-1.500-2.800 1.500.6-3.100-2.300-2.200 3.100-.4z" /></Icon>;
export const Chain = () => <Icon><path d="M10 14a4.500 4.500 0 006.500.3l3-3a4.600 4.600 0 00-6.500-6.500L11.500 6.300M14 10a4.500 4.500 0 00-6.500-.3l-3 3a4.600 4.600 0 006.500 6.500l1.500-1.500" /></Icon>;
export const Door = () => <Icon><path d="M5 21.500V2.500h14v19M2.500 21.500h19M15 12.500h.01" /></Icon>;
export const News = () => <Icon><path d="M3.500 4h14v16h-12a2 2 0 01-2-2zM17.500 9h3v9a2 2 0 01-3 1.500M7 8h7M7 12h7M7 16h4" /></Icon>;
export const Loud = () => <Icon><path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 010 6M18.500 6.500a8 8 0 010 11" /></Icon>;
export const Quiet = () => <Icon><path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5" /></Icon>;
