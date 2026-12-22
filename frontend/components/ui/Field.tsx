"use client";

import { createContext, forwardRef, useContext, useId } from "react";
import { ChevronDown, CircleAlert } from "lucide-react";

export interface FieldProps {
  label: string;
  help?: string;
  /** Replaces `help` and marks the control invalid. */
  error?: string;
  id?: string;
  /** A control beside the label, at its end (the composer's "Belum diketahui"). */
  aside?: React.ReactNode;
  children: React.ReactNode;
}

const FieldCtx = createContext<{ id?: string; describedBy?: string; invalid?: boolean }>({});

/** Row 3: label above, one control (Input, Textarea or Select), help or error below. The control takes its id,
 *  description and invalid state from here. */
export default function Field({ label, help, error, id, aside, children }: FieldProps) {
  const auto = useId();
  const controlId = id ?? auto;
  const noteId = `${controlId}-note`;
  return (
    <div className="field is-flush">
      {aside ? (
        <div className="field-head">
          <label htmlFor={controlId}>{label}</label>
          {aside}
        </div>
      ) : (
        <label htmlFor={controlId}>{label}</label>
      )}
      <FieldCtx.Provider value={{ id: controlId, describedBy: error || help ? noteId : undefined, invalid: !!error }}>
        {children}
      </FieldCtx.Provider>
      {error ? (
        <p className="error" id={noteId}><CircleAlert className="icon" aria-hidden />{error}</p>
      ) : help ? (
        <p className="help" id={noteId}>{help}</p>
      ) : null}
    </div>
  );
}

function useControl(props: { id?: string; invalid?: boolean; "aria-describedby"?: string; className?: string }) {
  const field = useContext(FieldCtx);
  return {
    id: props.id ?? field.id,
    "aria-describedby": props["aria-describedby"] ?? field.describedBy,
    "aria-invalid": props.invalid || field.invalid || undefined,
    className: `input${props.className ? ` ${props.className}` : ""}`,
  } as const;
}

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> { invalid?: boolean }
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ invalid, ...rest }, ref) {
  return <input {...rest} {...useControl({ invalid, ...rest })} ref={ref} />;
});

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> { invalid?: boolean }
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea({ invalid, ...rest }, ref) {
  return <textarea rows={3} {...rest} {...useControl({ invalid, ...rest })} ref={ref} />;
});

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> { invalid?: boolean }
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select({ invalid, ...rest }, ref) {
  return (
    <span className="select">
      <select {...rest} {...useControl({ invalid, ...rest })} ref={ref} />
      <ChevronDown className="icon" aria-hidden />
    </span>
  );
});
