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


---

# Circulatory and respiratory detail (ระบบหมุนเวียนเลือดและระบบหายใจ, for `specs/tilapia-systems-circ-resp.md`)

Author: biology-content. Status: v1 (2026-11-10). Part ids, object names and path ids are exactly those in `specs/tilapia-systems-circ-resp.md` sections 1 and 2. This section adds no ids. Proposals are in C-8.

## C-0. Conventions

- Same axes as sections 0 and I-0: **x** = fraction of TL from the snout, **y** = vertical offset from the snout-to-caudal-base axis (+ up), **Y** = lateral offset from the median plane (+ = left side, the side shown in all tables; mirror Y for `_r`). Blender: `X = 0.5 − x`, `Z = y`, `Y = Y`.
- **f** = Y / w(x), where w(x) is the **station maximum half-width** from the lofting table in section 2, interpolated linearly. Because the cross-section is egg-shaped, the skin at a given height is narrower than w(x), so f is a reference value, not "distance to the skin". Both Y and f are given; **Y is authoritative**.
- Positions match the heart, kidney, liver, oesophagus, skull and gill geometry **as built** in `models/tilapia/int_organs.py`, `int_skeleton.py` and `build_tilapia.py` (I read these to fit the new parts into the gaps; I changed nothing).
- Tolerance: all new positions are **(est.)**, ±0.005 TL for vessels, unless a source is given. Vessel diameters are **(est.)**, ±25 %. The rule that beats every number: **a vessel must not cut through a neighbouring organ**. If it would, move it up to 0.006 sideways or bend it around the organ; keep the order of connections.
- **Allowed overlaps (new):** these mirror real anatomy, and the vessels need them.
  1. `cardinal_veins` (posterior cardinal veins) may run **inside `kidney`**. In teleosts the posterior cardinal veins pass through the kidney tissue (renal portal system).
  2. `dorsal_aorta` may lie in a **groove carved into the top of `kidney`**. The kidney mesh needs the groove because the kidney already touches the vertebrae.
  3. `hepatic_portal_vein` may enter **`liver`** for up to 0.012, and `hepatic_vein` may start inside it.
  4. `afferent_branchial` and `efferent_branchial` may touch `gill_arches` and the filament bases of `gill`.
  5. `buccal_cavity` and `opercular_cavity` are see-through volumes. Each may touch, but not enclose, the parts around it, and particles inside them may pass through `gill` filaments.
- **Bones for parenting and skinning.** Head vessels and the heart region use the head bone, and trunk vessels use the spine bones under them, as for the organs. `opercular_cavity` uses a split weight (C-2.3). Path empties take the bone of the part they sit in.

## C-1. New parts: route, diameter, colour, connections

Colours follow spec section 6: arteries carrying **oxygen-rich** blood are bright red, and vessels carrying **oxygen-poor** blood are dark purplish red. In fish, the vessels from the heart to the gills carry oxygen-poor blood (the heart pumps only oxygen-poor blood). So `ventral_aorta` and `afferent_branchial` take the dark colour even though they are arteries, which is a good teaching point.

| Part | Blood | Colour | Diameter (TL) | Notes |
|---|---|---|---|---|
| `ventral_aorta` | O2-poor | `#7B2D52` | 0.0045 at the bulbus → 0.0030 at the front | Single median tube |
| `afferent_branchial` | O2-poor | `#7B2D52` | 0.0025 from aorta to arch; along the arch 0.0025 → 0.0012 (tapers upward) | 4 per side in one object per side |
| `efferent_branchial` | O2-rich | `#E0283C` | along the arch 0.0012 → 0.0025 (widens upward); epibranchial 0.0025; aortic root 0.0030 → 0.0035; carotid 0.0022 → 0.0015 | 4 per side + aortic root + carotid, one object per side |
| `dorsal_aorta` | O2-rich | `#E0283C` | 0.0045 to x 0.45 → 0.0035 at x 0.60 → 0.0022 at x 0.83; gut artery 0.0025 → 0.0018 | Includes the caudal artery and the gut (coeliacomesenteric) artery |
| `cardinal_veins` | O2-poor | `#6A2A50` | anterior cardinal 0.0030; posterior cardinal 0.0032; caudal vein 0.0040 → 0.0030; duct of Cuvier 0.0045 | One object, both sides plus the median caudal vein |
| `hepatic_portal_vein` | O2-poor, rich in absorbed food | `#6E3346` (slightly browner than the other veins) | 0.0035 | |
| `hepatic_vein` | O2-poor | `#6A2A50` | 0.0040 | Short |
| `buccal_cavity` | water | `#9FD3E6`, alpha 0.25 | volume | Closed mesh |
| `opercular_cavity` | water | `#7FC3DC`, alpha 0.25 | volume | Closed mesh per side |
| `gill_arches` | bone | `#E6CFC4` (the gill-arch swatch already used in `gill`) | bar 0.0030 mid-arch → 0.0020 at the ends | layer `skeleton` |

A 0.0045 TL vessel is about 1.1 mm in a 25 cm fish. That is about life-size or slightly thin for the aortae, which is fine for the web.

### Routes (x, y, Y | f), left side

Each route is a smooth curve (Catmull-Rom) through the points. Build tubes with 8 sides and rounded ends.

**`ventral_aorta`.** It continues forward and slightly up from the front tip of the built bulbus (a tube from (0.201, −0.093) to (0.1785, −0.086), radius 0.0075 → 0.0033), on the midline, under the basibranchial rod of `gill_arches` (C-2.1) and above the throat skin.
- Route: (0.1785, −0.0860, 0) → (0.170, −0.0835, 0) → (0.160, −0.0790, 0) → (0.150, −0.0750, 0) → (0.145, −0.0730, 0) (front end).
- Connections: bulbus (behind); afferent 3+4 trunk at x 0.177, afferent 2 at x 0.162, afferent 1 at x 0.150 (paired branches). The front end stops at afferent 1 (in teleosts the ventral aorta ends at the first arch).

**`afferent_branchial`** (`_l`, `_r`). Each afferent branchial artery (ABA) has two segments: a short connection from the ventral aorta, then a run **up along its gill arch**. Along the arch it sits on the **outer (lateral) face of the arch bar, 0.002 outward of the bar centreline, at the filament bases**. It tapers as it gives blood to the filaments.
- Afferent 1: (0.150, −0.0750, +0.003 | 0.06) → (0.155, −0.068, +0.015 | 0.29) → (0.162, −0.060, +0.025 | 0.47) → lower end of arch 1 at (0.168, −0.053, +0.030 | 0.56), then up arch 1 to its top (C-2.1).
- Afferent 2: (0.162, −0.0800, +0.003 | 0.06) → (0.168, −0.077, +0.012 | 0.22) → (0.176, −0.074, +0.020 | 0.36) → lower end of arch 2 at (0.182, −0.070, +0.026 | 0.47), then up arch 2.
- Afferent 3 and 4 share a short trunk (common in teleosts): (0.177, −0.0855, +0.003 | 0.05) → (0.183, −0.0895, +0.012 | 0.21). Then:
  - afferent 3: → (0.190, −0.089, +0.018 | 0.32) → lower end of arch 3 at (0.195, −0.087, +0.022 | 0.38), then up arch 3;
  - afferent 4: → (0.194, −0.096, +0.018 | 0.31) → (0.203, −0.101, +0.020 | 0.34) → lower end of arch 4 at (0.209, −0.104, +0.021 | 0.35), then up arch 4. Afferent 4 passes **lateral to** the bulbus and in front of the ventricle (built ventricle front at x 0.2015, Y ≤ 0.011). Keep a gap of at least 0.002.
- Upper end: each ABA ends, blind and pointed, at the top filament base of its arch.

**`efferent_branchial`** (`_l`, `_r`). Each efferent branchial artery (EBA) runs **along the arch on the inner (medial) face of the bar, 0.002 inward of the bar centreline**, from the lowest filament base to the top of the arch. It widens upward. At the top it continues as an **epibranchial artery** that turns medially to the **aortic root (lateral dorsal aorta)**. The left and right aortic roots unite at (0.222, +0.029, 0) to form `dorsal_aorta`. The **carotid artery** leaves the front of each aortic root and runs forward under the skull floor to the brain. I put the epibranchial arteries, aortic roots and carotids in this object, because they are paired and carry the same oxygen-rich blood (see C-8).
- Epibranchial 1: top of arch 1 (0.196, +0.051, +0.030 | 0.52) → (0.192, +0.040, +0.022 | 0.38) → (0.186, +0.030, +0.014 | 0.25) → aortic root at (0.182, +0.026, +0.012 | 0.22).
- Epibranchial 2: (0.217, +0.054, +0.031 | 0.51) → (0.214, +0.045, +0.025 | 0.41) → (0.211, +0.036, +0.018 | 0.30) → root at (0.208, +0.029, +0.012 | 0.20).
- Epibranchial 3: (0.239, +0.059, +0.034 | 0.54) → (0.232, +0.049, +0.027 | 0.43) → (0.222, +0.038, +0.020 | 0.33) → root at (0.214, +0.029, +0.010 | 0.17).
- Epibranchial 4: (0.260, +0.065, +0.038 | 0.58) → (0.247, +0.053, +0.031 | 0.48) → (0.234, +0.040, +0.026 | 0.42) → (0.224, +0.033, +0.018 | 0.29) → root at (0.218, +0.029, +0.006 | 0.10). It runs above and lateral to the front of the head-kidney lobe; keep a gap of at least 0.001.
- Aortic root (lateral dorsal aorta): (0.180, +0.026, +0.012 | 0.22) → (0.196, +0.027, +0.012 | 0.21) → (0.208, +0.029, +0.012 | 0.20) → (0.215, +0.028, +0.008 | 0.13) → union with the right root at (0.222, +0.029, 0). It lies under the skull floor (built `skull` underside at y +0.032 to +0.040 here), above the pharynx roof and the upper pharyngeal plates (y −0.0035), and medial to the anterior cardinal vein (Y 0.024).
- Carotid: from the aortic root (0.196, +0.027, +0.012 | 0.21) → (0.170, +0.028, +0.010 | 0.19) → (0.146, +0.031, +0.006 | 0.12) → blind end at the skull floor, under the hypothalamus, at (0.132, +0.033, +0.005 | 0.10). The real internal carotid enters the braincase through an opening in its floor. Particles of `blood_head` jump into `brain` at that point (C-3).
- Connections: filaments of `gill` (all along the arch), `dorsal_aorta`, and the head and brain through the carotid.

