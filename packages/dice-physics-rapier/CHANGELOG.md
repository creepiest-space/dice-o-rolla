# @dice-o-rolla/dice-physics-rapier

## 0.6.0

### Patch Changes

- d011025: Add optional browser dependency preloading and compact top-down and angled tray views with visible rims aligned to the physics walls. Allow Rapier WASM initialization to be retried after failure.
- @dice-o-rolla/dice-core@0.6.0
  - @dice-o-rolla/dice-physics@0.6.0

## 0.5.1

### Patch Changes

- Apply PandaGM Standard Numbers to the D&D dice definitions and regenerate diagnostic net assets.
- Updated dependencies
  - @dice-o-rolla/dice-core@0.5.1
  - @dice-o-rolla/dice-physics@0.5.1

## 0.5.0

### Patch Changes

- @dice-o-rolla/dice-core@0.5.0
  - @dice-o-rolla/dice-physics@0.5.0

## 0.4.0

### Patch Changes

- @dice-o-rolla/dice-core@0.4.0
  - @dice-o-rolla/dice-physics@0.4.0

## 0.3.1

### Patch Changes

- a840fe3: Restore deterministic repeated seeded simulations by resetting Rapier solver state, and terminate
  replay cleanly when its frame scheduler throws.
- Updated dependencies [a840fe3]
  - @dice-o-rolla/dice-physics@0.3.1
  - @dice-o-rolla/dice-core@0.3.1

## 0.3.0

### Patch Changes

- Updated dependencies
  - @dice-o-rolla/dice-core@0.3.0
  - @dice-o-rolla/dice-physics@0.3.0

## 0.2.0

### Minor Changes

- 491e1ae: Add engine-owned visual preset registration, mapped physical shapes, bounded Rapier collision and
  impact-force events, plus an optional production asset package with Web Audio sprites, KTX2 PBR
  skins, independent registries, and a procedural build-time pipeline. Harden engine initialization,
  promise termination, adapter cleanup, and browser mount/unmount lifecycle guarantees.

### Patch Changes

- Updated dependencies [491e1ae]
- Updated dependencies [d97722f]
  - @dice-o-rolla/dice-physics@0.2.0
  - @dice-o-rolla/dice-core@0.2.0

## 0.1.1

### Patch Changes

- @dice-o-rolla/dice-core@0.1.1
  - @dice-o-rolla/dice-physics@0.1.1

## 0.1.0

### Minor Changes

- 325802b: Prepare the first coordinated release of the framework-neutral physical dice engine, including
  standard and percentile notation, Rapier simulation, Three.js renderers, and local integration
  artifacts.

### Patch Changes

- Updated dependencies [325802b]
  - @dice-o-rolla/dice-core@0.1.0
  - @dice-o-rolla/dice-physics@0.1.0
