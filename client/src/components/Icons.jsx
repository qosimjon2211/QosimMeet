/* Material uslubidagi ikonkalar (inline SVG — tashqi kutubxona kerak emas) */

const Svg = ({ children, size = 24, ...rest }) => (
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="currentColor"
    aria-hidden="true"
    focusable="false"
    {...rest}
  >
    {children}
  </svg>
);

export const MicIcon = (p) => (
  <Svg {...p}>
    <path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5.3-3c0 3-2.5 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.4 2.6 6.2 6 6.7V21h2v-3.3c3.4-.5 6-3.3 6-6.7h-1.7z" />
  </Svg>
);

export const MicOffIcon = (p) => (
  <Svg {...p}>
    <path d="M15 11V5a3 3 0 0 0-5.9-.7L15 10.2V11zM4.3 3L3 4.3l6 6V11a3 3 0 0 0 4.5 2.6l1.3 1.3A4.9 4.9 0 0 1 12 16.1c-2.8 0-5.3-2.1-5.3-5.1H5c0 3.4 2.6 6.2 6 6.7V21h2v-3.3c.8-.1 1.6-.4 2.3-.8L19.7 21 21 19.7 4.3 3z" />
  </Svg>
);

export const CamIcon = (p) => (
  <Svg {...p}>
    <path d="M17 10.5V7a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3.5l4 4v-11l-4 4z" />
  </Svg>
);

export const CamOffIcon = (p) => (
  <Svg {...p}>
    <path d="M21 6.5l-4 4V7a1 1 0 0 0-1-1H9.8L21 17.2V6.5zM3.3 2L2 3.3l2.1 2.1A1 1 0 0 0 3 6.4V17a1 1 0 0 0 1 1h12c.2 0 .4 0 .6-.2l3.1 3.2 1.3-1.3L3.3 2z" />
  </Svg>
);

export const ScreenIcon = (p) => (
  <Svg {...p}>
    <path d="M20 3H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h5v2H7v2h10v-2h-2v-2h5a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm0 12H4V5h16v10zM12 7l-4 4h2.5v3h3v-3H16l-4-4z" />
  </Svg>
);

export const ScreenOffIcon = (p) => (
  <Svg {...p}>
    <path d="M2.3 1L1 2.3l2 2A2 2 0 0 0 2 6v10a2 2 0 0 0 2 2h5v2H7v2h10v-2h-2v-2h3.7l3 3 1.3-1.3L2.3 1zM22 5a2 2 0 0 0-2-2H7.8l13 13c.1-.3.2-.6.2-1V5z" />
  </Svg>
);

export const HandIcon = (p) => (
  <Svg {...p}>
    <path d="M13 2a1 1 0 0 0-1 1v7h-1V4a1 1 0 0 0-2 0v7H8V6a1 1 0 0 0-2 0v8.2l-1.3-1.3a1.4 1.4 0 0 0-2 2l4.6 4.6c.7.7 1.7 1.1 2.7 1.1h3.6a5.4 5.4 0 0 0 5.4-5.4V7a1 1 0 0 0-2 0v4h-1V4a1 1 0 0 0-2 0v7h-1V3a1 1 0 0 0-1-1z" />
  </Svg>
);

export const ChatIcon = (p) => (
  <Svg {...p}>
    <path d="M20 2H4a2 2 0 0 0-2 2v18l4-4h14a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zM6 9h12v2H6V9zm8 5H6v-2h8v2zm4-6H6V6h12v2z" />
  </Svg>
);

export const PeopleIcon = (p) => (
  <Svg {...p}>
    <path d="M9 13c-2.3 0-7 1.2-7 3.5V19h14v-2.5C16 14.2 11.3 13 9 13zm0-2a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zm7.8 2.1c1.2.9 2.2 2 2.2 3.4V19h4v-2.5c0-1.9-3.2-3-6.2-3.4zM15 11a3.5 3.5 0 1 0-1.1-6.8 5.5 5.5 0 0 1 0 6.6c.4.1.7.2 1.1.2z" />
  </Svg>
);