**`dorsal_aorta`.** A single median vessel from the union of the aortic roots, back along the midline **directly under the vertebral centra** (gap ≥ 0.001 to the centra). In the trunk it lies in a groove on top of the kidney; from x 0.555 it runs **inside the haemal arches** as the caudal artery, above the caudal vein. Centre line = centrum bottom − 0.001 − radius.
- Route: (0.222, +0.0290) → (0.232, +0.0320) between the head-kidney lobes → (0.245, +0.0370) → (0.260, +0.0410) → (0.300, +0.0425) → (0.375, +0.0385) → (0.450, +0.0325) → (0.525, +0.0265) → (0.570, +0.0225) → (0.625, +0.0165) → (0.700, +0.0075) → (0.760, +0.0015) → (0.810, −0.0025) → blind end at (0.834, −0.0045), just in front of the hypural plate. All Y 0.
- **Gut (coeliacomesenteric) artery** (same object): leaves the underside of the aorta at (0.256, +0.040, 0) → (0.262, +0.029, 0) through a notch at the front of the trunk kidney → (0.268, +0.017, −0.002) in front of the swim bladder (swim bladder front x 0.2755) and behind the end of the oesophagus → (0.273, +0.005, −0.010) on the right of the stomach entrance → (0.282, −0.008, −0.015 | 0.22) → (0.292, −0.020, −0.019 | 0.28) → ends on the hepatic loop of `intestine` at about (0.300, −0.028, −0.022 | 0.32). Optional short branch to the stomach, ending at the stomach wall near (0.300, −0.012, +0.012).
- Checked clearances against the built centra: top of the vessel ≥ 0.001 below the centrum at x 0.30, 0.525, 0.60, 0.70, 0.79 and 0.83.
- Connections: `efferent_branchial` (front), the head kidney lobes (beside it), the trunk kidney (below it), `intestine` (gut artery). The capillary turn at the tail tip leads into the caudal vein (`cardinal_veins`).

**`cardinal_veins`** (one object). Four pieces per side, plus the median caudal vein:
- **Caudal vein** (median, inside the haemal arches, below the caudal artery, gap ≥ 0.0008): (0.836, −0.0085) → (0.780, −0.0045) → (0.700, +0.0030) → (0.625, +0.0120) → (0.565, +0.0180) → it enters the back of the trunk kidney at (0.548, +0.0195). All Y 0. Check the haemal arches of `vertebral_column`: the canal must hold both the artery and the vein (about 0.0085 tall at x 0.60). If it can't, enlarge the arch rather than shrink the vessels below 0.0022.
- **Posterior cardinal vein** (left and right, **inside the trunk kidney**, see allowed overlap 1): (0.548, +0.0195, +0.002 | 0.03) → (0.530, +0.0220, +0.006 | 0.10) → (0.450, +0.0280, +0.008 | 0.12) → (0.375, +0.0340, +0.008 | 0.11) → (0.300, +0.0390, +0.008 | 0.12) → (0.262, +0.0370, +0.010 | 0.15) → through the head-kidney lobe (0.249, +0.0280, +0.015 | 0.23) → junction (0.241, +0.0150, +0.023 | 0.36). Optional: make the **right** vein 0.0036 and the left 0.0028. In many teleosts the right posterior cardinal is the larger one (general teleost anatomy, est. for tilapia).
- **Anterior cardinal vein** (left and right): from behind the eye, beside the skull base, (0.125, +0.032, +0.022 | 0.47) → (0.150, +0.029, +0.024 | 0.47) → (0.180, +0.028, +0.024 | 0.43) → (0.210, +0.022, +0.025 | 0.42) → (0.225, +0.019, +0.024 | 0.39) → junction (0.241, +0.015, +0.023 | 0.36). It lies outside the built skull (skull half-width ≤ 0.0215 here), medial to the gill arches, and lateral to the aortic root and the head kidney (moved lobe ends at Y 0.019, see C-8).
- **Duct of Cuvier** (common cardinal vein, left and right): from the junction it runs down the front face of the transverse septum, behind the gill chamber and in front of the liver: (0.241, +0.015, +0.023 | 0.36) → (0.243, 0.000, +0.029 | 0.46) → (0.244, −0.020, +0.030 | 0.47) → (0.244, −0.040, +0.026 | 0.41) → (0.243, −0.055, +0.019 | 0.30) → into the **left (or right) horn of `sinus_venosus`** at (0.242, −0.064, +0.012 | 0.19). Liver front x 0.2525: gap ≥ 0.006. Built atrium back x ≤ 0.236: gap ≥ 0.004.
- Connections: caudal vein ← tail; posterior cardinal ← kidney (and caudal vein); anterior cardinal ← head and brain; duct of Cuvier → sinus venosus.

**`hepatic_portal_vein`.** It collects blood from the intestine and runs forward in the midline gap between the left (proximal) and right (distal) intestinal coils (the coils sit at Y +0.005 to +0.040 and −0.005 to −0.040), then under the stomach's fundus into the liver. Branches over the coils are optional (2–3 short twigs of 0.002 lying on the coil surfaces).
- Route: (0.478, −0.094, 0) → (0.470, −0.090, 0) → (0.445, −0.085, 0) → (0.420, −0.080, −0.002) → (0.395, −0.078, −0.004) → (0.370, −0.080, −0.005) → (0.350, −0.083, −0.004) → it enters the liver at (0.338, −0.084, −0.002) and ends 0.010 inside it.
- This region is crowded (coils, gastric loop, fundus, left liver lobe, spleen). The **order** is what matters: intestine → this vein → liver. Move the vein by up to ±0.008 in y or Y to find the gap, and do not shrink it below 0.0025.
- Connections: `intestine` (behind), `liver` (front).

**`hepatic_vein`.** It leaves the front of the liver and crosses the transverse septum to the **back face of `sinus_venosus`**: (0.280, −0.072, 0), starting inside the liver → (0.265, −0.070, 0) → (0.2525, −0.070, 0) (liver front) → (0.2468, −0.071, 0), touching the sinus venosus (built back face at x 0.2472). Real fish have 1–2 hepatic veins; one median vessel is enough.

## C-2. Gill arches, buccal cavity and opercular cavity

### C-2.1 `gill_arches` (`gill_arches_l`, `gill_arches_r`; layer `skeleton`)

- **4 arches per side**, standard for bony fishes (the 5th arch has no gills, and in cichlids it forms the lower pharyngeal jaw, which is already in `skull`).
- Each arch has 3 parts:
  1. the **lateral bar** (ceratobranchial below + epibranchial above, meeting at the angle of the "<") that carries the filaments;
  2. an **upper limb** that turns medially to the pharynx roof (pharyngobranchial);
  3. a **lower limb** that turns medially to the floor (hypobranchial), joining a median **basibranchial rod**.
- **Lateral bar = the filament-base line of the existing `gill` arch, offset 0.0025 deeper.** The built gill's arch strip lies at depth `dbase + 0.0025` under the skin, with `dbase` = 0.016, 0.0135, 0.0105 and 0.0065 for arches 1–4 (`ARCHES` in `build_tilapia.py`). The bar follows these base points (computed from `OP_R` and the `ARCHES` gaps; top → bottom):

| Arch | Base points (x, y), top → bottom | Depth under skin | Approx. Y / f at mid-arch |
|---|---|---|---|
| 1 | (0.196, +0.051) (0.193, +0.033) (0.188, +0.017) (0.183, 0.000) (0.178, −0.017) (0.172, −0.035) (0.168, −0.052) | 0.0185 | 0.037 / 0.65 |
| 2 | (0.217, +0.056) (0.215, +0.034) (0.210, +0.014) (0.204, −0.006) (0.198, −0.026) (0.191, −0.047) (0.182, −0.070) | 0.0160 | 0.042 / 0.71 |
| 3 | (0.239, +0.061) (0.237, +0.036) (0.232, +0.011) (0.225, −0.012) (0.218, −0.034) (0.210, −0.058) (0.195, −0.087) | 0.0130 | 0.048 / 0.78 |
| 4 | (0.260, +0.067) (0.259, +0.037) (0.253, +0.008) (0.247, −0.017) (0.238, −0.043) (0.228, −0.070) (0.209, −0.104) | 0.0090 | 0.055 / 0.85 |

  The existing `gill` object already contains a thin arch strip under its filaments. Either delete that strip from `gill`, or put `gill_arches` 0.0015 deeper than the strip to avoid z-fighting (see C-8).
- **Upper limbs** (from the top base point, medially and down; end knob 0.004):
  - arch 1: → (0.193, +0.038, +0.022) → (0.190, +0.012, +0.013)
  - arch 2: → (0.212, +0.040, +0.024) → (0.200, +0.010, +0.013)
  - arch 3: → (0.232, +0.044, +0.029) → (0.208, +0.009, +0.013)
  - arch 4: → (0.250, +0.048, +0.033) → (0.226, +0.020, +0.030) → (0.214, +0.008, +0.013)
  All ends lie above the upper pharyngeal plates (built at x 0.186–0.204, y −0.0035, Y ±0.0075), below the aortic roots (y +0.026–0.029) and medial to the anterior cardinal vein. The limbs pass **under** the epibranchial arteries, which run above them on the same course.
- **Lower limbs** (from the bottom base point, medially to the basibranchial):
  - arch 1: → (0.160, −0.060, +0.012) → (0.155, −0.062, 0)
  - arch 2: → (0.172, −0.064, +0.010) → (0.168, −0.062, 0)
  - arch 3: → (0.188, −0.072, +0.012) → (0.182, −0.063, 0)
  - arch 4: → (0.203, −0.084, +0.018) → (0.196, −0.068, +0.008) → (0.192, −0.064, 0). It stays in front of the built atrium (front x 0.206) and lateral to the bulbus.
- **Basibranchial rod** (median, shared by both sides: put it in `gill_arches_l` only): (0.150, −0.061, 0) → (0.195, −0.064, 0), diameter 0.003. The ventral aorta runs under it (gap ≥ 0.008) and the lower pharyngeal jaw sits above and behind it.
- Gill rakers: not modelled.
- Bones: head bone (rigid). The arches must **not** follow the operculum in `breathe`.

**Where the arteries run on each arch** (simplified, after the general teleost pattern in Olson 2002 and Evans et al. 1999, 2005; no tilapia-specific description found). Both branchial arteries lie in the groove of the arch, on the side facing the filaments. The **afferent** artery is on the outer side, nearer the filament bases; it brings O2-poor blood up the arch and sends one **afferent filament artery** into each filament. The **efferent** artery lies alongside it, slightly deeper (closer to the bone). It collects O2-rich blood from the **efferent filament arteries** and carries it up and out of the arch. In both vessels blood flows **upward** (from the throat end to the top of the arch).
- In the model: ABA centre = bar centre + 0.002 toward the filaments (lateral); EBA centre = bar centre − 0.002 (medial). Both end 0.003 short of the bar ends, except that the EBA continues as the epibranchial artery.
- Inside a filament (not modelled, used for the countercurrent inset), water crosses the lamellae from the **pharyngeal (inner) side to the opercular (outer) side**. Blood crosses each lamella in the **opposite direction**: it enters from the afferent filament artery and leaves through the efferent filament artery, which lies along the filament edge nearer the water's entry (Evans et al. 1999 fig. 1b; Sadava et al., *Life* 11e §48.2). The exact edge is drawn differently in different textbooks, so treat it as (simplified).

