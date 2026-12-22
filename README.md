# Offline Peptide Isotope Explorer

Inspect isotope clusters in a peptide mass spectrum, check charge assignments and compare candidate neutral masses with an optional prediction. The viewer runs locally in your browser. No installation, account or internet connection is required after download.

Developed by the **Mass Spectrometry Platform**, Institute for Molecular Bioscience, The University of Queensland.

**Beta · IMB-MSP**
For teaching and exploratory analysis of resolved, positively protonated peptide ions. All assignments are provisional.

## Download and open

1. Open **Releases** on the repository page and select a release or pre-release.
2. Under **Assets**, download **offline-peptide-isotope-explorer.html**.
3. Double-click the downloaded file to open it in your browser.

**Only the HTML file is needed.** If there is no release yet, open [offline-peptide-isotope-explorer.html](offline-peptide-isotope-explorer.html) in the repository and choose **Download raw file**. This gives you the current development build.

## Try a spectrum

Choose **Load 4 kDa example** or **Try 9 kDa** to explore synthetic data. To use your own spectrum, choose **Clear** first, then follow these steps.

1. Under **Settings**, choose **Profile** for a continuous sampled trace or **Centroid** for a peak list.
2. Open a text file or paste two columns of m/z and intensity.
3. Optionally enter the expected **neutral monoisotopic mass** in Da. Include any modifications in your prediction.
4. Choose **Explore spectrum**. Without a prediction, clusters appear in increasing m/z order. With a prediction, the closest mass matches appear first. The prediction does not change which clusters are detected.

For a quick check, select **Centroid**, paste the following data and enter **1000** Da.

```csv
m/z,intensity
501.00727647,100
501.50895388,58
502.01063130,18
```

Expect one **2+** cluster with a candidate neutral mass of **1000.0000 Da**.

## Inspect a cluster

Open **Inspect peaks & calculations** to measure spacing, change the assigned charge or candidate M₀, and add a cluster note. **Measure Δm/z** estimates charge from two adjacent peaks in the same cluster. Edit **Charge** to apply a different value. **Reset panel** restores the original suggestion.

The first detected peak can be M+1 or M+2 if M₀ is weak or missing. Check several consecutive spacings, compare independent charge states and inspect the original trace for overlap. A mass match alone cannot establish identity or purity. The in-app guide covers interpretation and when to consider average mass.

## Save your work

Open **Export** to choose a format.

- **Print / Save PDF** creates a report with the current plots, display order and notes. Choose A4 portrait, disable browser headers and footers, and check the preview.
- **Copy results** copies a tab-separated table for a spreadsheet.
- **Save JSON** records the original spectrum, settings, assignments, notes and software versions. To reproduce an analysis, use the matching build, paste the contents of `originalXY` and restore settings and edits manually. The viewer does not import JSON sessions.

Save before closing the tab, clearing the viewer or loading another spectrum. Changing only the prediction or tolerance retains assignments. Changing detection settings resets trial assignments and requires an unambiguous cluster match to carry notes forward. Review exports for sample identifiers and confidential data before sharing.

<details>
<summary>Input requirements and calculation details</summary>

Use decimal points and separate columns with whitespace, commas or semicolons. An optional header such as `m/z,intensity` is accepted. Supply positive m/z values and non-negative intensities with at least one positive signal. Duplicate m/z values retain the highest intensity.

- **Input limits** — 400,000 rows, 35 MB per file or 35 million pasted characters. Profile data requires at least 20 distinct m/z values and centroid data requires at least three.
- **Detection** — the default search covers 2+ through 10+ at 1% of the strongest peak in the entire spectrum. The charge range is adjustable within 1+ to 20+. Detection requires at least three consecutive peaks and accepts up to 20,000 qualifying peaks.
- **Profile data** — the viewer uses sampled maxima without smoothing or interpolation. Within nine samples on each side, prominence must reach both 1.5% of the apex and 0.006% of the base peak.
- **Spacing** — expected Δ(m/z) ≈ 1.00335483507 / z. The search checks up to ten peaks per series, allowing the smaller of 0.025 m/z or 8% of one spacing around each position anchored to the first peak. Overlapping candidate series may be suppressed.
- **Neutral mass** — for positive protonated ions, M = z × (M₀ m/z − 1.007276466621) Da. The default tolerance is ±5 ppm. Signed neutral error in ppm is 1,000,000 × (observed − expected) / expected.

</details>

<details>
<summary>Build and test from source</summary>

Run these commands from the repository root with Python 3, Node.js and npm. Only the interface tests require jsdom.

```sh
python3 build.py
node test.cjs
npm install --no-save --package-lock=false jsdom@25.0.1
node dom.test.cjs
node modes.test.cjs
```

The build uses the bundled constants in [src/manifest.json](src/manifest.json). If the historical prototype is available in this directory or its parent, the build verifies its SHA-256. Otherwise it reports that the optional provenance check was skipped.

See [CHANGELOG.md](CHANGELOG.md) for changes and validation limits. Automated tests use synthetic spectra. Real instrument data, live browser compatibility and PDF pagination still need verification.

</details>

## Licence

[MIT License](LICENSE) · Copyright (c) 2026 The University of Queensland. Keep the copyright and permission notice with copies or substantial portions of the software. The standalone HTML includes the notice.
