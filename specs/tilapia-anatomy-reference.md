# ข้อมูลอ้างอิงกายวิภาคปลานิล (Nile tilapia anatomy reference for 3D modeling)

*Oreochromis niloticus* (Linnaeus, 1758), family Cichlidae. Typical non-breeding adult of the wild-type grey strain farmed in Thailand (not red tilapia).
Author: biology-content. Status: v1. The model-3d agent builds from this file (spec section 5).

Part ids and object names are the ones in `specs/tilapia-external.md` section 1, including `gill` (added 2026-11-10). This file adds no new ids.

---

## 0. Conventions

- **TL** = total length, snout tip (front of the closed upper lip) to the trailing edge of the caudal fin. **SL** = standard length, snout tip to caudal fin base (end of the hypural plate, where the caudal rays start).
- All lengths are **fractions of TL** unless marked otherwise. Model TL = 1.0 unit (spec section 3).
- **x** = horizontal distance from the snout tip, measured along the body axis (0 = snout, 1 = caudal fin tip).
- **y** = vertical offset from the **body axis**. The axis is the straight line through the snout tip and the centre of the caudal fin base. The mouth and the middle of the caudal peduncle both sit on it. + = up (dorsal), − = down (ventral).
- **w** = half-width (distance from the median plane to the skin on one side).
- **Blender mapping** (head +X, up +Z, TL = 1): `X = 0.5 − x`, `Z = y`, `Y = ±w` (left side = +Y when the head points +X and up is +Z). The body's depth centre sits about 0.01 above the axis, so a bounding-box origin ends up very close to `Z = 0`.
- **Tolerance:** values from published means are ±0.01. Values I estimated from reference photographs are ±0.02 and are marked **(est.)**.

### Important note on published "pre-fin" lengths
In the Thai morphometric study (Kosai et al. 2014), pre-dorsal, pre-pectoral, pre-pelvic and pre-anal lengths are **straight-line point-to-point distances from the upper lip**, not horizontal projections. The x values below were back-calculated from those distances and the outline heights. For example, pre-dorsal 0.320 TL with the dorsal origin 0.163 TL above the lip gives x = 0.275.

---

## 1. Body proportions (adult)

| Measurement | Value (TL) | Value (SL) | Source / note |
|---|---|---|---|
| Standard length | 0.85 | 1.00 | 0.8475 TL (Kosai 2014, n = 30, TL 8–17 cm) |
| Caudal fin length (base to trailing edge) | 0.15 | 0.18 | TL − SL. Kosai gives 0.174, measured on a slant to the fin tip |
| **Max body depth** | **0.33** | 0.39 | FishBase: 36–50 % SL. Kosai small fish: 0.299 TL. Melo 2013, adult 400–900 g: BH/SL = 0.386–0.392. **Use 0.33 for an adult**; younger fish are slimmer |
| Position of max depth | x ≈ 0.35–0.40 | | Just behind the dorsal fin origin, over the pelvic fin tips (est.) |
| Head length (snout to rear edge of opercular membrane) | 0.28 | 0.33 | 0.281 TL (Kosai). FishBase: "relatively small head" |
| Snout length (lip to front of orbit) | 0.065 | | 0.065 TL (Kosai) |
| Eye diameter (bony orbit) | **0.055** (adult) | | Kosai: 0.063 TL for 8–17 cm fish. Eye size grows more slowly than body length (r² = 0.34 vs TL), so use 0.055 for a large adult and up to 0.065 for a juvenile look |
| Upper jaw length | 0.057 | | Kosai |
| Lower jaw length | 0.048 | | Kosai. FishBase: lower jaw 29–37 % of head length in mature males |
| Caudal peduncle depth (minimum) | 0.115 | 0.135 | 0.115 TL (Kosai). FAO: "caudal peduncle depth equal to length" |
| Caudal peduncle length (end of anal base to caudal base) | 0.12–0.13 | | Kosai LCP 0.1175 TL |
| Max body width (both sides) | 0.14 | 0.165 | Melo 2013: BW/SL = 0.164–0.169, BW/BH = 0.42–0.44, measured at the dorsal origin |
| **Width / depth** | **≈ 0.43** | | Strongly compressed sideways (FishBase: "compressed") |
| Pectoral fin length | 0.24 | | 0.244 TL (Kosai) |
| Dorsal fin base length | 0.43 | | 0.431 TL (Kosai, straight line) |
| Anal fin base length | 0.13 | | 0.131 TL (Kosai) |

**Overall shape.** Deep, laterally compressed, oval in side view. The dorsal head profile is almost straight (FishBase) and rises steadily from snout to dorsal origin. The back is evenly arched and the belly is gently convex. The body tapers quickly behind the dorsal and anal fins into a short, deep caudal peduncle.

---

## 2. Side-view outline and half-width (lofting table)

y = 0 is the snout-to-caudal-base axis. Heights exclude fins. w is the maximum half-width at that station.

| Station | x | y upper | y lower | Local depth | w (half-width) | Landmark |
|---|---|---|---|---|---|---|
| 1 | 0.000 | +0.005 | −0.012 | 0.017 | 0.000 | Snout tip, closed lips |
| 2 | 0.020 | +0.028 | −0.033 | 0.061 | 0.015 | Lips / front of jaws |
| 3 | 0.050 | +0.058 | −0.060 | 0.118 | 0.029 | Nostril, mouth corner |
| 4 | 0.095 | +0.088 | −0.083 | 0.171 | 0.041 | Eye centre |
| 5 | 0.150 | +0.120 | −0.110 | 0.230 | 0.051 | Behind eye, preopercle edge |
| 6 | 0.210 | +0.148 | −0.133 | 0.281 | 0.060 | Middle of gill cover, throat (isthmus) |
| 7 | 0.275 | +0.168 | −0.148 | 0.316 | 0.067 | Dorsal origin; rear edge of operculum (0.28) |
| 8 | 0.300 | +0.172 | −0.152 | 0.324 | 0.069 | Pectoral base (0.285), pelvic origin (0.293) |
| 9 | 0.375 | +0.178 | −0.155 | **0.333** | **0.070** | **Max depth** |
| 10 | 0.450 | +0.173 | −0.153 | 0.326 | 0.067 | |
| 11 | 0.525 | +0.158 | −0.147 | 0.305 | 0.061 | Pectoral fin tip at rest (≈0.50) |
| 12 | 0.600 | +0.132 | −0.135 | 0.267 | 0.053 | Vent (0.58–0.59), anal origin (0.607) |
| 13 | 0.700 | +0.092 | −0.088 | 0.180 | 0.036 | End of dorsal fin base |
| 14 | 0.720 | +0.085 | −0.075 | 0.160 | 0.032 | End of anal fin base |
| 15 | 0.790 | +0.058 | −0.058 | **0.116** | 0.022 | Minimum peduncle depth |
| 16 | 0.850 | +0.065 | −0.065 | 0.130 | 0.020 | Caudal fin base (SL); rays flare from here |

Values from published proportions and photographs of adults (Kosai 2014 fig. 1; Melo 2013 fig. 1; FishBase photos). Intermediate y values are **(est.)**. Anchor values are max depth, peduncle depth, fin-origin x, and width/depth.

**Cross-section shape** (for the loft profiles):
- Trunk (x 0.27–0.60): an egg shape with the narrow end up. Widest point at about 40–45 % of local depth measured up from the belly (around the pectoral base level). The back narrows to a sharp ridge about 0.01 wide along the dorsal fin base. The belly is rounder and fuller, but narrows to about 0.015 wide at the pelvic fin base.
- Head (x 0.05–0.27): rounded-wedge section. The top of the head between the eyes is gently convex (interorbital width ≈ 0.045 at x = 0.095, est.). The cheeks are flat and nearly vertical. The throat is a narrow V.
- Caudal peduncle (x 0.72–0.85): tall narrow oval, width/depth ≈ 0.35.

---

## 3. Head features

### Mouth (`mouth`)
- **Terminal** (FishBase "terminal"): the opening is at the front tip of the snout, on the body axis, opening forward and slightly upward. The lips are thick and fleshy.
- Mouth slit runs from the snout tip back and slightly down to the **mouth corner at x ≈ 0.055, y ≈ −0.020** (est.), below the front edge of the eye.
- Upper jaw (premaxilla) length 0.057, lower jaw length 0.048 (Kosai). The upper jaw is **protrusible**: it slides forward when the mouth opens, as in other cichlids.
- **Gape:** breathing opening about 0.015–0.025 TL tall. Maximum feeding gape about 0.05 TL (est.).
- Modeling: the lower jaw is a separate piece hinged at the mouth corner (spec). Open by rotating it down about 15–20°. Optional: translate the upper lip forward about 0.005.

### Eye (`eye_l`, `eye_r`)
- Diameter **0.055** (adult); see section 1.
- **Centre at x ≈ 0.095, y ≈ +0.043**: the lower edge of the eye is 1 snout length (0.065) behind the snout tip. The eye sits high on the head, with its top about 0.015 below the dorsal profile.
- Faces sideways and a little forward. Slight bulge out of the head surface (about 0.005). **No eyelids** (true of bony fishes in general).
- Colour: see section 7.