### C-2.2 `buccal_cavity` (median, see-through)

The space inside the mouth and pharynx where water collects before it is pushed across the gills. It is a closed mesh, lofted through these sections (centre on the midline; half-width = lateral half-width at the widest height):

| x | y top | y bottom | half-width | Notes |
|---|---|---|---|---|
| 0.010 | −0.003 | −0.016 | 0.006 | Just inside the lips; the front face is the mouth opening. Weight the floor to the jaw bone, the roof to the head |
| 0.030 | +0.004 | −0.027 | 0.013 | |
| 0.060 | +0.010 | −0.040 | 0.019 | Inside the jaw hinges (0.060, −0.035) |
| 0.090 | +0.013 | −0.050 | 0.023 | Below the eyes (eye bottom y +0.0155) |
| 0.120 | +0.018 | −0.056 | 0.027 | Under the skull floor (y +0.032) |
| 0.150 | +0.020 | −0.057 | 0.030 | Above the basibranchial rod (top y −0.0595) |
| 0.180 | +0.018 | −0.055 | 0.032 | Lateral pockets reach the inner face of arch 1 |
| 0.205 | +0.012 | −0.050 | 0.034 | Behind x 0.181, cut out a midline notch for the pharyngeal jaws: no cavity below y −0.031 within Y ±0.014, nor above y −0.007 within Y ±0.012. The midline joins the oesophagus at x 0.2105 |
| 0.225 | +0.008 | −0.040 | pocket Y 0.012–0.036 | Two lateral pockets only (the oesophagus is on the midline). Top below the anterior cardinal vein |
| 0.238 | +0.004 | −0.030 | pocket Y 0.020–0.038 | Rounded end cap, in front of the duct of Cuvier (x 0.241) |

- Lateral rule: the cavity wall stays **0.002 medial to the `gill_arches` bars** (and therefore inside the filaments). Where a section value would cross a bar, use the bar.
- Volume as built from these sections ≈ **4 × 10⁻⁴ TL³ ≈ 2 % of body volume** (est.). In a 25 cm, ~300 g fish that is about 6 mL.
- **Shape keys for breathing** (driven by the same curve as `breathe`, so they can be keyed into `breathe`): `expand` = sections from x 0.06 back gain +15 % in depth (floor lowered; this is the hyoid/branchiostegal floor dropping) and +8 % in half-width. Key `expand` = 1 at t = 1.8–2.0/0.0 s and 0 at t = 0.9–1.1 s (C-5). Optional; the particles carry the story without it.

### C-2.3 `opercular_cavity` (`_l`, `_r`, see-through)

The space between the outer surface of the gill sieve (filament tips) and the inner surface of the operculum, open to the outside at the operculum's free edge.
- **Outer wall:** the inner surface of `operculum` (operculum outer offset −0.0010, as built) moved a further 0.0005 inward. Outline = the operculum patch, from just behind the preopercle bar (front edge `OP_F` + 0.012) to the free edge `OP_R`. Upper limit y +0.095, lower limit along the branchiostegal margin.
- **Inner wall:** a smooth sheet through the filament **tips** of arches 1–4 (built tip depths 0.011, 0.0085, 0.0055 and 0.0024 under the skin), offset 0.0005 outward. Ahead of arch 1, it meets the outer wall in a rounded edge.
- **Skinning:** outer-wall vertices 100 % to the operculum bone; inner-wall vertices 100 % to the head bone. The cavity therefore **grows when the operculum swings out** in `breathe`. At rest it is a thin lens (0.001–0.008 thick, thinnest at the back). At t = 1.0 s (cover fully open, 18°) it is roughly 4–6 × larger.
- Volume (est., per side): ≈ 0.6 × 10⁻⁴ TL³ at rest, ≈ 3 × 10⁻⁴ TL³ fully open.
- **Teaching simplification:** in a real fish the opercular cavity expands *before* the opercular valve opens (suction phase), and shrinks while water leaves. Our `breathe` combines "cover swings out" with "slit opens", so the model's cavity is largest while water leaves. That is acceptable for ม.ต้น and ม.ปลาย and is explained in the content as two pumps working in turn (C-5).

## C-3. Flow paths (waypoints)

- The tables give **control points in flow order**. For the empties `path_<path_id>_<NN>`, fit a smooth curve (Catmull-Rom) through them and **resample so that consecutive empties are ≤ 0.02 TL apart** (spec section 2). The long paths `blood_trunk` and `blood_gut` need resampling; the others are already within or close to it. Then renumber from `00`. The "sits in" column is the part that each control point (and the resampled points next to it) belongs to. Use it to pick the parent bone.
- `_r` paths: mirror Y (and f). Paths without a side (`blood_heart`, `blood_head`, `blood_trunk`, `blood_gut`) are drawn through the **left** veins and left aortic root, which face the default camera.
- Points marked **(snap)** should be moved to the nearest point on that part's centre line (the intestine coils are complex), keeping the order.
- `blood_to_gills_*` and `blood_from_gills_*` use **arch 2** as the representative arch. The other three arches have the same pattern (C-8 proposes optional per-arch paths).
- Water points in the opercular cavity are given for the **open** pose (t = 1.0 s). Parent them with 50 % operculum bone + 50 % head bone so they sit inside the cavity as it opens and closes.
- The **gas exchange** happens between the last point of `blood_to_gills_*` and the first point of `blood_from_gills_*`: both lie in the same filament. That is where particle colour should jump from O2-poor to O2-rich.

#### `blood_heart`

| NN | x | y | Y | f | sits in | note |
|---|---|---|---|---|---|---|
| 00 | 0.2420 | -0.0720 | +0.000 | +0.00 | `sinus_venosus` | centre; the veins arrive here |
| 01 | 0.2370 | -0.0710 | +0.004 | +0.06 | `sinus_venosus` | sinoatrial opening |
| 02 | 0.2290 | -0.0720 | +0.008 | +0.13 | `atrium` |  |
| 03 | 0.2190 | -0.0740 | +0.009 | +0.15 | `atrium` |  |
| 04 | 0.2110 | -0.0810 | +0.006 | +0.10 | `atrium` | atrioventricular opening |
| 05 | 0.2140 | -0.0930 | +0.002 | +0.03 | `ventricle` |  |
| 06 | 0.2220 | -0.1030 | +0.000 | +0.00 | `ventricle` | near the apex |
| 07 | 0.2110 | -0.1010 | +0.000 | +0.00 | `ventricle` |  |
| 08 | 0.2030 | -0.0950 | +0.000 | +0.00 | `ventricle` | outflow valve (short conus) |
| 09 | 0.1930 | -0.0910 | +0.000 | +0.00 | `bulbus_arteriosus` |  |
| 10 | 0.1810 | -0.0870 | +0.000 | +0.00 | `bulbus_arteriosus` | front tip |

11 control points, length ≈ 0.107 TL, largest gap 0.013 TL.

#### `blood_to_gills_l`

| NN | x | y | Y | f | sits in | note |
|---|---|---|---|---|---|---|
| 00 | 0.1810 | -0.0870 | +0.000 | +0.00 | `bulbus_arteriosus` | front tip |
| 01 | 0.1720 | -0.0840 | +0.000 | +0.00 | `ventral_aorta` |  |
| 02 | 0.1620 | -0.0800 | +0.000 | +0.00 | `ventral_aorta` | branch point of afferent artery 2 |
| 03 | 0.1680 | -0.0770 | +0.012 | +0.22 | `afferent_branchial` | afferent 2 leaves the aorta |
| 04 | 0.1760 | -0.0740 | +0.020 | +0.36 | `afferent_branchial` |  |
| 05 | 0.1820 | -0.0700 | +0.026 | +0.47 | `afferent_branchial` | enters the lower end of arch 2 |
| 06 | 0.1870 | -0.0580 | +0.031 | +0.55 | `afferent_branchial` | along arch 2 |
| 07 | 0.1910 | -0.0470 | +0.034 | +0.59 | `afferent_branchial` |  |
| 08 | 0.1950 | -0.0360 | +0.036 | +0.62 | `afferent_branchial` |  |
| 09 | 0.1980 | -0.0260 | +0.038 | +0.65 | `afferent_branchial` |  |
| 10 | 0.2010 | -0.0160 | +0.039 | +0.66 | `afferent_branchial` |  |
| 11 | 0.2040 | -0.0060 | +0.040 | +0.68 | `afferent_branchial` | mid-arch |
| 12 | 0.2110 | -0.0080 | +0.043 | +0.72 | `gill` | into a filament of arch 2 (lamellae) |
| 13 | 0.2180 | -0.0100 | +0.045 | +0.74 | `gill` | half-way along the filament |

14 control points, length ≈ 0.140 TL, largest gap 0.014 TL.

#### `blood_from_gills_l`

| NN | x | y | Y | f | sits in | note |
|---|---|---|---|---|---|---|
| 00 | 0.2180 | -0.0060 | +0.045 | +0.74 | `gill` | filament of arch 2, returning |
| 01 | 0.2100 | -0.0020 | +0.041 | +0.68 | `gill` | filament base |
| 02 | 0.2070 | +0.0040 | +0.040 | +0.67 | `efferent_branchial` | efferent 2 on arch 2 |
| 03 | 0.2100 | +0.0140 | +0.039 | +0.65 | `efferent_branchial` |  |
| 04 | 0.2130 | +0.0240 | +0.038 | +0.63 | `efferent_branchial` |  |
| 05 | 0.2150 | +0.0340 | +0.037 | +0.61 | `efferent_branchial` |  |
| 06 | 0.2160 | +0.0450 | +0.034 | +0.56 | `efferent_branchial` |  |
| 07 | 0.2170 | +0.0540 | +0.031 | +0.51 | `efferent_branchial` | top of arch 2 |
| 08 | 0.2140 | +0.0450 | +0.025 | +0.41 | `efferent_branchial` | epibranchial artery turns medially |
| 09 | 0.2110 | +0.0360 | +0.018 | +0.30 | `efferent_branchial` |  |
| 10 | 0.2080 | +0.0290 | +0.012 | +0.20 | `efferent_branchial` | joins the left aortic root (lateral dorsal aorta) |
| 11 | 0.2150 | +0.0280 | +0.008 | +0.13 | `efferent_branchial` |  |
| 12 | 0.2220 | +0.0290 | +0.000 | +0.00 | `dorsal_aorta` | left and right roots unite |
| 13 | 0.2320 | +0.0320 | +0.000 | +0.00 | `dorsal_aorta` | between the head-kidney lobes |
| 14 | 0.2450 | +0.0370 | +0.000 | +0.00 | `dorsal_aorta` |  |
| 15 | 0.2600 | +0.0410 | +0.000 | +0.00 | `dorsal_aorta` | under the first vertebrae |

