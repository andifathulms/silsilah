/** The part of the day for "Selamat …" on Pohon saya (spec-pages §1.1), by the device's clock:
 *  04:00-10:59 pagi, 11:00-14:59 siang, 15:00-18:29 sore, else malam. Keys `home.greet.{pagi,siang,sore,malam}`. */
export type GreetingKey = "pagi" | "siang" | "sore" | "malam";

export function greetingKey(hour: number, minute: number): GreetingKey {
  const m = hour * 60 + minute;
  if (m >= 4 * 60 && m < 11 * 60) return "pagi";
  if (m >= 11 * 60 && m < 15 * 60) return "siang";
  if (m >= 15 * 60 && m < 18 * 60 + 30) return "sore";
  return "malam";
}