### Nostril (`nostril_l`, `nostril_r`)
- **One nostril per side.** This confirms the spec note. A single nostril on each side is a diagnostic feature of the family Cichlidae; most other bony fishes have two openings (anterior and posterior) per side (Animal Diversity Web, Cichlidae; Nelson et al., *Fishes of the World*).
- Position: **x ≈ 0.050, y ≈ +0.045**, about halfway between the upper lip and the front of the eye, at the level of the eye's upper half (est.). Small rounded opening, diameter about 0.006–0.008 TL, with a slightly raised rim.
- It opens into a blind olfactory sac. The sac has **no connection to the mouth or gills**.

### Operculum (`operculum_l`, `operculum_r`)
- The bony gill cover (opercle + subopercle + interopercle, with the preopercle in front) on each side of the head.
- **Front edge:** the curved preopercle margin, running from just behind and below the eye (x ≈ 0.14, y ≈ +0.02) down and back to the lower jaw angle (x ≈ 0.17, y ≈ −0.09) (est.).
- **Rear (free) edge:** a smooth convex curve, **no spines**. It reaches furthest back at **x ≈ 0.28, y ≈ +0.03**. The upper end of the gill opening is at about **x ≈ 0.27, y ≈ +0.10**, just in front of the start of the upper lateral line. The lower part of the rear edge curves forward under the throat into the branchiostegal membrane, which meets the isthmus at about x ≈ 0.20.
- Skin-covered and scaled on the cheek and opercle (cichlids have scaled cheeks). Often has a small dark spot on the upper rear corner of the opercle. This spot is optional and varies between fish.
- **Animation (`breathe`):** hinge along the front (preopercle) edge. The rear edge swings outward (abducts) about 10–15°, opening a dark slit about 0.01–0.02 wide along the rear and lower margins. Phase: **mouth open ↔ operculum closed**, then **mouth closed ↔ operculum open** (spec section 2).

### Gills (`gill_l`, `gill_r`)
- **4 gill arches per side** (standard for bony fishes), stacked front to back inside the gill chamber under the operculum. Each arch is a curved bony bar shaped like a "<" (open toward the rear), running from the top of the gill chamber down to the throat.
- **Filaments:** each arch carries 2 rows of soft red filaments that point back toward the operculum edge, like a double comb. Visible filament length about 0.02–0.03 TL on the middle arches, shorter at the upper and lower ends. Gill rakers (short pale points, 27–33 on the first arch, FAO) are on the inner (front) side and are not visible from outside. Don't model them.
- **Position:** the 4th (last) arch sits just inside the operculum's rear free edge, with filament tips about 0.005–0.01 in front of that edge. The 1st arch is about 0.06–0.07 further forward (x ≈ 0.20–0.21). Vertical extent follows the gill opening, from y ≈ +0.09 down to about y ≈ −0.10, curving forward at the bottom (est.).
- **Visibility:** when the operculum is **closed**, the gills are completely hidden. When it is **open** (the `breathe` peak, rear edge abducted 10–15°), only the outer surface of the **last 1–2 arches' filaments** shows in the gap, a red strip about 0.01–0.02 wide along the rear and lower operculum edge. Viewed from behind or below at an angle, more arches are visible. The gills should not move outward with the operculum: they stay in place, and the operculum swings away from them.
- **Colour:** filaments bright blood-red `#C0323C`, deeper red in the gaps between filaments `#7E1C26` (use as AO or shading), gill arch bone pale pinkish-white `#E6CFC4`. The inside wall of the gill chamber is dark grey `#3A3D3B`, so the red stands out.
- Low poly is fine: per side, 4 curved strips with a comb-like alpha or displacement texture are enough.

---

## 4. Fins

All fin x positions are horizontal distances from the snout tip. "Rest" angle = how the fin is held by a calmly swimming fish.

| Fin (object) | Paired? | Origin x | Insertion x | Size | Shape | Rays (sources) | Rest angle / notes |
|---|---|---|---|---|---|---|---|
| **Dorsal** `fin_dorsal` | No | **0.275**, over the rear edge of the operculum and the pectoral base | **0.70** | Base 0.43. Spines: first about 0.035 tall, rising to about 0.09–0.10 by the 5th spine, then roughly level (est.). Soft part: tallest rays about 0.15–0.17, ending in a pointed rear lobe that reaches the caudal base or beyond in large males (est.) | One continuous fin, no notch. Spiny front part about 2/3 of the base (x 0.275–0.58). Soft rear part about 1/3 (x 0.58–0.70) is taller and pointed | **XV–XVIII spines + 11–13 soft rays** (FishBase); FAO: XVI–XVII + 11–15. **Model XVII + 12** | Upright, about 80–90° to the back. Spine tips stick out slightly beyond the membrane as small lappets. It can fold flat back, but don't animate that |
| **Pectoral** `fin_pectoral_l/_r` | Yes | Base **x ≈ 0.285**, on the side just behind the gill opening, **low on the flank: base from y ≈ −0.02 (top) to y ≈ −0.07 (bottom)** | | Fin length **0.24** (Kosai). Base length about 0.045 | Long, fan-shaped, pointed tip (upper-middle rays longest) | **14–16 soft rays, no spines** (Plazi treatment) | Base slanted (top edge further forward). At rest the fin lies back along the flank, pointing back and about 15–25° upward, tip near x ≈ 0.50. During `hover` it sweeps out from the body 30–60° and beats |
| **Pelvic** `fin_pelvic_l/_r` | Yes | **x ≈ 0.293**, on the ventral surface, left and right bases nearly touching (about 0.01 apart). **Thoracic**: under the dorsal origin and just behind the pectoral base (FishBase) | | Length about 0.15–0.18 (est.). First soft ray longest; tip can reach the vent in large males | Narrow pointed triangle | **I spine + 5 soft rays** (Plazi; FishBase "1 spine") | Points back and down. At rest, folded back about 15–20° below the body axis. When braking or hovering, spread out about 30–45° from the midline |
| **Anal** `fin_anal` | No | **0.607**, just behind the vent | **0.72** | Base 0.13. Spines short (3rd spine about 0.07–0.08, est.). Soft rays up to about 0.13–0.15, pointed rear tip like the soft dorsal (est.) | Mirrors the soft dorsal: short spiny front, taller pointed soft rear | **III spines + 9–11 soft rays** (FishBase); FAO III + 10–11. **Model III + 10** | Held down and slightly back. During `swim` it stays upright and flexes as a whole with the body wave |
| **Caudal** `fin_caudal` | No | Base **0.85** (SL) | Trailing edge **1.00** | Length 0.15. Depth at base about 0.13. **Depth at trailing edge about 0.25** (est.) | **Truncate** (straight rear edge, FAO, FishBase), corners slightly rounded. Large adults can look very slightly rounded | About 16 principal rays plus short procurrent rays above and below (typical for cichlids; **not confirmed** for this species) | In line with the body axis. Main propulsor in `swim`, sweeping side to side with the largest amplitude |

**Fin positions relative to each other:**
- Dorsal origin, pectoral base and pelvic origin all fall within x 0.275–0.295, almost on one vertical line.
- The vent is directly in front of the anal fin origin.
- The soft dorsal and soft anal fins end at almost the same x (0.70 and 0.72) and sit nearly symmetrically above and below the peduncle.
- There is no adipose fin and there are no barbels (FishBase).

**Fin texture:** thin, semi-transparent membranes stretched between visible rays. Spines are stiff, unbranched and sharp. Soft rays are segmented and branched near the tips.

---

## 5. Lateral line (`lateral_line_l`, `lateral_line_r`)

**Interrupted, in 2 segments per side** (FAO; Animal Diversity Web, Cichlidae). This confirms the spec note. Both segments belong to one object per side.

| Segment | Start (x, y) | Course | End (x, y) | Pored scales |
|---|---|---|---|---|
| **Upper** | (0.29, +0.105), just behind the upper end of the gill opening | Runs back roughly parallel to the dorsal profile, 4–5 scale rows below the dorsal fin base. Through (0.375, +0.115), (0.45, +0.110), (0.55, +0.090) | (0.66, +0.065), under the soft dorsal fin | **21–23** (Plazi) |
| **Lower** | (0.57, +0.005), 2 scale rows lower than, and overlapping, the rear part of the upper line | Straight back along the midline of the tail and caudal peduncle | (0.85, 0.0) at the caudal base; may carry 1–2 pored scales onto the caudal fin base | **13–16** (Plazi) |

- Scale rows between the dorsal fin base and the upper lateral line: **4–5** (FishBase).
- The two segments overlap in x by about 0.08–0.09 (x 0.57–0.66).
- Visual: a row of scales each with a small pore or tube, forming a thin line slightly paler or darker than the surrounding scales. Line width about 0.004–0.006. Modeled as a thin raised strip or decal on each side.
- Another population (Plazi second account) reports fewer scales: upper 17–19, lower 10–14. Counts vary between populations. The geometry above is unchanged.
- **Note:** the FishBase morphology page lists "lateral line not interrupted". This conflicts with FAO and with the family diagnosis, and is most likely a data-entry error. **Use interrupted.**

---

## 6. Scales, vent, other surface details

### Scales (`body`)
- **Cycloid** (smooth-edged) scales (FishBase, FAO), overlapping like roof tiles, rear edges free.
- **About 30–35 scales in a longitudinal row** from the gill opening to the caudal base (FAO: 30–34; FishBase: 31–34; Plazi: 30–35). Scale exposed length about 0.017–0.020 TL on the mid-flank; smaller on the chest, belly and nape.
- The cheek and gill cover are scaled. The snout, lips, chin and the area around the eye are scale-free.
- The scales extend a short way onto the caudal fin base.
- Texture: diamond-lattice scale pattern. Each scale has a slightly darker rim and a paler centre, which makes a fine net pattern on the flank.

