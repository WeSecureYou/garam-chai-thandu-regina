// The background builder shares its code with the page but has no page: these stand in for what that code asks at the start.
self.matchMedia ||= () => ({ matches: false }); self.screen ||= { width: 300, height: 300 };
self.devicePixelRatio ||= 1;
self.document ||= { addEventListener() {}, createElement() { throw new Error('no page here'); } };
