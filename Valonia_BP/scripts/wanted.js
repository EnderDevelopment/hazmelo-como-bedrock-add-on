// Valonia wanted system: GTA-style stars, escalation, cooldown and chase spawning.
import { world, system } from "@minecraft/server";
import { WANTED_LEVELS, CRIME_SEVERITY, STREAMING } from "./config.js";

const STAR_PROP = "valonia:stars";
const HEAT_PROP = "valonia:heat";
const CHASE_TICK_PROP = "valonia:chaseTick";

export function getStars(player) {
  return player.getDynamicProperty(STAR_PROP) ?? 0;
}

export function setStars(player, stars) {
  const clamped = Math.max(0, Math.min(6, Math.floor(stars)));
  player.setDynamicProperty(STAR_PROP, clamped);
  player.setDynamicProperty(HEAT_PROP, 0);
  if (clamped > 0) {
    player.addTag("valonia_wanted");
  } else {
    player.removeTag("valonia_wanted");
  }
  const level = WANTED_LEVELS[Math.min(clamped, WANTED_LEVELS.length) - 1];
  if (level) {
    player.onScreenDisplay.setTitle(`§l§6${clamped} §r§fWANTED`);
    player.onScreenDisplay.setActionBar(`§c${level.message}`);
    world.sendMessage(`§7[Dispatch] §f${player.name}: §c${level.message}`);
    if (level.borderClose) world.setDynamicProperty("valonia:bordersClosed", true);
  }
}

export function addCrime(player, crimeId) {
  const severity = CRIME_SEVERITY[crimeId] ?? 1;
  setStars(player, Math.max(getStars(player), severity));
}

// Cools down stars when no police NPC sees the player for a while.
export function tickWantedSystem() {
  const now = system.currentTick;
  for (const player of world.getAllPlayers()) {
    const stars = getStars(player);
    if (stars <= 0) continue;
    const seen = player.getDynamicProperty("valonia:seenByPolice") === now - 1;
    if (seen) {
      player.setDynamicProperty(HEAT_PROP, 0);
      player.setDynamicProperty(CHASE_TICK_PROP, now);
    } else {
      const heat = (player.getDynamicProperty(HEAT_PROP) ?? 0) + 1;
      player.setDynamicProperty(HEAT_PROP, heat);
      if (heat >= 600) {
        // Lost the pursuers: cool one star every full heat cycle.
        setStars(player, stars - 1);
        if (stars - 1 <= 0) {
          player.onScreenDisplay.setActionBar("§aYou lost the police.");
          player.removeTag("valonia_wanted");
        }
      }
    }
  }
}

// Spawn chasers around a wanted player, respecting the PS4 budget.
export function spawnChasers(player, dimension) {
  const stars = getStars(player);
  if (stars <= 0) return;
  const level = WANTED_LEVELS[Math.min(stars, WANTED_LEVELS.length) - 1];
  const lastTick = player.getDynamicProperty(CHASE_TICK_PROP) ?? 0;
  if (system.currentTick - lastTick < STREAMING.wantedSpawnIntervalTicks) return;

  const near = dimension.getEntities({ location: player.location, maxDistance: STREAMING.despawnRadius });
  let police = 0;
  let army = 0;
  for (const e of near) {
    const fam = e.getComponent("minecraft:type_family");
    if (!fam) continue;
    if (fam.hasTypeFamily("police")) police++;
    if (fam.hasTypeFamily("army")) army++;
  }
  let spawned = false;
  for (let i = 0; i < level.units.police - police; i++) {
    trySpawn(dimension, player, "valonia:police_npc") && (spawned = true);
  }
  for (let i = 0; i < level.units.army - army; i++) {
    trySpawn(dimension, player, "valonia:soldier_npc") && (spawned = true);
  }
  if (spawned) player.setDynamicProperty(CHASE_TICK_PROP, system.currentTick);
}

function trySpawn(dimension, player, entityTypeId) {
  const angle = Math.random() * Math.PI * 2;
  const dist = 24 + Math.random() * 16;
  const x = Math.floor(player.location.x + Math.cos(angle) * dist);
  const z = Math.floor(player.location.z + Math.sin(angle) * dist);
  const y = findGroundY(dimension, x, z, player.location.y);
  if (y === null) return false;
  try {
    const e = dimension.spawnEntity(entityTypeId, { x: x + 0.5, y, z: z + 0.5 });
    e.nameTag = "Valonia Unit";
    return true;
  } catch {
    return false;
  }
}

function findGroundY(dimension, x, z, aroundY) {
  for (let dy = 6; dy >= -6; dy--) {
    const y = Math.floor(aroundY) + dy;
    try {
      const block = dimension.getBlock({ x, y, z });
      const above = dimension.getBlock({ x, y + 1, z });
      if (block && !block.isAir && above && above.isAir) return y + 1;
    } catch {
      // unloaded chunk: skip
    }
  }
  return null;
}
