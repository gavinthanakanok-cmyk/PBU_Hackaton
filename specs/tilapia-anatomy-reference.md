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