### Vent (`vent`)
- On the ventral midline **just in front of the anal fin origin**: anus at **x ≈ 0.575**, genital papilla right behind it at **x ≈ 0.590**, **y ≈ −0.140** (est.).
- Bony fishes like tilapia have **no cloaca**: the anus and the urogenital opening(s) are separate. Males have 2 openings (anus + urogenital pore on a cone-shaped papilla behind it). Females have 3 (anus, genital pore, urinary pore) (Setthawong et al. 2024).
- Model: a small oval pit about 0.008 long plus a tiny papilla bump about 0.006 behind it.

---

## 7. Coloration (typical adult, non-breeding, wild-type grey strain)

Approximate hex values, chosen from FishBase / Fishes of Texas descriptions and photographs. Adjust for lighting.

| Area | Description | Hex (approx.) |
|---|---|---|
| Back (dorsal surface, nape) | Olive green-grey (FishBase: "back olivaceous-green") | `#4B5A47` |
| Upper flank | Grey-olive with a slight metallic sheen | `#76857A` |
| Mid flank | Silver-grey, pearly | `#A8B2AE` |
| Lower flank | Pale silver | `#C9D0CC` |
| Belly, throat (chin to anal fin) | Whitish (FishBase) | `#E8E8E0` |
| Scale rims (texture) | Darker edge on each scale | `#5E6B60` at 40–60 % over the base |
| **Vertical bars on body** | **6–9 faint dark cross bars** in adults (FishBase), from the back down to the lower flank, fading toward the belly. Females can show about 10 thin bars. Use **8 bars** spaced evenly from x ≈ 0.30 to 0.80, each about 0.03 wide | `#3F4B41` at 25–35 % opacity |
| Head | Like the back on top; the cheek and gill cover are silver-grey with a pearly sheen. Upper lip pale green or white, lower lip white (FishBase) | top `#56644F`, cheek `#9AA59F`, lips `#D8DDD0` |
| Opercular spot (optional) | Small dark spot on the upper rear corner of the gill cover | `#2B302C` |
| Eye | Black pupil. Iris golden-olive to amber (**uncertain**: photos vary from greenish-gold to orange-brown) | pupil `#0B0B0B`, iris `#A88A45` |
| **Caudal fin** | **The key species feature:** **regular dark vertical stripes across the full depth of the fin**, present at every life stage (FishBase). **7–12 stripes**. Use **9** evenly spaced stripes about 0.006–0.008 wide, slightly arched (parallel to the trailing edge) | stripes `#2A2E2B`, membrane `#8D948D` (semi-transparent) |
| Dorsal fin | Greyish. Soft part with vertical lines or rows of light spots on a darker background. Margin grey or black, sometimes a very narrow red edge (FishBase) | membrane `#7D847F`, spots `#C4CBC5`, margin `#2E3330`, optional red edge `#A8473A` |
| Anal fin | Greyish like the dorsal, faint light spots on the soft part | `#7D847F` |
| Pectoral fins | Transparent / colourless (FishBase) | `#C8CCC8` at about 30 % opacity |
| Pelvic fins | Grey (FishBase) | `#6A716C` |

**Variants (not the default):**
- Breeding males: bluish-pink body, dark throat, belly and unpaired fins; head and trunk may be flushed red; red margins on the dorsal and caudal fins (FishBase; FAO).
- Juveniles: distinct vertical bars, a black "tilapia spot" at the base of the soft dorsal fin (absent in adults), and a black spot on the upper caudal peduncle (FishBase).

---

## 8. Species-specific vs general bony-fish features

| Feature | Status |
|---|---|
| Regular vertical stripes over the whole caudal fin | **Species-specific**: the main field mark of *O. niloticus* (FishBase) |
| Deep body (36–50 % SL), relatively small head, nearly straight head profile | Species-level description (FishBase) |
| Dorsal XV–XVIII + 11–13, anal III + 9–11 | Species-level counts; ranges overlap with other *Oreochromis* |
| Single nostril per side | **Family Cichlidae** (most bony fishes have 2 openings per side) |
| Interrupted lateral line (upper + lower segments) | **Family Cichlidae** (shared with damselfishes; most other fishes have one continuous line) |
| One continuous dorsal fin, spiny front + soft rear; anal fin with spines; thoracic pelvic fins with I + 5 | Typical of **spiny-rayed fishes** (Acanthopterygii / perch-like fishes), not unique to tilapia |
| Cycloid scales | Common in bony fishes; many perch-like fishes have ctenoid (comb-edged) scales instead |
| Mouthbrooding (female carries eggs and fry in her mouth) | Genus *Oreochromis* (and some other cichlids). Behavioural, not visible in the model |
| Operculum, paired pectoral and pelvic fins, median dorsal/anal/caudal fins, lateral line, overlapping scales, lidless eyes, blind nostrils, separate anus and urogenital opening (no cloaca) | **General bony-fish (teleost) features** |

---

## 9. Uncertainties and judgment calls

1. **Body depth:** the Thai morphometric sample was small fish (8–17 cm TL), with body depth 0.30 TL. Adults are deeper: Melo 2013 (400–900 g) gives 0.33 TL, and FishBase allows up to 0.42 TL. I chose **0.33** for a typical adult. Do not exceed about 0.36, or the fish starts to look like a different cichlid.
2. **Eye size** depends strongly on size (allometric growth). 0.055 TL is a judgment for an adult.
3. **Outline heights between anchor points, fin heights, caudal fin trailing-edge depth, nostril, mouth-corner and vent positions** were estimated from photographs (marked est.). No published table gives these for this species.
4. **Lateral line scale counts** differ between populations (upper 17–23, lower 10–16). FishBase's "not interrupted" entry conflicts with every other source and is treated as an error.
5. **Caudal principal ray count** (about 16) is a family-level generalization, not verified for *O. niloticus*. It is cosmetic only.
6. **Iris colour** varies in photos. It is low priority.
7. **Pelvic length** is not in the morphometric studies I found. 0.15–0.18 is from photographs.

---

## Sources

1. FishBase: *Oreochromis niloticus* species summary. https://www.fishbase.se/summary/Oreochromis-niloticus.html
2. FishBase: Morphology summary, *Oreochromis niloticus*. https://nrm-fishbaselinux01.nrm.se/physiology/Oreochromis_niloticus
3. FAO: Cultured Aquatic Species Information Programme, *Oreochromis niloticus* fact sheet (biological features). https://www.fao.org/fishery/docs/CDrom/aquaculture/I1129m/file/en/en_niletilapia.htm
4. Kosai P., Sathavorasmith P., Jiraungkoorskul K., Jiraungkoorskul W. (2014) Morphometric characters of Nile tilapia (*Oreochromis niloticus*) in Thailand. *Walailak J. Sci. & Tech.* 11(10): 857–863. https://wjst.wu.ac.th/index.php/wjst/article/view/909
5. Melo C.C.V. et al. (2013) Direct and indirect effects of measures and reasons morphometric on the body yield of Nile tilapia. *Acta Scientiarum. Animal Sciences* 35(4): 357–363. https://www.periodicos.uem.br/ojs/index.php/ActaSciAnimSci/article/view/19807
6. Plazi treatment: *Oreochromis niloticus* (Linnaeus, 1758), taxonomic account with meristics (upper LL 21–23, lower LL 13–16, longitudinal series 30–35; pectoral 14–16; pelvic I,5). https://publication.plazi.org/GgServer/html/038941033826FF88FC3BFDAA2E3A0029
7. Fishes of Texas: *Oreochromis niloticus* (coloration, diagnostic characters). https://fishesoftexas.org/taxa/oreochromis-niloticus
8. Animal Diversity Web: Cichlidae (single nostril opening, interrupted lateral line, mouthbrooding). https://animaldiversity.org/accounts/Cichlidae/
9. Setthawong P. et al. (2024) Ultrasonography for non-invasive sex identification and reproductive assessment in Nile tilapia. *Frontiers in Veterinary Science* 11. https://www.frontiersin.org/journals/veterinary-science/articles/10.3389/fvets.2024.1467158/full

---
---

# Internal anatomy (ส่วนภายใน, for `specs/tilapia-internal.md`)

Author: biology-content. Status: v1 (2026-11-10). Part ids and object names are exactly those in `specs/tilapia-internal.md` section 2. This section adds no new ids (proposals are in section I-14).

## I-0. Conventions and tolerances