16 control points, length ≈ 0.160 TL, largest gap 0.016 TL.

#### `blood_head`

| NN | x | y | Y | f | sits in | note |
|---|---|---|---|---|---|---|
| 00 | 0.2080 | +0.0290 | +0.012 | +0.20 | `efferent_branchial` | left aortic root |
| 01 | 0.1960 | +0.0270 | +0.012 | +0.21 | `efferent_branchial` | carotid artery (part of the efferent_branchial object) |
| 02 | 0.1830 | +0.0270 | +0.011 | +0.20 | `efferent_branchial` | carotid |
| 03 | 0.1700 | +0.0280 | +0.010 | +0.19 | `efferent_branchial` | carotid |
| 04 | 0.1570 | +0.0290 | +0.008 | +0.15 | `efferent_branchial` | carotid |
| 05 | 0.1460 | +0.0310 | +0.006 | +0.12 | `efferent_branchial` | carotid at the skull-floor opening |
| 06 | 0.1500 | +0.0440 | +0.004 | +0.08 | `brain` | under the hypothalamus |
| 07 | 0.1620 | +0.0550 | +0.006 | +0.11 | `brain` | optic lobe (capillaries) |
| 08 | 0.1760 | +0.0600 | +0.008 | +0.15 | `brain` | optic lobe and cerebellum |
| 09 | 0.1860 | +0.0520 | +0.012 | +0.21 | `brain` | back of the brain, leaving |
| 10 | 0.1830 | +0.0400 | +0.019 | +0.34 | `cardinal_veins` | vein through the skull wall (particles may cross bone here) |
| 11 | 0.1800 | +0.0280 | +0.024 | +0.43 | `cardinal_veins` | left anterior cardinal vein |
| 12 | 0.1950 | +0.0240 | +0.025 | +0.43 | `cardinal_veins` |  |
| 13 | 0.2100 | +0.0220 | +0.025 | +0.42 | `cardinal_veins` |  |
| 14 | 0.2250 | +0.0190 | +0.024 | +0.39 | `cardinal_veins` |  |
| 15 | 0.2400 | +0.0150 | +0.023 | +0.36 | `cardinal_veins` | meets the posterior cardinal; the duct of Cuvier begins |
| 16 | 0.2430 | +0.0000 | +0.029 | +0.46 | `cardinal_veins` | duct of Cuvier |
| 17 | 0.2440 | -0.0180 | +0.030 | +0.47 | `cardinal_veins` |  |
| 18 | 0.2440 | -0.0360 | +0.027 | +0.42 | `cardinal_veins` |  |
| 19 | 0.2430 | -0.0520 | +0.020 | +0.31 | `cardinal_veins` |  |
| 20 | 0.2420 | -0.0640 | +0.012 | +0.19 | `cardinal_veins` | enters the left horn of the sinus venosus |
| 21 | 0.2420 | -0.0710 | +0.004 | +0.06 | `sinus_venosus` |  |

22 control points, length ≈ 0.306 TL, largest gap 0.018 TL.

#### `blood_trunk`

| NN | x | y | Y | f | sits in | note |
|---|---|---|---|---|---|---|
| 00 | 0.2600 | +0.0410 | +0.000 | +0.00 | `dorsal_aorta` |  |
| 01 | 0.3000 | +0.0425 | +0.000 | +0.00 | `dorsal_aorta` | in the groove on top of the trunk kidney |
| 02 | 0.3400 | +0.0410 | +0.000 | +0.00 | `dorsal_aorta` |  |
| 03 | 0.3750 | +0.0385 | +0.000 | +0.00 | `dorsal_aorta` |  |
| 04 | 0.4500 | +0.0325 | +0.000 | +0.00 | `dorsal_aorta` |  |
| 05 | 0.5250 | +0.0265 | +0.000 | +0.00 | `dorsal_aorta` |  |
| 06 | 0.5700 | +0.0225 | +0.000 | +0.00 | `dorsal_aorta` | caudal artery from here on, inside the haemal arches |
| 07 | 0.6250 | +0.0165 | +0.000 | +0.00 | `dorsal_aorta` |  |
| 08 | 0.7000 | +0.0075 | +0.000 | +0.00 | `dorsal_aorta` |  |
| 09 | 0.7600 | +0.0015 | +0.000 | +0.00 | `dorsal_aorta` |  |
| 10 | 0.8100 | -0.0025 | +0.000 | +0.00 | `dorsal_aorta` |  |
| 11 | 0.8340 | -0.0045 | +0.000 | +0.00 | `dorsal_aorta` | end of the caudal artery |
| 12 | 0.8360 | -0.0065 | +0.000 | +0.00 | `cardinal_veins` | capillary turn in the tail |
| 13 | 0.8260 | -0.0085 | +0.000 | +0.00 | `cardinal_veins` | start of the caudal vein |
| 14 | 0.7800 | -0.0045 | +0.000 | +0.00 | `cardinal_veins` | caudal vein |
| 15 | 0.7000 | +0.0030 | +0.000 | +0.00 | `cardinal_veins` |  |
| 16 | 0.6250 | +0.0120 | +0.000 | +0.00 | `cardinal_veins` |  |
| 17 | 0.5650 | +0.0180 | +0.000 | +0.00 | `cardinal_veins` | caudal vein enters the back of the kidney |
| 18 | 0.5300 | +0.0220 | +0.006 | +0.10 | `cardinal_veins` | left posterior cardinal vein, inside the kidney |
| 19 | 0.4500 | +0.0280 | +0.008 | +0.12 | `cardinal_veins` | inside the kidney |
| 20 | 0.3750 | +0.0340 | +0.008 | +0.11 | `cardinal_veins` | inside the kidney |
| 21 | 0.3000 | +0.0390 | +0.008 | +0.12 | `cardinal_veins` | inside the kidney |
| 22 | 0.2620 | +0.0370 | +0.010 | +0.15 | `cardinal_veins` | inside the kidney |
| 23 | 0.2490 | +0.0280 | +0.015 | +0.23 | `cardinal_veins` | through the head kidney |
| 24 | 0.2410 | +0.0150 | +0.023 | +0.36 | `cardinal_veins` | duct of Cuvier begins |
| 25 | 0.2430 | +0.0000 | +0.029 | +0.46 | `cardinal_veins` | duct of Cuvier |
| 26 | 0.2440 | -0.0250 | +0.029 | +0.46 | `cardinal_veins` |  |
| 27 | 0.2430 | -0.0500 | +0.021 | +0.33 | `cardinal_veins` |  |
| 28 | 0.2420 | -0.0640 | +0.012 | +0.19 | `cardinal_veins` | enters the sinus venosus |
| 29 | 0.2420 | -0.0710 | +0.004 | +0.06 | `sinus_venosus` |  |

30 control points, length ≈ 1.285 TL, largest gap 0.080 TL.

#### `blood_gut`

| NN | x | y | Y | f | sits in | note |
|---|---|---|---|---|---|---|
| 00 | 0.2450 | +0.0370 | +0.000 | +0.00 | `dorsal_aorta` |  |
| 01 | 0.2560 | +0.0400 | +0.000 | +0.00 | `dorsal_aorta` | the gut (coeliacomesenteric) artery leaves the aorta |
| 02 | 0.2620 | +0.0290 | +0.000 | +0.00 | `dorsal_aorta` | gut artery, through a notch at the front of the trunk kidney |
| 03 | 0.2680 | +0.0170 | -0.002 | -0.03 | `dorsal_aorta` | gut artery, in front of the swim bladder |
| 04 | 0.2730 | +0.0050 | -0.010 | -0.15 | `dorsal_aorta` | gut artery, right of the stomach entrance |
| 05 | 0.2820 | -0.0080 | -0.015 | -0.22 | `dorsal_aorta` | gut artery in the mesentery |
| 06 | 0.2920 | -0.0200 | -0.019 | -0.28 | `dorsal_aorta` | gut artery |
| 07 | 0.3000 | -0.0300 | -0.024 | -0.35 | `intestine` | hepatic loop (snap to the nearest intestine centreline point) |
| 08 | 0.3300 | -0.0580 | -0.030 | -0.43 | `intestine` | hepatic loop (snap) |
| 09 | 0.4000 | -0.0950 | -0.028 | -0.41 | `intestine` | distal coil, outer turn (snap) |
| 10 | 0.4550 | -0.1200 | -0.020 | -0.30 | `intestine` | distal coil (snap) |
| 11 | 0.4850 | -0.0900 | -0.012 | -0.19 | `intestine` | distal coil (snap) |
| 12 | 0.4700 | -0.0900 | +0.000 | +0.00 | `hepatic_portal_vein` | starts in the midline gap between the two coils |
| 13 | 0.4450 | -0.0850 | +0.000 | +0.00 | `hepatic_portal_vein` |  |
| 14 | 0.4200 | -0.0800 | -0.002 | -0.03 | `hepatic_portal_vein` |  |
| 15 | 0.3950 | -0.0780 | -0.004 | -0.06 | `hepatic_portal_vein` |  |
| 16 | 0.3700 | -0.0800 | -0.005 | -0.07 | `hepatic_portal_vein` |  |
| 17 | 0.3500 | -0.0830 | -0.004 | -0.06 | `hepatic_portal_vein` | enters the liver |
| 18 | 0.3300 | -0.0810 | -0.001 | -0.01 | `liver` | portal branches and sinusoids |
| 19 | 0.3100 | -0.0770 | +0.000 | +0.00 | `liver` |  |
| 20 | 0.2900 | -0.0740 | +0.000 | +0.00 | `liver` |  |
| 21 | 0.2700 | -0.0710 | +0.000 | +0.00 | `liver` | the hepatic vein starts |
| 22 | 0.2580 | -0.0700 | +0.000 | +0.00 | `hepatic_vein` |  |
| 23 | 0.2500 | -0.0700 | +0.000 | +0.00 | `hepatic_vein` | through the transverse septum |
| 24 | 0.2455 | -0.0710 | +0.000 | +0.00 | `sinus_venosus` | enters the back of the sinus venosus |
| 25 | 0.2420 | -0.0720 | +0.000 | +0.00 | `sinus_venosus` |  |

26 control points, length ≈ 0.574 TL, largest gap 0.079 TL.

#### `water_l`

