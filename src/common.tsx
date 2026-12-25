import { ArrowUpRight, LockKeyhole, X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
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
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog ref={ref} onCancel={close}>
      <div className="row">
        <h2>{title}</h2>
        <button className="icon" aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
