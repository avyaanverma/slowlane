// The vehicle's yaw is independent of the road until auto-steering is enabled.
(() => {
  'use strict';

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const approach = (value, target, delta) => value + clamp(target - value, -delta, delta);
  const shiftRatios = [.26, .43, .61, .81, 1.00, 1.22];
  const profiles = [
    [158, 4.6, 800, 6600], // Cinder GT
    [181, 5.4, 850, 6100], // Midnight 440
    [177, 5.1, 900, 7600], // Slipstream R
    [153, 4.8, 880, 7300], // Limewire RS
    [163, 4.5, 860, 6900], // Rosso Spider
    [142, 4.6, 950, 7100], // Dustline 1600
    [169, 4.9, 830, 6400], // Goldleaf 302
    [188, 5.9, 1250, 12500], // Crimson Velo
    [165, 5.1, 1120, 9400], // Juniper 650
    [147, 4.6, 1220, 9900], // Mesa Trail
  ].map(([kmh, pull, idle, redline]) => ({ topSpeed: kmh / 3.6, pull, idle, redline }));

  function profile(index) {
    return profiles[index] || profiles[0];
  }

  function laneLimit(z, theme, bike) {
    return (World.width?.(z, theme) ?? 4.56) - (bike ? .56 : 1.12);
  }

  function align(r, theme) {
    const slope = World.slope(r.z, theme);
    r.x = World.road(r.z, theme) + r.lane * Math.hypot(1, slope);
    r.direction = Math.atan(slope);
    r.steer = 0;
    r.edge = 0;
    r.throttle = 0;
    r.gear = 1;
    r.shift = 0;
    r.rpm = profile(r.vehicle).idle;
  }

  function updateEngine(r, input, dt, engine) {
    const { brake, stop } = input;
    const pedal = clamp(Number(input.throttle) || 0, 0, 1);
    const oldSpeed = r.speed;
    const cruise = r.auto && !brake && !stop;
    const demand = cruise ? clamp(.17 + (7.5 - oldSpeed) * .29, 0, .68) : pedal;
    r.throttle += (demand - r.throttle) * (1 - Math.exp(-dt * (demand > r.throttle ? 3.5 : 7.8)));

    const revving = stop && Math.abs(oldSpeed) < .32 && pedal > .02;
    const kmh = Math.abs(oldSpeed) * 3.6;
    let gear = r.gear > 0 ? r.gear : 1;
    const ceiling = gear => engine.topSpeed * shiftRatios[gear - 1] * 3.6;
    if (revving) gear = 0;
    else if (oldSpeed < -.09 || (brake && oldSpeed <= 0)) gear = -1;
    else {
      const upshift = .77 + .17 * r.throttle;
      while (gear < shiftRatios.length && kmh > ceiling(gear) * upshift) gear++;
      while (gear > 1 && kmh < ceiling(gear - 1) * (upshift - .13)) gear--;
    }
    r.shift = gear > 0 && r.gear > 0 && gear !== r.gear ? .20 : Math.max(0, r.shift - dt);
    r.gear = gear;
    const rpmRatio = revving
      ? r.throttle * .96
      : (gear < 1 ? Math.min(.48, kmh / 49) : kmh / ceiling(gear)) +
        (stop || brake ? 0 : r.throttle * Math.max(0, .30 * (1 - kmh / 30)));
    const targetRPM = engine.idle + clamp(rpmRatio, 0, 1) * (engine.redline - engine.idle);
    r.rpm += (targetRPM - r.rpm) * (1 - Math.exp(-dt * (r.shift > 0 ? 12 : 6.8)));

    const hill = 7.7 * clamp(Number(r.grade) || 0, -.22, .22);
    if (stop) {
      r.speed = approach(oldSpeed, 0, dt * 12);
    } else if (brake) {
      r.speed = oldSpeed > 0
        ? Math.max(0, oldSpeed - dt * (8.0 + hill))
        : Math.max(-6.2, oldSpeed - dt * (2.5 + hill) * (1 + oldSpeed / 6.2));
    } else if (cruise) {
      r.speed = approach(oldSpeed, 7.5, dt * (oldSpeed > 7.5 ? 3.0 : 2.35));
    } else {
      const drag = (Math.abs(oldSpeed) / engine.topSpeed) ** 2;
      const pull = engine.pull * (r.shift > 0 ? .46 : 1);
      if (oldSpeed >= 0) {
        const acceleration = r.throttle * pull * (1 - .79 * drag) - .36 - (pull * .21 - .36) * drag - hill;
        r.speed = Math.max(0, oldSpeed + acceleration * dt);
        if (demand < .01 && oldSpeed < .19) r.speed = 0;
      } else {
        r.speed = approach(oldSpeed, 0, dt * (.68 + r.throttle * 8));
      }
      r.speed = Math.min(r.speed, engine.topSpeed * 1.18);
    }
  }

  function advance(r, input, dt, theme, bike) {
    const engine = profile(r.vehicle ?? (bike ? 7 : 0));
    updateEngine(r, input, dt, engine);
    const turn = clamp(Number(input.turn) || 0, -1, 1);
    r.steer += (turn - r.steer) * (1 - Math.exp(-dt * (turn ? 8.6 : 16)));
    const oldX = r.x;
    const oldZ = r.z;
    const travel = r.speed * dt;

    if (r.assist) {
      r.z += travel / Math.hypot(1, World.slope(r.z, theme));
      const limit = laneLimit(r.z, theme, bike);
      r.lane = clamp(approach(r.lane, 1.86, Math.abs(travel) * .31), -limit, limit);
      const slope = World.slope(r.z, theme);
      r.x = World.road(r.z, theme) + r.lane * Math.hypot(1, slope);
      const delta = Math.atan(slope) - r.direction;
      r.direction += clamp(Math.atan2(Math.sin(delta), Math.cos(delta)), -dt * 1.45, dt * 1.45);
      r.edge = 0;
    } else {
      const speed = Math.abs(r.speed);
      const yawRate = (bike ? .178 : .153) / (1 + .045 * speed + .0038 * speed ** 2);
      const moving = r.edge ? Math.sign(r.speed || 1) * Math.max(3.3, speed) : r.speed;
      r.direction += r.steer * moving * dt * yawRate;
      const z = r.z + Math.cos(r.direction) * travel;
      const x = r.x + Math.sin(r.direction) * travel;
      const center = World.road(z, theme);
      const crossSection = Math.hypot(1, World.slope(z, theme));
      const limit = laneLimit(z, theme, bike);
      const lane = (x - center) / crossSection;
      r.lane = clamp(lane, -limit, limit);
      r.x = center + r.lane * crossSection;
      r.z = z;
      if (Math.abs(lane) > limit) {
        r.edge = Math.sign(lane);
        // Losing speed gives the player a chance to steer back off the shoulder.
        if (speed > 1.65) r.speed = approach(r.speed, Math.sign(r.speed) * 1.65, dt * (speed > 4.6 ? 16 + speed * .70 : 6));
      } else if (Math.abs(lane) < limit - .10) {
        r.edge = 0;
      }
    }
    r.distance += Math.hypot(r.x - oldX, r.z - oldZ);
  }

  window.Motion = { align, advance, profile };
})();
