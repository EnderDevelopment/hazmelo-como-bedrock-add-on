// Valonia role system: nation/role selection menus, quotas and NPC substitution.
import { world, system } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { NATIONS, ROLE_QUOTAS, HIGH_COMMAND_ROLES, STREAMING } from "./config.js";

const NATION_PROP = "valonia:nation";
const ROLE_PROP = "valonia:role";
const TAKEN_PROP = "valonia:takenRoles";

export function getTakenRoles() {
  try {
    const raw = world.getDynamicProperty(TAKEN_PROP);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveTakenRoles(map) {
  world.setDynamicProperty(TAKEN_PROP, JSON.stringify(map));
}

function quotaForRole(nationId, roleId) {
  let quota = ROLE_QUOTAS[roleId] ?? 1;
  const nation = NATIONS.find(n => n.id === nationId);
  if (!nation) return quota;
  if (roleId === "president") {
    if (nation.government === "military_dictatorship") return 1; // Líder Supremo
    if (nation.government === "empire") return 1; // Emperador
  }
  if (roleId === "soldier" && nation.government === "empire") quota = 8;
  return quota;
}

export function roleCount(nationId, roleId) {
  const taken = getTakenRoles();
  const key = `${nationId}:${roleId}`;
  return taken[key] ? Object.keys(taken[key]).length : 0;
}

function roleLabel(roleId, nation) {
  const dict = {
    president: nation && nation.government === "empire" ? "Emperor" : nation && nation.government === "military_dictatorship" ? "Supreme Leader" : "President / Head of State",
    prime_minister: "Prime Minister / Chancellor",
    minister: "Minister / Secretary of State",
    governor: "State Governor",
    mayor: "Mayor / Urban Manager",
    judge: "Judge / State Prosecutor",
    local_police: "Local Police",
    national_police: "National Police",
    federal_police: "Federal Police",
    civil_guard: "Civil Guard",
    assault_guard: "Assault Guard",
    general: "Army General / Chief of Staff",
    national_guard_commander: "National Guard Commander",
    soldier: "Infantry Officer / Soldier",
    border_guard: "Border Guard / Customs Agent",
    intelligence_agent: "Intelligence Agent",
    medic: "Emergency Medic",
    engineer: "Infrastructure Engineer",
    logistician: "Transport / Logistics",
    journalist: "Journalist / War Correspondent",
    civilian: "Civilian / Merchant",
    smuggler: "Smuggler / Insurgent"
  };
  return dict[roleId] ?? roleId;
}

export async function openNationMenu(player) {
  const form = new ActionFormData();
  form.title("Valonia: choose your Nation");
  for (const n of NATIONS) {
    form.button(`${n.name}\n${n.government.replace(/_/g, " ")}`);
  }
  const res = await form.show(player);
  if (res.canceled) return;
  const nation = NATIONS[res.selection];
  openRoleMenu(player, nation);
}

export async function openRoleMenu(player, nation) {
  const form = new ActionFormData();
  form.title(`Roles of ${nation.name}`);
  const roleIds = Object.keys(ROLE_QUOTAS);
  const available = [];
  for (const roleId of roleIds) {
    const quota = quotaForRole(nation.id, roleId);
    const count = roleCount(nation.id, roleId);
    const free = count < quota;
    form.button(`${roleLabel(roleId, nation)}\n${free ? `${count}/${quota} free` : "FULL"}`);
    if (free) available.push(roleId);
  }
  const res = await form.show(player);
  if (res.canceled) return;
  const roleId = roleIds[res.selection];
  const quota = quotaForRole(nation.id, roleId);
  const count = roleCount(nation.id, roleId);
  if (count >= quota) {
    player.sendMessage(`§cThat post is full (${count}/${quota}) in ${nation.name}. Choose another or wait for a vacancy.`);
    return;
  }
  const confirm = new ModalFormData();
  confirm.title("Confirm enrollment");
  confirm.textField("Your public service name:", "name");
  const c = await confirm.show(player);
  if (c.canceled) return;
  assignRole(player, nation.id, roleId, String(c.formValues[0] ?? "Officer"));
}

export function assignRole(player, nationId, roleId, officerName) {
  const taken = getTakenRoles();
  const key = `${nationId}:${roleId}`;
  if (!taken[key]) taken[key] = {};
  if (taken[key][player.id]) return;
  // NPC substitution: occupying a post disables the institutional NPC function of that post.
  taken[key][player.id] = {
    officerName: officerName || player.name,
    joinedAt: system.currentTick,
    npcSuppressed: true,
    graceUntil: 0
  };
  saveTakenRoles(taken);
  player.setDynamicProperty(NATION_PROP, nationId);
  player.setDynamicProperty(ROLE_PROP, roleId);
  player.addTag("valonia_enrolled");
  if (HIGH_COMMAND_ROLES.includes(roleId)) player.addTag("valonia_high_command");
  if (roleId === "smuggler") player.addTag("valonia_outlaw");
  player.sendMessage(`§aYou hold the post of §e${officerName || player.name}§a in ${nationId}. Institutional NPCs of this post are now stood down (dynamic substitution).`);
}

export function releaseRole(player) {
  const nationId = player.getDynamicProperty(NATION_PROP);
  const roleId = player.getDynamicProperty(ROLE_PROP);
  if (!nationId || !roleId) return;
  const taken = getTakenRoles();
  const key = `${nationId}:${roleId}`;
  if (taken[key] && taken[key][player.id]) {
    // Grace period before NPCs retake the post.
    taken[key][player.id].graceUntil = system.currentTick + STREAMING.graceTicks;
    taken[key][player.id].npcSuppressed = false;
    saveTakenRoles(taken);
    player.removeTag("valonia_high_command");
    player.removeTag("valonia_outlaw");
    player.sendMessage(`§7You left the post of ${roleId}. NPC management resumes after the grace period.`);
  }
  player.setDynamicProperty(ROLE_PROP, undefined);
}

// Called periodically: returns posts whose grace expired so spawners reactivate their NPCs.
export function collectExpiredGrace() {
  const taken = getTakenRoles();
  const expired = [];
  const now = system.currentTick;
  for (const key of Object.keys(taken)) {
    for (const playerId of Object.keys(taken[key])) {
      const entry = taken[key][playerId];
      const stillOnline = world.getAllPlayers().some(p => p.id === playerId);
      if (!stillOnline && entry.graceUntil > 0 && now >= entry.graceUntil) {
        expired.push({ key, playerId });
        delete taken[key][playerId];
      }
    }
    if (Object.keys(taken[key]).length === 0) delete taken[key];
  }
  if (expired.length > 0) saveTakenRoles(taken);
  return expired;
}
