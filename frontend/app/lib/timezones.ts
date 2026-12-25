/** The UTC offset of a zone in hours on a given date, daylight saving included. */
export function offsetHours(zone: string, date: Date) {
  const name = new Intl.DateTimeFormat("en", { timeZone: zone, timeZoneName: "longOffset" })
    .formatToParts(date)
    .find((part) => part.type === "timeZoneName")!.value;
  const [, sign, hours, minutes] = /GMT([+-])(\d+):(\d+)/.exec(name) ?? [];
  if (!sign) return 0;
  return (sign === "-" ? -1 : 1) * (Number(hours) + Number(minutes) / 60);
}

/** When it is `hour` on the clock in `zone`, what hour is it in UTC? */
export function promptHourUtc(zone: string, hour: number, date: Date) {
  return (hour - offsetHours(zone, date) + 24) % 24;
}
