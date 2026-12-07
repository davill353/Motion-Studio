# The AI Pound: festive awareness series (December 2026)

Three awareness pieces for Christmas. **None of them sell anything.** No offer, no "DM AUTOMATE", no price. The only call to action is to protect yourself, your family or each other. The brand earns trust by being useful.

| # | Piece | Format | Length | Post window |
|---|---|---|---|---|
| 1 | **The Family Safe Word** | 1 vertical video + LinkedIn square cut | 30s | 12–14 Dec, repost 23 Dec (families travelling home) |
| 2 | **12 Scams of Christmas** | 12 short videos, one a day | 15–20s each | 13–24 Dec |
| 3 | **The Night Shift** | 1 vertical video | 30s | Christmas Eve, 24 Dec, evening |

## How they're made (same pipeline as the UGC lane)
- **Clips:** Gemini (Veo), portrait 9:16, 5–8s, each prompt as a **new video** (not Extend).
- **Voice:** David's ElevenLabs voice clone.
- **Edit:** Remotion, brand tokens from `src/pound/theme.ts` (navy, mint, Inter).
- **12 Scams** is mostly motion graphics (no clips needed), so it can be built straight away.

## Facts used, with sources (checked 7 December 2026)
| Fact | Source |
|---|---|
| A voice can be cloned from as little as 3 seconds of audio | Starling Bank, Safe Phrases campaign (Sept 2024) |
| 28% of UK adults think they were targeted by a voice-cloning scam in the past year; 46% didn't know these scams existed | Starling Bank / Mortar Research survey of 3,000+ UK adults, Aug 2024 |
| Agree a safe phrase in person, never by text or email | Starling Bank Safe Phrases guidance |
| Report Fraud replaced Action Fraud on 4 Dec 2025: reportfraud.police.uk, 0300 123 2040 (England, Wales, NI). Scotland: Police Scotland on 101 | GOV.UK, City of London Police |
| 159 connects you safely to your bank | Stop Scams UK / Stop! Think Fraud |
| Forward scam texts free to 7726 (spells SPAM). WhatsApp messages: report inside the app | Ofcom |
| Care workers are the largest group working on Christmas Day | TUC analysis of ONS Labour Force Survey |

**Rule:** if a number isn't in this table, it doesn't go on screen. Quote the survey's year on screen ("Starling Bank, 2024").

## Compliance notes (brand.md section 6)
- The voice clone is AI. Label it on screen and in the caption: *"Voice: AI clone of David, made with his permission."* This also proves the point of piece 1.
- Starling, Ofcom and Report Fraud are named as **sources only**, never implying endorsement. No logos.
- No real victims, names or messages. Example scam messages are written by us and labelled "Example".
