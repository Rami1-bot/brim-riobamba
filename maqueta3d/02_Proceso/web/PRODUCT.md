# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static HTML + CSS + three.js (ES modules, no build step), published on GitHub Pages. The 3D viewer is a component embedded inside the project's web page (user, 27 Nov 2026).

## Users

- Hackathon CoAfina 2026 jury (Reto 10, «Protégete de los riesgos climáticos», retador Camilo Ruiz-Méndez, U. Salamanca) evaluating Team Luminaris's proposal, during the live presentation and afterwards on their own devices.
- Students and staff of the Colegio Pedro Vicente Maldonado (Riobamba, Ecuador) who want to understand how heavy rain affects their building.
- Spanish-speaking audience.

## Product Purpose

An interactive 3D model of the Colegio Pedro Vicente Maldonado (built 1920-1927) showing what happens to intense rain inside the building: how much falls on the roof, how much drains into the two courtyards, how high the water rises when the drains are clogged or the street sewer is full, and when it would reach the galleries. Success: a visitor moves the rain and drain controls and understands in seconds where the real risk is (drain maintenance and saturated street sewers), backed by official data.

## Positioning

- Built from the real building: OpenStreetMap footprint, the original 1921 floor plans (INPC), and photographs.
- Driven by a transparent water balance using the official INAMHI rainfall intensity curve for station M0057 Riobamba Aeropuerto.
- Assumptions are visible and editable, not hidden behind a single scary number.

## Operating Context

- Embedded in the team's project web page; also projected during the hackathon presentation (27-29 Nov 2026).
- Data files come from `02_Proceso/simulacion/` (escenarios_web.json, techo_captacion.json); the model comes from `02_Proceso/modelo_3d/colegio_maldonado.glb`.
- Rendered videos (Mantaflow courtyard flooding, orbit) exist as supporting media.

## Capabilities and Constraints

- Controls: rain intensity (mm/h), duration, drain blockage (%), drain pipe diameter, street-flooded toggle; the courtyard water level and key numbers update live.
- Model-run results must stay faithful to `balance_patio.py`. The viewer may recompute the same equations client-side but must not invent other numbers.
- Assumptions to show and let users change: drain pipe diameter (default Ø150 mm), gallery step height (default 15 cm), blockage.
- Runs on modest laptops and phones: GLB about 1.7 MB, textures 1K.
- Undecided: the final structure of the host web page.

## Evidence on Hand

- INAMHI IDF equation, station M0057 (Cuadro N.º 27, p. 55).
- ERA5-Land and ESPOCH station series.
- Roof catchment computed from the 3D geometry: ~728 m² of roof drains to each courtyard, 1,568 m² drains to the street.
- El Universo (18 Nov 2026): the streets around the school were among the 8 flooded points after the 17 Nov hailstorm.
- Photos with credits in `01_Entrada/colegio_pvm/`.
- Absent and not to be fabricated: measured drain sizes, the real step height, and any record of water entering the building.

## Product Principles

1. Truth first: every number traces to a source or to a labelled assumption.
2. Understand in seconds: the courtyard water level is the protagonist; numbers support it.
3. Respect the heritage building: the model is a portrait of a 1927 landmark, not a generic box.
4. Honest uncertainty: show ranges and assumptions instead of alarming single values.

## Accessibility & Inclusion

Spanish copy. Controls usable by keyboard and touch. Text legible when projected.
