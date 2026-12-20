import { initials } from "@/lib/people";
import type { Person } from "@/lib/types";

export interface AvatarProps {
  person: Pick<Person, "name" | "gender">;
  photoUrl?: string | null;
  size?: 64 | 40 | 32;
}

/** Row 18: the gender shape with the photo or the initials. Decorative: the name always stands beside it. */
export default function Avatar({ person, photoUrl, size = 64 }: AvatarProps) {
  const shape = person.gender === "male" ? "is-m" : person.gender === "female" ? "is-f" : "is-x";
  return (
    <span className={`portrait ${shape}${size === 64 ? "" : ` is-${size}`}`} aria-hidden>
      {photoUrl ? <img src={photoUrl} alt="" width={size} height={size} /> : initials(person.name)}
    </span>
  );
}
