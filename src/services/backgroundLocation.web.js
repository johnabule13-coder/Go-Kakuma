// Background tracking is Android-only; the web version uses in-page timers instead.
export const setTracking = async () => ({ background: false });
export const stopTracking = async () => {};
