import "@/components/blog/blog.css";
import "@/components/staff/staff.css";

/** Every /staf page: the backoffice styles, and the blog's for the editor's preview (.bl-prose). No component
 *  imports a .css file of its own. */
export default function StaffLayout({ children }: { children: React.ReactNode }) {
  return children;
}