- Same conventions as section 0: **x** = fraction of TL from the snout tip, **y** = vertical offset from the snout-to-caudal-base axis (+ up), **w** = local skin half-width from the lofting table in section 2. Blender: `X = 0.5 − x`, `Z = y`, `Y = ±(lateral)`, left side = +Y.
- **Lateral extent** is given either as an absolute half-width or as **f·w** (a fraction of the local skin half-width at that x). "Midline" = Y 0.
- Interpolate w and the outline linearly between the stations of section 2. Useful interpolated skin values: x 0.24 → y_low −0.140, w 0.064; x 0.55 → y_up +0.150, y_low −0.143, w 0.058; x 0.58 → y_up +0.139, y_low −0.138, w 0.055.
- **Tolerance:** internal positions are mostly **(est.)**, built from teleost textbooks, tilapia dissection photographs and the published descriptions cited. Unless stated otherwise, positions are ±0.015 TL and sizes ±20 %. Counts from FishBase are exact ranges. The rule that beats every number: **each organ stays inside its neighbours' boundaries as listed**. If two numbers conflict in the model, shrink the organ; never let it pass through a neighbour or the skin.
- **Allowed overlaps** (normal anatomy, do not "fix"): skeleton embedded in muscle (neural and haemal spines, pterygiophores, ribs and girdles inside `myomeres`); `spinal_cord` inside the neural arches of `vertebral_column`; `brain` inside `skull`; `fin_rays` inserting on `fin_supports`. **Not allowed:** any organ-layer part intersecting another organ-layer part, any part breaking through the `body` skin, organs intersecting bone or muscle.
- **Skin offset:** keep every internal part at least **0.003** inside the `body` surface (scales and dermis).

## I-1. Body cavity (coelom): outline and organ order

The body cavity is not a part id, but every abdominal organ must sit inside it. It is the space model-3d should subtract from `myomeres`.

**Boundaries**
- **Front:** the transverse septum (a sheet behind the heart) lying on the inner face of the pectoral girdle. Front wall at **x ≈ 0.250**, slanting slightly forward at the bottom (x 0.252 at the top, 0.245 at the floor). The gills and heart are in front of it, outside the cavity.
- **Roof:** the underside of the trunk kidney, which lies directly under the vertebral column. The swim bladder touches the roof.
- **Floor and sides:** the hypaxial muscle of the belly wall, about 0.012–0.016 thick.
- **Back:** a wall that slopes down and back, formed by the haemal spines of the first caudal vertebrae and the long first anal pterygiophore. Top of the back wall at **(0.555, +0.017)**, bottom at **(0.585, −0.120)**, ending just in front of the vent (anus at x 0.575, section 6).

| x | Roof y (= bottom of kidney) | Floor y | Cavity half-width (at its widest level) | Note |
|---|---|---|---|---|
| 0.250 | +0.036 | −0.118 | 0.040 (0.62 w) | Front wall, behind the heart |
| 0.300 | +0.034 | −0.132 | 0.049 (0.71 w) | Floor raised slightly over the pelvic girdle |
| 0.375 | +0.029 | −0.138 | 0.052 (0.74 w) | Deepest and widest |
| 0.450 | +0.024 | −0.137 | 0.050 (0.75 w) | |
| 0.525 | +0.017 | −0.130 | 0.044 (0.72 w) | |
| 0.555 | +0.015 | −0.126 | 0.038 | Top of the back wall |
| 0.585 | — | −0.120 | 0.025 | Bottom of the back wall, just in front of the vent |

All **(est.)**, ±0.012. The widest level of the cavity is about 40 % of its depth up from the floor. The cross-section is an egg shape, narrower at the top where it meets the kidney, like the outer body.

**Peritoneum colour (optional):** tilapia are widely described in aquaculture and processing as having a dark, melanin-pigmented lining of the body cavity ("black belly lining" trimmed from fillets). I found no peer-reviewed source, so treat this as **(est., unverified)**. If used, paint the cavity-facing surface of `myomeres` dark grey-black `#2A2626`. It makes the pale organs stand out in the cut-away views.

**Order of organs, top to bottom (cross-section at x ≈ 0.40)**
1. Dorsal skin, epaxial `myomeres`, dorsal `fin_supports`
2. `vertebral_column` (neural arch with `spinal_cord` above the centrum), at y ≈ +0.050
3. `kidney`, a flat dark strip right under the centra, y +0.040 → +0.029, outside the peritoneum (retroperitoneal)
4. `swim_bladder`, filling the upper third of the cavity, y +0.028 → −0.024
5. `gonad_l` / `gonad_r`, hanging along the lower left and right sides of the swim bladder (posterior half only)
6. Gut mass: `stomach` (front, upper left), `intestine` coils (middle and lower), `spleen` (beside the stomach)
7. `liver` (front and lower, wrapping the front of the gut)
8. Belly wall `myomeres`, ventral skin

**Order front to back (main bulk of each organ)**
Heart group (outside the cavity, in front of the septum, x 0.178–0.248) → `liver` (x 0.25–0.40) → `stomach` (x 0.27–0.40) with `gallbladder` (x ≈ 0.31) and `spleen` (x ≈ 0.39) → `intestine` coils (x 0.30–0.55) → `gonad` (x 0.40–0.565) → `urinary_bladder` (x 0.545–0.575) → vent (x 0.575–0.59). The `swim_bladder` (x 0.275–0.555) and `kidney` (x 0.205–0.555) run above all of these.

## I-2. Skeleton (layer `skeleton`)

Bone colour: ivory `#EDE3CC`, shaded joints `#D6C9AA`. Fin rays and spines slightly translucent `#E4D8BC`. Cartilage (only at joint ends, optional) bluish-white `#DDE3E0`.

### `vertebral_column`
- **Count: 30–32 vertebrae** in *O. niloticus* (FishBase). **Model 31.** FishBase gives no precaudal/caudal split for *O. niloticus*. For the very close *O. mossambicus* it gives 15 precaudal + 15–16 caudal, so **model 15 precaudal (abdominal) + 16 caudal** (est. for this species). The last caudal vertebra is the urostyle, fused with the caudal skeleton (see `fin_supports`).
- **Course (centre line of the centra):** (0.220, +0.060) → (0.300, +0.056) → (0.375, +0.052) → (0.450, +0.046) → (0.525, +0.040) → (0.600, +0.032) → (0.700, +0.018) → (0.790, +0.008) → (0.840, +0.003). Smooth, almost straight, sloping slightly down toward the tail, on the median plane (Y 0). At max depth the column sits about 38 % of the body depth below the back (est., from cichlid radiographs).
- **Spacing:** precaudal centra x 0.220–0.543 (15 × 0.0215); caudal centra x 0.543–0.840 (16 × 0.0186). The first vertebra butts against the back of the skull (occipital condyle) at x 0.220.
- **Centrum:** an hourglass cylinder (amphicoelous, concave at both ends), length = spacing, diameter **0.020** in the trunk tapering to **0.012** at x 0.80 (est.).
- **Neural arch and spine** (every vertebra): the arch rises from the top of the centrum and encloses the spinal cord. The spine points up and back about 30–35° from vertical. Tips: about y +0.125 at x 0.30–0.45 (stopping about 0.01 below the dorsal pterygiophores), shortening to y +0.055 near x 0.80. The first 2–3 neural spines are short and broad and lean against the skull's supraoccipital crest.
- **Parapophyses** (precaudal vertebrae 3–15): short sideways-and-downward processes at the bottom of each centrum that carry the ribs. Length 0.006–0.012, longer toward the rear.
- **Haemal arch and spine** (caudal vertebrae only, from vertebra 16): the arch encloses the caudal artery and vein. The spine points down and back. The first 2 haemal spines are long and support the back wall of the body cavity and the first anal pterygiophore (tips to about y −0.08). Further back they shorten to tips at y −0.055 near x 0.80.
- **Simplification:** one merged mesh. Centra as 8-sided cylinders; spines as thin flattened blades about 0.002 thick. Leave small gaps (about 0.0015) between centra so the column visibly reads as segmented and bends with the armature.

### `ribs` (`ribs_l`, `ribs_r`)
- **Pleural ribs, about 12–13 pairs** (FishBase osteology for the congener *O. mossambicus*; no rib count found for *O. niloticus*, so this is a genus-level estimate). **Model 12 pairs, on precaudal vertebrae 3–14** (est.). Vertebrae 1–2 and 15 have no ribs.
- Each rib starts at the tip of a parapophysis and runs **down and back** (about 25–35° behind vertical) in the side wall of the body cavity, **just outside the cavity** (lateral = cavity half-width + 0.002 to 0.004). Ribs lie in the body wall, outside the peritoneum. They must not enter the cavity or touch organs.
- Lengths (est.): rib 1 (vertebra 3) 0.055 → ribs 4–8 longest, 0.10–0.11 → last rib 0.06. The longest ribs end at about **y −0.06 to −0.08**, roughly halfway down the cavity wall. They do not reach the belly midline, and there is no breastbone (fish have no sternum).
- Shape: thin curved rods, diameter 0.0025, tapering to a point, following the curve of the cavity wall.
- Fine epipleural intermuscular bones exist but are **not** modeled.

### `skull` (simplified)
Real cichlid skulls have well over 100 bones. For teaching, build only these blocks, merged into one object. **The lower jaw must be a separate vertex group weighted 100 % to the existing jaw bone** so it opens with `mouth` in `breathe`.

