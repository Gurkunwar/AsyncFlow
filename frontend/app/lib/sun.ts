/** The latitude the sun stands over on a date, in degrees. Good to about half a degree. */
export function sunLatitude(date: Date) {
  const dayOfYear = (Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) - Date.UTC(date.getUTCFullYear(), 0, 0)) / 86_400_000;
  return -23.44 * Math.cos((2 * Math.PI * (dayOfYear + 10)) / 365.25);
}

/** The longitude where it is solar noon at a UTC hour. */
export const sunLongitude = (hourUtc: number) => (12 - hourUtc) * 15;

/** The latitude where day meets night, `degreesFromNoon` east or west of the sun. */
export function terminator(degreesFromNoon: number, sunLat: number) {
  // At the equinox the edge runs straight from pole to pole, which this formula cannot draw.
  const tilt = Math.abs(sunLat) < 0.5 ? 0.5 * (Math.sign(sunLat) || 1) : sunLat;
  const radians = Math.PI / 180;
  return Math.atan(-Math.cos(degreesFromNoon * radians) / Math.tan(tilt * radians)) / radians;
}
