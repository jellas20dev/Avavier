

// ============================================================
//  SEASONS, CLIMATE AND FESTIVALS
// ============================================================
export const SEASONS = {
  spring: { label: 'Spring', icon: '🌱', weather: { clear: 4, cloudy: 3, rain: 3, storm: 0.4, fog: 1 } },
  summer: { label: 'Summer', icon: '🌞', weather: { clear: 6, cloudy: 2, rain: 1.5, storm: 1, fog: 0.2 } },
  autumn: { label: 'Autumn', icon: '🍂', weather: { clear: 3, cloudy: 3, rain: 3, storm: 0.8, fog: 2 } },
  winter: { label: 'Winter', icon: '❄️', weather: { clear: 3, cloudy: 3, snow: 4, rain: 0.5, fog: 1.5 } },
};
// Season and average temperature (°C) of each month, in the same order as CALENDAR.months
export const MONTH_CLIMATE = [
  ['spring', 9], ['spring', 12], ['spring', 15], ['summer', 20], ['summer', 24], ['summer', 22],
  ['autumn', 17], ['autumn', 12], ['autumn', 7], ['winter', 2], ['winter', -3], ['winter', -6], ['winter', 1],
];
// cloud / rain / snow / fog: how much of each (0..1). temp: how it shifts the temperature.
export const WEATHER = {
  clear:  { label: 'Clear',  icon: '☀️', cloud: 0,    rain: 0,   snow: 0,   fog: 0,   temp: 1.5 },
  cloudy: { label: 'Cloudy', icon: '☁️', cloud: 0.6,  rain: 0,   snow: 0,   fog: 0.1, temp: -1 },
  rain:   { label: 'Rain',   icon: '🌧️', cloud: 0.85, rain: 0.7, snow: 0,   fog: 0.3, temp: -2.5 },
  storm:  { label: 'Storm',  icon: '⛈️', cloud: 1,    rain: 1,   snow: 0,   fog: 0.4, temp: -4 },
  snow:   { label: 'Snow',   icon: '🌨️', cloud: 0.8,  rain: 0,   snow: 0.8, fog: 0.4, temp: -2 },
  fog:    { label: 'Fog',    icon: '🌫️', cloud: 0.5,  rain: 0,   snow: 0,   fog: 1,   temp: -1 },
};
// Village festivals (month index, day, hours). The whole village gathers in the plaza.
export const FESTIVALS = [
  { name: 'Midsummer Watch',  month: 3,  day: 15, from: 20, to: 24, bonfire: false,
    line: 'Midsummer! Everyone is waiting by the well. Will it glow this year?' },
  { name: 'Harvest Festival', month: 6,  day: 15, from: 16, to: 23, bonfire: true,
    line: 'Harvest Festival! Eat, drink, dance. Tomorrow we count what the winter will take.' },
  { name: 'Longest Night',    month: 11, day: 15, from: 17, to: 22, bonfire: true,
    line: 'The Longest Night. We keep the fire burning until the dark gives up.' },
];
// Work hours per season (null = no work that season). Missing seasons use the normal hours.
export const JOB_SEASONS = {
  farmer:     { spring: [5.5, 18.5], summer: [5, 19], autumn: [6, 18], winter: [9, 15] },
  shepherd:   { spring: [5.5, 18], summer: [5.5, 19], autumn: [6.5, 17], winter: [8, 15] },
  woodcutter: { summer: [7, 15], autumn: [6.5, 17.5], winter: [7, 16] },
  hunter:     { autumn: [5, 18], winter: [7, 14] },
  fisher:     { summer: [5, 18], winter: [10, 14] },
  beekeeper:  { winter: null },
  chandler:   { winter: [7, 20] },
  healer:     { winter: [7, 20] },
};
// Jobs done indoors: on wet days these people work inside the house
export const INDOOR_JOBS = ['weaver', 'potter', 'cobbler', 'chandler', 'healer'];

export const WEATHER_LINES = {
  rain:  ['Wretched rain. The roof leaks right over my bed.', 'Rain again. The garden is happy, at least.', 'Mind the puddles. The deep one by the well has swallowed boots.'],
  storm: ['Get inside, traveler! This storm will flatten the barley.', 'Hear that thunder? Old folk say it is the hill grumbling.'],
  snow:  ['Snow! Everything sounds softer when it snows.', 'My knees knew this snow was coming three days ago.'],
  snowKid: ['SNOWBALL FIGHT! You are on my team!', 'I made a snow knight! He has a carrot sword.'],
  fog:   ['This fog... you can hear things in it you cannot see.', 'Stay on the road in fog like this. Always stay on the road.'],
  hot:   ['Hot as a forge out here.', 'Too hot to think. Too hot to work. Too hot to complain, almost.'],
  cold:  ['Cold enough to freeze the words in your mouth.', 'Keep moving, traveler. Standing still is how the cold gets you.'],
};
// What people say about their work in each season
export const SEASON_WORK = {
  farmer:     { spring: 'Sowing season. Every seed in the ground is a meal next winter.', summer: 'Weeding, watering, praying for rain. Not too much rain.',
                autumn: 'Harvest! My back will hate me by Fallmoon.', winter: 'Winter is for mending tools and eating what we saved.' },
  woodcutter: { autumn: 'Everyone wants firewood before the frost. I barely sleep.', winter: 'Cold axe, cold hands, warm houses. Fair trade.' },
  beekeeper:  { spring: 'The bees wake hungry in spring. So do I.', winter: 'The hives sleep in winter. I check on them and whisper. They like that.' },
  fisher:     { winter: 'The river froze at the edges. I fish the middle, carefully.', summer: 'Long days, fat fish.' },
  shepherd:   { spring: 'Lambing season. No sleep for anyone.', summer: 'Shearing time. The sheep are furious about it.' },
  hunter:     { autumn: 'Deer are fat before winter. Best hunting of the year.' },
  chandler:   { winter: 'Long nights, more candles. My best season.' },
  healer:     { winter: 'Coughs and chills all winter. I have barely sat down since Frostmoon.' },
};
