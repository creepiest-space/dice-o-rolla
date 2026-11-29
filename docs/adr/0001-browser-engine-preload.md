# Share browser dependency preparation across engine instances

Integrators can sometimes prepare dependencies before a rendering container is available.
The browser entry point exposes an explicit preload that shares adapter loading and Rapier WASM
initialization across engine instances. The factory owns each physical world and WebGL renderer
so applications can choose when to start shared preparation and still receive a roll-ready engine.
