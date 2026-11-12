import type { ReactNode } from "react";
export type IconName =
  | "home"
  | "chat"
  | "settings"
  | "user"
  | "arrow"
  | "back"
  | "plus"
  | "more"
  | "spark"
  | "heart"
  | "leaf"
  | "bolt"
  | "flower"
  | "close"
  | "send"
  | "eye"
  | "trash"
  | "edit"
  | "check"
  | "shield"
  | "book"
  | "mask"
  | "cow"
  | "fox"
  | "sun";
export function Icon({
  name,
  size = 20,
  ...props
}: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  const paths: Record<IconName, ReactNode> = {
    cow: (
      <>
        <path d="M7 6 4 3v5l3 2m10-4 3-3v5l-3 2M7 7C3 4 1 8 3 10l3 1m11-4c4-3 6 1 4 3l-3 1M6 9c0-5 12-5 12 0v7c0 6-12 6-12 0Z" />
        <rect x="6" y="13" width="12" height="8" rx="4" />
        <path d="M9 16v1m6-1v1M9 10h.1m5.9 0h.1" />
      </>
    ),
    fox: (
      <>
        <path d="M3 3 5 14l7 7 7-7 2-11-7 5h-4ZM5 14l4-2 3 7 3-7 4 2M8 9l1 1m7-1-1 1" />
        <path d="M11 17h2l-1 2Z" />
      </>
    ),
    home: (
      <>
        <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z" />
      </>
    ),
    chat: (
      <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l-2 2V11.5A8.5 8.5 0 0 1 10.5 3h2a8.5 8.5 0 0 1 8.5 8.5ZM7 10h10M7 14h6" />
    ),
    settings: (
      <>
        <path d="m9 3-1 3-3 1-2 3 2 2-1 3 2 3 3-1 2 3h3l1-3 3-1 2-3-2-2 1-3-2-3-3 1-2-3Z" />
        <circle cx="11.5" cy="11.5" r="3" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
      </>
    ),
    arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
    back: <path d="m14 5-7 7 7 7" />,
    plus: <path d="M12 5v14M5 12h14" />,
    more: (
      <>
        <circle cx="5" cy="12" r="1" />
        <circle cx="12" cy="12" r="1" />
        <circle cx="19" cy="12" r="1" />
      </>
    ),
    spark: (
      <>
        <path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z" />
        <path d="m20 2 .5 1.5L22 4l-1.5.5L20 6l-.5-1.5L18 4l1.5-.5Z" />
      </>
    ),
    heart: (
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />
    ),
    leaf: (
      <>
        <path d="M20 3C8 2 1 11 6 17S22 17 20 3Z" />
        <path d="m4 21 12-12" />
      </>
    ),
    bolt: <path d="m13 2-9 12h7l-1 8 10-13h-8Z" />,
    flower: (
      <>
        <path d="M12 9C5-3 0 8 8 12c-13 3-3 13 3 4 2 13 13 4 5-2 13-1 6-13-2-6 1-9-9-8-2 1Z" />
        <circle cx="12" cy="12" r="2" />
      </>
    ),
    close: <path d="m6 6 12 12M6 18 18 6" />,
    send: <path d="m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13" />,
    eye: (
      <>
        <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
    trash: (
      <>
        <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7" />
      </>
    ),
    edit: (
      <>
        <path d="m15 4 5 5M4 20l5-1L21 7a2 2 0 0 0-5-5L4 14Z" />
      </>
    ),
    check: <path d="m5 12 4 4L20 5" />,
    shield: (
      <>
        <path d="m12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6Z" />
        <path d="m8 12 3 3 5-6" />
      </>
    ),
    book: (
      <>
        <path d="M12 5C9 2 4 3 2 4v15c4-2 7-1 10 1 3-2 6-3 10-1V4c-2-1-7-2-10 1ZM12 5v15" />
      </>
    ),
    mask: (
      <>
        <path d="M3 4c6 3 12 3 18 0v8c0 6-9 10-9 10S3 18 3 12Z" />
        <path d="m6 10 3 1m6 0 3-1M8 15c2 2 6 2 8 0" />
      </>
    ),
    sun: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2" />
      </>
    ),
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {paths[name]}
    </svg>
  );
}

