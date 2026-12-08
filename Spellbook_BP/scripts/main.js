import { world, system, EntityDamageCause, EquipmentSlot } from "@minecraft/server";

// ---------------------------------------------------------------------------
// Spell definitions
// ---------------------------------------------------------------------------
const SPELLS = {
  fireball: {
    displayName: "Fireball",
    xpCost: 10,
    essences: { "minecraft:blaze_powder": 2, "minecraft:coal": 1 }
  },
  summon_lightning: {
    displayName: "Summon Lightning",
    xpCost: 15,
    essences: { "minecraft:glowstone_dust": 2, "minecraft:copper_ingot": 1 }
  },
  teleport: {
    displayName: "Teleport",
    xpCost: 20,
    essences: { "minecraft:ender_pearl": 2, "minecraft:amethyst_shard": 1 }
  }
};

// Ritual circle: enchanting table in the middle, this ring around it.
// Offsets are [dx, dz] around the enchanting table.
const RING = [
  [1, 0], [-1, 0], [0, 1], [0, -1],
  [1, 1], [1, -1], [-1, 1], [-1, -1]
];
const OUTER_RING = [
  [2, 0], [-2, 0], [0, 2], [0, -2]
];
const RING_BLOCK = "minecraft:bookshelf";
const OUTER_BLOCK = "minecraft:candle";
const TABLE_BLOCK = "minecraft:enchanting_table";

// Tag added to the spellbook item to know which spell it holds.
const tagFor = (id) => "ritual_spell_" + id;
const spellForTag = (tag) => Object.keys(SPELLS).find((id) => tag === tagFor(id));

function tell(player, msg) {
  player.sendMessage({ rawtext: [{ text: "§d[Ritual]§r " + msg }] });
}

// ---------------------------------------------------------------------------
// Ritual circle: crafting spells
// ---------------------------------------------------------------------------
function isValidCircle(tableBlock) {
  const dim = tableBlock.dimension;
  const { x, y, z } = tableBlock.location;
  for (const [dx, dz] of RING) {
    const b = dim.getBlock({ x: x + dx, y, z: z + dz });
    if (!b || b.typeId !== RING_BLOCK) return false;
  }
  for (const [dx, dz] of OUTER_RING) {
    const b = dim.getBlock({ x: x + dx, y, z: z + dz });
    if (!b || b.typeId !== OUTER_BLOCK) return false;
  }
  return true;
}

function playerEssenceCounts(player) {
  const counts = {};
  for (const item of player.getComponent("minecraft:inventory").container.getItems()) {
    if (!item) continue;
    counts[item.typeId] = (counts[item.typeId] || 0) + item.amount;
  }
  return counts;
}

function takeEssence(player, typeId, amount) {
  const inv = player.getComponent("minecraft:inventory").container;
  let left = amount;
  for (let i = 0; i < inv.size && left > 0; i++) {
    const item = inv.getItem(i);
    if (!item || item.typeId !== typeId) continue;
    if (item.amount > left) {
      item.amount -= left;
      inv.setItem(i, item);
      left = 0;
    } else {
      left -= item.amount;
      inv.setItem(i, undefined);
    }
  }
}

function tryCraft(player) {
  const eye = player.location;
  const dim = player.dimension;
  // Search blocks in a small radius around the player for an enchanting table.
  for (let dx = -3; dx <= 3; dx++) {
    for (let dy = -2; dy <= 2; dy++) {
      for (let dz = -3; dz <= 3; dz++) {
        const b = dim.getBlock({
          x: Math.floor(eye.x) + dx,
          y: Math.floor(eye.y) + dy,
          z: Math.floor(eye.z) + dz
        });
        if (!b || b.typeId !== TABLE_BLOCK) continue;
        if (!isValidCircle(b)) {
          tell(player, "This enchanting table is not a complete ritual circle (8 bookshelves beside it, 4 candles in a ring).");
          return;
        }
        craftAt(player, b);
        return;
      }
    }
  }
  tell(player, "Stand near a ritual circle: an enchanting table ringed by 8 bookshelves and 4 candles.");
}

