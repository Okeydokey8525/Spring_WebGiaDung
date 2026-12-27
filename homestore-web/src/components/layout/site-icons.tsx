import React from 'react';

export function SearchIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

export function UserIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

export function ShoppingBagIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
      <path d="M3 6h18" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </svg>
  );
}

export function MenuIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <line x1="4" x2="20" y1="12" y2="12" />
      <line x1="4" x2="20" y1="6" y2="6" />
      <line x1="4" x2="20" y1="18" y2="18" />
    </svg>
  );
}

export function CloseIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

export function CheckIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="m5 12.5 4.5 4.500L19 7.500" />
    </svg>
  );
}

export function ArrowIcon({
  isLeft = false,
  ...props
}: React.SVGProps<SVGSVGElement> & { isLeft?: boolean }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d={isLeft ? 'm15 5-7 7 7 7' : 'm9 5 7 7-7 7'} />
    </svg>
  );
}

function SolidIcon({ children, ...props }: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export function PhoneIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <SolidIcon {...props}>
      <path d="M6 3h3.5l1.8 5L9 9.7a12 12 0 0 0 5.3 5.3l1.7-2.3 5 1.8V18c0 1.7-1.3 3-3 3C10.5 21 3 13.5 3 6c0-1.7 1.3-3 3-3z" />
    </SolidIcon>
  );
}

export function ChatIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <SolidIcon {...props}>
      <path d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-5 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />
    </SolidIcon>
  );
}

export function MessengerIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <SolidIcon {...props}>
      <path
        fillRule="evenodd"
        d="M12 3C6.500 3 2.500 6.900 2.500 11.700c0 2.700 1.200 5 3.200 6.500V22l3.300-1.900c1 .3 2 .4 3 .4 5.500 0 9.500-3.900 9.500-8.800S17.500 3 12 3Zm1 11.500-2.500-2.600-4.700 2.600L11 9l2.500 2.600L18 9Z"
      />
    </SolidIcon>
  );
}

export function HeadsetIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <SolidIcon {...props}>
      <path
        d="M4 14v-2a8 8 0 0 1 16 0v2M20 18v1a2 2 0 0 1-2 2h-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.200"
        strokeLinecap="round"
      />
      <rect x="2.500" y="12.500" width="5" height="7" rx="1.500" />
      <rect x="16.500" y="12.500" width="5" height="7" rx="1.500" />
    </SolidIcon>
  );
}

export function HomeIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <SolidIcon {...props}>
      <path d="M3 11 12 3.5 21 11v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
    </SolidIcon>
  );
}

export function GridIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <SolidIcon {...props}>
      <path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" />
    </SolidIcon>
  );
}

export function BasketIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <SolidIcon {...props}>
      <path d="M7 10c0-9 10-9 10 0" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <path d="M2.5 9.5h19l-2 10a2 2 0 0 1-2 1.5h-11a2 2 0 0 1-2-1.5z" />
    </SolidIcon>
  );
}

export function CameraIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <SolidIcon {...props}>
      <path
        fillRule="evenodd"
        d="M8.5 4h7l1.7 2.5H20a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.5a2 2 0 0 1 2-2h2.8zM12 8.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zm0 2a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z"
      />
    </SolidIcon>
  );
}

export function ReceiptIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <SolidIcon {...props}>
      <path
        fillRule="evenodd"
        d="M5 2.5h14v19l-3-2-2 2-2-2-2 2-2-2-3 2zM8 7v2h8V7zm0 5v2h8v-2z"
      />
    </SolidIcon>
  );
}