1. **Neurocranium (braincase):** a hollow box from x 0.035 (ethmoid, behind the upper lip) to x **0.220** (occipital condyle, meeting vertebra 1 at (0.220, +0.060)). Roof just under the dorsal head skin (about 0.004 inside). Floor (parasphenoid) a thin bar at y ≈ +0.035, running forward through eye level under the brain. **Orbits:** two large round sockets centred on the eyes (0.095, +0.043), diameter 0.060, separated by a thin interorbital septum on the midline. **Supraoccipital crest:** a tall thin median blade on the top-back of the skull, rising from x 0.14 to its peak at about **(0.235, +0.140)**, just under the nape skin, ending in front of the first dorsal pterygiophore (x 0.255). **Cranial cavity** (holds `brain`): x 0.120–0.215, y +0.038 to +0.090, inner half-width 0.015.
2. **Upper jaw:** premaxilla + maxilla, a curved bar along the upper lip, x 0.000–0.057, with a short ascending process up the snout. Protrusible (optional forward slide of 0.005 when the mouth opens).
3. **Lower jaw:** left and right dentaries meeting at the chin, x 0.000–0.048, with the jaw hinge (articular–quadrate joint) at about **(0.060, −0.035)**. Weighted to the jaw bone.
4. **Suspensorium (cheek bones), each side:** a flat plate from the jaw hinge (0.060, −0.035) up and back to the hyomandibula joint with the braincase at (0.140, +0.040), and back to the preopercle. The **preopercle** is a curved bar along the front edge of the existing `operculum` part, from (0.14, +0.02) to (0.17, −0.09). Keep it 0.002 medial to `operculum`.
5. **Pharyngeal jaws (optional, recommended for the upper-level content):** the cichlid lower pharyngeal jaw is a single **triangular plate** (left and right halves fused) on the floor of the throat behind the gills, at x 0.180–0.215, y −0.045 to −0.030, half-width 0.012, apex pointing forward, with fine teeth on top. The paired upper pharyngeal plates sit just above it under the braincase (y ≈ −0.005). This toothed "second jaw" is a family Cichlidae feature.
6. **Do not include** in `skull`: the opercular bones (they are the existing `operculum` part), the gill arches (existing `gill` part), the cleithrum and pectoral fin skeleton (`pectoral_girdle`).
- Detail level: about 3,000–5,000 triangles. Simple smooth shapes are better than noisy accuracy.

### `pectoral_girdle` (`pectoral_girdle_l`, `pectoral_girdle_r`)
- **Cleithrum** (main bone): a curved blade forming the back wall of the gill chamber, running just in front of and medial to the operculum's rear edge. Path (each side): top joint with the skull through the post-temporal and supracleithrum at **(0.215, +0.095)** → (0.255, +0.070) → (0.272, +0.020) → (0.276, −0.030) → (0.265, −0.085) → (0.245, −0.115) → lower tip **(0.232, −0.127)**, where the left and right cleithra meet under the heart. Blade width 0.010–0.015, thickness 0.003. Lateral position about 0.78–0.85 w (inside the operculum, outside and behind the gills).
- **Fin base skeleton:** a small plate (scapula + coracoid) on the inner side of the cleithrum at the pectoral fin base, with **4 short rod-like radials** (standard for teleosts) fanning out to the fin ray bases at x 0.280–0.288, y −0.020 to −0.070.
- **Neighbours:** the gill filaments of the 4th arch must stay in front of the cleithrum; if they touch, shorten the filaments rather than move the cleithrum. The heart lies in front of and between the lower parts of the two cleithra. The `liver` lies behind them.

### `pelvic_girdle`
- Two flat triangular plates (basipterygia) lying side by side in the belly wall, joined at the midline. x **0.250–0.300**, between y −0.146 (just inside the belly skin) and −0.134, half-width 0.012. The pointed front tips reach the cleithral symphysis at (0.235, −0.128) (in perch-like fishes the pelvic girdle is tied to the pectoral girdle). The pelvic fin articulates at the rear end, x 0.293. Single object.
- Must stay below the body cavity floor (the cavity floor is raised to −0.132 at x 0.30 for this reason).

### `fin_supports`
- **Dorsal pterygiophores:** one per dorsal element, **29 (XVII + 12)**, one under each spine or ray base from x 0.275 to 0.700. Each is a thin blade running from the fin base down and slightly forward between the neural spines. Lengths (est.): 0.045 at the front, **0.060–0.065** at x 0.33–0.45, 0.035 at the rear. They stop at least 0.008 above the neural spine tips.
- **Anal pterygiophores: 13 (III + 10)**, x 0.607–0.720. The **first is long and stout**: it runs from the anal fin origin (0.607, −0.138) up and forward to touch the first haemal spine near (0.565, −0.040) and forms the lower part of the back wall of the body cavity. The others are 0.03–0.04 long.
- **Caudal skeleton** (counts as fin support): at x 0.820–0.850, the fan-shaped hypural plates (5 hypurals, in cichlids usually fused into an upper and a lower plate), the parhypural below and 2–3 thin epurals above, all fanning back from the urostyle. Height at the rear edge about 0.11, ending at the caudal fin base (x 0.850), where `fin_rays` start.
- Pectoral and pelvic fins have no pterygiophores; their supports are the girdles.

### `fin_rays`
- Mirror the **external fins exactly** (positions, counts and shapes in section 4): dorsal XVII + 12, anal III + 10, pelvic I + 5 each, pectoral 15 each (14–16), caudal about 16 principal rays plus short procurrent rays above and below.
- Each ray is a thin tapering rod at the fin membrane's mid-thickness. Spines: unsegmented, sharp, thicker at the base (0.003). Soft rays: thinner (0.0015), split into 2 branches near the tip (optional).
- Skin them to the same bones as the fins they sit in, so they move with `swim` and `hover`.
- Ray bases sit on the matching pterygiophores, hypurals or girdle radials.

## I-3. Muscle (layer `muscle`)

### `myomeres` (`myomeres_l`, `myomeres_r`)
- **What to build:** each side is the trunk-and-tail muscle mass, a thick shell from the skin inward to the median plane, minus the body cavity. Inner surfaces: the median plane above the column and in the tail (left and right halves meet there), the body cavity walls in the trunk, and the skull at the front.
- **Extent:** x **0.215 → 0.845**. At the front, the epaxial (upper) muscle continues forward over the top of the skull to x 0.17 under the nape skin (it inserts on the skull and lifts it during suction feeding). The hypaxial (lower) muscle starts behind the pectoral girdle (x 0.27). The region in front of x 0.27 below the column is the gill chamber and pericardium and must stay free of `myomeres`.
- **Belly wall thickness** around the cavity: 0.012–0.016. Above the column and in the tail, the muscle fills the whole space from skin to midline (except the skeleton embedded in it).
- **Segments:** **one myomere per vertebra, about 31 per side** (myomeres and vertebrae develop from the same body segments). Spacing ≈ 0.020 (trunk) to 0.019 (tail).
- **W shape:** in side view each myoseptum (the thin white connective sheet between two myomeres) is a **W lying on its side, opening toward the tail**. Seen from the left, top to bottom along one septum:
  1. Dorsal end at the back's midline, pointing **forward**
  2. **Dorsal posterior cone** about halfway between the back and the horizontal septum, pointing **backward**
  3. **Main anterior cone** at the horizontal septum (the level of the vertebral column), pointing **forward**; the most forward point of the septum
  4. **Ventral posterior cone** about halfway between the septum and the belly, pointing **backward**
  5. Ventral end at the belly midline, pointing **forward** again
- **W amplitude** (x offset between the forward main cone and the backward dorsal and ventral cones) **≈ 0.030 in the trunk, increasing to 0.040 near the tail** (est.; the cones lengthen toward the tail). Ends 1 and 5 lie about 0.008 behind the main cone.
- **How to show it:** model each side as one solid and draw the 31 W-shaped septa as **shallow grooves or a texture line**, colour `#F6EFE7`, 0.002 wide. Splitting each side into 31 W-shaped slices with 0.001 gaps looks better but costs triangles; do it only if the budget allows.
- **Horizontal septum:** a sheet at the level of the vertebral column dividing epaxial (upper) from hypaxial (lower) muscle. Show it as a faint horizontal groove at y = column y.
- **Colour:** raw tilapia flesh is white with a pink tinge: `#EAC9BE`. Cut faces (seen in cut-away views) slightly lighter `#F0D6CC`.
- **Must not intersect:** the body cavity and all organs, the gill chamber, `red_muscle` (see below). Skeleton inside is allowed.

### `red_muscle` (`red_muscle_l`, `red_muscle_r`)
- Slow, oxygen-using red muscle forms a thin **wedge-shaped strip just under the skin along the horizontal septum**, outside the white muscle, on each side (general teleost anatomy; the red muscle lies lateral to the white and increases toward the tail).
- **Course:** follows the horizontal septum, i.e. the level of the vertebral column: (0.240, +0.060) → (0.375, +0.052) → (0.525, +0.040) → (0.700, +0.018) → (0.840, +0.003).
- **Relation to the lateral line:** in the tail (x 0.57–0.85) the strip lies right under the **lower lateral line**. On the trunk it lies **below the upper lateral line** (which runs at y ≈ +0.10 to +0.11). So "along the lateral line" is true for the tail half; on the trunk it follows the mid-side of the body, not the upper line.
- **Size (est.):** dorsoventral height 0.020 at x 0.25, **0.030–0.035** at x 0.40–0.70, 0.020 at x 0.83. Thickness (depth into the body) 0.002 at the front, **0.004–0.006** at x 0.55–0.80, thinning at the caudal base. Cross-section: a wedge with its thick edge outward and its point aimed at the vertebral column. Tilapia are not fast long-distance swimmers, so the strip is thin (in tuna it is far thicker and buried deep).
- **Colour:** dark red `#8B1E2B` (cut surface `#9E2A35`).
- **Build:** a thin sheet 0.0015–0.002 below the skin, with `myomeres` recessed under it so they don't overlap. It may share the W-shaped segment lines (optional).

