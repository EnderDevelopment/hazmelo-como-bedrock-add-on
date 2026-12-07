// Valonia main entry: enrollment flow, wanted loop, streaming loop, chat commands.
import { world, system } from "@minecraft/server";
import { openNationMenu, releaseRole, collectExpiredGrace, getTakenRoles } from "./roles.js";
import { getStars, tickWantedSystem, spawnChasers, addCrime } from "./wanted.js";
import { tickStreamingSpawner } from "./spawner.js";
import { openCommandPanel, isHighCommand } from "./command.js";
import { STREAMING } from "./config.js";

// --- Enrollment on join ---
world.afterEvents.playerSpawn.subscribe(({ player, initialSpawn }) => {
  if (!initialSpawn) return;
  if (!player.hasTag("valonia_enrolled")) {
    player.onScreenDisplay.setTitle("§l§bWelcome to Valonia");
    player.sendMessage("§7Use §e!valonia§7 to choose your Nation and Role.");
  }
});

// --- Crimes: attacking officers, reckless contact with traffic ---
world.afterEvents.entityHurtSubscriber.subscribe(({ hurtEntity, damageSource }) => {
  const attacker = damageSource?.damagingEntity;
  if (!attacker || attacker.typeId !== "minecraft:player") return;
  const fam = hurtEntity.getComponent("minecraft:type_family");
  if (!fam) return;
  if (fam.hasTypeFamily("police") || fam.hasTypeFamily("army")) {
    addCrime(attacker, "officer_attack");
  } else if (fam.hasTypeFamily("civilian")) {
    addCrime(attacker, "assault");
  }
});

// --- Border crossing (illegal entry into closed borders) ---
system.runInterval(() => {
  const bordersClosed = world.getDynamicProperty("valonia:bordersClosed") === true;
  if (!bordersClosed) return;
  for (const player of world.getAllPlayers()) {
    if (player.hasTag("valonia_outlaw")) continue;
    if (player.hasTag("valonia_border_zone") && getStars(player) < 3) {
      addCrime(player, "border_crossing");
    }
  }
}, 200);

// --- Chat commands ---
world.beforeEvents.chatSend.subscribe((event) => {
  const msg = event.message.trim().toLowerCase();
  const player = event.sender;
  if (!msg.startsWith("!")) return;
  event.cancel = true;
  system.run(() => {
    if (msg === "!valonia") {
      openNationMenu(player);
    } else if (msg === "!resign") {
      releaseRole(player);
    } else if (msg === "!stars") {
      const s = getStars(player);
      player.sendMessage(s === 0 ? "§aYou are clean." : `§cWanted level: ${s} star(s).`);
    } else if (msg === "!command") {
      openCommandPanel(player);
    } else if (msg === "!status") {
      const taken = getTakenRoles();
      const held = Object.keys(taken).length;
      player.sendMessage(`§7Posts held by players: §e${held}§7. Borders: ${world.getDynamicProperty("valonia:bordersClosed") ? "CLOSED" : "OPEN"}.`);
    } else if (msg.startsWith("!crime ")) {
      // Debug/test helper: !crime <severity id>
      const id = msg.slice(7);
      addCrime(player, id);
    } else {
      player.sendMessage("§7Commands: !valonia, !resign, !stars, !command (high command), !status, !crime <id>");
    }
  });
});

// --- Main loops (lightweight, no per-tick heavy work) ---
system.runInterval(() => {
  tickWantedSystem();
}, 20);

system.runInterval(() => {
  tickStreamingSpawner();
}, STREAMING.spawnIntervalTicks);

system.runInterval(() => {
  for (const player of world.getAllPlayers()) {
    spawnChasers(player, player.dimension);
  }
  collectExpiredGrace();
}, 60);
