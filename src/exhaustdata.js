// Where each steady loop sits inside the recordings in public/engine: [on or off throttle, engine speed, start, length].
// Cut from real openly licensed recordings on Wikimedia Commons and Freesound, listed in CREDITS.
export const LOOPS = {
  m5: { idle: 1000, max: 7200, l: [["on",1165,0.06,1.33234],["on",2900,1.51234,0.68336],["on",3500,2.31569,1.23263],["on",4400,3.66832,1.15515],["on",5300,4.94347,1.36737],["on",6200,6.43084,1.3956],["on",7050,7.94644,1.40113],["off",1650,9.46757,0.33882],["off",2700,9.92639,0.70841],["off",3900,10.75481,1.29],["off",5100,12.16481,1.37574],["off",6200,13.66054,1.38993]] },
  p911: { idle: 760, max: 5400, l: [["on",750,0.06,1.33385],["on",1300,1.51385,0.56147],["on",1750,2.19533,1.16599],["on",2300,3.48132,1.08927],["on",2900,4.69059,0.21363],["off",1150,5.02422,0.73322],["off",1600,5.87744,0.77549],["off",2200,6.77293,1.16692],["off",2900,8.05984,0.46104]] },
  huracan: { idle: 900, max: 8300, l: [["on",792,0.06,0.90898],["on",3000,1.08898,0.80039],["on",3800,2.00937,0.72397],["on",4700,2.85333,0.84293],["on",5700,3.81626,1.39304],["on",6600,5.3293,1.38154],["on",7300,6.83084,1.02179],["off",3100,7.97263,0.69798],["off",3900,8.79061,1.13968],["off",4800,10.05029,1.01628]] },
  g63: { idle: 740, max: 6800, l: [["on",720,0.06,1.06868],["on",3100,1.24868,0.61698],["on",3700,1.98567,1.06365],["on",4300,3.16932,1.10111],["on",5100,4.39043,1.3556],["on",5850,5.86603,1.39206]] },
  gt63: { idle: 780, max: 7000, l: [["on",800,0.06,1.06868],["on",2300,1.24868,0.71036],["on",3000,2.07905,1.32764],["on",3800,3.52669,1.39834],["on",4700,5.04503,1.39805],["on",5600,6.56308,1.38152],["on",6450,8.0646,1.39098]] },
  rs6: { idle: 900, max: 6900, l: [["on",952,0.06,1.25896],["on",2800,1.43896,0.65365],["on",3500,2.21261,0.82215],["on",4300,3.15476,0.94168],["on",5200,4.21644,1.40592],["on",6100,5.74236,1.38751],["on",6750,7.24986,1.34395]] },
  m3: { idle: 780, max: 7400, l: [["on",912,0.06,1.0615],["on",1910,1.2415,1.03859],["on",2689,2.40009,1.03816],["on",3500,3.55825,1.23429],["on",4600,4.91254,1.25218],["on",5900,6.28472,1.24068],["on",7200,7.6454,1.25]] },
  accord: { idle: 750, max: 6600, l: [["on",760,0.06,1.26315],["on",1516,1.44315,1.05624],["on",2150,2.61939,1.22791],["on",2915,3.9673,1.05454],["on",3700,5.14184,1.26488],["on",4900,6.52671,1.24898],["on",6300,7.89569,1.25714]] },
  explorer: { idle: 680, max: 6200, l: [["on",700,0.06,1.2],["on",1050,1.38,1.25714],["on",1617,2.75714,1.0393],["on",2479,3.91644,1.0498],["on",3300,5.08624,1.23637],["on",4400,6.44261,1.25454],["on",5800,7.81714,1.24138]] },
  f150: { idle: 600, max: 5800, l: [["on",596,0.06,1.01837],["on",825,1.19837,1.00626],["on",1250,2.32463,1.248],["on",1900,3.69263,1.26315],["on",2500,5.07578,1.248],["on",2927,6.44379,0.61698],["on",3477,7.18077,1.06365],["on",4037,8.36442,1.10111],["on",4802,9.58553,1.3556]] },
  nano: { idle: 900, max: 5800, l: [["on",974,0.06,1.16311],["on",1500,1.34311,1.28],["on",2300,2.74311,1.25218],["on",3100,4.11528,1.23871],["on",3971,5.47399,1.18204],["on",5000,6.77603,1.248]] },
  truck: { idle: 620, max: 2400, l: [["on",620,0.06,1.16129],["on",842,1.34129,1.18891],["on",1200,2.6502,1.2],["on",1703,3.9702,1.17463],["on",2200,5.26483,1.25454]] },
  bus: { idle: 560, max: 2400, l: [["on",577,0.06,1.15084],["on",900,1.33084,1.2],["on",1412,2.65084,1.20739],["on",1850,3.97823,1.23243],["on",2300,5.33066,1.25218]] },
  rickshaw: { idle: 1150, max: 5400, l: [["on",1200,0.06,1.25],["on",1778,1.43,1.1144],["on",2500,2.6644,1.248],["on",3511,4.0324,1.20626],["on",5003,5.35866,1.19862]] },
  scooter: { idle: 1300, max: 7500, l: [["on",1400,0.06,1.28571],["on",2300,1.46571,1.25218],["on",3600,2.83789,1.26667],["on",5815,4.22456,1.19229],["on",7200,5.53685,1.25]] },
  bullet: { idle: 850, max: 4800, l: [["on",900,0.06,1.2],["on",1691,1.38,1.13379],["on",2700,2.63379,1.24444],["on",3883,3.99823,1.16465]] },
  chakdo: { idle: 600, max: 2200, l: [["on",640,0.06,1.31249],["on",1015,1.49249,1.12342],["on",1450,2.73592,1.24138],["on",2050,4.0973,1.22927]] },
  tempo: { idle: 740, max: 3800, l: [["on",747,0.06,1.42676],["on",1200,1.60676,1.2],["on",1800,2.92676,1.26667],["on",2600,4.31342,1.24615],["on",3600,5.67957,1.26667]] },
};
export const CREDITS = [
  ["BMW M5 (F10, same V8 family as the F90)", "06GCars06", "CC BY 3.0 · Commons dOGXKfXreds"],
  ["Backfires: Audi R8 idling, revving, backfire", "Jonas_Jocys", "CC BY 4.0 · Freesound 457733"],
  ["Porsche 911 Turbo S (991) with Armytrix exhaust", "ARMYTRIX OFFICIAL SECOND CHANNEL", "CC BY 3.0 · Commons dSxwdW02c2M"],
  ["Lamborghini Huracán Performante, modified exhaust", "Auto-chippen.nl", "CC BY 3.0 · Commons 2kZ3XTsrgbA"],
  ["Mercedes-AMG G 63 (W463) with Fi Exhaust, idle from AMG GT", "FiExhaust, cabal_89", "CC BY 3.0 · Commons mb8DYaIiRr4, 7gjJqa xtV0"],
  ["Mercedes-AMG C 63 (W205) and G 63 (for GT 63 S)", "cabal_89, FiExhaust", "CC BY 3.0 · Commons vF6zks1NLtI, mb8DYaIiRr4"],
  ["Audi RS 6 with MTM exhaust", "Hi_5", "CC BY 3.0 · Commons r7XhE-i6kuw"],
  ["BMW 330i & M3 Fi Exhaust (straight-six, for M3 E36)", "Foot to Pedal, FiExhaust", "CC BY 3.0 · Commons brjd2SF0OPM, ORJ68Rs1OSI"],
  ["Honda Accord I4 (for sedan)", "djindoe", "CC BY 3.0 · Commons rO67a1hqacY"],
  ["Ford Taurus SHO 3.5L EcoBoost V6 (for SUV / police)", "Karz Kreated", "CC BY 3.0 · Commons vKAc4m3G6Xw"],
  ["Ford Mustang GT 5.0L V8 & F-150 (for pickup)", "Cestni dirkač, DigPro120, kyles", "CC BY 3.0 / CC0 · Commons 2ceiDjGgpI8, FS 811909, 450826"],
  ["Citroën 2CV 2-cyl & VW Polo (for Tata Nano hatch)", "QuickSilver Sound Architects, Lettuce550", "CC BY 3.0 · Commons UFi7-tPFG2E, r-caBc0XuEA"],
  ["Heavy diesel truck & air brake hiss", "kyles, YellowJacketStudios, rabbydaw", "CC0 · Freesound 637914, 435656, 504865"],
  ["MAN SG 220 diesel city bus", "Work With Sounds, carthach", "CC BY 4.0 / CC0 · Commons WWS_CityBusMANSG220engine, FS 94676"],
  ["Auto rickshaw / tuk-tuk", "kyles, azdipu", "CC0 · Freesound 177755, 339682"],
  ["Vespa scooter & single-cylinder bike", "derjuli, lartti", "CC0 · Freesound 448130, 448129, 517597"],
  ["Royal Enfield 350cc Bullet", "rsn267, ashimda", "CC0 · Freesound 274962, 159326"],
  ["Single-cylinder diesel (for chakdo)", "jameswrowles, Garuda1982", "CC0 · Freesound 516759, 606933"],
  ["Small diesel van (for tempo)", "kyles", "CC0 · Freesound 637517"],
  ["Tire squeal, gravel skid, snow drive & crash hits", "audible-edge, kyles, Bidone, magnuswaker, squareal, Logicogonist, qubodup", "CC0 · Freesound 71738, 637161, 811620, 66048, 592388, 237375, 807437, 332059, 453304"],
];

// Real backfires in pops.mp3, softest first: [start, length].
export const POPS = [[0.05,0.148],[0.248,0.3],[0.598,0.3],[0.948,0.3],[1.298,0.2945],[1.6424,0.3],[1.9924,0.178],[2.2204,0.3],[2.5704,0.3],[2.9204,0.238],[3.2084,0.3],[3.5584,0.3],[3.9084,0.288],[4.2464,0.2971],[4.5934,0.3],[4.9434,0.3],[5.2934,0.218],[5.5614,0.1832],[5.7946,0.3],[6.1446,0.238],[6.4326,0.3],[6.7826,0.158],[6.9906,0.238],[7.2785,0.148],[7.4765,0.158]];