## I-4. Nervous system (layer `organ`, system `nervous`)

### `brain`
- Inside the cranial cavity of `skull`, **behind and above the eyes**. x **0.125–0.210**, y **+0.040 to +0.088**, on the midline. Total length ≈ 0.085 (est.). The fish brain is small and does not fill the cranial cavity: leave a 0.002–0.005 gap to the braincase (fluid and fat in life).
- **Simplified lobes, front to back (paired except the cerebellum and medulla):**

  | Region | x | y range | Half-width | Shape |
  |---|---|---|---|---|
  | Olfactory bulbs | 0.125–0.133 | +0.050 to +0.060 | 0.004 each, side by side | Small knobs at the front of the forebrain (sessile in cichlids). Optional thin olfactory nerves forward to the nasal sac at (0.050, +0.045) |
  | Cerebrum (telencephalon) | 0.131–0.152 | +0.046 to +0.068 | 0.008 | Two small ovals |
  | **Optic lobes (optic tectum)** | 0.146–0.182 | +0.050 to +0.083 | **0.013** | **Largest part**: two rounded domes. Vision is a major sense |
  | Cerebellum | 0.172–0.192 | +0.066 to +0.088 | 0.007 | Single rounded lobe on top, overlapping the back of the optic lobes |
  | Medulla oblongata | 0.178–0.210 | +0.055 to +0.076 | 0.007 → 0.004 | Tapers back into the spinal cord |
  | Hypothalamus + pituitary | 0.150–0.172 | +0.040 to +0.050 | 0.006 | Under the optic lobes, above the skull floor |

- **Optic nerves (optional):** two short cords from the back of each eye to the underside of the optic lobes, crossing at about (0.128, +0.040).
- **Colour:** pinkish cream `#E9D2C4`, optic lobes slightly greyer `#DCC6BA`.
- **Must not intersect:** the eyes (eye back edge at x 0.122; the brain is narrow, so there is also lateral clearance) and the skull walls.

### `spinal_cord`
- A round cord from the end of the medulla (0.210, +0.072) back to the last vertebra (0.840). It runs **inside the neural arches**, directly above the centra: centre y = column centre-line y **+0.016** in the trunk, +0.011 at x 0.80. Diameter **0.005** at the front, 0.003 at the back (est.).
- It passes through the neural arches without touching the centra (gap ≥ 0.001). Colour off-white `#F1E6DA`.

## I-5. Heart (layer `organ`, system `circulatory`)

**Location:** in the pericardial cavity **under the back of the gills, in the throat**, in front of the transverse septum, between the lower parts of the two cleithra and below the oesophagus. This is much further forward than in a mammal: right behind and below the gills, so blood pumped from the heart goes straight to the gills.

**Size:** the teleost heart is small; in sluggish fishes like tilapia the ventricle is roughly 0.1 % of body mass (est.). The whole heart fits in a box about **0.070 × 0.062 × 0.035** (length × height × width) (est.).

**Four chambers in series (an S-shaped tube), in the order blood passes through them:**

| Order | Part id | Position (x; y; lateral) | Shape and size (est.) | Colour |
|---|---|---|---|---|
| 1 | `sinus_venosus` | Back and top of the heart, against the transverse septum: x 0.236–0.248; y −0.060 to −0.085; across the midline, half-width 0.016 | Thin-walled sac flattened front-to-back, 0.012 × 0.025 × 0.032. The veins (left and right ducts of Cuvier, hepatic veins from behind) enter it | dark purplish red `#5A2A3C` |
| 2 | `atrium` | Above and in front of the ventricle, on the left of the midline: x 0.205–0.240; y −0.062 to −0.092; Y 0 to +0.016 | Large thin-walled irregular sac draped over the top-left of the ventricle; 0.035 × 0.030 × 0.028 | dark red with a purple tinge, slightly translucent `#7A2236` |
| 3 | `ventricle` | Lowest part, in the middle: x 0.200–0.238; y −0.088 to −0.122; midline, half-width 0.013 | Thick muscular chamber, a rounded pyramid or sac with its apex down and back (shape in *O. niloticus* not published; see I-14). 0.038 × 0.032 × 0.026 | dense dark red `#8E2430` |
| 4 | `bulbus_arteriosus` | In front of the ventricle, angled forward and up: x 0.178–0.205; y −0.080 to −0.102; midline, half-width 0.008 | Pear-shaped, wide at the ventricle end, narrowing forward into the ventral aorta; 0.027 × 0.018 × 0.016 | **pale pinkish white** (elastic fibrous wall, not muscle) `#E6C5C0` |

- **Ventral aorta (not a part id):** a thin vessel continuing forward from the bulbus under the gill arches to about x 0.13, giving off 4 pairs of afferent branchial arteries into the gill arches. Optional; diameter 0.004, colour `#B9474D`; if built, include it in the `bulbus_arteriosus` object.
- **Blood flow order:** body veins → `sinus_venosus` → `atrium` → `ventricle` → `bulbus_arteriosus` → ventral aorta → gills (gas exchange) → dorsal aorta → body → veins. The heart carries **only deoxygenated blood**. **Single circulation:** blood passes through the heart once per circuit.
- **Neighbours:** above, the oesophagus and pharynx floor (keep a 0.005 gap; oesophagus bottom at y −0.010). In front, the lower ends of the gill arches and the lower pharyngeal jaw (x < 0.18). Behind, the transverse septum and then `liver` (x ≥ 0.250). Sides and below, the cleithra and throat muscles; skin at y −0.135 to −0.140. The four chambers touch but must not intersect: model them as separate closed meshes with touching contact faces.
- **Animation:** none required. If the web team adds a heartbeat later, the order is sinus venosus → atrium → ventricle (bulbus expands passively), about 1 beat per second at 25 °C (est.).

## I-6. Digestive organs (layer `organ`, system `digestive`)

### `esophagus`
- **A short, wide, muscular tube** (Palladino et al. 2023: "short and dilatable", same diameter along its length). From the back of the pharynx, behind the pharyngeal jaws, at x **0.210** to the stomach entrance at x **0.270**. Centre y ≈ −0.002, on the midline. Diameter **0.016**. Slight downward slope at the back.
- Neighbours: above, the head kidney and the front tip of the swim bladder; below, the heart (gap ≥ 0.005); at its sides, the inner ends of the upper gill arches. It passes through the transverse septum into the body cavity.
- Colour pinkish `#D6A9A0`.

### `stomach`
- **U-shaped pouch** (Palladino et al. 2023) with a descending limb, a blind lower bend (fundus) and an ascending limb leading to the pylorus. The tilapia stomach becomes very acidic after feeding: in juvenile *O. niloticus* stomach pH was about 4 at 3 h after a meal and below 2 from 6 h onward (Moffatt et al. 2022). The acid breaks the cell walls of algae and bacteria (Moriarty 1973, known to me only through citing sources).
- **Position (est.):** upper front of the cavity, mostly **left of the midline** (Y 0 to +0.040), just under the front half of the swim bladder.
  - Descending limb: from the oesophagus at (0.270, −0.005) back and down to the fundus.
  - **Fundus (blind sac):** the rounded bottom-rear of the U at about **(0.375, −0.050)**, diameter 0.030.
  - Ascending limb: returns forward and up, ending at the pylorus at about **(0.300, −0.015)**, Y +0.010, where the intestine starts.
  - Overall box: x 0.270–0.395, y +0.005 to −0.068, width up to 0.032. Limb tube diameter 0.018–0.022 (empty) to 0.030 (full).
