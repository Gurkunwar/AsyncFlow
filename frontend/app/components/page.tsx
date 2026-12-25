import { ChevronLeft } from "lucide-react";
import { type InputHTMLAttributes, type ReactNode, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { errorText } from "@/store/api";
import { Button } from "./button";
import { Dialog } from "./ui/dialog";
import { Skeleton } from "./ui/skeleton";
import { toast } from "./ui/toast-stack";

export const panel = "rounded-xl border border-border bg-surface";
export const inputClass =
  "h-9 pointer-coarse:h-11 w-full rounded-md border border-input bg-canvas px-3 text-base text-foreground placeholder:text-muted-foreground focus-visible:-outline-offset-1 sm:text-sm";

export function PageHeader({ title, detail, back, actions }: { title: ReactNode; detail?: ReactNode; back?: { to: string; label: string }; actions?: ReactNode }) {
  return (
    <header className="mb-6">
      {back && (
        <Link to={back.to} className="mb-3 inline-flex items-center gap-1 rounded-sm text-sm text-muted-foreground hover:text-foreground">
          <ChevronLeft aria-hidden="true" className="size-4" /> {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          {detail && <div className="mt-1 text-sm text-muted-foreground">{detail}</div>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </header>
  );
}

export function PanelHeader({ title, aside }: { title: string; aside?: ReactNode }) {
  return (
    <div className="flex min-h-12 items-center justify-between gap-4 border-b border-border px-4 py-2">
      <h2 className="font-semibold">{title}</h2>
      {aside && <div className="text-sm text-muted-foreground tabular-nums">{aside}</div>}
    </div>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-1 px-4 py-10 sm:px-6">
      <p className="font-semibold">{title}</p>
      {children && <p className="max-w-[34rem] text-sm text-muted-foreground">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, what, onRetry }: { error: unknown; what: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-1 px-4 py-10 sm:px-6">
      <p className="font-semibold">Could not load {what}</p>
      <p className="max-w-[34rem] text-sm text-muted-foreground">{errorText(error, "The server did not answer as expected.")}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function LoadingRows({ rows = 5, what }: { rows?: number; what: string }) {
  return (
    <div role="status" aria-label={`Loading ${what}`} className="flex flex-col">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex h-14 items-center gap-4 border-t border-border/60 px-4 first:border-t-0">
          <Skeleton shape="circle" width={28} height={28} />
          <Skeleton width="30%" />
          <Skeleton width="18%" className="ml-auto" />
        </div>
      ))}
    </div>
  );
}

export function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (page: number) => void }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pages" className="mt-4 flex items-center justify-end gap-3">
      <span className="text-sm text-muted-foreground tabular-nums">
        Page {page} of {pages}
      </span>
      <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        Previous
      </Button>
      <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>
        Next
      </Button>
    </nav>
  );
}

/** A search box that waits until typing stops. */
export function SearchInput({ label, value, onSearch, ...props }: { label: string; value: string; onSearch: (text: string) => void } & InputHTMLAttributes<HTMLInputElement>) {
  const [text, setText] = useState(value);
  const [seen, setSeen] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  if (value !== seen) {
    setSeen(value);
    setText(value);
  }
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <input
      type="search"
      aria-label={label}
      placeholder={label}
      autoComplete="off"
      spellCheck={false}
      value={text}
      onChange={(event) => {
        const next = event.target.value;
        setText(next);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => onSearch(next.trim()), 300);
      }}
      className={inputClass}
      {...props}
    />
  );
}

/** Repeats what is wrong next to the button that was pressed: on a phone the fields are out of sight. */
export function FormErrors({ errors }: { errors: Record<string, string | undefined> }) {
  const problems = Object.values(errors).filter(Boolean);
  if (!problems.length) return null;
  return (
    <div role="alert" className="mb-4 flex flex-col gap-1 text-sm text-danger-text">
      {problems.map((problem) => (
        <p key={problem}>{problem}</p>
      ))}
    </div>
  );
}

/** A button that asks first. The dialog stays open, with the reason, if the action fails. */
export function ConfirmButton({
  trigger,
  title,
  body,
  confirm,
  cancel = "Cancel",
  onConfirm,
}: {
  trigger: React.ReactElement<React.HTMLAttributes<HTMLElement>>;
  title: string;
  body: string;
  confirm: string;
  cancel?: string;
  onConfirm: () => Promise<unknown>;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Dialog
      trigger={trigger}
      title={title}
      description={body}
      size="sm"
      footer={({ close }) => (
        <>
          <Button variant="secondary" onClick={close}>
            {cancel}
          </Button>
          <Button
            variant="danger"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onConfirm();
                close();
              } catch (error) {
                toast(errorText(error, "That did not work. Try again."), { type: "error" });
              } finally {
                setBusy(false);
              }
            }}
          >
            {confirm}
          </Button>
        </>
      )}
    />
  );
}
