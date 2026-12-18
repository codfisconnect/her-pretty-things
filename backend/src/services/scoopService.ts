import { getDatabase } from '../config/database.js'

const DEFAULT_COLOURS = [
  'Pink',
  'Pastel',
  'Purple',
  'Blue',
  'Yellow',
  'Green',
  'Mixed / Surprise',
]

const DEFAULT_CHARACTERS = [
  'Cute Bear',
  'Bunny',
  'Kitty',
  'Kuromi-inspired',
  'Sanrio-style',
  'Cinnamoroll-inspired',
  'Disney-inspired',
  'Other',
]

const DEFAULT_ITEMS = [
  'Stationery Set',
  'Mini Notebook',
  'Hair Accessories',
  'Multi-use Pouch',
  'Highlighter',
  'Comb Brush',
  'Multicolor Pen',
  'Sticky Note',
  'Jewellery',
  'Water Bottle',
  'Eraser',
  'Squishy',
  'Cute Pen',
  'Beauty Care',
  'Character Keychain',
  'Pocket Mirror',
  'Bracelet',
  'Plush Toy',
  'Diary',
  'Fancy Keychain',
  'Coin Pouch',
  'Daily Care',
  'Jewellery Box',
  'Sticker',
  'Claw Clip',
  'Scrunchie',
  'Charms',
  'Surprise Gift',
]

function calculateShipping(scoopCount: number) {
  if (scoopCount < 1) return 0
  if (scoopCount === 1) return 149

  let shipping = 149

  for (let scoop = 2; scoop <= scoopCount; scoop++) {
    shipping += Math.max(120 - scoop * 10, 30)
  }

  return shipping
}

async function ensureScoopConfiguration(db: any) {
  let setting = await db.scoopSetting.findFirst({
    where: { active: true },
  })

  if (!setting) {
    setting = await db.scoopSetting.upsert({
      where: { id: 'default-scoop-setting' },
      update: {
        firstScoopPrice: 1499,
        additionalScoopPrice: 1299,
        maxScoops: 10,
        maxPreferredItems: 2,
        maxExcludedItems: 2,
        active: true,
      },
      create: {
        id: 'default-scoop-setting',
        firstScoopPrice: 1499,
        additionalScoopPrice: 1299,
        maxScoops: 10,
        maxPreferredItems: 2,
        maxExcludedItems: 2,
        active: true,
      },
    })
  }

  const shippingRules = await db.scoopShippingRule.findMany({
    where: { settingId: setting.id },
    select: { scoopCount: true },
  })
  const existingShippingCounts = new Set(
    shippingRules.map((rule: { scoopCount: number }) => rule.scoopCount),
  )

  for (let scoopCount = 1; scoopCount <= 10; scoopCount++) {
    if (!existingShippingCounts.has(scoopCount)) {
      await db.scoopShippingRule.upsert({
        where: { scoopCount },
        update: {
          shipping: calculateShipping(scoopCount),
          settingId: setting.id,
          active: true,
        },
        create: {
          scoopCount,
          shipping: calculateShipping(scoopCount),
          settingId: setting.id,
          active: true,
        },
      })
    }
  }

  const [colours, characters, items] = await Promise.all([
    db.scoopColour.findMany({
      where: { active: true },
      select: { name: true },
    }),
    db.scoopCharacter.findMany({
      where: { active: true },
      select: { name: true },
    }),
    db.scoopItem.findMany({
      where: { active: true },
      select: { name: true },
    }),
  ])

  const existingColours = new Set(colours.map((entry: { name: string }) => entry.name))
  const existingCharacters = new Set(
    characters.map((entry: { name: string }) => entry.name),
  )
  const existingItems = new Set(items.map((entry: { name: string }) => entry.name))

  await Promise.all([
    ...DEFAULT_COLOURS.map((name, index) =>
      existingColours.has(name)
        ? Promise.resolve()
        : db.scoopColour.upsert({
            where: { name },
            update: { active: true, sortOrder: index },
            create: { name, active: true, sortOrder: index },
          }),
    ),
    ...DEFAULT_CHARACTERS.map((name, index) =>
      existingCharacters.has(name)
        ? Promise.resolve()
        : db.scoopCharacter.upsert({
            where: { name },
            update: { active: true, sortOrder: index },
            create: { name, active: true, sortOrder: index },
          }),
    ),
    ...DEFAULT_ITEMS.map((name, index) =>
      existingItems.has(name)
        ? Promise.resolve()
        : db.scoopItem.upsert({
            where: { name },
            update: { active: true, sortOrder: index },
            create: { name, active: true, sortOrder: index },
          }),
    ),
  ])

  return setting
}

export async function getScoopConfig() {
  const db = getDatabase()

  const setting = await ensureScoopConfiguration(db)

  const [freshSetting, colours, characters, items] = await Promise.all([
    db.scoopSetting.findUnique({
      where: { id: setting.id },
      include: {
        shippingRules: {
          where: { active: true },
          orderBy: { scoopCount: 'asc' },
        },
      },
    }),
    db.scoopColour.findMany({
      where: { active: true },
      orderBy: { sortOrder: 'asc' },
    }),
    db.scoopCharacter.findMany({
      where: { active: true },
      orderBy: { sortOrder: 'asc' },
    }),
    db.scoopItem.findMany({
      where: { active: true },
      orderBy: { sortOrder: 'asc' },
    }),
  ])

  if (!freshSetting) {
    throw new Error('Scoop configuration is not available.')
  }

  return {
    pricing: {
      firstScoop: freshSetting.firstScoopPrice,
      additionalScoop: freshSetting.additionalScoopPrice,
    },
    imageUrl: freshSetting.imageUrl,

    limits: {
      maxScoops: freshSetting.maxScoops,
      maxPreferredItems: freshSetting.maxPreferredItems,
      maxExcludedItems: freshSetting.maxExcludedItems,
    },

    shippingRules: freshSetting.shippingRules.map((rule: any) => ({
      scoopCount: rule.scoopCount,
      shipping: rule.shipping,
    })),

    colours: colours.map((colour: any) => ({
      id: colour.id,
      name: colour.name,
    })),
    characters: characters.map((character: any) => ({
      id: character.id,
      name: character.name,
    })),
    items: items.map((item: any) => ({
      id: item.id,
      name: item.name,
    })),
  }
}
