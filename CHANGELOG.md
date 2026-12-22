# 0.4.4 · Pre-release candidate

Added guidance on average versus monoisotopic mass. Removed the 9 kDa walkthrough from the guide while retaining both practice spectra. Calculation engine 0.3.0 and reference data are unchanged. The build now works without the external historical prototype and still verifies its hash when available. No changes to export formats. Real spectra, browser compatibility and live print pagination still need validation.

# Interpretation guide · 0.4.3 development

Reordered the guide from scan selection through charge, M₀ and cross-charge review. Added an adjacent-peak reminder and a collapsible 9 kDa walkthrough. Engine, reference data and exports unchanged.

# Interactive spacing · 0.4.2 development

Removed the test spacing field and Infer charge button. Measure Δm/z reports an estimate for adjacent peaks. Only manual charge edits change the trial charge. Engine and reference data unchanged. JSON schema 3 retains inactive spacing fields as empty, false or null. The measurement object holds the actual pair.

Engine and simulated DOM tests passed for 4 and 9 kDa profile and centroid examples, including skipped peaks and explicit charge edits.

# Print layout · 0.4.1 development

The supplied 0.4.0 A4 example split three footers onto separate pages. Removed the fixed sheet height and absolute footer positioning. Print charts now render at a consistent width independent of screen size. Summary tables allow 14 rows per page. Corrected singular offset wording. No scientific or reference changes. Print DOM tests cover both fixtures. Live PDF pagination requires verification.

# Spectrum-first viewer · 0.4.0 development

**Scientific results may change** for analyses with a prediction. The previous targeted search could leave M₀ blank or find a weak envelope outside the discovery list. Engine 0.3.0 now always discovers series before comparison. This keeps unrelated clusters visible and shows possible isotope offsets without correcting them. Only detected series appear. The 4 kDa 5+ and 9 kDa 10+ examples now show possible M+1 at the default threshold. The reference snapshot and mass formula are unchanged.

The workspace removes consensus, exclusions and the panel cap. It adds sorting, individual notes, a guide and A4 printing. JSON schema 3 and copied columns change with this development preview. No tag or publication.

Node and jsdom checks cover both examples in profile and centroid formats, sorting, trial edits, thresholds, note retention, file handling and print DOM. Live browser rendering, native PDF output, Windows and real spectra remain pending.

# Single workspace · 2026-12-22 · development

Application 0.3.0 · engine 0.2.0 · ion-and-spacing local-1. No Git tag or release.

## Science and data

No changes to peak detection, calculation engine or constants. With the prediction blank the default search now returns detected clusters across 2+ to 10+ instead of requiring a target. These may be unrelated and are never pooled. Entering a mass selects targeted comparison. The former option of comparing a prediction directly against untargeted hits has been removed from the interface.

## Interface and export

XY input first. Removed workspace and analysis selectors, hidden answers and reveal steps. Kept examples, two-peak measurement and worked calculations. Clearing the mass retains the spectrum. The sample button starts without a mass. Practice predictions clear on replacement unless edited. Schema 2 and TSV columns retained. The legacy workspace and revealed fields remain research and false respectively.

## Checks and limitations

Node 24.22.3 and jsdom 25.0.1 on macOS. Engine, DOM, file input, JSON, pointer simulation and workflow tests passed for synthetic profile and centroid scenarios. Compared all 4 and 9 kDa profile panel calculations to captured 0.2.0 exports for both blank and populated mass paths. Results matched. Live browser rendering, native clipboard and download, Windows, offline network monitoring and real spectra remain unverified.

# Research and Learn · 2026-12-22 · development

Application 0.2.0 · imb-msp-isotope-explorer 0.2.0 · ion-and-spacing local-1. No Git tag or release.

## Science

Added two-peak measurement, inclusion rules, median neutral mass, signed median ppm, adjustable tolerance and possible M+1/M+2 flags. No reassignment or changes to the underlying peak search or mass formula. All six original 4 kDa panel results agreed exactly with the 0.1.0 JSON fixture. The new range assessment accounts for centroid lists that start slightly above a predicted position. The 9 kDa 10+ case is unresolved at 1% and supported at 0.5%.

## Data

No reference or practice spectrum changes. The build also locates the unchanged hashed prototype in the parent directory.

## Interface and export

Research is the default. Learn hides suggestions until reveal and preserves explicit edits across modes. Added per-panel exclusion, measurement by pointer or list, result table, TSV copy and JSON schema 2 with panel evidence, measurements, software identities, settings, assessment and exclusions. Prior records are readable as text. Neither version imports analysis JSON.

## Limitations and checks

macOS 27.3.1, Node 24.22.3 and jsdom 25.0.1. Engine, simulated file handling, JSON export and workspace tests passed. Both 4 and 9 kDa examples passed in profile and centroid formats across Research and Learn. Checked disclosure, trial preservation, pointer geometry with simulated width, tolerance boundaries, offsets, exclusions, clipboard fallback, lower threshold and discovery. Synthetic 400,000-row parse about 161 ms in Node. Live browser layout, native interaction, clipboard/download, network monitoring, Windows and real instrument validation remain pending. Development build only.

# Development preview · 2026-12-22

Application 0.1.0 · engine imb-msp-isotope-explorer 0.1.0 · ion-and-spacing local-1. New project identity. No repository, release notes, tests, exports or tags were available in the original folder. The v1_4 filename is not verified release history.

## Science

**Scientific results may change** relative to the preserved prototype. Previously the first above-threshold discovery peak seeded M₀. In a 501.1, 501.35, 501.6, 501.85 m/z baseline with heights 12, 70, 100, 55, reducing the first height to 0.5 at 1% shifted the seed to 501.35. Targeted mode leaves M₀ unassigned if the window is empty. Discovery still proposes the first detected peak. Anchored spacing, revised overlap suppression, profile edge handling, retaining unrounded m/z and stricter parsing can change assignments. Review on real spectra is pending. Ion ppm now uses predicted m/z instead of repeating neutral ppm.

## Data

Copied both constants unchanged from the hashed prototype. Upstream source dates and licence unknown. Added two deterministic teaching fixtures.

## Interface and export

Targeted comparison, discovery, explicit profile and centroid inputs, SVG panels, editable hypotheses, JSON schema 1. No prior export interface found.

## Limitations and checks

macOS 27.3.1, Node 24.22.3, jsdom 25.0.1. Engine and simulated DOM checks cover both exercises, malformed inputs, signed ppm, charge, discovery, reset, selection, file handlers and JSON generation. 400,000-row synthetic parse around 161 ms in Node. No external script or image references. Headless Firefox exited 134 before rendering and the in-app browser blocked file URLs. Live visual, keyboard, download, network monitoring, browser timing, Windows and acquisition-PC checks remain open. No published release.