| NN | x | y | Y | f | sits in | note |
|---|---|---|---|---|---|---|
| 00 | -0.0100 | -0.0100 | +0.000 | +0.00 | (outside) | in front of the open mouth |
| 01 | 0.0040 | -0.0100 | +0.000 | +0.00 | `mouth` | between the lips |
| 02 | 0.0200 | -0.0120 | +0.002 | +0.13 | `buccal_cavity` |  |
| 03 | 0.0400 | -0.0160 | +0.005 | +0.21 | `buccal_cavity` |  |
| 04 | 0.0600 | -0.0190 | +0.008 | +0.25 | `buccal_cavity` |  |
| 05 | 0.0800 | -0.0210 | +0.010 | +0.27 | `buccal_cavity` |  |
| 06 | 0.1000 | -0.0220 | +0.012 | +0.29 | `buccal_cavity` |  |
| 07 | 0.1200 | -0.0210 | +0.015 | +0.33 | `buccal_cavity` |  |
| 08 | 0.1400 | -0.0190 | +0.018 | +0.37 | `buccal_cavity` |  |
| 09 | 0.1600 | -0.0160 | +0.022 | +0.42 | `buccal_cavity` |  |
| 10 | 0.1780 | -0.0130 | +0.027 | +0.49 | `buccal_cavity` | pharynx, lateral pocket |
| 11 | 0.1950 | -0.0110 | +0.032 | +0.55 | `buccal_cavity` | against the inner face of arches 2 and 3 |
| 12 | 0.2100 | -0.0110 | +0.037 | +0.62 | `gill_arches` | gill slit between arch 2 and arch 3 |
| 13 | 0.2190 | -0.0100 | +0.044 | +0.72 | `gill` | between the filaments, across the lamellae |
| 14 | 0.2300 | -0.0090 | +0.050 | +0.80 | `opercular_cavity` | behind the gill sieve |
| 15 | 0.2450 | -0.0090 | +0.054 | +0.85 | `opercular_cavity` |  |
| 16 | 0.2600 | -0.0100 | +0.058 | +0.89 | `opercular_cavity` |  |
| 17 | 0.2730 | -0.0110 | +0.061 | +0.91 | `opercular_cavity` | under the rear edge of the operculum |
| 18 | 0.2840 | -0.0120 | +0.072 | +1.06 | (outside) | out through the opercular slit |
| 19 | 0.2980 | -0.0130 | +0.080 | +1.16 | (outside) | beside the body; fade out here |

20 control points, length ≈ 0.326 TL, largest gap 0.021 TL.

## C-4. Heartbeat timing (action `heartbeat`, 1.0 s loop)

**Real heart rate.** Resting Nile tilapia at 26 °C (450–500 g fish, ECG electrodes): **about 41–45 beats min⁻¹** (Gyamfi et al. 2024: control 44.7 ± 4.0 and 40.9 ± 12.5 bpm). A swimming study measured a resting rate of 46.75 ± 1.13 bpm, rising at higher swimming speeds. Heart rate rises with temperature (Maricondi-Massari et al. 1998, fish acclimated to 15 and 35 °C) and is higher in small fish and during activity. **Use "about 40–60 beats per minute at rest at 25–30 °C, faster when active, warmer or small"** in the content. The upper value of 60 is an estimate for smaller fish. The 1.0 s loop is **60 bpm**, at the top of that range, which is fine for teaching. If the web wants a "real-time resting" option, play the action at 0.75× (45 bpm).

**Contraction order** (fish heart, Farrell & Smith 2017): `sinus_venosus` → `atrium` → `ventricle`, each contraction starting just after the previous one. The `bulbus_arteriosus` does **not** contract. It is elastic, swells as the ventricle ejects, then slowly recoils, which keeps blood flowing into the gills between beats (a windkessel). In fishes the **atrial contraction does most of the filling of the ventricle**, unlike in mammals, where most ventricular filling is passive.

Keys (t in seconds within the 1.0 s loop, value = shape-key weight 0–1; ease in and out between keys):

| Chamber | Shape key | 0 → 1 (contract / expand) | Held | 1 → 0 (relax) | Full-key size change (volume) | Linear scale at full key |
|---|---|---|---|---|---|---|
| `sinus_venosus` | `contract` | 0.00 → 0.08 | — | 0.08 → 0.20 | −20 % | ≈ 0.93 |
| `atrium` | `contract` | 0.06 → 0.20 | — | 0.20 → 0.40, then slow refill to 1.00 | −60 % | ≈ 0.74 (shrink mostly in height and width, pull toward the AV opening) |
| `ventricle` | `fill` (optional) | 0.10 → 0.28 (+10 % volume as the atrium empties into it) | — | back to 0 at 0.30 | +10 % | ≈ 1.03 |
| `ventricle` | `contract` | 0.28 → 0.45 | 0.45 → 0.50 | 0.50 → 0.70 | −45 % (stroke volume / end-diastolic volume, est.; ejection is strong in this spongy ventricle) | ≈ 0.82 |
| `bulbus_arteriosus` | `expand` | 0.30 → 0.48 | — | 0.48 → 1.00 (slow, ease-out: half gone by 0.65) | +35 % | radius ≈ 1.16, length ≈ 1.02 |

Notes:
- With these keys the sinus venosus contracts first (0.00–0.08). The atrium peaks at 0.20, the ventricle at 0.45–0.50, and the bulbus at about 0.48. The gap of about 0.25 s between atrial and ventricular peaks is about right for the fish atrioventricular delay at this heart rate (est. from fish ECG P–R intervals of 0.2–0.3 s at 40–60 bpm). Ventricular contraction (0.28–0.70) takes about 40 % of the cycle, which is typical.
- The magnitudes are **slightly exaggerated for visibility**: real atrial and ventricular volume changes are of this order, but the sinus venosus change is smaller (est.).
- Use only shape keys or heart bones (spec section 3). The heart sits on the head bone; `breathe` does not move it.
- Particle timing on `blood_heart` (suggested): particles advance SV→atrium in 0.00–0.15, atrium→ventricle in 0.10–0.30, and ventricle→bulbus in 0.30–0.50. The bulbus then releases them into `blood_to_gills_*` at a steadier rate (speed ×0.6 at minimum, ×1.4 at maximum) through the rest of the loop. This is what the bulbus is for.

## C-5. Buccal and opercular pumps against `breathe` (2.0 s loop)

The existing `breathe`: lower jaw opening `m(t) = 0.5 + 0.5 cos(πt)`, so the **mouth is fully open at t = 0 and 2.0 s and closed at t = 1.0 s**. The operculum opens as `1 − m`, so it is **most open at t = 1.0 s** and closed at 0/2.0 s.

Real pattern (Hughes & Shelton 1958; Hughes 1960; the classic "double pump"): **buccal pressure pump** in front of the gills, **opercular suction pump** behind them. The pressure in the buccal cavity is higher than in the opercular cavity for almost the whole cycle, so water flows across the gills in one direction almost continuously. A brief reversal can occur at the changeover.

| Phase (t, s) | Mouth | Operculum slit | Buccal cavity | Opercular cavity | Water |
|---|---|---|---|---|---|
| 1.5 → 2.0 / 0.0 | opening → fully open | closing → closed (the valve-like membrane seals the slit) | **expanding** (floor drops), pressure just below outside → water **enters the mouth** | expanding (suction), pressure lower still | **enters at the mouth**; continues slowly across the gills, pulled by the opercular suction |
| 0.0 → 0.5 | open → half-closed | closed → starting to open | at its largest, starts to shrink | at its largest | inflow through the mouth tapers off and ends by about 0.5 |
| 0.5 → 1.5 | closing (closed at 1.0) → opening | opening → fully open at 1.0 → closing | **shrinking** (pressure pump), pressure above the opercular cavity | shrinking, water pushed out | **flows fast across the gills and exits** under the operculum's free edge |
| ≈ 1.5 | half open | half open | changeover | changeover | across-gill flow slowest (brief near-zero) |

