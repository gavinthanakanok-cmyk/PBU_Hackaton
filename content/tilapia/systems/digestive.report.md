# Report: content/tilapia/systems/digestive.json (prototype)

## Contents
- 3 new parts: `pharyngeal_jaws` (skeleton; digestive, skeletal; paired false; animation `feed`), `gill_rakers` (skeleton; digestive, respiratory; paired true -> `gill_rakers_l/_r`), `bile_duct` (organ; digestive).
- Flows: `food_through_gut` (kind food, path `food_main`, stage_profile), `bile` (kind bile, path `bile`), `nutrients_to_liver` (kind blood, path `blood_gut`, o2_profile copied from `gut_liver_loop` in circulatory.json).
- 7 steps s1–s7 in the spec order. Cameras used: head, gills, gut, side, ventral. Inset `gut_length` on s5 only. All highlight ids were checked against internal/external/circulatory/respiratory/new parts.
- Top-level `gut_length_inset`: tilapia 4.1 (the model intestine, 4.12 TL in the rebuilt model; literature 3–8×), carnivore = ปลาช่อน (Channa striata) 0.66.

## Verified facts (with sources)
| Fact | Source |
|---|---|
| Oesophagus is short and dilatable; the stomach is a U-shaped pouch; gastric glands secrete HCl | Palladino et al. 2023, Animals 13: 420 (full text read) |
| Stomach pH about 4 at 3 h after a meal, below 2 from 6 h on; anterior intestine pH rises to about 7.07 at 24 h (juvenile, about 30 g) | Moffatt et al. 2022, Front. Physiol. 13: 966447 (full text read) |
| Acid lyses blue-green algae; tilapia pepsinogen works best around pH 2 | Moriarty 1973, J. Zool. 171 (seen only through an IRD review that cites it) |
| No pyloric caeca in adult O. niloticus; 5 intestinal regions; nested cone-shaped coils | Smith et al. 2000, Cells Tissues Organs 166. The regions are confirmed from the abstract. "No pyloric caeca" was confirmed only from a SlideShare copy of the paper, because the publisher abstract does not say it. Confidence: medium-high |
| Hepatopancreas (exocrine pancreas spread in the liver around the portal veins) | Tilapia nilotica liver study, 1973 (already used in circulatory.json) |
| Gut length 2.9–3.4 × TL (pond fish) to about 8.2 × SL (wild river fish) | Abdel-Tawwab & El-Marakby; Onimisi 2025 (already in internal.json) |
| Snakehead gut index 0.66 (pylorus-to-anus length / fork length), the lowest of 4 species tested | Goodrich et al. 2020, J. Fish Biol. (PDF text read) |
| 27–33 gill rakers on the first arch | FAO species fact sheet (quoted in the anatomy reference; I did not reopen the page) |
| The lower pharyngeal jaw is fused, and the upper plates have a joint with the skull (Cichlidae) | Liem 1973; anatomy reference I-2 item 5 |

## Assumptions
1. **stage_profile t values** assume that t is proportional to arc length along `food_main` and that the path follows the modelled gut. Lengths in TL: mouth to the end of the pharyngeal jaws about 0.21, oesophagus 0.06, stomach U about 0.20, intestine about 4.2 (I-6 table), total about 4.67. That gives these t values: end of the pharyngeal jaws about 0.045, stomach entrance about 0.06, pylorus about 0.10, end of the hepatic loop about 0.15, end of the gastric loop about 0.55, end of the distal coil about 0.86, vent 1.0. The stage then rises from 0 (raw) to 0.3 in the stomach, 0.5 at the start of the intestine, 0.7 and 0.9 through the coils, and 1 (faeces) at the vent. **If model-3d builds the path shorter than about 4.2 TL (for example with fewer coil turns), the frontend or model should report the real segment lengths so these t values can be rescaled.** Because the stomach takes only about 5 % of t, food will cross the mouth and stomach quickly. If that looks too fast, the frontend could slow particles in that section.
2. The `gut_length_inset` ratios use different length bases: the tilapia value is about TL (model: 5 × SL), and the snakehead value is based on fork length. Both are fine for a picture of herbivore against carnivore, but they are not a strict comparison.
3. The gill-raker mucus mechanism is shown in Tilapia galilaea (Drenner et al. 1987) and applied to O. niloticus as a closely related species. The text says this ("ปลานิลสกุลใกล้กัน").
4. The comparison section avoids exact cow and cat gut ratios (they vary widely by source). It gives only the qualitative contrast.
5. The `bile` flow has no profile. It is assumed the frontend colours kind `bile` green by default.
6. In s3, s4, s5 and s7, `animations` is `[]`, so no animation was requested for those steps.

## Proposals (ids not changed)
- `skeletal` appears in `pharyngeal_jaws.systems` as the spec says. Please confirm that `skeletal` is a valid system id in internal.json `systems_info`. If it is not, the frontend should ignore it or it should be added.
- Optional: a `pancreas` highlight is not possible because the pancreas is spread through the liver. In s4 the `liver` highlight stands for it, and the text explains why.
- Optional future part: `pyloric_sphincter` (ring at the pylorus) for s3.
- Later polish: confirm "no pyloric caeca" against the publisher's full text of Smith et al. 2000, and replace the 1987 TAFS DOI link if it does not resolve.

## Revision after the model rebuild (QA D-1, D-3, D-5)

- Rebuilt `path_food_main` is 4.550 TL; intestine 4.12 TL. Measured t: stomach entrance ≈0.04 (estimate), pylorus 0.1085, intestine start 0.1112, hepatic loop end 0.1603, proximal coil end 0.5473, distal coil end / rectum start 0.9795, anal canal 0.9950, vent 1.0. The t values in note 1 above are superseded.
- D-1: `stage_profile` is now [[0,0],[0.04,0.02],[0.1085,0.45],[0.1603,0.55],[0.5473,0.65],[0.9795,0.95],[1,1]]: raw food through mouth and oesophagus, rising in the stomach to chyme (0.45) at the pylorus, chyme/absorption through the hepatic loop and proximal coil, and turning to faeces only through the distal coil and rectum.
- D-3: `tilapia_ratio` 4.1 and inset notes say the picture uses the model intestine length (about 4.1×), within the literature range 3–8×.
- D-5: s5 lower text now says "ดูภาพเทียบความยาวลำไส้" instead of pointing to a screen corner.