- Neighbours: above, the swim bladder (gap 0.002); in front and below, the liver (it covers the stomach's lower front); left, the body wall; right, the intestine (hepatic loop) and the gallbladder; behind on the left, the spleen.
- Colour pale creamy pink `#D8B6A6`.

### `intestine`
- **Length: very long.** Published ratios for *O. niloticus* vary with population, diet and age: **2.9–3.4 × total length** in pond fish (Abdel-Tawwab and El-Marakby), rising from 0.9 × to about 4 × body length during juvenile development, and **about 8 × SL** in a wild Nigerian river population (FUDMA J. Sci. 2025). Aquaculture texts often say "at least 6 × total length". Gut length is heritable (Charo-Karisa et al. 2007). **Model: 5 × SL ≈ 4.2 TL** (est.; inside the reported range, and it fits the cavity).
- **Diameter:** 0.008–0.009 (est.); the last part (rectum) 0.011.
- **Real loop pattern** (Smith et al. 2000, adult *O. niloticus*; abstract only): five regions in sequence: **hepatic loop → proximal major coil → gastric loop → distal major coil → terminal segment**. The two major coils form **a cone-shaped mass, each successive loop nested inside the previous one**; each coil has an inward-going (centripetal) and an outward-going (centrifugal) half. The authors call the nesting novel and "among the more intricate" gut patterns described.
- **Simplified layout to build** (est.; the topology follows Smith et al., the coordinates are mine):

  | Segment | Path | Approx. length (TL) |
  |---|---|---|
  | 1. Hepatic loop | From the pylorus (0.300, −0.015, Y +0.010) forward along the **right side** over the liver's upper surface to (0.260, −0.030, Y −0.025), then down and back along the right side to (0.330, −0.060, Y −0.030) | 0.20 |
  | 2. Proximal major coil | A **conical spiral with its axis across the body (along Y)**, centred in side view at **(0.440, −0.085)**, on the **left** half (Y +0.005 to +0.040). Outer turn radius 0.045, spiralling inward over **3 turns** to radius 0.012 (centripetal), then back outward over 3 turns (centrifugal) in a layer 0.010 nearer the midline, each outward turn lying between two inward turns | 1.55 |
  | 3. Gastric loop | From the coil forward along the cavity floor under the stomach to (0.320, −0.110), up around the stomach's fundus and back to (0.420, −0.045) | 0.35 |
  | 4. Distal major coil | Second conical spiral **on the right half** (Y −0.005 to −0.040), same side-view centre (0.445, −0.085), 3 turns in + 3 turns out, slightly smaller (outer radius 0.042) | 1.45 |
  | 5. Terminal segment (rectum) | From the coil at about (0.500, −0.095) straight back along the floor near the midline to the anus at **(0.575, −0.135)** | 0.10 |
  | Slack in the joins | | 0.25 |
  | **Total** | | **≈ 4.2** |

  - Seen from the left (the "open body wall" view), the left spiral appears as concentric rings, which reads clearly as "a long coiled gut".
  - Must not intersect: liver, stomach, spleen, gonads, urinary bladder, cavity walls, or **itself** (keep 0.001 between loops). If the coils don't fit, reduce the number of turns; don't take the diameter below 0.007.
  - Low-poly: 8-sided tube, one ring per 0.008 of length: about 525 rings × 16 ≈ 8,400 triangles.
- Colour: pale tan `#D9C2A8`; optional greenish-brown content showing through `#9C9468` (plant food).

### `liver`
- **A large, soft organ in the front lower part of the cavity**, directly behind the transverse septum. In tilapia, exocrine pancreatic tissue is spread inside the liver around the portal veins, so it is often called a **hepatopancreas** (gross and histological study of the *Tilapia nilotica* liver, 1973).
- **Shape (est.):** a thick wedge, its front surface concave against the septum, wrapped under and around the front of the stomach and the hepatic loop. A larger **left lobe** extends back along the lower left side to x ≈ 0.40; a smaller right lobe reaches x ≈ 0.34 and holds the gallbladder.
- **Bounds:** x **0.250–0.400**, y **−0.010 to −0.128**, half-width up to 0.045 (full cavity width at the front, narrowing to a lobe 0.015 thick at the back). Volume about 1.5–2.5 % of body volume (typical hepatosomatic index of farmed tilapia, est.).
- Neighbours: in front, the septum and (through it) the heart; above, the stomach and the front of the swim bladder; behind, the intestine coils and spleen; below, the cavity floor (gap 0.002).
- Colour: reddish-brown `#8A4B3A`. Well-fed farmed tilapia often have a paler tan liver `#B4825A`; use reddish-brown by default.

### `gallbladder`
- A small, round to pear-shaped, thin-walled sac of green bile, **tucked into the upper surface of the liver's right lobe**, at about **(0.310, −0.045)**, Y −0.022. Diameter **0.014–0.018** (est.). The bile duct (not modeled) runs to the start of the intestine near the pylorus.
- Hollow out the liver around it so they touch without intersecting.
- Colour: translucent dark green `#3E7A3A` (can look blue-green `#2F6A57`).

## I-7. Spleen (layer `organ`, system `circulatory`)

- A small, compact, **dark red-black** organ, an elongated oval **0.030 × 0.014 × 0.010** (est.), lying in the mesentery **on the left, just behind the stomach's fundus**, between the stomach and the proximal intestine coil, at about **(0.395, −0.040)**, Y +0.030, long axis along the body.
- **System confirmed as `circulatory`:** in fish, as in other vertebrates, the spleen stores and filters red blood cells and removes old ones. It is also a major lymphoid (immune) organ; our list has no immune system, so `circulatory` is the best fit.
- Colour `#4E1525`.

## I-8. Swim bladder (layer `organ`, system `buoyancy`)

- **Closed swim bladder (physoclistous)** in adults, as in most spiny-rayed fishes: no duct to the gut. Gas is added from the blood by a **gas gland with a rete mirabile** (inner lower front wall) and removed through the **oval** (a vascular patch on the upper rear wall). Some cichlid swim bladders have an internal partial division (Butler et al. 2017, in the mouthbrooding cichlid *Astatotilapia burtoni*). This is not confirmed for *O. niloticus*: **model one smooth sac**, with an optional slight waist at x ≈ 0.40.
- **Position:** fills the **upper part of the body cavity** directly under the kidney, **x 0.275–0.555**; roof y from +0.034 (front) through +0.029 (x 0.375) to +0.016 (rear), following the cavity roof. Lowest point **y ≈ −0.024 at x 0.38**. Half-width up to **0.042** (0.80 of the cavity half-width). Shape: a long, smooth, slightly flattened sausage, blunt in front and tapering to a rounded point behind that reaches the top of the cavity's back wall.
- **Volume check:** freshwater teleosts need a swim bladder of roughly 7 % of body volume for neutral buoyancy (marine fish about 5 %, because seawater is denser). These dimensions give about 5–6 % of the model body volume, which is close enough.
- Neighbours: above, the kidney (contact); below, the stomach, intestine, gonads and spleen; sides, the cavity walls and ribs.
- Colour: shiny silvery-white `#E4E7E6`, slight sheen (metallic ≈ 0.3, roughness ≈ 0.3). Thin-walled.

## I-9. Kidney (layer `organ`, system `excretory`)

- **Lies dorsal to the swim bladder, directly under the vertebral column, outside the peritoneum.** Long, flat and dark red. Described in tilapia as **Y-shaped**: two front lobes (head kidney) joining into one trunk kidney strip.
- **Head kidney:** two rounded lobes, left and right, above the oesophagus at the back of the gill region, **x 0.205–0.250**, y +0.010 to +0.045, each half-width 0.008, centred at Y ±0.010. It is mostly blood-forming and immune tissue (plus interrenal tissue, the fish equivalent of the adrenal cortex), with few urine-forming tubules.
- **Trunk kidney:** one median strip from x 0.250 back to **0.555**, tight under the centra: top at the bottom of the centra (y +0.045 at x 0.30, +0.030 at x 0.525), thickness 0.010 (front) → 0.008 (rear), half-width 0.012 → 0.008. This is the main excretory part, made of nephrons.
- **Urinary ducts** (optional, same object): a pair of thin ducts (0.002) from the back of the trunk kidney down the rear cavity wall to `urinary_bladder`.
- Must not intersect: centra (gap ≥ 0.001); contact with the swim bladder is fine.
- Colour: dark red-brown `#6B2424`.

## I-10. Urinary bladder (layer `organ`, system `excretory`)

- A small, thin-walled, teardrop sac at the **back of the cavity**, on the midline against the back wall, **behind and above the rectum and behind the gonad duct**. x **0.545–0.575**, y **−0.045 to −0.092**, half-width 0.008 (about 0.020 × 0.045 × 0.016 when moderately full).
- Its narrow lower end leads to the urinary pore: in females the rearmost of the 3 openings, in males joined with the sperm duct at the urogenital papilla (section 6).
- In teleosts this bladder is an enlargement of the urinary ducts, not the same structure as the mammal bladder.
- Colour: translucent pale straw `#EADFB8`, about 60 % opacity if the material allows.

## I-11. Gonads (`gonad_l`, `gonad_r`, layer `organ`, system `reproductive`)

- **Paired, elongated, side by side**, hanging from the lower sides of the swim bladder in the **posterior half of the cavity**. x **0.400–0.565**, centre y ≈ −0.035, at Y ±0.018. At the back they converge into a short common duct that runs down the back wall, in front of the urinary bladder and behind the rectum, to the genital pore at **(0.590, −0.138)**.
- **Default build: maturing ovary** (more visible for teaching). Each is a tapered cylinder, diameter **0.018** at its widest (x 0.48), tapering at both ends, slightly flattened against the swim bladder. Colour orange-yellow `#E3A23A`, with a bump texture of round eggs (each about 0.008 across in a 25 cm fish; tilapia eggs are large and yolky) `#F0BE5C`.
- **Alternative (male):** testes are thinner (diameter 0.008), smooth and creamy white `#EFE8DA`, same position. If the web later offers a sex toggle, swap the material and scale the cross-section by 0.45.
- Ripe ovaries can be much larger and push the intestine down. Don't model the ripe state.
- Must not intersect: intestine coils, urinary bladder, kidney ducts; contact with the swim bladder is fine.

## I-12. Eye and gill (moved to layer `organ`)

No geometry changes. `eye` stays as built. `gill` stays as built, with one check: keep the gill chamber (from x 0.18 to the cleithrum, below the head kidney and above the heart) free of `myomeres`, and keep the oesophagus on the midline between the left and right gill sets.

## I-13. Summary table for the modeler

| Part | x range | y range | Lateral | Colour |
|---|---|---|---|---|
| `skull` | 0.000–0.235 | −0.050 to +0.140 | ≤ 0.9 w | `#EDE3CC` |
| `vertebral_column` | 0.220–0.840 (+ spines) | centra +0.060 → +0.003 | midline | `#EDE3CC` |
| `ribs` | 0.255–0.520 | +0.050 → −0.080 | cavity wall + 0.003 | `#EDE3CC` |
| `fin_rays` | as the external fins | | | `#E4D8BC` |
| `fin_supports` | dorsal 0.275–0.70, anal 0.565–0.72, caudal 0.82–0.85 | | midline | `#EDE3CC` |
| `pectoral_girdle` | 0.215–0.288 | +0.095 → −0.127 | 0.78–0.85 w | `#EDE3CC` |
| `pelvic_girdle` | 0.235–0.300 | −0.146 to −0.128 | ±0.012 | `#EDE3CC` |
| `myomeres` | 0.170 (dorsal) / 0.27 (ventral) – 0.845 | skin to cavity or midline | full | `#EAC9BE`, septa `#F6EFE7` |
| `red_muscle` | 0.240–0.840 | strip 0.020–0.035 tall at column level | just under the skin | `#8B1E2B` |
| `brain` | 0.125–0.210 | +0.040 to +0.088 | ±0.013 | `#E9D2C4` |
| `spinal_cord` | 0.210–0.840 | column y + 0.016 | ø 0.005 → 0.003 | `#F1E6DA` |
| `sinus_venosus` | 0.236–0.248 | −0.060 to −0.085 | ±0.016 | `#5A2A3C` |
| `atrium` | 0.205–0.240 | −0.062 to −0.092 | Y 0 to +0.016 | `#7A2236` |
| `ventricle` | 0.200–0.238 | −0.088 to −0.122 | ±0.013 | `#8E2430` |
| `bulbus_arteriosus` | 0.178–0.205 | −0.080 to −0.102 | ±0.008 | `#E6C5C0` |
| `esophagus` | 0.210–0.270 | −0.010 to +0.006 | ø 0.016 | `#D6A9A0` |
| `stomach` | 0.270–0.395 | +0.005 to −0.068 | Y 0 to +0.040 | `#D8B6A6` |
| `intestine` | 0.255–0.575 | −0.015 to −0.135 | both sides | `#D9C2A8` |
| `liver` | 0.250–0.400 | −0.010 to −0.128 | ≤ 0.045 | `#8A4B3A` |
| `gallbladder` | 0.302–0.318 | −0.037 to −0.053 | Y ≈ −0.022 | `#3E7A3A` |
| `spleen` | 0.380–0.410 | −0.033 to −0.047 | Y ≈ +0.030 | `#4E1525` |
| `swim_bladder` | 0.275–0.555 | +0.034 to −0.024 | ±0.042 | `#E4E7E6` |
| `kidney` | 0.205–0.555 | under the centra, +0.045 to +0.022 | ±0.012 (head lobes Y ±0.010) | `#6B2424` |
| `urinary_bladder` | 0.545–0.575 | −0.045 to −0.092 | ±0.008 | `#EADFB8` |
| `gonad` | 0.400–0.565 (+ duct to 0.590) | −0.026 to −0.044 | Y ±0.018 | ovary `#E3A23A` / testis `#EFE8DA` |

## I-14. Uncertainties and proposals

1. **Vertebral split** 15 + 16 and **12 rib pairs** are taken from *O. mossambicus* (FishBase osteology); only the total 30–32 is published for *O. niloticus*. Low visual risk.
2. **Intestine length** varies widely between studies (≈ 3 × to ≈ 8 × body length). 5 × SL is a modeling compromise. The coil coordinates are my simplification of Smith et al. (2000); I could read only their abstract, which gives the region order and the nested cone shape, not coordinates.
3. **Ventricle shape** of *O. niloticus* is not described in the sources I found. Tilapia ventricles have only spongy myocardium (Pieperhoff et al. 2009). I chose a rounded pyramid or sac.
4. **Organ positions** (heart, liver lobes, the stomach being on the left, spleen, gallbladder, urinary bladder) come from general teleost anatomy and tilapia dissection photographs, all (est.).
5. **Swim bladder compartments** in *O. niloticus* are unconfirmed; one smooth sac is the safe choice.
6. **Dark peritoneum** is widely reported informally for tilapia, but I found no peer-reviewed source; it is optional.
7. **Proposals (not applied):** (a) a `peritoneum` (body cavity lining) part, so the web can show the cavity as a dark shell in the "open body wall" view; (b) `ventral_aorta` / `dorsal_aorta`, to make the single-circulation story visible; (c) an `immune` system id, which fits the spleen and head kidney better; (d) a separate `pharyngeal_jaw` part (now inside `skull`) to highlight a key cichlid feature.

## Internal anatomy sources

1. FishBase: *Oreochromis niloticus* species summary (vertebrae 30–32). https://www.fishbase.se/summary/Oreochromis-niloticus.html
2. FishBase: Morphology summary, *Oreochromis mossambicus* (15 precaudal, 15–16 caudal vertebrae, 12–13 pairs of pleural ribs). https://www.fishbase.se/physiology/Oreochromis_mossambicus
3. Smith B.J., Smith S.A., Tengjaroenkul B., Lawrence T.A. (2000) Gross morphology and topography of the adult intestinal tract of the tilapian fish, *Oreochromis niloticus* L. *Cells Tissues Organs* 166(3): 294–303. https://doi.org/10.1159/000016743 (only the abstract was read: https://www.vin.com/doc/?id=3981881)
4. Palladino A. et al. (2023) A morphological and ultrastructural study of the anterior digestive tract of adult Nile tilapia *Oreochromis niloticus*. *Animals* 13(3): 420. https://pmc.ncbi.nlm.nih.gov/articles/PMC9913172/
5. Charo-Karisa H. et al. (2007) Phenotypic and genetic parameters for body measurements, reproductive traits and gut length of Nile tilapia selected for growth in low-input earthen ponds. *Aquaculture* 273: 15–23. https://digitalarchive.worldfishcenter.org/handle/20.500.12348/1734
6. Abdel-Tawwab M., El-Marakby H.I. Length-weight relationship, natural food and feeding selectivity of Nile tilapia, *Oreochromis niloticus* L. in fertilized earthen ponds. ISTA 6 proceedings (L ratio = gut length / total length, 2.9–3.4). The original URL https://cales.arizona.edu/azaqua/ista/ista6/ista6web/pdf/500.pdf now returns 404; archived copy: https://web.archive.org/web/20240612224652/https://ag.arizona.edu/azaqua/ista/ista6/ista6web/pdf/500.pdf
7. Onimisi M.M. (2025) Food and feeding habit of *Oreochromis niloticus* (Linnaeus, 1758) from River Okura at Ofejiji, Kogi State, Nigeria. *FUDMA J. Sci.* 9(7): 283–287 (gut ≈ 8.2 × SL). https://doi.org/10.33003/fjs-2025-0907-3800
8. Moriarty D.J.W. (1973) The physiology of digestion of blue-green algae in the cichlid fish *Tilapia nilotica*. *J. Zool.* 171(1): 25–39. https://doi.org/10.1111/j.1469-7998.1973.tb07514.x (paywalled; not read directly, cited for acid lysis of algae)
8a. Moffatt K., Rossi M., Park E., Svendsen J.C., Wilson J.M. (2022) Inhibition of gastric acid secretion with omeprazole affects fish specific dynamic action and growth rate: implications for the development of phenotypic stomach loss. *Front. Physiol.* 13: 966447 (measured stomach pH in juvenile Nile tilapia). https://doi.org/10.3389/fphys.2022.966447
9. A gross, histological and cytological study of the liver of *Talapia nilotica* (1973, University of Houston). https://uh-ir.tdl.org/items/fff435fa-eee4-4150-adbc-37dec8fd16ef
10. Pieperhoff S., Bennett W., Farrell A.P. (2009) The intercellular organization of the two muscular systems in the adult salmonid heart, the compact and the spongy myocardium (tilapia used for comparison: no compact myocardium). *J. Anat.* 215: 536–547. https://pmc.ncbi.nlm.nih.gov/articles/PMC2780571/
11. Histological studies on some immune organs of *Oreochromis niloticus* (head kidney, trunk kidney, spleen). https://journals.ekb.eg/article_115900.html
12. Butler J.M., Whitlow S.M., Roberts D.A., Maruska K.P. (2017) Swim bladder morphology changes with female reproductive state in the mouth-brooding African cichlid *Astatotilapia burtoni*. *J. Exp. Biol.* 220: 4463–4475. https://doi.org/10.1242/jeb.163832
13. Myomere structure (W-shaped myosepta, horizontal septum, lateral red muscle in teleosts): https://pmc.ncbi.nlm.nih.gov/articles/PMC9119618/ and https://en.wikipedia.org/wiki/Myomere
14. OpenStax Biology 2e, 40.1 Overview of the Circulatory System (single circulation, 2-chambered fish heart). https://openstax.org/books/biology-2e/pages/40-1-overview-of-the-circulatory-system
15. Setthawong P. et al. (2024) Ultrasonography for non-invasive sex identification and reproductive assessment in Nile tilapia (vent openings, gonad position). https://www.frontiersin.org/journals/veterinary-science/articles/10.3389/fvets.2024.1467158/full
16. Textbooks used for general teleost anatomy: Helfman G.S., Collette B.B., Facey D.E., Bowen B.W. (2009) *The Diversity of Fishes*, 2nd ed., Wiley-Blackwell; Evans D.H., Claiborne J.B. (eds.) (2006) *The Physiology of Fishes*, 3rd ed., CRC Press.
