/** Public artwork metadata; prices, ownership and offer groups are synthetic demo fixtures. */
export type DemoVariant = Readonly<{ name: string; color: string; image?: string }>;
export type DemoSkin = Readonly<{
  id: string; name: string; collection: string; weapon: string; price: number;
  tier: "Premium" | "Exclusive" | "Ultra" | "Select"; image: string;
  variants: readonly DemoVariant[]; description: string; owned: boolean;
}>;

export const SKINS: readonly DemoSkin[] = [
  {
    "id": "d8d5d7a1-4d81-8560-54bc-0692ab40f69b",
    "name": "Kuronami Vandal",
    "collection": "Kuronami",
    "weapon": "Vandal",
    "price": 2375,
    "tier": "Exclusive",
    "image": "./assets/kuronami-vandal.png",
    "variants": [
      {
        "name": "Default",
        "color": "#7c9dad",
        "image": "./assets/kuronami-vandal.png"
      },
      {
        "name": "Purple",
        "color": "#9d83c2",
        "image": "./assets/kuronami-vandal-purple.png"
      },
      {
        "name": "White",
        "color": "#e5e1d7",
        "image": "./assets/kuronami-vandal-white.png"
      },
      {
        "name": "Black",
        "color": "#30383e",
        "image": "./assets/kuronami-vandal-black.png"
      }
    ],
    "description": "Thép xanh lạnh, đường cắt chính xác và sắc sương tĩnh lặng. Một bộ sưu tập dành cho những chuyển động có chủ đích.",
    "owned": false
  },
  {
    "id": "0eec6f2b-4d64-9c16-7846-b8865030f61c",
    "name": "Kuronami Sheriff",
    "collection": "Kuronami",
    "weapon": "Sheriff",
    "price": 2375,
    "tier": "Exclusive",
    "image": "./assets/kuronami-sheriff.png",
    "variants": [
      {
        "name": "Default",
        "color": "#7c9dad"
      },
      {
        "name": "Purple",
        "color": "#9d83c2"
      },
      {
        "name": "White",
        "color": "#e5e1d7"
      },
      {
        "name": "Black",
        "color": "#30383e"
      }
    ],
    "description": "Thép xanh lạnh, đường cắt chính xác và sắc sương tĩnh lặng. Một bộ sưu tập dành cho những chuyển động có chủ đích.",
    "owned": false
  },
  {
    "id": "fb9ff2b0-4d71-d53c-364e-fe98fb5a2411",
    "name": "Kuronami Marshal",
    "collection": "Kuronami",
    "weapon": "Marshal",
    "price": 2375,
    "tier": "Exclusive",
    "image": "./assets/kuronami-marshal.png",
    "variants": [
      {
        "name": "Default",
        "color": "#7c9dad"
      },
      {
        "name": "Purple",
        "color": "#9d83c2"
      },
      {
        "name": "White",
        "color": "#e5e1d7"
      },
      {
        "name": "Black",
        "color": "#30383e"
      }
    ],
    "description": "Thép xanh lạnh, đường cắt chính xác và sắc sương tĩnh lặng. Một bộ sưu tập dành cho những chuyển động có chủ đích.",
    "owned": false
  },
  {
    "id": "f743fe2f-4cab-71d9-81e2-5b8f2f52923f",
    "name": "Kuronami Spectre",
    "collection": "Kuronami",
    "weapon": "Spectre",
    "price": 2375,
    "tier": "Exclusive",
    "image": "./assets/kuronami-spectre.png",
    "variants": [
      {
        "name": "Default",
        "color": "#7c9dad"
      },
      {
        "name": "Purple",
        "color": "#9d83c2"
      },
      {
        "name": "White",
        "color": "#e5e1d7"
      },
      {
        "name": "Black",
        "color": "#30383e"
      }
    ],
    "description": "Thép xanh lạnh, đường cắt chính xác và sắc sương tĩnh lặng. Một bộ sưu tập dành cho những chuyển động có chủ đích.",
    "owned": false
  },
  {
    "id": "e37229ed-4ddf-5e7e-e744-8fba60fa2c37",
    "name": "Kuronami no Yaiba",
    "collection": "Kuronami",
    "weapon": "Melee",
    "price": 5350,
    "tier": "Exclusive",
    "image": "./assets/kuronami-no-yaiba.png",
    "variants": [
      {
        "name": "Default",
        "color": "#7c9dad"
      },
      {
        "name": "Purple",
        "color": "#9d83c2"
      },
      {
        "name": "White",
        "color": "#e5e1d7"
      },
      {
        "name": "Black",
        "color": "#30383e"
      }
    ],
    "description": "Thép xanh lạnh, đường cắt chính xác và sắc sương tĩnh lặng. Một bộ sưu tập dành cho những chuyển động có chủ đích.",
    "owned": false
  },
  {
    "id": "30388628-42f0-606c-82c0-73ad43de997f",
    "name": "Reaver Vandal",
    "collection": "Reaver",
    "weapon": "Vandal",
    "price": 1775,
    "tier": "Premium",
    "image": "./assets/reaver-vandal.png",
    "variants": [
      {
        "name": "Default",
        "color": "#7c9dad"
      },
      {
        "name": "Red",
        "color": "#c75d55"
      },
      {
        "name": "Black",
        "color": "#30383e"
      },
      {
        "name": "White",
        "color": "#e5e1d7"
      }
    ],
    "description": "Reaver: một dấu ấn riêng trong từng đường nét. Khám phá hình dáng, màu sắc và phiên bản bạn muốn giữ lại.",
    "owned": false
  },
  {
    "id": "b9ee2457-481c-6776-3f5b-0ca8e8f90c89",
    "name": "Prime Vandal",
    "collection": "Prime",
    "weapon": "Vandal",
    "price": 1775,
    "tier": "Premium",
    "image": "./assets/prime-vandal.png",
    "variants": [
      {
        "name": "Default",
        "color": "#7c9dad"
      },
      {
        "name": "Orange",
        "color": "#dd8f4c"
      },
      {
        "name": "Blue",
        "color": "#77a7c7"
      },
      {
        "name": "Yellow",
        "color": "#ddca80"
      }
    ],
    "description": "Prime: một dấu ấn riêng trong từng đường nét. Khám phá hình dáng, màu sắc và phiên bản bạn muốn giữ lại.",
    "owned": true
  },
  {
    "id": "36791b03-452d-8dad-0091-898cc28d2196",
    "name": "Oni Phantom",
    "collection": "Oni",
    "weapon": "Phantom",
    "price": 1775,
    "tier": "Premium",
    "image": "./assets/oni-phantom.png",
    "variants": [
      {
        "name": "Default",
        "color": "#7c9dad"
      },
      {
        "name": "Kumo",
        "color": "#7aa59a"
      },
      {
        "name": "Hana",
        "color": "#ce9c94"
      },
      {
        "name": "Tsubame",
        "color": "#c4ae82"
      }
    ],
    "description": "Oni: một dấu ấn riêng trong từng đường nét. Khám phá hình dáng, màu sắc và phiên bản bạn muốn giữ lại.",
    "owned": true
  },
  {
    "id": "bbf8ffb9-49c0-75c0-cc7d-8f8f03a4bd36",
    "name": "Ion Operator",
    "collection": "Ion",
    "weapon": "Operator",
    "price": 1775,
    "tier": "Premium",
    "image": "./assets/ion-operator.png",
    "variants": [
      {
        "name": "Default",
        "color": "#7c9dad"
      }
    ],
    "description": "Ion: một dấu ấn riêng trong từng đường nét. Khám phá hình dáng, màu sắc và phiên bản bạn muốn giữ lại.",
    "owned": false
  },
  {
    "id": "6460edbf-458d-bf61-7519-519305ba5da2",
    "name": "Magepunk Sheriff",
    "collection": "Magepunk",
    "weapon": "Sheriff",
    "price": 1775,
    "tier": "Premium",
    "image": "./assets/magepunk-sheriff.png",
    "variants": [
      {
        "name": "Default",
        "color": "#7c9dad"
      },
      {
        "name": "Green",
        "color": "#75a292"
      },
      {
        "name": "Pink",
        "color": "#ce9ea8"
      },
      {
        "name": "Orange",
        "color": "#dd8f4c"
      }
    ],
    "description": "Magepunk: một dấu ấn riêng trong từng đường nét. Khám phá hình dáng, màu sắc và phiên bản bạn muốn giữ lại.",
    "owned": false
  },
  {
    "id": "d67b929f-4431-61c0-286e-3ebf3d11c4af",
    "name": "Recon Phantom",
    "collection": "Recon",
    "weapon": "Phantom",
    "price": 1775,
    "tier": "Premium",
    "image": "./assets/recon-phantom.png",
    "variants": [
      {
        "name": "Default",
        "color": "#7c9dad"
      },
      {
        "name": "Red Camo",
        "color": "#ab9bd0"
      },
      {
        "name": "Blue Camo",
        "color": "#d4c596"
      },
      {
        "name": "Green Camo",
        "color": "#86a7a0"
      }
    ],
    "description": "Recon: một dấu ấn riêng trong từng đường nét. Khám phá hình dáng, màu sắc và phiên bản bạn muốn giữ lại.",
    "owned": false
  },
  {
    "id": "03de6b1a-4497-72e8-ae0c-2984b2e7e2b9",
    "name": "RGX 11z Pro Firefly",
    "collection": "RGX 11z Pro",
    "weapon": "Melee",
    "price": 4350,
    "tier": "Exclusive",
    "image": "./assets/rgx-firefly.png",
    "variants": [
      {
        "name": "Default",
        "color": "#7c9dad"
      },
      {
        "name": "Red",
        "color": "#c75d55"
      },
      {
        "name": "Blue",
        "color": "#77a7c7"
      },
      {
        "name": "Yellow",
        "color": "#ddca80"
      }
    ],
    "description": "RGX 11z Pro: một dấu ấn riêng trong từng đường nét. Khám phá hình dáng, màu sắc và phiên bản bạn muốn giữ lại.",
    "owned": false
  },
  {
    "id": "e5490f71-455b-74ad-f762-f5a876d4dff9",
    "name": "RGX 11z Pro Vandal",
    "collection": "RGX 11z Pro",
    "weapon": "Vandal",
    "price": 2175,
    "tier": "Exclusive",
    "image": "./assets/rgx-vandal.png",
    "variants": [
      {
        "name": "Default",
        "color": "#7c9dad"
      },
      {
        "name": "Red",
        "color": "#c75d55"
      },
      {
        "name": "Blue",
        "color": "#77a7c7"
      },
      {
        "name": "Yellow",
        "color": "#ddca80"
      }
    ],
    "description": "RGX 11z Pro: một dấu ấn riêng trong từng đường nét. Khám phá hình dáng, màu sắc và phiên bản bạn muốn giữ lại.",
    "owned": true
  },
  {
    "id": "a9890917-41ea-eb55-47e7-ee990a87fa4e",
    "name": "Sovereign Ghost",
    "collection": "Sovereign",
    "weapon": "Ghost",
    "price": 1775,
    "tier": "Premium",
    "image": "./assets/sovereign-ghost.png",
    "variants": [
      {
        "name": "Default",
        "color": "#7c9dad"
      },
      {
        "name": "Green",
        "color": "#75a292"
      },
      {
        "name": "Silver",
        "color": "#d4c596"
      },
      {
        "name": "Purple",
        "color": "#9d83c2"
      }
    ],
    "description": "Sovereign: một dấu ấn riêng trong từng đường nét. Khám phá hình dáng, màu sắc và phiên bản bạn muốn giữ lại.",
    "owned": false
  },
  {
    "id": "b73f455a-4d77-44e7-fd90-1db9db82a8f6",
    "name": "Neo Frontier Sheriff",
    "collection": "Neo Frontier",
    "weapon": "Sheriff",
    "price": 2175,
    "tier": "Exclusive",
    "image": "./assets/neo-frontier-sheriff.png",
    "variants": [
      {
        "name": "Default",
        "color": "#7c9dad"
      },
      {
        "name": "Gold",
        "color": "#c7ad78"
      },
      {
        "name": "Silver",
        "color": "#d4c596"
      },
      {
        "name": "Copper",
        "color": "#86a7a0"
      }
    ],
    "description": "Neo Frontier: một dấu ấn riêng trong từng đường nét. Khám phá hình dáng, màu sắc và phiên bản bạn muốn giữ lại.",
    "owned": false
  },
  {
    "id": "9877d50b-43b1-837a-802a-bf8a3b98e2dd",
    "name": "Protocol 781-A Phantom",
    "collection": "Protocol 781-A",
    "weapon": "Phantom",
    "price": 2475,
    "tier": "Ultra",
    "image": "./assets/protocol-phantom.png",
    "variants": [
      {
        "name": "Default",
        "color": "#7c9dad"
      },
      {
        "name": "White/Pink",
        "color": "#ab9bd0"
      },
      {
        "name": "Red/Blue",
        "color": "#d4c596"
      },
      {
        "name": "Green",
        "color": "#75a292"
      }
    ],
    "description": "Protocol 781-A: một dấu ấn riêng trong từng đường nét. Khám phá hình dáng, màu sắc và phiên bản bạn muốn giữ lại.",
    "owned": true
  },
  {
    "id": "9bf19b77-4b33-7203-9f2c-16932970622f",
    "name": "Champions 2021 Vandal",
    "collection": "Champions 2021",
    "weapon": "Vandal",
    "price": 2675,
    "tier": "Exclusive",
    "image": "./assets/champions-vandal.png",
    "variants": [
      {
        "name": "Default",
        "color": "#7c9dad"
      }
    ],
    "description": "Champions 2021: một dấu ấn riêng trong từng đường nét. Khám phá hình dáng, màu sắc và phiên bản bạn muốn giữ lại.",
    "owned": true
  },
  {
    "id": "522a264e-4ca7-adb0-6cf1-28b2ef938727",
    "name": "Prelude to Chaos Vandal",
    "collection": "Prelude to Chaos",
    "weapon": "Vandal",
    "price": 2175,
    "tier": "Exclusive",
    "image": "./assets/prelude-vandal.png",
    "variants": [
      {
        "name": "Default",
        "color": "#7c9dad"
      },
      {
        "name": "Green",
        "color": "#75a292"
      },
      {
        "name": "White",
        "color": "#e5e1d7"
      },
      {
        "name": "Blue",
        "color": "#77a7c7"
      }
    ],
    "description": "Prelude to Chaos: một dấu ấn riêng trong từng đường nét. Khám phá hình dáng, màu sắc và phiên bản bạn muốn giữ lại.",
    "owned": false
  },
  {
    "id": "000ad7b1-44b0-9345-ea47-9cbd7dcdbb38",
    "name": "Gaia's Vengeance Vandal",
    "collection": "Gaia's Vengeance",
    "weapon": "Vandal",
    "price": 1775,
    "tier": "Premium",
    "image": "./assets/gaia-vandal.png",
    "variants": [
      {
        "name": "Default",
        "color": "#7c9dad"
      },
      {
        "name": "Blue",
        "color": "#77a7c7"
      },
      {
        "name": "Green",
        "color": "#75a292"
      },
      {
        "name": "Orange",
        "color": "#dd8f4c"
      }
    ],
    "description": "Gaia's Vengeance: một dấu ấn riêng trong từng đường nét. Khám phá hình dáng, màu sắc và phiên bản bạn muốn giữ lại.",
    "owned": false
  },
  {
    "id": "18609205-4edb-5966-cff8-0fba0230ba1e",
    "name": "Elderflame Vandal",
    "collection": "Elderflame",
    "weapon": "Vandal",
    "price": 2475,
    "tier": "Ultra",
    "image": "./assets/elderflame-vandal.png",
    "variants": [
      {
        "name": "Default",
        "color": "#7c9dad"
      },
      {
        "name": "Red",
        "color": "#c75d55"
      },
      {
        "name": "Blue",
        "color": "#77a7c7"
      },
      {
        "name": "Dark",
        "color": "#86a7a0"
      }
    ],
    "description": "Elderflame: một dấu ấn riêng trong từng đường nét. Khám phá hình dáng, màu sắc và phiên bản bạn muốn giữ lại.",
    "owned": false
  }
];

export const DAILY_IDS: readonly string[] = ["d8d5d7a1-4d81-8560-54bc-0692ab40f69b","30388628-42f0-606c-82c0-73ad43de997f","36791b03-452d-8dad-0091-898cc28d2196","b73f455a-4d77-44e7-fd90-1db9db82a8f6"];
export const NIGHT_IDS: readonly string[] = ["b9ee2457-481c-6776-3f5b-0ca8e8f90c89","6460edbf-458d-bf61-7519-519305ba5da2","d67b929f-4431-61c0-286e-3ebf3d11c4af","bbf8ffb9-49c0-75c0-cc7d-8f8f03a4bd36","a9890917-41ea-eb55-47e7-ee990a87fa4e","000ad7b1-44b0-9345-ea47-9cbd7dcdbb38"];
export const BUNDLE_IDS: readonly string[] = ["d8d5d7a1-4d81-8560-54bc-0692ab40f69b","0eec6f2b-4d64-9c16-7846-b8865030f61c","fb9ff2b0-4d71-d53c-364e-fe98fb5a2411","f743fe2f-4cab-71d9-81e2-5b8f2f52923f","e37229ed-4ddf-5e7e-e744-8fba60fa2c37"];