function craftAt(player, table) {
  const counts = playerEssenceCounts(player);
  for (const [id, entry] of Object.entries(SPELLS)) {
    if (getSpellItemSlot(player, id) !== -1) continue; // already holds this spell
    const needed = Object.entries(entry.essences);
    if (!needed.every(([type, amt]) => (counts[type] || 0) >= amt)) continue;
    for (const [type, amt] of needed) takeEssence(player, type, amt);
    const slot = getSpellItemSlot(player, "blank");
    const inv = player.getComponent("minecraft:inventory").container;
    const book = inv.getItem(slot);
    // Add the spell tag to the held spellbook.
    const newBook = book.clone();
    newBook.addTag(tagFor(id));
    newBook.nameTag = "Spellbook: " + entry.displayName;
    inv.setItem(slot, newBook);
    tell(player, "§aThe ritual binds §e" + entry.displayName + "§a into your spellbook!");
    return;
  }
  tell(player, "You need a plain spellbook plus the essences of a spell you don't have yet: " +
    Object.values(SPELLS).map((s) => s.displayName + " (" +
      Object.entries(s.essences).map(([t, a]) => a + "x " + t.replace("minecraft:", "")).join(", ") + ")"
    ).join("; "));
}

// Finds the hotbar/main-hand spellbook (plain = no ritual_spell_ tag, or exact spell)
function getSpellItemSlot(player, spellId) {
  const inv = player.getComponent("minecraft:inventory").container;
  const equip = player.getComponent("minecraft:equippable");
  const slotsToCheck = [];
  const sel = player.selectedSlotIndex;
  for (let i = 0; i < inv.size; i++) slotsToCheck.push(i);
  // Prefer selected slot, then main hand
  const order = [sel];
  for (const i of slotsToCheck) if (i !== sel) order.push(i);
  for (const i of order) {
    const item = inv.getItem(i);
    if (!item || item.typeId !== "ritual:spellbook") continue;
    if (spellId === "blank") {
      const hasSpell = item.getTags().some((t) => t.startsWith("ritual_spell_"));
      if (!hasSpell) return i;
    } else if (item.hasTag(tagFor(spellId))) {
      return i;
    }
  }
  void equip;
  return -1;
}

// ---------------------------------------------------------------------------
// Casting spells (item use)
// ---------------------------------------------------------------------------
world.afterEvents.itemUse.subscribe((ev) => {
  const player = ev.source;
  if (!player || player.typeId !== "minecraft:player") return;
  if (ev.itemStack.typeId !== "ritual:spellbook") return;

  // Sneak + use = craft mode at a ritual circle
  if (player.isSneaking) {
    tryCraft(player);
    return;
  }

  // Find the spell bound to this exact book stack
  let spellId = null;
  for (const tag of ev.itemStack.getTags()) {
    const s = spellForTag(tag);
    if (s) spellId = s;
  }
  if (!spellId) {
    tell(player, "This spellbook is blank. Sneak + use at a ritual circle to craft a spell.");
    return;
  }

  const spell = SPELLS[spellId];
  const xp = player.getTotalXp();
  if (xp < spell.xpCost) {
    tell(player, "§cNot enough XP: " + spell.displayName + " costs " + spell.xpCost + " XP (you have " + xp + ").");
    return;
  }

  system.run(() => {
    // Remove XP
    player.runCommand("xp -" + spell.xpCost + "L @s");

    const dir = player.getViewDirection();
    const eyePos = {
      x: player.location.x + dir.x * 1.5,
      y: player.location.y + 1.5,
      z: player.location.z + dir.z * 1.5
    };
    const dim = player.dimension;

    if (spellId === "fireball") {
      const fb = dim.spawnEntity("minecraft:fireball", eyePos);
      fb.applyImpulse({ x: dir.x * 1.8, y: dir.y * 1.8, z: dir.z * 1.8 });
      tell(player, "§6You cast Fireball!");
    } else if (spellId === "summon_lightning") {
      // Strike the block the player is looking at, up to 24 blocks away.
      const hit = dim.getBlockFromRay(eyePos, dir, { maxDistance: 24 });
      const strike = hit ? hit.block.location : {
        x: eyePos.x + dir.x * 8,
        y: eyePos.y + dir.y * 8,
        z: eyePos.z + dir.z * 8
      };
      dim.spawnEntity("minecraft:lightning_bolt", strike);
      tell(player, "§bYou cast Summon Lightning!");
    } else if (spellId === "teleport") {
      const hit = dim.getBlockFromRay(eyePos, dir, { maxDistance: 32 });
      if (hit) {
        const above = { x: hit.block.location.x + 0.5, y: hit.block.location.y + 1, z: hit.block.location.z + 0.5 };
        player.teleport(above);
        tell(player, "§dYou cast Teleport!");
      } else {
        // Nothing in range: refund the XP.
        player.runCommand("xp " + spell.xpCost + "L @s");
        tell(player, "§cNothing to teleport to within 32 blocks. XP refunded.");
      }
    }
  });
});

world.sendMessage({ rawtext: [{ text: "§dRitual Spellbook loaded. Craft a spellbook, build a ritual circle, sneak+use to bind spells, use to cast for XP." }] });
