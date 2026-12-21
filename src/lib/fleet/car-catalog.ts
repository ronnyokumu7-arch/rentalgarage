// src/lib/fleet/car-catalog.ts
// Car makes and models picked from a list instead of typed, so names stay consistent
// (no "Toyta" or "Filder"). Covers the brands common on African roads, including the
// Japanese imports popular in East Africa and the newer Chinese brands.
// A car that isn't listed can still be added with "Other".

export const CAR_CATALOG: Record<string, readonly string[]> = {
  Audi: ["A3", "A4", "A5", "A6", "A8", "Q2", "Q3", "Q5", "Q7", "Q8", "e-tron"],
  BAIC: ["BJ40", "D20", "X25", "X55", "B30"],
  BMW: ["1 Series", "2 Series", "3 Series", "4 Series", "5 Series", "7 Series", "X1", "X2", "X3", "X4", "X5", "X6", "X7", "iX"],
  BYD: ["Atto 3", "Dolphin", "Seal", "Song Plus", "Tang", "Shark"],
  Changan: ["Alsvin", "CS35", "CS55", "CS75", "CS85", "CS95", "Hunter", "Uni-K", "Uni-T"],
  Chery: ["Arrizo 5", "Arrizo 6", "Tiggo 2", "Tiggo 4", "Tiggo 7", "Tiggo 8"],
  Chevrolet: ["Aveo", "Captiva", "Cruze", "Spark", "Trailblazer", "Utility"],
  Citroën: ["Berlingo", "C3", "C4", "C5 Aircross", "C-Elysée", "Jumper"],
  Daihatsu: ["Boon", "Hijet", "Mira", "Move", "Rocky", "Sirion", "Terios"],
  Datsun: ["Go", "Go+", "redi-GO"],
  Fiat: ["500", "Doblo", "Ducato", "Fiorino", "Panda", "Tipo"],
  Ford: ["EcoSport", "Everest", "Explorer", "Fiesta", "Figo", "Focus", "Kuga", "Mustang", "Ranger", "Transit"],
  Foton: ["Tunland", "View", "Gratour", "Aumark"],
  Geely: ["Coolray", "Emgrand", "Okavango", "Monjaro", "Tugella", "Azkarra"],
  GWM: ["P-Series", "Steed", "Cannon", "Tank 300", "Tank 500"],
  Haval: ["H2", "H6", "H9", "Jolion", "Dargo"],
  Honda: ["Accord", "City", "Civic", "CR-V", "Fit", "Freed", "HR-V", "Insight", "Jazz", "Odyssey", "Pilot", "Stepwgn", "Spada", "Vezel"],
  Hyundai: ["Accent", "Creta", "Elantra", "Grand i10", "H1", "H100", "i10", "i20", "Kona", "Palisade", "Santa Fe", "Sonata", "Staria", "Tucson", "Venue"],
  Infiniti: ["Q50", "QX50", "QX60", "QX80"],
  Isuzu: ["D-Max", "MU-X", "MU-7", "N-Series", "F-Series", "Trooper"],
  JAC: ["J7", "JS2", "JS4", "S3", "T6", "T8"],
  Jaguar: ["E-Pace", "F-Pace", "I-Pace", "XE", "XF", "XJ"],
  Jeep: ["Cherokee", "Compass", "Grand Cherokee", "Renegade", "Wrangler"],
  Kia: ["Carnival", "Cerato", "K5", "Pegas", "Picanto", "Rio", "Seltos", "Sonet", "Sorento", "Soul", "Sportage"],
  "Land Rover": ["Defender", "Discovery", "Discovery Sport", "Freelander", "Range Rover", "Range Rover Evoque", "Range Rover Sport", "Range Rover Velar"],
  Lexus: ["ES", "GX", "IS", "LX", "NX", "RX", "UX"],
  Mahindra: ["Bolero", "Pik Up", "Scorpio", "Thar", "XUV300", "XUV500", "XUV700"],
  Mazda: ["Atenza", "Axela", "BT-50", "CX-3", "CX-30", "CX-5", "CX-60", "CX-8", "CX-9", "Demio", "Mazda2", "Mazda3", "Mazda6", "Verisa"],
  "Mercedes-Benz": ["A-Class", "B-Class", "C-Class", "CLA", "E-Class", "G-Class", "GLA", "GLB", "GLC", "GLE", "GLS", "S-Class", "Sprinter", "V-Class", "Vito"],
  Mini: ["Clubman", "Cooper", "Countryman"],
  Mitsubishi: ["ASX", "Canter", "Delica", "Eclipse Cross", "L200", "Lancer", "Mirage", "Outlander", "Pajero", "Pajero Sport", "RVR", "Triton", "Xpander"],
  Nissan: ["Almera", "AD Van", "Caravan", "Dualis", "Juke", "Kicks", "Leaf", "March", "Murano", "Navara", "Note", "NP200", "NP300", "Pathfinder", "Patrol", "Qashqai", "Serena", "Sunny", "Sylphy", "Tiida", "Wingroad", "X-Trail"],
  Opel: ["Astra", "Corsa", "Crossland", "Grandland", "Mokka"],
  Peugeot: ["208", "2008", "301", "308", "3008", "408", "5008", "508", "Boxer", "Landtrek", "Partner"],
  Porsche: ["911", "Cayenne", "Macan", "Panamera", "Taycan"],
  Proton: ["Persona", "Saga", "X50", "X70"],
  Renault: ["Captur", "Clio", "Duster", "Kadjar", "Kangoo", "Kiger", "Koleos", "Kwid", "Logan", "Megane", "Sandero", "Triber"],
  Skoda: ["Fabia", "Karoq", "Kamiq", "Kodiaq", "Octavia", "Superb"],
  Subaru: ["BRZ", "Crosstrek", "Exiga", "Forester", "Impreza", "Legacy", "Levorg", "Outback", "WRX", "XV"],
  Suzuki: ["Alto", "Baleno", "Celerio", "Ciaz", "Dzire", "Ertiga", "Every", "Grand Vitara", "Ignis", "Jimny", "S-Presso", "Swift", "Vitara", "XL7"],
  Tata: ["Nexon", "Safari", "Super Ace", "Xenon"],
  Toyota: [
    "Allion", "Alphard", "Aqua", "Auris", "Avanza", "Axio", "Belta", "C-HR", "Camry", "Coaster", "Corolla",
    "Corolla Cross", "Crown", "Fielder", "Fortuner", "Harrier", "Hiace", "Hilux", "IST", "Kluger",
    "Land Cruiser 70", "Land Cruiser 200 (V8)", "Land Cruiser 300", "Land Cruiser Prado", "Mark X", "Noah",
    "Passo", "Premio", "Probox", "Ractis", "RAV4", "Rush", "Sienta", "Succeed", "Urban Cruiser", "Vanguard",
    "Vellfire", "Vitz", "Voxy", "Wish", "Yaris",
  ],
  Volkswagen: ["Amarok", "Caddy", "Golf", "Jetta", "Passat", "Polo", "T-Cross", "T-Roc", "Tiguan", "Touareg", "Transporter"],
  Volvo: ["S60", "S90", "XC40", "XC60", "XC90"],
};

export const CAR_MAKES = Object.keys(CAR_CATALOG).sort((a, b) => a.localeCompare(b));

export function modelsFor(make: string): readonly string[] {
  return [...(CAR_CATALOG[make] ?? [])].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}
