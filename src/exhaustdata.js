// Where each steady loop sits inside the recordings in public/engine: [on or off throttle, engine speed, start, length].
// Cut from real recordings on Wikimedia Commons, all CC BY 3.0, listed in CREDITS.
export const LOOPS = {
  m5: { idle: 1000, max: 7200, l: [["on",1165,0.06,1.33234],["on",2900,1.51234,0.68336],["on",3500,2.31569,1.23263],["on",4400,3.66832,1.15515],["on",5300,4.94347,1.36737],["on",6200,6.43084,1.3956],["on",7050,7.94644,1.40113],["off",1650,9.46757,0.33882],["off",2700,9.92639,0.70841],["off",3900,10.75481,1.29],["off",5100,12.16481,1.37574],["off",6200,13.66054,1.38993]] },
  p911: { idle: 760, max: 5400, l: [["on",750,0.06,1.33385],["on",1300,1.51385,0.56147],["on",1750,2.19533,1.16599],["on",2300,3.48132,1.08927],["on",2900,4.69059,0.21363],["off",1150,5.02422,0.73322],["off",1600,5.87744,0.77549],["off",2200,6.77293,1.16692],["off",2900,8.05984,0.46104]] },
  huracan: { idle: 900, max: 8300, l: [["on",792,0.06,0.90898],["on",3000,1.08898,0.80039],["on",3800,2.00937,0.72397],["on",4700,2.85333,0.84293],["on",5700,3.81626,1.39304],["on",6600,5.3293,1.38154],["on",7300,6.83084,1.02179],["off",3100,7.97263,0.69798],["off",3900,8.79061,1.13968],["off",4800,10.05029,1.01628]] },
  g63: { idle: 740, max: 6800, l: [["on",720,0.06,1.06868],["on",3100,1.24868,0.61698],["on",3700,1.98567,1.06365],["on",4300,3.16932,1.10111],["on",5100,4.39043,1.3556],["on",5850,5.86603,1.39206]] },
  gt63: { idle: 780, max: 7000, l: [["on",800,0.06,1.06868],["on",2300,1.24868,0.71036],["on",3000,2.07905,1.32764],["on",3800,3.52669,1.39834],["on",4700,5.04503,1.39805],["on",5600,6.56308,1.38152],["on",6450,8.0646,1.39098]] },
  rs6: { idle: 900, max: 6900, l: [["on",952,0.06,1.25896],["on",2800,1.43896,0.65365],["on",3500,2.21261,0.82215],["on",4300,3.15476,0.94168],["on",5200,4.21644,1.40592],["on",6100,5.74236,1.38751],["on",6750,7.24986,1.34395]] },
};
export const CREDITS = [
  ["BMW M5 (F10), modified exhaust", "06GCars06", "dOGXKfXreds"],
  ["Porsche 911 Turbo S (991) with Armytrix exhaust", "ARMYTRIX OFFICIAL SECOND CHANNEL", "dSxwdW02c2M"],
  ["Lamborghini Huracán Performante, modified exhaust", "Auto-chippen.nl", "2kZ3XTsrgbA"],
  ["Mercedes-AMG G 63 (W463) with Fi Exhaust, idle from an AMG GT", "FiExhaust", "mb8DYaIiRr4, 7gjJqa xtV0"],
  ["Mercedes-AMG C 63 (W205) and G 63 with Fi Exhaust, idle from an AMG GT", "cabal_89, FiExhaust", "vF6zks1NLtI, mb8DYaIiRr4, 7gjJqa xtV0"],
  ["Audi RS 6 with MTM exhaust", "Hi_5", "r7XhE-i6kuw"],
];
