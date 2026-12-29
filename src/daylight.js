// These are starting points on the ordinary game clock. Weather and time keep moving.
export const TIMES = {
  day:       { hour: 11.5, gu: 'દિવસ', en: 'Day' },
  afternoon: { hour: 16,   gu: 'બપોર', en: 'Afternoon' },
  evening:   { hour: 17.5, gu: 'સાંજ', en: 'Evening' },
  night:     { hour: 22,   gu: 'રાત', en: 'Night' },
};

export function periodAt(hour) {
  if (hour < 7.5 || hour >= 18.5) return 'night';
  if (hour < 14) return 'day';
  return hour < 17 ? 'afternoon' : 'evening';
}

// How much of the low-sun and of the after-dark look the grade should put on; the sky writes it each frame.
export const MOOD = { gold: { value: 0 }, dusk: { value: 0 } };
// Under a closed cloud by day the whole sky is the lamp: fill more light from it, sky brighter cloud, sun what is left of the sun and
// its hard shadows, open the eye opens a little
export const DULL = { fill: .5, sky: 3.2, sun: .85, open: .08,
  // thunder by day, and a little of it in plain rain: dark clouds, but an eye that has opened up to them. rain more light from the sky, rainOpen the eye, rainTone less of the storm's dark teal
  rain: 1, rainOpen: .4, rainTone: .7 };

export function smooth(a, b, x) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

// East is +X and south is +Z. The declination follows the season: low sun in winter, high in summer.
// Evaluate everything from elevation, including during dawn and time skips.
export function daylight(hour, cloud, dec = -.27) {
  const ha = (hour - 13) * Math.PI / 12, lat = .8805;
  const meridian = Math.cos(dec) * Math.cos(ha);
  const x = -Math.cos(dec) * Math.sin(ha);
  const y = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * meridian;
  const z = Math.sin(lat) * meridian - Math.cos(lat) * Math.sin(dec);
  const overcast = smooth(.38, .98, cloud);
  const day = smooth(-.20, .24, y);
  const night = 1 - smooth(-.24, -.02, y);
  const gold = smooth(-.16, .015, y) * (1 - smooth(.08, .44, y)) * (1 - .9 * overcast);
  const twilight = smooth(-.28, -.10, y) * (1 - smooth(-.03, .16, y));
  const lamps = 1 - smooth(-.02, .15, y); // on by blue hour, as photocells are on a winter evening
  // The single shadow map changes direction only while both lights are dark.
  const sun = smooth(-.012, .105, y) * (2.25 + 2.05 * smooth(.05, .38, y));
  const moon = .48 * (1 - smooth(-.185, -.035, y));
  return { x, y, z, overcast, day, night, gold, twilight, lamps, sun, moon };
}
