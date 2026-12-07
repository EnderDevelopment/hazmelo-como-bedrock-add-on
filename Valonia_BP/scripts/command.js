// Valonia command tools for high command roles: patrols, reinforcements, alerts, borders.
import { world, system } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { WANTED_LEVELS } from "./config.js";

const ALERT_PROP = "valonia:alertLevel";

export function isHighCommand(player) {
  return player.hasTag("valonia_high_command");
}

export async function openCommandPanel(player) {
  if (!isHighCommand(player)) {
    player.sendMessage("§cYou do not hold a high command post.");
    return;
  }
  const form = new ActionFormData();
  form.title("Valonia High Command");
  form.body(`Alert level: ${world.getDynamicProperty(ALERT_PROP) ?? "PEACE"}\nBorders: ${world.getDynamicProperty("valonia:bordersClosed") ? "CLOSED" : "OPEN"}`);
  form.button("Order patrol in your area");
  form.button("Request reinforcements");
  form.button("Deploy armored unit");
  form.button("Toggle state of alert (PEACE/ALERT/MARTIAL LAW)");
  form.button("Toggle national borders");
  form.button("Broadcast to all forces");
  const res = await form.show(player);
  if (res.canceled) return;
  const dimension = player.dimension;
  const spawnNear = (typeId, dist) => {
    const angle = Math.random() * Math.PI * 2;
    const x = Math.floor(player.location.x + Math.cos(angle) * dist);
    const z = Math.floor(player.location.z + Math.sin(angle) * dist);
    for (let dy = 4; dy >= -4; dy--) {
      const y = Math.floor(player.location.y) + dy;
      try {
        const b = dimension.getBlock({ x, y, z });
        const a = dimension.getBlock({ x, y + 1, z });
        if (b && !b.isAir && a && a.isAir) {
          dimension.spawnEntity(typeId, { x: x + 0.5, y: y + 1, z: z + 0.5 });
          return true;
        }
      } catch { return false; }
    }
    return false;
  };
  switch (res.selection) {
    case 0:
      for (let i = 0; i < 2; i++) spawnNear("valonia:police_npc", 24);
      player.sendMessage("§aPatrol dispatched to your area.");
      break;
    case 1:
      for (let i = 0; i < 4; i++) spawnNear("valonia:soldier_npc", 30);
      player.sendMessage("§aReinforcements inbound.");
      break;
    case 2:
      spawnNear("valonia:traffic_car", 28);
      player.sendMessage("§aArmored/logistics vehicle deployed (uses the traffic vehicle chassis).");
      break;
    case 3: {
      const current = world.getDynamicProperty(ALERT_PROP) ?? "PEACE";
      const next = current === "PEACE" ? "ALERT" : current === "ALERT" ? "MARTIAL LAW" : "PEACE";
      world.setDynamicProperty(ALERT_PROP, next);
      world.sendMessage(`§6[High Command] §fState of alert is now: §l${next}`);
      break;
    }
    case 4: {
      const closed = world.getDynamicProperty("valonia:bordersClosed") === true;
      world.setDynamicProperty("valonia:bordersClosed", !closed);
      world.sendMessage(`§6[High Command] §fNational borders are now §l${closed ? "OPEN" : "CLOSED"}§f.`);
      break;
    }
    case 5: {
      const msg = new ActionFormData();
      msg.title("Broadcast");
      msg.body("A short message is sent to every player in the session.");
      await msg.show(player);
      world.sendMessage(`§6[High Command] §f${player.name} orders all Valonia forces to remain on standby.`);
      break;
    }
  }
}
