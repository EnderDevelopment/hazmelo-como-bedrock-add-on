// Valonia configuration: nations, role quotas, wanted-star escalation and spawn budgets.
export const NATIONS = [
  {
    id: "valonia",
    name: "Valonia (E.M.R.G.V)",
    government: "parliamentary_federal",
    population: 60000000,
    capital: "FalcoNova City",
    policeEntities: ["valonia:police_npc"],
    armyEntities: ["valonia:soldier_npc"]
  },
  {
    id: "irisia_north",
    name: "Irisia del Norte",
    government: "democracy",
    population: 8000000,
    policeEntities: ["valonia:police_npc"],
    armyEntities: ["valonia:soldier_npc"]
  },
  {
    id: "irisia_central",
    name: "Irisia Central",
    government: "military_dictatorship",
    population: 7500000,
    policeEntities: ["valonia:police_npc"],
    armyEntities: ["valonia:soldier_npc"]
  },
  {
    id: "affd",
    name: "Federación AFFD",
    government: "federation",
    population: 25000000,
    policeEntities: ["valonia:police_npc"],
    armyEntities: ["valonia:soldier_npc"]
  },
  {
    id: "zapinasem",
    name: "Zapinasem",
    government: "sovereign_state",
    population: 5000000,
    policeEntities: ["valonia:police_npc"],
    armyEntities: ["valonia:soldier_npc"]
  },
  {
    id: "afgesastan",
    name: "Afgesastan",
    government: "factional_territory",
    population: 4000000,
    policeEntities: ["valonia:police_npc"],
    armyEntities: ["valonia:soldier_npc"]
  },
  {
    id: "astrata",
    name: "Imperium ASTRATA",
    government: "empire",
    population: 30000000,
    policeEntities: ["valonia:police_npc"],
    armyEntities: ["valonia:soldier_npc"]
  }
];

// role id -> quota per nation. government variants adjust them at runtime.
export const ROLE_QUOTAS = {
  president: 1,
  prime_minister: 1,
  minister: 5,
  governor: 1,
  mayor: 1,
  judge: 3,
  local_police: 4,
  national_police: 4,
  federal_police: 3,
  civil_guard: 4,
  assault_guard: 3,
  general: 2,
  national_guard_commander: 2,
  soldier: 6,
  border_guard: 3,
  intelligence_agent: 2,
  medic: 2,
  engineer: 2,
  logistician: 2,
  journalist: 2,
  civilian: 8,
  smuggler: 3
};

export const HIGH_COMMAND_ROLES = ["president", "minister", "general", "national_guard_commander"];

// Wanted-star escalation table (GTA style, 1-6).
export const WANTED_LEVELS = [
  { stars: 1, units: { police: 2, army: 0 }, borderClose: false, message: "Local patrols are looking for you." },
  { stars: 2, units: { police: 4, army: 0 }, borderClose: false, message: "Local and National Police are chasing you." },
  { stars: 3, units: { police: 6, army: 0 }, borderClose: false, message: "Roadblocks, Civil Guard and Federal Police deployed." },
  { stars: 4, units: { police: 6, army: 2 }, borderClose: true, message: "Assault Guard deployed, nearby border posts closing." },
  { stars: 5, units: { police: 8, army: 4 }, borderClose: true, message: "National Guard deployed with armored units." },
  { stars: 6, units: { police: 8, army: 6 }, borderClose: true, message: "Full Army response: armored vehicles inbound." }
];

// PS4-safe streaming spawn budget per player, per cycle.
export const STREAMING = {
  radiusChunks: 4,
  despawnRadius: 80,
  maxNpcPerPlayer: 12,
  maxVehiclesPerPlayer: 4,
  spawnIntervalTicks: 100,
  wantedSpawnIntervalTicks: 40,
  graceTicks: 12000 // time before an abandoned post returns to NPC control (10 min)
};

// Offense severity -> stars.
export const CRIME_SEVERITY = {
  reckless_driving: 1,
  assault: 2,
  border_crossing: 3,
  officer_attack: 4,
  terrorism: 6
};
