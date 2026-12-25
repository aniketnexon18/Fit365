// Real-time Accelerometer Step Pedometer (works indoors & outdoors)

export async function requestMotionPermission() {
  if (typeof window === 'undefined' || typeof DeviceMotionEvent === 'undefined') {
    return false;
  }
  if (typeof DeviceMotionEvent.requestPermission === 'function') {
    try {
      const state = await DeviceMotionEvent.requestPermission();
      return state === 'granted';
    } catch {
      return false;
    }
  }
  return true;
}

export function startStepPedometer(onStep) {
  if (typeof window === 'undefined' || !('DeviceMotionEvent' in window)) {
    return () => {};
  }

  let gravity = 9.81;
  let initialized = false;
  let lastStepTime = 0;
  let readyForNextPeak = true;
  const recentStepTimes = [];

  const STEP_THRESHOLD = 1.25; // m/s^2 linear acceleration peak
  const RESET_THRESHOLD = 0.45; // hysteresis reset below this
  const MIN_STEP_GAP_MS = 300; // max ~3.3 steps/sec

  const handleMotion = (event) => {
    const accNoG = event.acceleration;
    const accWithG = event.accelerationIncludingGravity;

    let linearMag = 0;

    if (
      accNoG &&
      typeof accNoG.x === 'number' &&
      typeof accNoG.y === 'number' &&
      typeof accNoG.z === 'number' &&
      (accNoG.x !== 0 || accNoG.y !== 0 || accNoG.z !== 0)
    ) {
      linearMag = Math.sqrt(accNoG.x * accNoG.x + accNoG.y * accNoG.y + accNoG.z * accNoG.z);
    } else if (
      accWithG &&
      typeof accWithG.x === 'number' &&
      typeof accWithG.y === 'number' &&
      typeof accWithG.z === 'number'
    ) {
      const mag = Math.sqrt(
        accWithG.x * accWithG.x + accWithG.y * accWithG.y + accWithG.z * accWithG.z
      );
      if (!initialized) {
        gravity = mag;
        initialized = true;
      } else {
        gravity = 0.88 * gravity + 0.12 * mag;
      }
      linearMag = Math.abs(mag - gravity);
    } else {
      return;
    }

    const now = Date.now();

    if (linearMag < RESET_THRESHOLD) {
      readyForNextPeak = true;
    }

    if (readyForNextPeak && linearMag >= STEP_THRESHOLD && now - lastStepTime >= MIN_STEP_GAP_MS) {
      readyForNextPeak = false;
      lastStepTime = now;

      recentStepTimes.push(now);
      while (recentStepTimes.length > 0 && now - recentStepTimes[0] > 10000) {
        recentStepTimes.shift();
      }

      let cadenceSpm = 100;
      if (recentStepTimes.length >= 2) {
        const spanMin = (now - recentStepTimes[0]) / 60000;
        if (spanMin > 0) {
          cadenceSpm = Math.min(200, Math.max(40, Math.round((recentStepTimes.length - 1) / spanMin)));
        }
      }

      onStep({ cadenceSpm, timestamp: now });
    }
  };

  window.addEventListener('devicemotion', handleMotion, true);
  return () => {
    window.removeEventListener('devicemotion', handleMotion, true);
  };
}
