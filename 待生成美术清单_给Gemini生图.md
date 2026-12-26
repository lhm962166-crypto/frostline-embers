# 《霜轨余烬》待生成美术清单（给 Gemini 生图专用）

> 本文档可直接复制粘贴到 Gemini 网页端 / App 分批生图。
> - **当前进度**：战斗场景已完成 **`16 / 48`**（蒙德 6/6、璃月 6/6、稻妻 4/6），**剩余 `32` 张战斗场景** + **`15` 张低分辨率伙伴立绘** + **（可选）`9` 位壶境 NPC 统一高精度图**。
> - **放回位置**：你生成好以后（JPG 或 PNG 都行，不用自己改分辨率），按下面的**文件名**直接丢进对应文件夹，再告诉我“放好了”，我会帮你批量：
>   1. 转为标准尺寸 PNG（场景统一 `1344×756`）；
>   2. 逐张叠红绿框目检并重对齐 `scene-data.js` 障碍碰撞（**零空气墙**）；
>   3. 跑 `python audit_assets.py` 和 `python verify_project.py` 验收。

---

## 一、战斗场景统一画风与尺寸要求（剩余 32 张）

- **保存目录**：`c:\Users\22980\Desktop\game\八地区像素场景设计\独立场景\`
- **统一规格**：横屏 **16:9**（推荐 `1344×756`），无人物、无怪物、无 UI、无文字、无水印。
- **可复制的通用前缀（每张提示词前面都带这一段，确保和已有 16 张画风一致）**：

```text
High-resolution 16:9 top-down 2D pixel-art RPG battle arena background map (1344x756 feel, rich crisp hand-crafted pixel art with clear shading and outlines, atmospheric lighting matching the region). Open walkable central arena occupying the middle ~60% with wide, flat, unobstructed entrances on ALL 4 sides (north, south, west, east). Place ONLY 2 compact, clearly defined obstacles in the upper-left and lower-right interior quadrants; keep dead center and all 4 doorway paths completely empty and flat. ZERO characters, ZERO monsters, ZERO UI, ZERO text, ZERO watermarks.
```

---

### 1. 稻妻（剩余 2 张：`稻妻-04`、`稻妻-06`）

#### `稻妻-04.png` — 鸣神大社·参道庭院（Boss 房）
```text
[通用前缀] Scene: Grand Narukami Shrine Courtyard (Genshin Impact Inazuma). Pale carved stone shrine terrace in the center, north vermilion torii gate with stone stairs, south shrine stairs, west and east open balustrades. Framing: grand Sacred Sakura violet-pink tree canopy overhanging upper-right shrine hall eaves, vermilion lacquered railings, purification stone basin at outer corner, white-red shimenawa banners, golden afternoon sunlight and drifting pink sakura petals. Only 2 compact obstacles: upper-left (~28%..36% x, 34%..46% y) stone lantern & sakura bush; lower-right (~63%..72% x, 56%..68% y) carved offering box & kitsune stone statue.
```

#### `稻妻-06.png` — 清籁岛·沉船滩涂
```text
[通用前缀] Scene: Seirai Island Shipwreck Shoal (Genshin Impact Inazuma). Open walkable wet pale sand & flat reef-stone arena in center, north rocky bluff path, south driftwood pier, west and east shallow tidal paths. Framing: dramatic stormy purple-indigo sea surrounding the shoal, colossal weathered broken wooden ship ribs resting outside the perimeter, glowing violet Electro crystals & stone shrines, windswept silver-purple reeds, moody twilight violet-blue sky glow reflected on wet puddles. Only 2 compact obstacles: upper-left (~25%..35% x, 34%..45% y) splintered shipwreck mast & barrels; lower-right (~63%..73% x, 57%..68% y) barnacled reef rock & glowing amethyst crystal.
```

---

### 2. 须弥（剩余 6 张：`须弥-01` ~ `须弥-06`）

#### `须弥-01.png` — 道成林·树上学城
```text
[通用前缀] Scene: Avidya Forest Akademiya Tree Platform (Genshin Impact Sumeru). Warm pale sandstone & inlaid turquoise-emerald leaf-mosaic circular courtyard atop giant forest boughs, north arched wooden bridge, south root stairs, west and east open timber walkways. Framing: sunlit emerald-green giant tree canopies, hanging brass lanterns with soft amber light, ornate green-gold Sumeru arched eaves at upper-right, glowing lime-green Dendro spores drifting in warm shafts of sunlight. Only 2 compact obstacles: upper-left (~26%..35% x, 35%..46% y) carved emerald planter & lantern; lower-right (~62%..71% x, 56%..67% y) stacked scrolls/wooden lectern crate & fern pot.
```

#### `须弥-02.png` — 化城郭·巡林空地
```text
[通用前缀] Scene: Gandharva Ville Forest Ranger Clearing (Genshin Impact Sumeru). Open packed-earth & mossy flagstone woodland clearing in center, north timber bridge archway, south forest steps, west and east root-lined dirt paths. Framing: lush layered rainforest ferns, glowing cyan-green mushrooms, curved wooden ranger huts with leaf roofs tucked in upper-right, dappled golden morning light through canopy. Only 2 compact obstacles: upper-left (~25%..34% x, 36%..46% y) mossy stump & supply crate; lower-right (~63%..72% x, 55%..66% y) botanical herb rack & mossy stone.
```

#### `须弥-03.png` — 阿陀河谷·港湾市集（商店房）
```text
[通用前缀] Scene: Port Ormos Harbor Bazaar (Genshin Impact Sumeru). Wide sunlit pale sandstone & patterned carpet-edged harbor square in center, north ornate dome archway, south wooden dock pier, west and east canal bridges. Framing: vibrant turquoise river along outer edges, teal-and-gold Sumeru dome pavilion eaves, colorful spice/silk market awnings tucked strictly outside the perimeter, warm sunlit coastal atmosphere with moored dhow boat. Only 2 compact obstacles: upper-left (~26%..35% x, 34%..45% y) spice barrels & folded rug stand; lower-right (~62%..72% x, 56%..67% y) ceramic amphora jars & small merchant crate.
```

#### `须弥-04.png` — 桓那兰那·梦境花园（注意：中央留空给动态「藤蔓机关」区域）
```text
[通用前缀] Scene: Vanarana Dream Garden (Genshin Impact Sumeru). Open dreamlike pale stone & soft lavender-green mossy meadow clearing in center (keep middle x=38%..62%, y=36%..62% completely flat and clear for dynamic vines terrain). North flower-wreathed arch stairs, south stepping-stone path, west and east glowing brook trails. Framing: pastel turquoise-violet lotus ponds, giant glowing blue-pink fantasy flowers & whimsical giant leaf umbrellas along outer edges, floating golden-mint pollen sparkles in soft twilight dusk glow. Only 2 compact obstacles: upper-left (~23%..31% x, 32%..42% y) glowing stone lotus basin; lower-right (~66%..75% x, 62%..72% y) carved mossy dream-stone & glowing mushroom cluster.
```

#### `须弥-05.png` — 阿如村·沙谷聚落
```text
[通用前缀] Scene: Aaru Village Canyon Settlement (Genshin Impact Sumeru Desert). Open sun-baked sandstone & dusty ochre plaza in center, north canyon stone stairs, south wooden bridge over desert wadi, west and east cliff paths. Framing: warm terracotta desert canyon walls, woven crimson-gold cloth awnings & mudbrick huts perched along outer rim, tall date palms, warm amber hanging lanterns & golden-hour sunlight. Only 2 compact obstacles: upper-left (~25%..34% x, 35%..46% y) sandstone boulder & painted water jar; lower-right (~62%..71% x, 56%..67% y) wooden supply crates & small desert shrub.
```

#### `须弥-06.png` — 赤王陵·砂岩古迹（Boss 房）
```text
[通用前缀] Scene: King Deshret Mausoleum Sandstone Ruins (Genshin Impact Sumeru Desert). Grand symmetrical carved sandstone & inlaid black-gold hieroglyph stone arena in center, north monumental triangular-lintel stone gateway, south stepped hall entrance, west and east colonnade openings. Framing: towering fluted desert obelisks & glowing cyan/gold ancient rune pillars outside perimeter, gilded bronze braziers, drifting golden sand dust, dramatic sunlit shafts slicing across warm sandstone shadows. Only 2 compact obstacles: upper-left (~26%..34% x, 34%..45% y) carved gold-rune brazier pedestal; lower-right (~63%..72% x, 56%..67% y) weathered sandstone sphinx plinth/rubble.
```

---

### 3. 枫丹（剩余 6 张：`枫丹-01` ~ `枫丹-06`）

#### `枫丹-01.png` — 枫丹廷·白石水庭（商店房）
```text
[通用前缀] Scene: Court of Fontaine White-Stone Water Courtyard (Genshin Impact Fontaine). Open crisp ivory marble & cobalt-gold geometric mosaic plaza in center, north ornate Beaux-Arts stone archway, south bridge stairs, west and east canal balustrades. Framing: gleaming turquoise aqueduct channels surrounding the courtyard, wrought-iron streetlamps with warm amber globes, manicured clipped hedges & blue roses, brass clockwork balustrade trim, bright crisp coastal daylight. Only 2 compact obstacles: upper-left (~26%..34% x, 34%..45% y) marble fountain basin/pedestal; lower-right (~63%..72% x, 56%..67% y) ornate planter urn & small bench crate.
```

#### `枫丹-02.png` — 欧庇克莱歌剧院·剧场
```text
[通用前缀] Scene: Opera Epiclese Grand Theater Stage (Genshin Impact Fontaine). Open grand royal-blue & ivory marble inlaid stage floor with brass compass ring in center, north sweeping velvet-draped stage arch, south wide theater stairs, west and east golden wing corridors. Framing: opulent tiered golden balcony railings & deep cobalt-blue velvet curtains framing outer edges, glowing crystal chandelier pools casting soft warm light, polished brass pipes & subtle dust motes. Only 2 compact obstacles: upper-left (~26%..34% x, 35%..45% y) gilded music podium/statue plinth; lower-right (~64%..72% x, 56%..66% y) ornate velvet bench & brass candelabrum stand.
```

#### `枫丹-03.png` — 白淞镇·洞内聚落
```text
[通用前缀] Scene: Poisson Cavern Town Landing (Genshin Impact Fontaine). Open weathered timber deck & limestone harbor platform inside a bright coastal sea-cave, north arched stone tunnel, south wooden dock stairs, west and east plank walkways. Framing: sparkling emerald-blue subterranean grotto water around the deck, tiered wooden house balconies with warm string lanterns & laundry banners on outer rock walls, moored small iron-hull boat outside edge, shafts of daylight filtering from cavern opening. Only 2 compact obstacles: upper-left (~27%..35% x, 34%..45% y) timber barrels & rope coil crate; lower-right (~63%..72% x, 56%..66% y) iron anchor crate & lantern post.
```

#### `枫丹-04.png` — 自然哲学学院·水下遗址（注意：中央留空给动态「水流闸门」区域）
```text
[通用前缀] Scene: Institute of Natural Philosophy Underwater Ruins (Genshin Impact Fontaine). Open pale slate-teal stone ruin floor surrounded by submerged glass-arch windows (keep center x=38%..62%, y=36%..64% completely flat and clear for dynamic water-current terrain). North vaulted brass-rimmed stone arch, south stepped entrance, west and east open passages. Framing: deep luminous cerulean underwater light filtering through arched glass domes, gentle caustic water ripples, sunken brass astrolabe gears & bioluminescent blue coral outside perimeter. Only 2 compact obstacles: upper-left (~22%..30% x, 32%..42% y) cracked marble column base; lower-right (~67%..75% x, 62%..72% y) sunken brass valve pedestal & coral clump.
```

#### `枫丹-05.png` — 塞洛海原·珊瑚海蚀穴
```text
[通用前缀] Scene: Salacia Plain Coral Sea Grotto (Genshin Impact Fontaine). Open smooth pale pearlescent seabed sand & flat limestone clearing, north coral arch passage, south sunken stone steps, west and east sandy channels. Framing: radiant cyan-aquamarine sunlight caustics across water floor, lush pastel pink, lavender, and turquoise coral reefs framing perimeter, glowing pale jellyfish-like floating motes, gentle kelp silhouettes along edges. Only 2 compact obstacles: upper-left (~24%..33% x, 34%..44% y) sculpted pink coral rock outcrop; lower-right (~64%..73% x, 57%..67% y) giant iridescent seashell & blue coral stone.
```

#### `枫丹-06.png` — 褪色古堡·蓝光厅堂（Boss 房）
```text
[通用前缀] Scene: Faded Castle Luminous Blue Hall (Genshin Impact Fontaine). Grand symmetrical dark sapphire-grey & inlaid antique-gold marble hall floor, north towering gothic castle archway, south broad stone staircase, west and east colonnade openings. Framing: tall weathered Romanesque columns glowing with cool cerulean phantom flame braziers, tattered gold-trimmed navy banners, drifting luminous blue dust specks, mysterious regal underwater-palace lighting. Only 2 compact obstacles: upper-left (~25%..34% x, 34%..45% y) fallen ornate stone pillar & blue brazier; lower-right (~63%..72% x, 56%..67% y) carved golden harp/statue plinth & rubble.
```

---

### 4. 纳塔（剩余 6 张：`纳塔-01` ~ `纳塔-06`）

#### `纳塔-01.png` — 坚岩隘谷·峡谷栈道
```text
[通用前缀] Scene: Tequemecan Valley Canyon Boardwalk (Genshin Impact Natlan). Open sunlit warm terracotta stone & heavy painted-timber canyon platform, north stepped rock archway, south cliffside rope bridge, west and east wide canyon trails. Framing: bold striated red-ochre canyon cliffs, vibrant painted geometric tribal patterns (orange, teal, yellow) on outer timber totems, warm fluttering pennants, dust motes in fierce golden sunlight. Only 2 compact obstacles: upper-left (~25%..34% x, 34%..45% y) carved painted rock pillar; lower-right (~63%..72% x, 56%..67% y) timber crate stack & ceramic painted pot.
```

#### `纳塔-02.png` — 踞石山·崖壁聚落
```text
[通用前缀] Scene: Coatepec Mountain Cliffside Settlement (Genshin Impact Natlan). Open warm ochre-sandstone terrace inlaid with vibrant green-and-gold stepped geometric tiles, north wooden arch gate, south stone bridge, west and east cliffside paths. Framing: lush emerald jungle canopy hanging off red-brown sheer cliffs, colorful woven canopy roofs & painted wooden houses tucked outside outer rim, bright warm glowing amber braziers, vibrant sunlit tropical energy. Only 2 compact obstacles: upper-left (~25%..34% x, 35%..45% y) mossy boulder & colorful woven banner post; lower-right (~63%..72% x, 56%..66% y) painted wood drum stand & jungle fern pot.
```

#### `纳塔-03.png` — 涌流地·温泉之乡（商店房）
```text
[通用前缀] Scene: Toyac Springs Thermal Resort (Genshin Impact Natlan). Open sunlit bleached-wood boardwalk & warm pale sandstone terrace surrounded by glowing turquoise hot-spring pools, north painted surf-arch gate, south stepped wooden pier, west and east spring bridges. Framing: bright aquamarine thermal water with gentle rising white steam wisps, giant bright orange-teal hibiscus & tropical palms outside perimeter, colorful surfboards/straw shades tucked off the edges, joyful bright daylight. Only 2 compact obstacles: upper-left (~25%..34% x, 35%..45% y) steaming coral rock & hibiscus bush; lower-right (~63%..72% x, 56%..66% y) bamboo crate stack & painted towel basket.
```

#### `纳塔-04.png` — 万火之瓯·圣火竞技场
```text
[通用前缀] Scene: Stadium of the Sacred Flame Arena (Genshin Impact Natlan). Open grand circular sun-baked terracotta & dark obsidian arena floor inlaid with glowing golden-amber Phlogiston ring patterns, north ceremonial flame archway, south grand stone steps, west and east arena gates. Framing: sweeping red-gold painted grandstand tiers & roaring stone fire braziers framing perimeter, colorful fluttering pennant banners, dramatic blazing sunlit atmosphere & rising ember sparks. Only 2 compact obstacles: upper-left (~25%..34% x, 34%..45% y) bronze flame brazier plinth; lower-right (~63%..72% x, 56%..67% y) carved obsidian shield monument.
```

#### `纳塔-05.png` — 硫晶支脉·晶岩峡谷
```text
[通用前缀] Scene: Sulfurous Veins Crystal Gorge (Genshin Impact Natlan). Open dark-ochre fractured stone canyon terrace, north carved rocky gap, south stone-slab crossing, west and east narrow ridge trails. Framing: towering amber-orange sulfurous rock spires & glowing golden-orange Phlogiston crystal seams illuminating dark basalt cliff walls, warm shimmering mineral mist, drifting golden dust embers. Only 2 compact obstacles: upper-left (~25%..34% x, 34%..45% y) glowing amber crystal rock cluster; lower-right (~63%..72% x, 56%..67% y) jagged basalt boulder with gold vein.
```

#### `纳塔-06.png` — 分流识海·熔流洞窟（Boss 房；注意：中央留空给动态「熔岩喷口」区域）
```text
[通用前缀] Scene: Magma-Flowing Volcanic Cavern (Genshin Impact Natlan). Open dark obsidian & scorched basalt battle platform (keep middle x=38%..62%, y=36%..62% flat and clear for dynamic lava-vent terrain). North ancient carved volcanic arch, south obsidian bridge over glowing magma, west and east rocky ledges. Framing: dramatic glowing molten orange-red lava rivers churning outside the outer stone parapet, soaring obsidian pillars with blazing amber graffiti runes, rising heat embers & fiery rim lighting. Only 2 compact obstacles: upper-left (~22%..30% x, 32%..42% y) scorched basalt pillar stub; lower-right (~67%..75% x, 62%..72% y) glowing magma-cracked obsidian boulder.
```

---

### 5. 挪德卡莱（剩余 6 张：`挪德卡莱-01` ~ `挪德卡莱-06`）

#### `挪德卡莱-01.png` — 月下庭院·荧光静林
```text
[通用前缀] Scene: Moonlit Courtyard Bioluminescent Grove (Genshin Impact Nod-Krai). Open pale silver-blue moonstone courtyard edged with soft teal moss, north silver-wrought lunar arch, south stepping-stone path, west and east quiet forest trails. Framing: ethereal silver-blue moonlight pouring through misty dark-pine & pale-birch canopy, glowing cyan-lavender luminescent fern flowers & tiny silver lanterns along perimeter, serene cool nocturnal glow with pale starlight dust. Only 2 compact obstacles: upper-left (~25%..34% x, 34%..45% y) mossy moonstone lantern & glow ferns; lower-right (~63%..72% x, 56%..67% y) weathered silver-stone boulder & cyan mushrooms.
```

#### `挪德卡莱-02.png` — 那夏镇·机械边地街市（商店房）
```text
[通用前缀] Scene: Nasha Town Frontier Scrapwork Market (Genshin Impact Nod-Krai). Open cobbled iron-and-slate frontier town square with inlaid brass floor grates, north riveted iron arch gate, south timber-and-steel bridge, west and east alley openings. Framing: cozy rugged frontier-steampunk roofs with copper pipes, glowing warm amber Edison-style lanterns contrasting against cool slate-blue twilight sky, small scrap gears & awning stalls tucked outside perimeter. Only 2 compact obstacles: upper-left (~25%..34% x, 35%..46% y) riveted iron crate & copper pipe barrel; lower-right (~63%..72% x, 56%..67% y) brass gear crate & warm lamp post.
```

#### `挪德卡莱-03.png` — 叮铃哐啷蛋卷工坊·工作区
```text
[通用前缀] Scene: Clink-Clank Krumkake Workshop Floor (Genshin Impact Nod-Krai). Open warm oiled timber & riveted steel workshop floor with painted yellow-black hazard trim along outer borders, north rolled workshop door arch, south wide loading dock, west and east work bays. Framing: whimsical retro-brass gears, conveyor housings, hanging warm industrial pendant lamps, stacked pastry tins & cute mechanical gauges tucked strictly along outer perimeter, warm cozy amber workshop glow. Only 2 compact obstacles: upper-left (~25%..34% x, 35%..46% y) small brass boiler & gear crate; lower-right (~63%..72% x, 56%..67% y) riveted toolbox bench & flour barrel.
```

#### `挪德卡莱-04.png` — 月矩力试验设计局·反应室（Boss 房；注意：中央留空给动态「月矩磁场」区域）
```text
[通用前缀] Scene: Kuuvahki Experimental Design Bureau Reactor Chamber (Genshin Impact Nod-Krai). Open circular dark brushed-steel & silver-blue inlaid magnetic deck (keep middle x=38%..62%, y=36%..62% completely flat and clear for dynamic magnetic-field terrain). North glowing violet-cyan airlock arch, south armored steel ramp, west and east observation deck doors. Framing: glowing violet-silver levitating coil rings, brushed brass conduits, glass containment panels & cool cyan-lavender sci-fi moonlight ambiance along outer chamber walls. Only 2 compact obstacles: upper-left (~22%..30% x, 32%..42% y) glowing capacitor pylon stub; lower-right (~67%..75% x, 62%..72% y) armored steel sensor terminal.
```

#### `挪德卡莱-05.png` — 望崖营壁·落月峡谷
```text
[通用前缀] Scene: Cliffside Outpost Moonfall Canyon (Genshin Impact Nod-Krai). Open rugged grey-blue slate cliff terrace reinforced with weathered timber planks, north rocky canyon archway, south rope-and-plank cliff stairs, west and east watchtower paths. Framing: towering silver-lit granite canyon cliffs framing a luminous pale crescent moon reflection in mist far below, fluttering slate-blue camp banners & warm glowing amber signal braziers contrasting cold moonlight. Only 2 compact obstacles: upper-left (~25%..34% x, 34%..44% y) stacked timber supply crates & brazier; lower-right (~63%..72% x, 57%..67% y) jagged granite outcrop & iron beacon stand.
```

#### `挪德卡莱-06.png` — 伊比尼伯龙之眼·观星遗迹
```text
[通用前缀] Scene: Eye of the Dragon Stargazing Ruins (Genshin Impact Nod-Krai). Open ancient dark-indigo moonstone terrace inlaid with glowing silver-cyan astronomical star rings, north arched celestial gate, south stepped observatory bridge, west and east curved cliffside stairs. Framing: shattered silver-marble armillary rings, towering star-etched obelisks glowing pale blue-violet, swirling misty starry abyss outside the floating ruins, majestic luminous twilight atmosphere. Only 2 compact obstacles: upper-left (~25%..34% x, 34%..45% y) broken celestial obelisk base; lower-right (~63%..72% x, 56%..67% y) glowing silver moon-dial plinth.
```

---

### 6. 至冬（剩余 6 张：`至冬-01` ~ `至冬-06`）

#### `至冬-01.png` — 古兽冰原·雪中边镇（商店房）
```text
[通用前缀] Scene: Ancient Beast Tundra Snowy Frontier Town (Genshin Impact Snezhnaya). Open wind-swept pale cobblestone & packed snow village square in center, north timber-arch gate with icicles, south snow-dusted stone bridge, west and east snowy lanes. Framing: steep snow-capped Slavic/Nordic timber gable roofs with glowing warm amber windows, frosted dark-spruce pines, glowing brass street lanterns casting warm pools across crisp icy-blue snowdrifts, soft falling snowflakes. Only 2 compact obstacles: upper-left (~25%..34% x, 35%..45% y) snow-capped barrel & woodpile crate; lower-right (~63%..72% x, 56%..66% y) frosted stone lantern & snowdrift rock.
```

#### `至冬-02.png` — 白桦雪葬地·冰封古城（Boss 房；注意：中央留空给动态「薄冰」区域）
```text
[通用前缀] Scene: Frozen Birch Necropolis Ice Citadel (Genshin Impact Snezhnaya). Open pale slate & snow-dusted ancient courtyard (keep middle x=40%..60%, y=32%..66% completely flat and clear for dynamic thin-ice patch). North grand frost-rimmed imperial stone arch, south snow-swept stairs, west and east ruined colonnades. Framing: white-barked frosted birch trees with pale golden-grey branches, jagged translucent cyan glaciers & crumbling gothic marble columns outside perimeter, cold pale aurora tint over crisp winter dusk. Only 2 compact obstacles: upper-left (~22%..31% x, 33%..43% y) frozen marble statue plinth; lower-right (~66%..75% x, 58%..68% y) jagged blue ice crystal cluster & birch stump.
```

#### `至冬-03.png` — 永凝冻土·燃烧炉心
```text
[通用前缀] Scene: Permafrost Burning Furnace Core (Genshin Impact Snezhnaya). Open riveted dark-iron & frosted stone industrial courtyard with warm steel grating seams, north heavy blast-door archway, south stepped metal ramp, west and east pipe-lined catwalks. Framing: dramatic contrast between bright glowing orange-amber furnace boilers/heating pipes along outer edges and thick pale-blue frost/icicles encasing outer steel walls, warm rising steam wisps meeting drifting cold snowflakes. Only 2 compact obstacles: upper-left (~25%..34% x, 34%..45% y) glowing iron brazier heater unit; lower-right (~63%..72% x, 56%..67% y) frosted coal crate & valve barrel.
```

#### `至冬-04.png` — 新基捷城市区·晶矿街区
```text
[通用前缀] Scene: New Kizhi Crystal Mining District (Genshin Impact Snezhnaya). Open crisp slate-blue & polished granite winter boulevard plaza inlaid with geometric brass trim, north grand iron-and-glass station arch, south stone bridge steps, west and east tram-edged lanes. Framing: towering frosty cyan crystal outcrops beside ornate dark-slate & copper Snezhnayan city eaves, warm glowing glass lampposts, light drifting snow over gleaming icy puddles. Only 2 compact obstacles: upper-left (~25%..34% x, 34%..45% y) raw cyan crystal ore crate; lower-right (~63%..72% x, 56%..67% y) ornate iron lamp bench & crystal cluster.
```

#### `至冬-05.png` — 晶树溶洞·晶光净土
```text
[通用前缀] Scene: Crystal Tree Cavern Luminous Sanctuary (Genshin Impact Snezhnaya). Open smooth pale-blue glazed stone & translucent frost sanctuary terrace, north natural crystal arch tunnel, south luminous stone stairs, west and east crystal-bordered ledges. Framing: towering bioluminescent ice-blue & silver-pink crystalline trees arching overhead along the cavern perimeter, shimmering prismatic light pools on the ground, floating frost diamond dust, breathtaking serene icy-cathedral ambiance. Only 2 compact obstacles: upper-left (~25%..34% x, 34%..45% y) glowing pale-cyan crystal cluster; lower-right (~63%..72% x, 56%..67% y) frosted quartz stalagmite formation.
```

#### `至冬-06.png` — 特普洛绿洲·金色原野
```text
[通用前缀] Scene: Teplo Oasis Golden Steppe (Genshin Impact Snezhnaya). Open sunlit warm pale-stone & golden-meadow clearing nestled inside distant snowy peaks, north weathered stone archway, south timber bridge over clear spring brook, west and east grassy trail openings. Framing: rare radiant warm amber-gold autumn grass & golden birch trees along outer rim, sparkling turquoise hot-spring stream curving outside, crisp distant snow-capped mountain ridges bathed in soft golden sunset light. Only 2 compact obstacles: upper-left (~25%..34% x, 35%..45% y) mossy golden-grass boulder & lantern; lower-right (~63%..72% x, 56%..66% y) warm birch stump & small wooden crate.
```

---

## 二、低分辨率伙伴立绘重绘清单（剩余 15 张，`主C像素图/图鉴导入/`）

- **统一规格**：正方形 **`512×512`** 或 **`1024×1024`**，**纯透明背景（或纯白/纯深灰单色背景，千万不要画圆角金边卡片背景！）**，Q 版 2～2.5 头身像素风 RPG 战斗小人立绘，全身完整入镜、脚朝下居中、面朝右、无文字、无水印。
- **保存目录**：`c:\Users\22980\Desktop\game\主C像素图\图鉴导入\`
- **通用前缀**：
```text
Crisp high-resolution 2D chibi pixel-art RPG character sprite (2 to 2.5 heads tall, bold dark-tinted outlines, clean top-left cel shading, vibrant Genshin Impact character style), full-body standing pose facing slightly right, centered with generous padding, plain solid pure white background (#FFFFFF) or transparent background, NO golden card frame, NO sunburst background, NO text, NO watermark.
```

| 文件名 | 角色 | 元素 | 武器 | 定位 | 可直接复制的补充描述 |
|---|---|---|---|---|---|
| `安娜丝塔夏.png` | 安娜丝塔夏 | 冰 | 弓 | 辅助 | `[通用前缀] Character: Anastasia (Genshin Impact style), Cryo Bow support, pale icy-blue & silver winter noble outfit with fur trim, poised gentle expression, holding delicate frost-crystal bow.` |
| `达妮卡.png` | 达妮卡 | 雷 | 双手剑 | 辅助 | `[通用前缀] Character: Danika (Genshin Impact style), Electro Claymore support, sleek violet-black & brass frontier coat with glowing Electro trim, energetic confident stance.` |
| `瓦列里.png` | 瓦列里 | 雷 | 单手剑 | 护盾 | `[通用前缀] Character: Valery (Genshin Impact style), Electro Sword shielder, armored navy-violet & silver guard coat with lightning crest, steady protective stance.` |
| `沃雅妮莎.png` | 沃雅妮莎 | 水 | 法器 | 治疗 | `[通用前缀] Character: Voyanesha (Genshin Impact style), Hydro Catalyst healer, graceful sea-blue & white flowing gown with pearl accents, serene smiling expression.` |
| `旅行者（冰）.png` | 旅行者（冰） | 冰 | 单手剑 | 辅助 | `[通用前缀] Character: Cryo Traveler (Genshin Impact), blonde braided hair, classic white-gold traveler outfit updated with pale icy-blue glowing scarf & Cryo gem accents, heroic cheerful pose.` |
| `阿罗夏.png` | 阿罗夏 | 雷 | 长柄武器 | 辅助 | `[通用前缀] Character: Alyosha (Genshin Impact style), Electro Polearm support, rugged slate-purple & silver winter scout cloak with glowing violet lantern tassel.` |
| `杜林.png` | 杜林 | 火 | 单手剑 | 副C | `[通用前缀] Character: Durin (Genshin Impact), youth dragon-inspired humanoid boy, dark crimson-black hair with small obsidian horns & curled tail, deep red-purple & gold royal vest, glowing ember accents.` |
| `菈乌玛.png` | 菈乌玛 | 草 | 法器 | 辅助 | `[通用前缀] Character: Lauma (Genshin Impact style), Dendro Catalyst support, graceful emerald-jade & pale-gold woodland mystic robes with glowing leaf ornaments & antler-like headpiece.` |
| `爱诺.png` | 爱诺 | 水 | 双手剑 | 辅助 | `[通用前缀] Character: Aino (Genshin Impact style), Hydro Claymore support, cute inventor girl with sky-blue overalls, brass goggles, cheerful grin, playful workshop aesthetic.` |
| `塔利雅.png` | 塔利雅 | 水 | 单手剑 | 辅助 | `[通用前缀] Character: Dahlia (Genshin Impact), Mondstadt deacon boy, neat burgundy-white church vestment with teal-blue Hydro sash and gold cross brooch, bright sly smile.` |
| `爱可菲.png` | 爱可菲 | 冰 | 长柄武器 | 治疗 | `[通用前缀] Character: Escoffier (Genshin Impact), Fontaine chef girl, crisp white-and-cobalt chef toque hat & tailored pastry-chef coat with pale ice-blue ribbons & fork-like motif.` |
| `伊法.png` | 伊法 | 风 | 法器 | 治疗 | `[通用前缀] Character: Ifa (Genshin Impact), Natlan saurian vet, tan hat, teal-and-terracotta jacket with feathers & small cute flying pale-green saurian companion motif beside shoulder.` |
| `伊安珊.png` | 伊安珊 | 雷 | 长柄武器 | 辅助 | `[通用前缀] Character: Iansan (Genshin Impact), petite Natlan warrior coach, pale hair, tan skin, bold red-gold-black athletic tribal outfit with glowing violet-yellow lightning skull headband.` |
| `茜特菈莉.png` | 茜特菈莉 | 冰 | 法器 | 护盾 | `[通用前缀] Character: Citlali (Genshin Impact), Night-Wind shaman girl, pastel pink-and-lavender twin-tail hair, ornate teal-and-white Natlan shawl with glowing cyan mystic accents, slightly pouty cute expression.` |
| `蓝砚.png` | 蓝砚 | 风 | 法器 | 护盾 | `[通用前缀] Character: Lan Yan (Genshin Impact), Chenyu Vale rattan weaver girl, dark hair in twin buns with silver swallow hairpins, breezy jade-green & white Liyue attire with flowing teal ribbons.` |

---

## 三、交付给我后的自动化收尾流程

你只需要：
1. 把生成好的场景图放进 `八地区像素场景设计/独立场景/`（按上面精确文件名覆盖即可，旧版 `504×504` 在 `版本备份/旧版48场景/` 有完整备份）；
2. 把重绘好的伙伴立绘放进 `主C像素图/图鉴导入/`（按精确文件名覆盖）；
3. 告诉我 **“图放好了，帮我导入并对齐空气墙”**，我就会自动帮你：
   - 统一缩放转存 `1344×756` PNG；
   - 重新生成碰撞叠加核验图并逐张精准对齐 `scene-data.js`；
   - 跑 `build-avatar-textures.ps1` / `verify_project.py` 全量验收。


---

## 四、壶境 9 位 NPC 统一高清透明底立绘（阶段 B · 消除与 `琢玉` 的画风割裂）

- **现状**：`琢玉` 已是高清独立透明图，其余 9 位 NPC 仍在 `384×384` 图集（每人仅 `128×128`）。
- **统一规格**：正方形 **`512×512`**，**纯透明背景**（无白底/金框/文字/水印），Q 版 2～2.5 头身像素 RPG 站姿，面向微右，与刚才导入的 15 张透明底伙伴立绘同画风。
- **保存目录**：`c:\Users\22980\Desktop\game\hub-assets\`（打包成 zip 发回来即可，我来一键接入 `housing-hub.js`）
- **通用前缀**：
```text
Crisp high-resolution 2D chibi pixel-art RPG NPC sprite (2 to 2.5 heads tall, bold dark-tinted outlines, warm clean cel shading, Genshin Impact Liyue Serenitea Pot aesthetic), full-body standing pose facing slightly right, centered with padding, pure transparent background, NO card frame, NO ground shadow block, NO text, NO watermark.
```

| 文件名 | NPC | 身份 / 职能 | 可直接复制的补充描述 |
|---|---|---|---|
| `keeper.png` | 青团 | 洞天壶灵管家 | `[通用前缀] Character: Cute floating pale-jade & cream teapot spirit bird (Tubby-inspired Liyue adeptus spirit), tiny jade crest, round fluffy wings, holding a tiny golden scroll, cheerful welcoming expression.` |
| `forge.png` | 砚伯 | 璃月锻匠（武器） | `[通用前缀] Character: Sturdy Liyue master blacksmith man, short dark beard, heavy leather blacksmith apron over dark-brown tunic, warm amber ember glow on forging hammer resting on shoulder, friendly reliable grin.` |
| `adventure.png` | 岚舟 | 冒险家协会（出征） | `[通用前缀] Character: Adventurers' Guild Liyue expedition officer, crisp emerald-green & gold-trimmed adventurer coat, rolled map & compass in hand, bright energetic expression.` |
| `companion.png` | 紫苑 | 旅伴联络员（旅伴） | `[通用前缀] Character: Graceful Liyue maiden liaison in soft lavender-violet & cream silk robes with floral hairpins, holding a small glowing jade communication charm, gentle warm smile.` |
| `kitchen.png` | 小满 | 万民堂学徒（烹饪） | `[通用前缀] Character: Cheerful Liyue Wanmin Restaurant apprentice girl, warm terracotta-red & cream chef apron, hair tied in cute twin buns with chopsticks hairpin, holding a wooden ladle and steaming soup bowl.` |
| `garden.png` | 苗苗 | 化城郭巡林员（园圃） | `[通用前缀] Character: Cute young forest ranger gardener girl, leafy emerald-green & brown Sumeru-inspired tunic with woven straw satchel and tiny sprouting herb pot in hand, sunny smile.` |
| `trainer.png` | 鹤鸣 | 千岩军教官（训练） | `[通用前缀] Character: Disciplined Liyue Millelith drill instructor in dark-slate & antique-gold lamellar armor with crimson capelet, holding a wooden training polearm, resolute proud posture.` |
| `merchant.png` | 织锦 | 璃月行商（家具） | `[通用前缀] Character: Elegant Liyue traveling merchant woman in warm amber-gold & brocade silk attire with silk shawl, holding a small porcelain vase and coin pouch, warm clever smile.` |
| `fish.png` | 阿池 | 钓鱼协会钓友（垂钓） | `[通用前缀] Character: Relaxed Liyue angler in woven conical bamboo hat, dusty blue-grey linen vest and rolled trousers, holding a bamboo fishing rod over shoulder, easygoing grin.` |