export const EndCallIcon = (p) => (
  <Svg {...p}>
    <path d="M12 9c-1.6 0-3.1.3-4.5.7v3c0 .4-.2.7-.6.9-.9.5-1.8 1.1-2.6 1.8-.2.2-.4.3-.7.3-.3 0-.5-.1-.7-.3L.3 13c-.2-.2-.3-.4-.3-.7 0-.3.1-.5.3-.7C3.3 8.8 7.4 7 12 7s8.7 1.8 11.7 4.6c.2.2.3.4.3.7 0 .3-.1.5-.3.7l-2.6 2.4c-.2.2-.4.3-.7.3-.3 0-.5-.1-.7-.3-.8-.7-1.7-1.3-2.6-1.8-.4-.2-.6-.5-.6-.9v-3C15.1 9.3 13.6 9 12 9z" />
  </Svg>
);

export const SendIcon = (p) => (
  <Svg {...p}>
    <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
  </Svg>
);

export const CloseIcon = (p) => (
  <Svg {...p}>
    <path d="M19 6.4L17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12z" />
  </Svg>
);

export const CopyIcon = (p) => (
  <Svg {...p}>
    <path d="M16 1H4a2 2 0 0 0-2 2v14h2V3h12V1zm3 4H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm0 16H8V7h11v14z" />
  </Svg>
);

export const EmojiIcon = (p) => (
  <Svg {...p}>
    <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16zm3.5-9a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm-7 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm3.5 7c2.3 0 4.3-1.5 5-3.5H7c.7 2 2.7 3.5 5 3.5z" />
  </Svg>
);

export const SettingsIcon = (p) => (
  <Svg {...p}>
    <path d="M19.4 13c.04-.3.06-.7.06-1s-.02-.7-.07-1l2.1-1.6a.5.5 0 0 0 .12-.64l-2-3.46a.5.5 0 0 0-.6-.22l-2.5 1a7.3 7.3 0 0 0-1.7-1l-.4-2.6a.5.5 0 0 0-.5-.42h-4a.5.5 0 0 0-.5.42l-.4 2.6c-.6.25-1.2.6-1.7 1l-2.5-1a.5.5 0 0 0-.6.22l-2 3.46c-.12.22-.07.5.12.64L4.6 11c-.05.3-.07.7-.07 1s.02.7.07 1l-2.1 1.6a.5.5 0 0 0-.12.64l2 3.46c.13.22.4.3.6.22l2.5-1c.5.4 1.1.75 1.7 1l.4 2.6c.04.24.25.42.5.42h4a.5.5 0 0 0 .5-.42l.4-2.6c.6-.25 1.2-.6 1.7-1l2.5 1c.2.08.47 0 .6-.22l2-3.46a.5.5 0 0 0-.12-.64L19.4 13zM12 15.5A3.5 3.5 0 1 1 12 8.5a3.5 3.5 0 0 1 0 7z" />
  </Svg>
);

export const PinIcon = (p) => (
  <Svg {...p}>
    <path d="M16 9V4h1a1 1 0 0 0 0-2H7a1 1 0 0 0 0 2h1v5c0 1.7-1.3 3-3 3v2h5.8v7l1.2 1 1.2-1v-7H19v-2c-1.7 0-3-1.3-3-3z" />
  </Svg>
);

export const MoreIcon = (p) => (
  <Svg {...p}>
    <path d="M12 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm0 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm0 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4z" />
  </Svg>
);

export const ShieldIcon = (p) => (
  <Svg {...p}>
    <path d="M12 1L3 5v6c0 5.1 3.8 9.9 9 11 5.2-1.1 9-5.9 9-11V5l-9-4zm-1.2 15.2l-3.5-3.5 1.4-1.4 2.1 2.1 5-5 1.4 1.4-6.4 6.4z" />
  </Svg>
);

export const LeaveIcon = (p) => (
  <Svg {...p}>
    <path d="M10 17l1.4-1.4L8.8 13H16v-2H8.8l2.6-2.6L10 7l-5 5 5 5zM19 3H5a2 2 0 0 0-2 2v4h2V5h14v14H5v-4H3v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2z" />
  </Svg>
);