**Rules for the particles (water_l, water_r):**
- **Enter** (spawn at `water_*_00` and move through the mouth to `_02`) only while `m(t) > 0.5`, i.e. **t ∈ [1.5, 2.0) ∪ [0, 0.5]**. Spawn rate ∝ m(t), so it peaks at t = 0/2.0.
- **Through the buccal cavity:** speed ×0.6–1.0 throughout.
- **Across the gills** (the `gill_arches` slit and `gill` points): continuous. Speed ∝ 0.4 + 0.6 · (1 − m(t)): fastest at t = 1.0, slowest (×0.4, never zero) at t = 0/2.0.
- **Exit** (pass the operculum's free edge, the `opercular_cavity` → outside points) only while `1 − m(t) > 0.5`, i.e. **t ∈ [0.5, 1.5]**, peaking at t = 1.0. Before then, particles wait (slowly drift) in the opercular cavity.
- This matches spec section 5 ("water enters when the mouth is open, leaves when the operculum is open"). It is a two-stroke simplification of the real near-continuous flow. **Do not animate the brief reversal.**

**Real rate:** resting Nile tilapia at 26 °C ventilate about **50 breaths min⁻¹** (opercular beats; Gyamfi et al. 2024: 49.5 ± 1.7 min⁻¹), i.e. one cycle every 1.2 s. The 2.0 s loop (30 per minute) is slowed down for teaching. In hypoxia, Nile tilapia increase gill ventilation mainly by making each breath bigger rather than more frequent (Fernandes & Rantin 1994, abstract only).

## C-6. Key numbers for the content (sources in the C list)

| Quantity | Value | Use in content |
|---|---|---|
| Oxygen in water vs air | Water holds about 1/30 as much O2 as the same volume of air (at 20–25 °C, about 8 mg L⁻¹ vs about 280 mg L⁻¹) | lower + upper |
| O2 extraction from water by the gills | Countercurrent gills can take up **more than 80 %** of the O2 in water passing over them; a parallel (concurrent) system could reach at most about 50 % | upper |
| Pressure before and after the gills (rainbow trout, resting, swimming freely) | Ventral aorta 40/32 mmHg, dorsal aorta 29/25 mmHg, veins about 9 mmHg: **about a quarter to a third of the pressure is lost in the gills** | upper |
| Share of cardiac output through the gills | **100 %**: the whole cardiac output passes through the gills | lower + upper |
| Water flow vs blood flow (ventilation-perfusion) | Fish pump about **10–20 times more water over the gills than blood through them** (est., textbook range), because water carries so little O2 | upper |
| Tilapia low-O2 tolerance | Survive dawn DO **< 0.3 mg L⁻¹** in ponds (SRAC 283); critical O2 level about **11 % air saturation at 25 °C** (Fernandes & Rantin 1989, in Collins et al. 2013 table 1), very low for a fish | upper |
| Tilapia resting heart rate | 40–60 bpm at 25–30 °C (C-4) | lower + upper |
| Tilapia breathing rate | about 50 per minute at 26 °C (C-5) | lower + upper |
| O2 saturation for particle colours | Blood leaving the gills ≈ 0.95; venous blood returning to the heart ≈ 0.3–0.5 (est.; set to 0.35 for a clear colour contrast); water entering 1.0, leaving ≈ 0.4 (est.) | `o2_start` and `o2_end` |

## C-7. Changes to earlier sections of this file

- **I-5, "Ventral aorta (not a part id)"**: superseded. `ventral_aorta` is now its own part (C-1). Do **not** put it in the `bulbus_arteriosus` object.
- **I-5, "Animation: none required"**: superseded by C-4.
- **I-9, head kidney lobes**: move the lobe centres from Y ±0.0100 to **Y ±0.0115** (inner faces from Y ±0.0025 to ±0.0040), so `dorsal_aorta` (radius 0.00225) passes between them with ≥ 0.0015 clearance. Also carve the dorsal groove and allow the posterior cardinal veins inside (C-0, allowed overlaps 1–2).
- **I-12**: `gill` stays as built. The new `gill_arches` follow its filament bases (C-2.1).

## C-8. Uncertainties and proposals (not applied)

1. **Artery positions within the arch.** The ABA lateral and EBA medial, both on the filament side of the bar, are a simplification of the general teleost pattern. I found no tilapia-specific cross-section of the arch vessels, and the textbook figures I know differ in detail. Visual risk is low (0.004 apart).
2. **Carotid and aortic roots inside `efferent_branchial`, gut artery inside `dorsal_aorta`, caudal vein inside `cardinal_veins`.** Proposal: optional separate ids `carotid_artery`, `coeliacomesenteric_artery` and `caudal_vein` if the content later wants to highlight them alone.
3. **Optional per-arch paths:** `blood_to_gills_l_a1` … `_a4` and `blood_from_gills_l_a1` … `_a4`, so that particles visibly use all 4 arches. With the current paths only arch 2 carries particles. The web could also spawn a few particles along the other arches using the part geometry.
4. **Opercular cavity timing** is simplified (C-2.3, C-5).
5. **Heart rate:** the only tilapia bpm values I could read directly are from large fish (≈ 450 g, 26 °C). The upper value of "60" for small fish is an estimate.
6. **Ventilation-perfusion ratio** of 10–20 and water O2 leaving ≈ 0.4 are textbook-range estimates, not tilapia measurements.
7. **The hepatic portal route** threads a crowded region. Coordinates are guidance; the order is binding.

## Circulatory and respiratory sources

C1. Gyamfi S., Edziyie R.E., Obirikorang K.A., Adjei-Boateng D., Skov P.V. (2024) Nile tilapia (*Oreochromis niloticus*) show high tolerance to acute ammonia exposure but lose metabolic scope during prolonged exposure at low concentration. *Aquatic Toxicology* 271: 106932 (26 °C; control HR 44.7 bpm, ventilation 49.5 min⁻¹). https://doi.org/10.1016/j.aquatox.2024.106932
C2. Maricondi-Massari M., Kalinin A.L., Glass M.L., Rantin F.T. (1998) The effects of temperature on oxygen uptake, gill ventilation and ECG waveforms in the Nile tilapia, *Oreochromis niloticus*. *J. Thermal Biology* 23(5): 283–290 (abstract only). https://scholarhub.vn/publication/The-effects-of-temperature-on-oxygen-uptake-gill-ventilation-and-ecg-waveforms-in-the-nile-tilapia-Oreochromis-niloticus/bbac5b51-1afc-4405-bfc4-6b9660cd88e4
C3. Farrell A.P., Smith F. (2017) Cardiac form, function and physiology. In Gamperl A.K. et al. (eds.) *Fish Physiology* 36A, *The Cardiovascular System: Morphology, Control and Function*, pp. 155–264. https://doi.org/10.1016/bs.fp.2017.07.001
C4. Stevens E.D., Randall D.J. (1967) Changes in blood pressure, heart rate and breathing rate during moderate swimming activity in rainbow trout. *J. Exp. Biol.* 46: 307–315. https://cob.silverchair.com/jeb/article/46/2/307/21194/Changes-in-Blood-Pressure-Heart-Rate-and-Breathing
C5. Hughes G.M., Shelton G. (1958) The mechanism of gill ventilation in three freshwater teleosts. *J. Exp. Biol.* 35: 807–823. https://typeset.io/pdf/the-mechanism-of-gill-ventilation-in-three-freshwater-hoz45f3rra.pdf
C6. Hughes G.M. (1960) A comparative study of gill ventilation in marine teleosts. *J. Exp. Biol.* 37: 28–45. https://scilit.com/publications/4d5f7a1107bb0d81f5d3f3d8144e7418
C7. Evans D.H., Piermarini P.M., Potts W.T.W. (1999) Ionic transport in the fish gill epithelium. *J. Exp. Zool.* 283: 641–652 (whole cardiac output passes the gills; countercurrent; filament and lamella circulation, fig. 1b). https://people.clas.ufl.edu/devans/files/DHEJEZ.pdf
C8. Evans D.H., Piermarini P.M., Choe K.P. (2005) The multifunctional fish gill. *Physiol. Rev.* 85: 97–177. https://doi.org/10.1152/physrev.00050.2003
C9. Olson K.R. (2002) Vascular anatomy of the fish gill. *J. Exp. Zool.* 293(3) (pages not verified; same issue as Wilson J.M., Laurent P. (2002) Fish gill morphology: inside out, *J. Exp. Zool.* 293: 192–213). Afferent arteries bring O2-poor blood to the filaments and efferent arteries return O2-rich blood. Related: Olson K.R. (1991) Vasculature of the fish gill: anatomical correlates of physiological functions. *J. Electron Microsc. Tech.* https://data.zhenzhi.com/details/1/983490667
C10. Monteiro S.M., Oliveira E., Fontaínhas-Fernandes A., Sousa M. (2010) Fine structure of the branchial epithelium in the teleost *Oreochromis niloticus*. *J. Morphol.* (2010) (abstract only). https://www.pubmed.gov/20143320/
C11. Kisia S.M., Hughes G.M. (1992) Estimation of oxygen-diffusing capacity in the gills of different sizes of a tilapia, *Oreochromis niloticus*. *J. Zool.* 227 (citation only; not read). Listed at https://cambridge.org/core/journals/journal-of-the-marine-biological-association-of-the-united-kingdom/article/on-different-methods-available-for-measuring-the-area-of-gill-secondary-lamellae-of-fishes/0F541F5C770BD5D62069789301FE6A42
C12. Fernandes M.N., Rantin F.T. (1989) Respiratory responses of *Oreochromis niloticus* (Pisces, Cichlidae) to environmental hypoxia under different thermal conditions. *J. Fish Biol.* 35: 509–519. Its O2crit values (11 % saturation at 25 °C, 19 % at 35 °C) were read in Collins G.M. et al. (2013) *Conservation Physiology* 1: cot029, table 1. https://doi.org/10.1093/conphys/cot029
C13. Popma T., Masser M. (1999) *Tilapia: Life History and Biology.* SRAC Publication 283 (survive dawn DO < 0.3 mg L⁻¹). https://thefishsite.com/articles/tilapia-life-history-and-biology
C14. Urry L.A. et al. *Campbell Biology*, 12th ed. (2020), ch. 42, Gas exchange (countercurrent exchange removes > 80 % of the O2 in water passing the gills; O2 in water vs air). Pearson.
C15. Sadava D. et al. *Life: The Science of Biology*, 11th ed., §48.2, Fish gills use countercurrent flow to maximize gas exchange.
C16. Helfman G.S. et al. (2009) *The Diversity of Fishes*, 2nd ed., chapters on circulation and respiration (ventral aorta, afferent and efferent branchial arteries, dorsal aorta, cardinal and hepatic portal veins, ducts of Cuvier).

---
---

# Organ shape detail (for specs/tilapia-internal-detail.md)

Author: biology-content. Status: v1 (2026-11-11). This section covers **shape, surface and material only**. Positions, sizes, bounds and neighbour rules in sections I-1 to I-13 and C-1 to C-7 stay authoritative. If anything here seems to conflict with them, the earlier number wins and the shape is squeezed to fit. No new part ids. Coordinates follow section I-0 (x from the snout, y up from the axis, Y lateral, left = +Y). Unless a source is cited, shapes come from general teleost anatomy and tilapia dissection photographs and are **(est.)**.

**Material shorthand:** R = roughness, M = metallic, SSS = subsurface scattering (if the web shader has none, use a slightly lighter, warmer sheen), α = opacity. Every wet internal organ gets R ≤ 0.4 or a thin clear-coat unless noted. Normal-map strength: low / medium / high ≈ 0.3 / 0.6 / 1.0.

## D-1. Heart (priority 1)

| Part | Cross-section and change along length | Surface (normal / texture) | Colour, material | Notes |
|---|---|---|---|---|
| `sinus_venosus` | A **flat transverse sac**, much wider (Y) than long (x): lens-shaped from above, a thin crescent from the side, hugging the septum. Its left and right ends draw out into two short **horns** that become the ducts of Cuvier. A smaller opening on the rear face takes the hepatic veins. A narrow sinoatrial slit near the midline opens forward into the atrium | Thin wall with loose fine wrinkles (low). Faint darker vein streaks run into the horns | `#5A2A3C`, R 0.35, α 0.9, SSS on | The least muscular chamber. It should read as a "collecting bag", not a pump |
| `atrium` | **Irregular, floppy pouch**: roughly a rounded cube with soft dents, draped over the top-left of the ventricle, widest at the top. A short narrow neck (atrioventricular canal, ø ≈ 0.006) joins the ventricle at its upper-left corner | The thin wall shows a **net of fine muscle bands** (pectinate trabeculae) through it: a loose web of raised ridges 0.001 wide (medium). Blotchy darker patches where the blood shows through | `#7A2236`, blotches `#5E1A2B`; R 0.3, α 0.8, strong SSS | Larger in volume than the ventricle but clearly thinner-walled. Should look dark and slightly see-through |
| `ventricle` | **Rounded pyramid or sac**, **base up and forward** (toward the atrium and bulbus), **blunt apex down and back**. Cross-section is a rounded triangle near the base and becomes round toward the apex. The bulbus leaves from the upper front face, slightly right of the AV canal | **Smooth and firm**, dense matte-satin. **No surface coronary vessels:** the tilapia ventricle is entirely spongy myocardium with no compact layer (Pieperhoff et al. 2009), so leave the vessel network out (est.). Very faint mottling only | `#8E2430`, R 0.45, opaque, light SSS | The most solid-looking chamber, with the thickest wall |
| `bulbus_arteriosus` | **Pear-shaped**: widest at the ventricle end (ø ≈ 0.016) and **tapering smoothly forward** into the ventral aorta (ø 0.0045). Round cross-section throughout. Long axis tilted 20–30° forward and up | **Smooth and glossy**, with faint **lengthwise striations** from the elastic fibre bundles (low). A slight constriction ring where it meets the ventricle, at the level of the valve | **Pale pinkish white `#E6C5C0`**, highlight `#F2DCD8`; R 0.25, light SSS, opaque | It is elastic tissue, not muscle, so it is pale. The colour contrast is a teaching point |

## D-2. Gills (`gill_l`, `gill_r`; priority 1)

- **Arch (bone, `gill_arches`):** cross-section is a **rounded triangle** with the flat face outward (toward the operculum) and a **shallow groove** in that face for the branchial vessels. The arch is thickest at the mid-arch angle and thins toward both ends (diameters in C-2.1). Colour `#E6CFC4`, R 0.5.
- **Each arch is one holobranch made of two hemibranchs.** A hemibranch is one row of filaments. The two rows leave the arch in a **V**, about 40–60° apart in cross-section, and point back toward the opercular opening. Their tips touch the tips of the next arch's rows, so water has to pass between them. Model each arch as **two curved strips** (front and rear hemibranch) meeting at the arch, not as one flat comb.
- **Filaments (primary lamellae):** long, slightly flattened, **lance-shaped** blades, broadest about a third of the way out from the arch and tapering to a pointed tip. Visible length is 0.02–0.03 in the middle of arches 1–3 and shortens to about 0.008 at the top and bottom of each arch. Arch 4 is a little shorter overall because it must clear the cleithrum (I-2). A 25 cm tilapia has roughly 150–250 filaments per hemibranch (est.). For the model, **≈ 60–80 alpha or normal stripes per hemibranch** read correctly at web scale.
- **Secondary lamellae (texture only):** thin plates standing up on both flat faces of every filament, at right angles to it, like the teeth of a very fine comb. Teleosts have roughly 15–40 lamellae per mm of filament, with more in active species (Hughes 1972). In the texture, draw them as **very fine stripes across each filament** (high-frequency normal map, medium–high), denser and slightly darker near the filament base. Do not build them as geometry.
- **Gill rakers:** short pale knobs on the inner (pharyngeal) edge of each arch. Optional, as a tiny row of bumps on the arch's inner face. They can't be seen from outside.
- **Colour and material:** filaments `#C0323C`, gaps and lamella shading `#7E1C26` (AO), tips slightly lighter `#D24B52`. Wet look: R 0.25 with clear-coat. The filaments themselves are opaque (alpha-clipped edges are fine).

## D-3. Digestive tract (priority 1)

### `esophagus`
- **Outside:** a short, **thick-walled straight tube**, round or slightly flattened top to bottom (width : height ≈ 1.15). The diameter stays the same along its length (Palladino et al. 2023), with a slight flare at the stomach end.
- **Inside (only if the lumen shows in a cut-away):** the lining forms **deep lengthwise folds**, so the lumen is **star-shaped** with about 6–10 folds (Palladino et al. 2023 describe high mucosal folds; the count is est.).
- **Surface texture:** faint **lengthwise stripes** where the folds show through the muscular wall (low). Colour `#D6A9A0`, R 0.4, light SSS.

### `stomach`
- **Three regions along the U:**
  1. **Cardiac (descending) limb:** leads from the oesophagus. Wide, round cross-section, ø 0.020–0.022, with a slightly thicker wall.
  2. **Fundus (blind sac):** the **largest and roundest part**, a bulging dome at the rear bottom of the U (ø ≈ 0.030), slightly egg-shaped with the broad end at the back. Food collects here.
  3. **Pyloric (ascending) limb:** **narrower** (ø 0.014–0.016) and tapering forward. It ends in a **muscular pyloric ring** (a raised band 0.002 high) just before the intestine.
- **Inside surface:** **lengthwise rugae** (gastric folds), 8–12 around the lumen, which flatten when the stomach is full (est.).
- **Outside surface (normal map):** smooth outer coat with a fine **branching vessel tree** fanning out from the inner curve of the U over both limbs (low–medium). The rugae show through as soft lengthwise ridges on the fundus.
- Colour `#D8B6A6`, vessels `#B56A6A` at 50 %; R 0.35, light SSS. Optional small white fat strips along the inner curve `#F1E7D2`.

### `intestine`
- **No pyloric caeca.** Tilapia, like other cichlids, have **no pyloric caeca** where the stomach meets the intestine. Don't add finger-like pouches there.
- **Diameter along the gut (within the I-6 values):** the hepatic loop is **0.009–0.010**, the widest part of the small intestine. It narrows to 0.009 in the proximal coil and **0.008** (narrowest) in the gastric loop and distal coil. The **terminal segment widens to 0.011** over its last 0.04, with a small **constriction ring** (anal sphincter) 0.003 before the anus. Change the diameter smoothly, with no steps.
- **Cross-section:** round. Flatten slightly (to about 0.9) where loops press against each other.
- **Surface:** thin, slightly translucent wall. Normal map: very faint **rings** about every 0.004 (low; peristalsis), and **mesenteric vessels** crossing the loops at right angles every 0.01–0.015 (low). Optional white **mesenteric fat** strands between the coils `#F1E7D2`; farmed fish often have plenty.
- Colour `#D9C2A8`, with gut contents `#9C9468` showing through (α 0.9 or SSS); R 0.35.

### `liver`
- **Lobes (est.):** a **large left lobe** and a **smaller right lobe**, joined in front by a **short median bridge** under the oesophagus–stomach junction. The cichlid liver is usually described as two-lobed; the gross study of the *Tilapia nilotica* liver calls it a hepatopancreas. The left lobe is a long, flattened tongue running back along the lower left of the cavity. The right lobe is shorter and thicker, with a **cup-shaped hollow in its upper surface** that holds the gallbladder.
- **Cross-section:** a thick wedge at the front, convex below and concave above where it cradles the stomach. Each lobe thins backward to a **sharp, slightly scalloped free edge** about 0.004 thick.
- **Front face:** concave, moulded against the transverse septum.
- **Surface:** a very **smooth, glossy capsule**. Texture: faint **fine mottling or lobule pattern** (polygons about 0.002 across, low), plus a few darker portal-vein branches showing through near the hilum (low). The edges are slightly lighter.
- Colour `#8A4B3A`, mottling `#7A3E30`, edge highlight `#A0614D`; **R 0.2 (glossy) with clear-coat**, light SSS. Alternative well-fed farmed look: `#B4825A`.

### `gallbladder`
- **Pear-shaped sac:** a round body (ø 0.014–0.018) with a narrow neck pointing forward and toward the midline into a thin **cystic duct** (ø 0.0015, optional). Round cross-section; smooth and taut when full.
- Surface: smooth, with 2–3 fine vessels over it (low).
- Colour: wall `#3E7A3A`, darker bile inside `#2A5A2A`; **α 0.6–0.7**, R 0.15, strong gloss (clear-coat). It should look like a small glassy green bead set into the liver.

## D-4. Brain (priority 2)

**Relative sizes (share of brain volume, est.).** Gonzalez-Voyer et al. (2009) compared the olfactory bulbs, telencephalon, optic tectum, hypothalamus, cerebellum and dorsal medulla across many cichlids. For a generalist river cichlid like tilapia the approximate shares are:

| Region | Share | Shape | Surface |
|---|---|---|---|
| Olfactory bulbs | ≈ 3 % | Two small **round knobs** pressed onto the front of the telencephalon (sessile, no long stalks) | Smooth |
| Telencephalon | ≈ 15–20 % | Two **egg-shaped ovals**, broad end at the back, with a midline groove between them | Smooth, with a few faint shallow dimples. No folds: fish have no folded cortex |
| **Optic tectum** | **≈ 25–35 % (largest)** | Two **smooth domes** side by side, like two half-eggs, with a clear **midline groove**. Their outer sides bulge out over the hypothalamus | Smooth and glossy, a few fine surface vessels (low) |
| Cerebellum (corpus) | ≈ 10–12 % | One median **tongue-shaped knob** rising behind the tectum and tipping slightly forward over it, rounded on top | Very faint grooves running side to side (low) |
| Hypothalamus (inferior lobes) | ≈ 10–15 % | Two **rounded lobes under the tectum**. The small teardrop **pituitary** hangs below their midline | Smooth |
| Medulla oblongata | ≈ 15–20 % (with the brainstem) | A **tapering rod**, round or slightly flattened. Slightly wider at the front, where small vagal swellings sit on its upper sides; narrows back into the spinal cord | Smooth, with a shallow groove on top behind the cerebellum (roof of the fourth ventricle) |

Material: `#E9D2C4`, tectum `#DCC6BA`, R 0.35, SSS (brain tissue is soft and pale). Optional faint pink surface-vessel texture `#C99A92` at 30 %. Optic nerves (optional): round cords ø 0.002, off-white `#EFE3D6`.

## D-5. Kidney (priority 2)

- **Head kidney (two lobes):** soft, **rounded, slightly flattened ovoids**. Each has a smooth convex outer face and a flat inner face toward the dorsal aorta (C-7). The surface is faintly **granular** (low, grain ≈ 0.001). The colour is a little darker and more purple than the trunk kidney, `#5E2028` (blood-forming tissue).
- **Trunk kidney:** a **flat ribbon** moulded into the space between the vertebral column and the swim bladder. **Cross-section is a flattened crescent**: concave on top, where it cradles the centra and the dorsal aorta (carve the aortic groove as in C-7), and convex below, where it presses on the swim bladder. The side edges are thin and **dip in slightly once per vertebra**, where each rib base crosses (est.).
- **Along the length:** narrowest just behind the head kidney (the stem of the Y), widest and thickest at about x 0.30–0.38, then tapering slowly to the rear tip at x 0.555 (within the I-9 dimensions).
- **Surface:** finely **granular or spongy** (medium; nephron tissue). The posterior cardinal veins show as darker streaks along each edge.
- Colour `#6B2424`, streaks `#4E1A28`; R 0.5 (less glossy than the liver), opaque.

## D-6. Swim bladder (priority 2)

- **Type:** **physoclistous** (closed, with no duct to the gut in adults) and **single-chambered** (I-8). The **gas gland** adds gas and the **oval** removes it.
- **Shape along the length:** a **blunt, rounded front** just behind the head kidney, **widest and deepest at x ≈ 0.36–0.40**, then a long smooth **taper to a rounded point** at the back. An optional very slight waist at x ≈ 0.40 (I-8).
- **Cross-section:** a **flattened oval**, wider than tall (width : height ≈ 1.4 : 1). The **top surface is slightly concave** where the kidney and vertebrae press down on it; the lower surface is evenly convex.
- **Gas gland region:** on the **lower front wall**, x ≈ 0.29–0.33, a **bright red, slightly raised spongy patch** about 0.025 × 0.015 (est.). The **rete mirabile** that feeds it shows as a dense knot of fine parallel vessels (texture: tightly packed red hairlines, medium). Colour `#B8323E` over `#E4E7E6`. This is the best teaching detail on the organ.
- **Oval region (optional):** on the **upper rear wall**, x ≈ 0.48–0.52, a small **oval patch of fine vessels** about 0.015 × 0.010 with a slightly darker rim `#9A6A70`.
- **Surface elsewhere:** taut and very smooth, with a sparse net of thin vessels (low) and a subtle **silvery sheen** from guanine crystals in the wall.
- Material: `#E4E7E6`, **M 0.4, R 0.2**, optional faint blue-gold thin-film iridescence. Wall α 0.95: keep it nearly opaque, because it is a reflective membrane, not clear glass.

## D-7. Spleen, gonads, urinary bladder (priority 2)

| Part | Shape | Surface | Colour, material |
|---|---|---|---|
| `spleen` | An **elongated, slightly flattened bean or spindle**. One face is convex; the face against the stomach is slightly concave. Both ends taper and are rounded; the edges are fairly sharp | **Smooth glossy capsule** with a very faint speckle (low). Fish spleens contain melano-macrophage centres that show as tiny dark dots (Agius and Roberts 2003) | `#4E1525`, speckle `#2E0C16`; R 0.25, opaque |
| `gonad` (ovary, default) | A **tapered tube or spindle**, round or slightly flattened in cross-section, pointed at the front and narrowing behind into the common oviduct. The left and right ovaries may be **slightly unequal** in size (est.) | **Bumpy egg texture**: packed spheres ø ≈ 0.008 at the widest part, smaller toward the ends (medium–high normal map). A thin translucent ovary wall with **red vessels** running lengthwise over it | `#E3A23A`, eggs `#F0BE5C`, vessels `#B5473A`; R 0.35, SSS |
| `gonad` (testis, alternative) | A **thin ribbon** with a **flattened triangular** cross-section (thin edge down) and a smooth outline | Smooth, with a very fine **lobular** texture (low) | `#EFE8DA`; R 0.4, light SSS |
| `urinary_bladder` | **Teardrop**: a rounded upper body tapering below into the short urinary duct; round cross-section | Thin wall with a few fine vessels (low) | `#EADFB8`, **α 0.6**, R 0.2, clear-coat |

## D-8. Skeleton detail (priority 3)

### `skull`
- **Neurocranium:** a long, **wedge-shaped braincase**, narrow and pointed at the front (ethmoid) and rising and widening behind the orbits. On top, smooth **frontal plates** with a faint midline ridge run back into the tall, **thin, knife-like supraoccipital crest** (triangular in side view, peak at (0.235, +0.140) per I-2). On the sides, the orbits are deep **round cups**, and behind them the ear capsules bulge slightly. Underneath, the thin **parasphenoid bar** runs below the brain.
- **Upper jaw (protrusible, as in all cichlids):** the **premaxilla** is L-shaped: a curved toothed bar along the lip plus a long **ascending process** that slides up a groove on the snout. That sliding is what lets the jaw shoot forward. The **maxilla** is a flat, toothless strip behind it.
- **Lower jaw:** the **dentary** is a deep bone, V-shaped from above and thickest at the chin. It joins the articular behind, with a **raised coronoid process** just in front of the hinge.
- **Oral teeth (optional texture or tiny geometry):** *O. niloticus* has several rows of small teeth: **two-pointed (bicuspid) teeth in the outer row** and **three-pointed (tricuspid) teeth in the inner rows**, the standard *Oreochromis* description (Trewavas 1983). Model them as a fine row of pale nubs along the jaw edges, `#F3ECDD`.
- **Lower pharyngeal jaw (recommended):** a **triangular to heart-shaped plate** pointing forward, with a short **keel** underneath and a **backward horn** on each side. Its upper face carries a dense **pad of fine teeth** (normal map of tiny cones, medium) inside a smooth, toothless rim. The upper pharyngeal plates are two oval toothed pads. This is the key cichlid feature, so give it the clearest tooth texture.
- **Surface:** matte bone (R 0.6), ivory `#EDE3CC`. Sutures between the main blocks are thin darker lines `#C9BB98` (low), with light pitting on the cheek plates (low).

### `vertebral_column`
- **Centrum:** the amphicoelous **hourglass** from I-2, with a slightly **waisted middle** and **2–4 shallow lengthwise ridges or pits** on each side (normal map, low–medium). Both cup rims are slightly darker.
- **Arches and spines:** the neural arch is two thin plates meeting above the spinal cord, continuing as a **flattened, blade-like spine** that slopes back. **Precaudal vertebrae** carry **parapophyses** (sideways stubs) for the ribs. **Caudal vertebrae** have a closed **haemal arch** and spine that mirror the neural spine below. All spines are thin and taper to a point; the first few neural spines are short and broad (I-2).
- **Change along the column:** the centra are longest and stoutest in the middle of the trunk. Toward the tail they get shorter and narrower, and the neural and haemal spines lean back more steeply, to about 45° near x 0.80 (est.).

### `ribs`
- Thin **curved rods**, slightly **flattened front to back** near the head (oval cross-section) and round toward the tip. Each tapers to a **fine point** and curves with the cavity wall, convex outward. Ivory, R 0.55. There is no breastbone.

## D-9. Muscle: `myomeres` (priority 3)

- **W pattern (side view, see I-3):** each myoseptum is a **W lying on its side, opening toward the tail**. The **main forward cone is at the horizontal septum**, and the two **backward cones** sit halfway up and halfway down. Toward the tail the cones get **sharper and longer** (amplitude 0.030 → 0.040).
- **3-D shape:** each myomere is a stack of **nested cones**: the main cone points forward and the upper and lower cones point backward. A **transverse cut** (in the cut-away view) therefore shows **concentric rings or nested arcs** in four quadrants, two above and two below the horizontal septum, centred on the epaxial and hypaxial cone tips. Draw them as white `#F6EFE7` lines on the cut face.
- **Normal map on the outer surface:** the 31 W-septa as **thin white grooves** (0.002 wide, medium depth), the horizontal septum as a faint straight groove, and **fine muscle-fibre striations running roughly lengthwise** between the septa (very low).
- **Red muscle strip:** the dark red wedge at the horizontal septum (I-3) shares the W lines. Make it slightly glossier (R 0.35) than the white muscle (R 0.45).
- Colour: white muscle `#EAC9BE`, cut faces `#F0D6CC`, septa `#F6EFE7`, red muscle `#8B1E2B`. Light SSS on both.

## D-10. Texture budget hints (for spec section 4)

- Use one **1024 px atlas** each for: heart + gills; digestive tract + liver + gallbladder; the other organs (brain, kidney, swim bladder, spleen, gonad, bladder); skeleton; muscle. Fine repeating detail (secondary lamellae, egg bumps, muscle fibres, liver lobules) works better as **tiling normal maps** than as unique painting.
- What matters most at web scale, in order: gill lamella stripes → stomach rugae and vessels → liver gloss and lobes → gas gland patch → W-shaped myosepta → egg bumps → everything else.

## D-11. Uncertainties

1. **Brain region shares** are approximate values for generalist cichlids. Gonzalez-Voyer et al. (2009) compare relative sizes across many species, not *O. niloticus* specifically. The ranking (tectum largest) is the safe point.
2. **Estimates from general teleost anatomy and photographs (est.):** the liver lobe pattern (two lobes plus a bridge), the gas-gland and oval positions, filament counts, and the counts of rugae and oesophageal folds.
3. **No visible coronary vessels on the ventricle** is inferred from its spongy-only myocardium (Pieperhoff et al. 2009). No source reports it directly as a gross observation.
4. **Tooth form** (bicuspid outer row, tricuspid inner rows) is the standard *Oreochromis* description. Counts vary with size and are not modelled.

## Organ shape detail sources

D1. Pieperhoff S., Bennett W., Farrell A.P. (2009) *J. Anat.* 215: 536–547 (tilapia ventricle is spongy myocardium only). https://pmc.ncbi.nlm.nih.gov/articles/PMC2780571/
D2. Palladino A. et al. (2023) Anterior digestive tract of adult Nile tilapia. *Animals* 13(3): 420 (oesophageal folds, U-shaped stomach). https://pmc.ncbi.nlm.nih.gov/articles/PMC9913172/
D3. Smith B.J. et al. (2000) Gross morphology and topography of the adult intestinal tract of *O. niloticus*. *Cells Tissues Organs* 166: 294–303. https://doi.org/10.1159/000016743
D4. A gross, histological and cytological study of the liver of *Tilapia nilotica* (1973; hepatopancreas). https://uh-ir.tdl.org/items/fff435fa-eee4-4150-adbc-37dec8fd16ef
D5. Gonzalez-Voyer A., Winberg S., Kolm N. (2009) Brain structure evolution in a basal vertebrate clade: evidence from phylogenetic comparative analysis of cichlid fishes. *BMC Evol. Biol.* 9: 238. https://doi.org/10.1186/1471-2148-9-238
D6. Hughes G.M. (1972) Morphometrics of fish gills. *Respiration Physiology* 14: 1–25 (lamellar frequency). https://doi.org/10.1016/0034-5687(72)90014-X
D7. Evans D.H., Piermarini P.M., Choe K.P. (2005) The multifunctional fish gill. *Physiol. Rev.* 85: 97–177 (holobranch, filaments, lamellae). https://doi.org/10.1152/physrev.00050.2003
D8. Butler J.M. et al. (2017) Swim bladder morphology in the cichlid *Astatotilapia burtoni*. *J. Exp. Biol.* 220: 4463–4475. https://doi.org/10.1242/jeb.163832
D9. Agius C., Roberts R.J. (2003) Melano-macrophage centres and their role in fish pathology. *J. Fish Dis.* 26: 499–509. https://doi.org/10.1046/j.1365-2761.2003.00485.x
D10. FAO Nile tilapia fact sheet (biological features, gill rakers). https://www.fao.org/fishery/docs/CDrom/aquaculture/I1129m/file/en/en_niletilapia.htm
D11. Myomere and myoseptum structure. https://pmc.ncbi.nlm.nih.gov/articles/PMC9119618/ and https://en.wikipedia.org/wiki/Myomere
D12. Swim bladder (physoclist, gas gland, rete mirabile, oval). https://en.wikipedia.org/wiki/Swim_bladder
D13. Trewavas E. (1983) *Tilapiine Fishes of the Genera Sarotherodon, Oreochromis and Danakilia*. British Museum (Natural History), London (jaw dentition of *Oreochromis*; not reread for this pass).
D14. Helfman G.S. et al. (2009) *The Diversity of Fishes*, 2nd ed., Wiley-Blackwell (general teleost organ morphology).
