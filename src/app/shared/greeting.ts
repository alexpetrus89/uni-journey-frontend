/** "Good morning" / "Good afternoon" / "Good evening" for the current local time. */
export function greeting(hour = new Date().getHours()): string {
  if (hour < 12) return $localize`Good morning`;
  if (hour < 18) return $localize`Good afternoon`;
  return $localize`Good evening`;
}
