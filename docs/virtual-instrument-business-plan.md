# SEIÐR | A software-first instrument business

**Feasibility plan · December 2026 · Working name · All figures in USD unless marked otherwise**

## The decision

Build one expressive instrument for the Mac. Give players a way to try it with their own music before they buy. Offer a manufactured edition only after players pay for the software and demonstrate a separate willingness to pay for tactile controls. Keep the studio virtual by contracting out assembly, testing and fulfillment.

Start with a six-week experiment, a **$500 cash ceiling** and **60 hours of founder time**. Exclude the existing Mac. Buy no inventory. The prices, costs and thresholds below are planning assumptions. No customers, supplier quotes or sales are assumed.

## Who would buy it?

Start with keyboard players and independent arrangers who already have MIDI performances. They want the intimacy of a struck instrument, an evolving tail and a clear bass line without building a chain of effects. Today they can layer piano, delay and reverb or program a general-purpose synthesizer. Ask them to bring a difficult passage and show how they currently solve it.

[Surge XT](https://surge-synthesizer.github.io/faq/) gives them a capable free alternative. [Chromaphone 3](https://www.applied-acoustics.com/chromaphone-3/) already specializes in modeled acoustic objects. Our test is whether someone can get a sound they prefer on their own passage in under two minutes and want to use it in a second project.

## What ships first

**SEIÐR** turns a MIDI performance into a resonant, bell-like instrument with a soft low register. Four controls shape metal overtones, decay, moving fragments of the sound and tape coloration. A player can change the tone while the file runs, play notes by hand and export a stereo WAV. The notes come from the player. The development assistant helps design and revise the instrument.

1. **Private Mac prototype.** Test the sound, keyboard feel, local MIDI playback and WAV export. Record where the melody gets obscured or the interface interrupts a performance.
2. **$49 founding edition.** Ship a signed, notarized standalone app with saved presets, external MIDI input, clear compatibility notes and a demo. Include only features that have passed testing. Offer a 14-day refund during the pilot.
3. **$79 studio edition.** Add AU and VST3 support if buyers identify DAW integration as a purchase blocker. Credit the original $49 on upgrade. Validate session recall, automation, latency and crashes with real projects. Evaluate [JUCE](https://juce.com/features/) or [DPF](https://github.com/DISTRHO/DPF) and licensing before committing.
4. **Optional physical editions.** Test a $39 maker package with build documentation and support, then a $699 finished desktop module. A plug-in customer should keep receiving software fixes whether or not hardware ever ships.

## Finding the first ten buyers

| When | Work | Evidence to collect |
| --- | --- | --- |
| Weeks 1–2 | Invite 12 arrangers and keyboardists through direct introductions and music communities that allow testing. Run five observed sessions. | Time to first sound, first control changed, clarity of bass and melody, preferred host. |
| Weeks 3–4 | Give 20 testers a Mac build. Publish three short, loudness-matched dry/wet comparisons using commissioned or cleared performances. Link to a trial and a single $49 checkout. | Count successful imports and exports, users who return within seven days, failures and paid orders. Keep private scores on the user's machine. |
| Weeks 5–6 | Follow up with each buyer and each tester who stopped. Offer a walkthrough and fix the top two obstacles. | Count paid orders after refunds. Record support minutes per customer and reasons for declining. |

**Continue** if at least 10 people outside the team pay $49, at least eight of 20 testers return within a week, and at least four of five observed users export unaided. These are early signals. If use is high but sales are weak, test the price or DAW requirement once. If fewer than five people pay after 40 qualified trials, pause expansion and revisit the sound. Track trial source so friendly testers and cold traffic are visible separately.

## Can it pay for itself?

Allocate up to $150 for signing and distribution, $200 for cleared demos and $150 for test incentives and contingency. At an illustrative $50 per hour, 60 hours adds $3,000 of labor. Replace assumptions with actual costs after the pilot.

| One $49 sale | Amount |
| --- | ---: |
| Price before sales tax | $49.00 |
| Store and payment allowance at 10% | −$4.90 |
| Refund allowance at 5% | −$2.45 |
| Support allowance at six minutes × $50/hour | −$5.00 |
| Contribution before acquisition and fixed costs | **$36.65** |

At those assumptions, 14 sales cover the $500 cash budget and 96 cover $3,500 including founder time. With $15 acquisition cost per order, full break-even rises to 162 sales. Ten sales would validate interest while leaving most development time unpaid. At 100 sales acquired organically the surplus is only $165 before tax, ongoing updates and overhead. Recalculate before buying ads or accepting an obligation to maintain multiple platforms.

## From blueprints to a finished instrument

Use one compute and audio platform for the first production run. Keep sound processing portable. Prototype on an off-the-shelf Linux board and audio interface, then test the same controls and presets on the desktop and physical module. [Zynthian's electronics](https://github.com/zynthian/zynthian-hw) and [case designs](https://github.com/zynthian/zynthian-case) are references. The [V5.1 revision](https://blog.zynthian.org/2024/09/zynthian-v5-1-kit-released/) changed mechanical fit. Verify every connector, board outline and heatsink before fabrication.

**The maker package** should include editable schematics and PCB layout, Gerbers, drill and placement files, part numbers and substitutes, enclosure CAD, panel artwork, wiring, a versioned software image, assembly instructions and acceptance tests. Have an independent builder reproduce one unit from the package. Customers can pay for convenience, validated files, updates and support even when they may redistribute open designs.

**The assembled edition** needs an electronics manufacturer offering [box-build assembly](https://www.macrofab.com/blog/insiders-guide-to-navigating-box-build-pcba-projects). Seek two written quotes at 1, 10, 25 and 100 units. Request sourcing, programming, assembly, serial numbers, functional tests, packaging, defect handling and lead times. Confirm direct-to-customer shipping separately or use a fulfillment partner. Contract a technician to inspect the first articles and retain one reference unit.

| Illustrative $699 module | Per unit |
| --- | ---: |
| Compute, audio, controls, display and enclosure | $270 |
| Assembly, programming and testing | $60 |
| Packaging, freight and fulfillment | $45 |
| Payment, returns and warranty reserve | $65 |
| Contribution before fixed costs and acquisition | **$259 (37.1%)** |

At a hypothetical $10,000 in fixed engineering, tooling and compliance costs, 39 units recover that amount. A 25-unit batch contributes $6,475 and leaves $3,525 unrecovered. A $75 unit cost overrun raises break-even to 55 units. These are scenarios, not supplier prices. Include cash deposits, duties, insurance, replacement stock, fulfillment and customer acquisition in a quote-based model before accepting orders.

**Hardware gate.** Obtain 50 price-qualified expressions of interest, a working prototype, two quotes, a compliance plan for each target market and at least 35% contribution at the quoted volume. Verify demand with clearly refundable reservations only once delivery terms are credible. Do not authorize a run unless committed volume covers recalculated break-even and cash is available for refunds. Test sustained load, thermal behavior, noise, latency, MIDI, controls, audio I/O, power cycling and recovery from a failed update.

## Rights and operating risks

- Keep an inventory of licenses, authors, modifications and redistributable assets. [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) permits commercial use with attribution and share-alike conditions on distributed adaptations. [GPLv3](https://gcc.gnu.org/onlinedocs/libstdc%2B%2B/manual/appendix_gpl.html) allows charging for copies and imposes conditions including corresponding source for covered binaries. Review the specific distribution and dependencies before release.
- Clear the working name, artwork, demo performances and third-party content separately. Never ship private test recordings or transcriptions. Keep the core instrument usable offline.
- Publish a support window and a compatibility matrix. Keep a known-good installer, repair parts and a recovery image. Budget for defects before promising a delivery date.

**Next decision:** Would ten musicians pay to keep the Mac version after trying it on their own material? That answer determines the next investment.
