import StaffShell from "@/components/staff/StaffShell";

/** The backoffice shell around every staff page (components/staff/StaffShell.tsx). */
export default function StaffShellLayout({ children }: { children: React.ReactNode }) {
  return <StaffShell>{children}</StaffShell>;
}
