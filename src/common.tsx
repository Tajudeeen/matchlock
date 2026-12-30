import { ArrowUpRight, LockKeyhole, X } from "lucide-react";
import { useLayoutEffect, useRef, useId, type ReactNode } from "react";
export const completedCampaign =
  "#testnet/0xaac34fb258ea5ef922310367f2814761e2ff2ef1e47a94398cab69849fba4cf8";
export const go = (path: string) => {
  location.hash = path;
};
export const LinkOut = ({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) => (
  <a target="_blank" rel="noreferrer" href={href}>
    {children}
    <ArrowUpRight size={15} />
  </a>
);
export const Note = ({ children }: { children: ReactNode }) => (
  <div className="note">
    <LockKeyhole size={17} />
    <span>{children}</span>
  </div>
);
export function Dialog({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useLayoutEffect(() => {
    const previous = document.activeElement;
    const el = ref.current!;
    el.showModal();
    return () => {
      el.close();
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="row">
        <h2 id={titleId}>{title}</h2>
        <button className="icon" aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
