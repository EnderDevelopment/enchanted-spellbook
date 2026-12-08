# Ritual Spellbook

Ritual Spellbook is a Minecraft Bedrock Edition behavior pack add-on that adds a magic spellbook to the game. Craft a spellbook at a crafting table, build a multi-block ritual circle around an enchanting table, and bind spells into the book by sneaking and using it near the circle while offering essences from your inventory. Once a spell is bound, right-click (or use) the spellbook to cast it — Fireball, Summon Lightning, or Teleport — with every cast costing XP. A blank spellbook holds no magic until a ritual binds a spell into it, and each book holds exactly one spell.

## Install

1. Download the `.mcaddon` file for this add-on.
2. Open the `.mcaddon` file with Minecraft Bedrock Edition; it imports automatically. Alternatively, extract the behavior pack folder and copy it into the `behavior_packs` folder of your Minecraft installation or world.
3. Create or edit a world, and under Resource/Behavior Packs activate the "Ritual Spellbook" behavior pack.
4. If your Minecraft version requires it, enable the "Beta APIs" experiment in the world settings before activating the pack.
5. Load the world. A message in chat confirms the pack is active.

## Use

### 1. Craft the spellbook

Use a crafting table with this shape:

```
B G B
G D G
B G B
```

- `B` = Book
- `G` = Gunpowder
- `D` = Diamond

### 2. Build the ritual circle

- Place an **Enchanting Table** as the center block.
- Place **8 Bookshelves** in the ring of blocks directly around it, including the diagonals.
- Place **4 Candles** in an outer ring, 2 blocks away from the table on each side (north, south, east, west).

### 3. Bind a spell

- Put a plain (blank) spellbook and the essences for a spell in your inventory.
- Hold the spellbook, **sneak**, and **use** (right-click) while standing near the ritual circle.
- The circle consumes the essences and binds one spell into the book. The book is renamed accordingly.

Spell recipes and cast costs:

| Spell            | Essences                          | Cast cost |
|------------------|-----------------------------------|-----------|
| Fireball         | 2 Blaze Powder + 1 Coal           | 10 XP     |
| Summon Lightning | 2 Glowstone Dust + 1 Copper Ingot | 15 XP     |
| Teleport         | 2 Ender Pearl + 1 Amethyst Shard  | 20 XP     |

One book holds one spell. To bind another spell, craft a fresh spellbook and repeat the ritual.

### 4. Cast spells

- Use the spellbook **without sneaking** to cast its bound spell.
- **Fireball**: launches a fireball in your look direction.
- **Summon Lightning**: strikes the block you are looking at, up to 24 blocks away.
- **Teleport**: teleports you to the block you are looking at, up to 32 blocks away. If nothing is in range, the XP cost is refunded.
- Each cast costs the listed XP. If you cannot afford it, you are told in chat and nothing happens.
- Using a blank spellbook gives you a hint about crafting at a ritual circle.

---

More Minecraft Bedrock add-on projects by EnderDevelopment: https://github.com/EnderDevelopment

Project page: https://dash.enderdevelopment.com/community/d1a8333b-c78c-4eb9-85b4-cc01f19d9671?utm_source=github&utm_medium=readme&utm_campaign=auto_publish&utm_content=d1a8333b-c78c-4eb9-85b4-cc01f19d9671
