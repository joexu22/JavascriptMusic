# Harmony map

**Question.** Can a player explore harmony by changing one musical decision at a time? A richer chord and a fuller right hand may sound like the same request. They change different things.

Run `npm ci` and `npm run lab`, then open [Harmony map](http://127.0.0.1:4173/harmony/index.html) from the piano roll. The map displays isolated examples. It has no audio, score import, playback or export. It leaves the piano roll untouched.

## Try three comparisons

1. **Hold the melody constant.** Start in C major on I with C5 on top. Plain gives C, E and G. Seventh adds B to the chord vocabulary. Sweet can still put G under the melody in either case. The extra color is available without requiring another finger on the right hand.
2. **Hold the harmony constant.** Return to Plain. Compare Single notes, Sweet, Octaves and Full chords. Read each result from low to high. The top stays C5. Notice how the number and spacing of supporting notes change. Try the lowest melody note to see how the lower limit affects each choice.
3. **Borrow one chord.** In C major, select IV and then iv. The melody palette lowers A to A♭. The A key on a computer keyboard and the note A are different things. Look for the orange dots on the melody row. Compare the two scale choices and check which notes moved.

## What each control represents

| Control | Musical decision | Something to check |
| --- | --- | --- |
| Key | One of 12 tonics | Transposing preserves the role and changes the note names. |
| Mood | Major or minor | The same tonic gets a different scale and set of harmonic roles. |
| Chord button | One of ten roles per mode | Major includes borrowed iv. Minor includes a major V with a raised leading tone. |
| Chord color | Open, Plain, Added ninth, Seventh or Lush | Compare C5, C, Cadd9, Cmaj7 and Cmaj9 as chord symbols. |
| Melody row | Seven scale degrees or a five-note subset | Some roles alter individual degrees. A pentatonic subset can still contain a non-chord tone. |
| Right hand | Melody alone, one supporting voice, octave doubling or a fuller voicing | Sweet chooses an available supporting chord tone three to nine semitones below the melody. |
| Left hand | Ten accompaniment textures | Compare grouping, subdivision and articulation independently of harmony. |
| Tempo | 44–144 in steps of four | The map shows the style multiplier separately from the dial. |

In the chord panel **C5** means a C chord with its fifth and no third. In the melody panel **C5** means the note C one octave above middle C. That ambiguity is itself worth testing with new players.

The displayed chord symbol summarizes available tones. The reference instrument may omit or add pitches in particular textures. On the borrowed iv in C major, Seventh displays Fm6 and Lush displays Fm6/9. In minor, the diminished supertonic keeps the half-diminished label across colors. The orange dots on the chord row represent curated suggestions. Other choices remain available.

## What to explore next

- **Clarity.** Ask a player to keep the melody and add one supporting voice. Record which control they reach for first and whether they can explain the difference between Sweet and Added ninth.
- **Predictability.** Before selecting a borrowed chord, ask which melody keys will change. Compare the current dots with a preview showing the old and new note names together.
- **Tempo.** Ask whether people expect the displayed beat rate to remain fixed when they change texture. Compare a fixed pulse with the style-dependent readout.
- **Transfer.** Repeat a comparison in a second key. Can the player identify the same harmonic role from its Roman numeral alone?

## Scope and provenance

This is an independent study of [Play it yourself](https://piano.colooooors.com/) by [David](https://x.com/colooooors), observed on 24 December 2026. The live controls and public client behavior informed the labels, exceptions and comparisons. The reference may change. The map uses degree-based spelling, so it may show B♭ where the source displays A♯. It omits real-time behavior such as suppressing extra voices during fast playing.

The [theory module](../lab/harmony/theory.js) contains the educational model. The [tests](../test/harmony.test.js) check examples and invariants. No third-party scripts, recordings, samples or visual assets are bundled with the experiment.
