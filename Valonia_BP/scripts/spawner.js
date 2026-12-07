// Valonia streaming spawner: proximity-based NPC/traffic population with despawn cleanup (PS4 safe).
import { world, system } from "@minecraft/server";
import { STREAMING } from "./config.js";
import { getTakenRoles } from "./roles.js";

// Ambient population per player: civilians + traffic. Police/army handled by the wanted system.
export function tickStreamingSpawner() {
  for (const player of world.getAllPlayers()) {
    const dimension = player.dimension;
    const near = dimension.getEntities({ location: player.location, maxDistance: STREAMING.despawnRadius });
    let civilians = 0;
    let vehicles = 0;
    let npcs = 0;
    for (const e of near) {
      const fam = e.getComponent("minecraft:type_family");
      if (!fam) continue;
      if (fam.hasTypeFamily("valonia_npc")) npcs++;
      if (fam.hasTypeFamily("civilian")) civilians++;
      if (fam.hasTypeFamily("valonia_vehicle")) vehicles++;
    }
    // Hard caps keep PS4 stable.
    if (npcs < STREAMING.maxNpcPerPlayer && civilians < 6) {
      spawnAmbient(dimension, player, "valonia:civilian_npc");
    }
    if (vehicles < STREAMING.maxVehiclesPerPlayer) {
      spawnAmbient(dimension, player, "valonia:traffic_car");
    }
    // Despawn controlled cleanup: far entities are removed by minecraft:despawn plus this sweep.
    cleanupFar(dimension, player);
  }
}

function spawnAmbient(dimension, player, entityTypeId) {
  const angle = Math.random() * Math.PI * 2;
  const dist = 30 + Math.random() * 30;
  const x = Math.floor(player.location.x + Math.cos(angle) * dist);
  const z = Math.floor(player.location.z + Math.sin(angle) * dist);
  for (let dy = 4; dy >= -4; dy--) {
    const y = Math.floor(player.location.y) + dy;
    try {
      const block = dimension.getBlock({ x, y, z });
      const above = dimension.getBlock({ x, y + 1, z });
      if (block && !block.isAir && above && above.isAir) {
        const e = dimension.spawnEntity(entityTypeId, { x: x + 0.5, y: y + 1, z: z + 0.5 });
        e.nameTag = entityTypeId === "valonia:traffic_car" ? "Civil Traffic" : "Citizen of Valonia";
        return;
      }
    } catch {
      // unloaded chunk: give up this cycle
      return;
    }
  }
}

function cleanupFar(dimension, player) {
  for (const e of dimension.getEntities({ location: player.location, maxDistance: 160 })) {
    const dist = Math.hypot(
      e.location.x - player.location.x,
      e.location.z - player.location.z
    );
    if (dist > STREAMING.despawnRadius + 40) {
      const fam = e.getComponent("minecraft:type_family");
      if (fam && (fam.hasTypeFamily("valonia_npc") || fam.hasTypeFamily("valonia_vehicle"))) {
        e.remove();
      }
    }
  }
}

// Whether a post's institutional NPCs are stood down (a player holds it).
export function isPostPlayerHeld(nationId, roleId) {
  const taken = getTakenRoles();
  const key = `${nationId}:${roleId}`;
  return !!(taken[key] && Object.keys(taken[key]).length > 0);
}
