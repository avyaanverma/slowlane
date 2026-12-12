(() => {
  'use strict';

  const models = [
    {
      name: 'Cinder GT', paint: '#db611c', side: '#ab3d15', light: '#fa8d2e', dark: '#762e1a',
      trim: '#c1a99a', glass: '#335361', width: 0.98, length: 4.48, waist: 0.93, radius: 0.37,
      roof: 1.37, cabin: [-1.73, 1.00, -0.44, 0.40, 0.84, 0.66], axle: [-1.41, 1.39],
      nose: 0.78, tail: 0.92, lights: 'round', wheels: '#c6bdb2', accent: '#502718',
    },
    {
      name: 'Midnight 440', paint: '#272b34', side: '#181a21', light: '#464a55', dark: '#101219',
      trim: '#b5bac6', glass: '#364354', width: 1.02, length: 4.83, waist: 1.02, radius: 0.40,
      roof: 1.47, cabin: [-1.76, 0.98, -0.72, 0.35, 0.85, 0.72], axle: [-1.50, 1.49],
      nose: 0.96, tail: 0.99, lights: 'thin', wheels: '#969ca8', accent: '#6d6672',
    },
    {
      name: 'Slipstream R', paint: '#c4cbd6', side: '#909eae', light: '#ececf1', dark: '#6f7d94',
      trim: '#e2e6ec', glass: '#25465e', width: 0.96, length: 4.54, waist: 0.98, radius: 0.37,
      roof: 1.39, cabin: [-1.51, 1.10, -0.65, 0.37, 0.85, 0.68], axle: [-1.41, 1.42],
      nose: 0.82, tail: 0.99, lights: 'round', wheels: '#c6ced9', accent: '#246ed9',
    },
    {
      name: 'Limewire RS', paint: '#9bc83d', side: '#668929', light: '#c9ea65', dark: '#4f6826',
      trim: '#222b28', glass: '#325457', width: 0.94, length: 4.26, waist: 0.99, radius: 0.37,
      roof: 1.51, cabin: [-1.92, 1.04, -1.23, 0.26, 0.80, 0.71], axle: [-1.39, 1.32],
      nose: 0.83, tail: 0.98, lights: 'stacked', wheels: '#383a41', accent: '#20282d',
    },
    {
      name: 'Rosso Spider', paint: '#bc3840', side: '#8b252d', light: '#ed5355', dark: '#641e2b',
      trim: '#dac5b6', glass: '#4593a0', width: 0.94, length: 4.22, waist: 0.88, radius: 0.35,
      roof: 1.28, cabin: [-1.23, 1.05, -0.45, 0.49, 0.82, 0.69], axle: [-1.35, 1.35],
      nose: 0.75, tail: 0.82, lights: 'round', wheels: '#dcc4b7', accent: '#f0cf9e',
    },
    {
      name: 'Dustline 1600', paint: '#d9c5a0', side: '#a9916e', light: '#f6e2b9', dark: '#786552',
      trim: '#424345', glass: '#3a5b65', width: 0.98, length: 4.32, waist: 1.00, radius: 0.41,
      roof: 1.48, cabin: [-1.57, 1.03, -0.78, 0.37, 0.83, 0.68], axle: [-1.43, 1.39],
      nose: 0.88, tail: 0.92, lights: 'square', wheels: '#e2ded0', accent: '#de6637',
    },
    {
      name: 'Goldleaf 302', paint: '#d5a53c', side: '#a97629', light: '#e9c051', dark: '#7f5726',
      trim: '#dbceab', glass: '#38505f', width: 0.98, length: 4.61, waist: 0.99, radius: 0.38,
      roof: 1.43, cabin: [-1.77, 0.99, -0.65, 0.33, 0.84, 0.69], axle: [-1.47, 1.46],
      nose: 0.87, tail: 0.95, lights: 'triple', wheels: '#aaa38c', accent: '#3d3932',
    },
  ];

  const rubber = '#202126';
  const underbody = '#262529';
  const shadow = '#171a20';
  const lerp = (start, end, amount) => start + (end - start) * amount;

  function disk(geometry, x, y, z, radius, depth, sides, color, face, axis) {
    const center = axis === 'x' ? [x + depth, y, z] : [x, y, z + depth];
    const point = (angle, offset) => axis === 'x'
      ? [x + offset, y + Math.cos(angle) * radius, z + Math.sin(angle) * radius]
      : [x + Math.sin(angle) * radius, y + Math.cos(angle) * radius, z + offset];

    for (let side = 0; side < sides; side++) {
      const a = side * Math.PI * 2 / sides;
      const b = (side + 1) * Math.PI * 2 / sides;
      geometry.quad(point(a, 0), point(b, 0), point(b, depth), point(a, depth), color);
      geometry.tri(center, point(a, depth), point(b, depth), face);
    }
  }

  function wheel(geometry, car, sign, axleZ, rally) {
    const radius = car.radius;
    const faceX = sign * (car.width + (rally ? 0.022 : -0.025));
    const width = rally ? 0.30 : 0.255;
    const radial = (offset, scale, angle) => [
      faceX - sign * offset,
      radius + Math.cos(angle) * radius * scale,
      axleZ + Math.sin(angle) * radius * scale,
    ];
    const rings = [[width, 0.72], [width - 0.035, 0.98], [0.051, 1], [0, 0.89], [0, 0.64], [0.028, 0.61]];
    const sides = 16;
    for (let i = 0; i < sides; i++) {
      const a = i * Math.PI * 2 / sides;
      const b = (i + 1) * Math.PI * 2 / sides;
      const shades = ['#17181c', i % 2 ? rubber : '#2b2b30', '#35363b', '#25272c', car.wheels];
      for (let ring = 0; ring < rings.length - 1; ring++) {
        geometry.quad(
          radial(...rings[ring], a), radial(...rings[ring], b),
          radial(...rings[ring + 1], b), radial(...rings[ring + 1], a), shades[ring],
        );
      }
      geometry.tri(
        [faceX - sign * 0.037, radius, axleZ],
        radial(0.028, 0.61, a), radial(0.028, 0.61, b), '#292b30',
      );
    }
    const spokes = rally ? 6 : 5;
    for (let i = 0; i < spokes; i++) {
      const angle = i * Math.PI * 2 / spokes + 0.23;
      geometry.quad(
        radial(0.017, 0.58, angle - 0.09), radial(0.017, 0.58, angle + 0.07),
        radial(0.011, 0.17, angle + 0.24), radial(0.011, 0.17, angle - 0.17), car.wheels,
      );
    }
    disk(geometry, faceX - sign * 0.018, radius, axleZ, radius * 0.20, sign * 0.020, 8, car.wheels, '#c8c1ac', 'x');
  }

  function hull(geometry, car) {
    const half = car.length / 2;
    const doorRear = -0.64;
    const doorFront = 0.80;
    const sections = [
      [-half, 0.83, car.tail - 0.015],
      [-half + 0.22, 0.97, car.tail],
      [-1.14, 1.00, car.waist],
      [doorRear, 0.985, car.waist],
      [doorFront, 0.985, car.waist],
      [1.19, 1.00, lerp(car.waist, car.nose, 0.31)],
      [half - 0.23, 0.97, car.nose + 0.025],
      [half, 0.85, car.nose],
    ];
    const profile = sections.map(([z, width, height]) => {
      const x = width * car.width;
      return [
        [-x * 0.77, 0.39, z], [-x * 0.98, 0.55, z],
        [-x, height - 0.13, z], [-x * 0.93, height, z],
        [x * 0.93, height, z], [x, height - 0.13, z],
        [x * 0.98, 0.55, z], [x * 0.77, 0.39, z],
      ];
    });
    const colors = [car.dark, car.side, car.paint, car.light, car.paint, car.side, car.dark];
    for (let section = 0; section < profile.length - 1; section++) {
      for (let face = 0; face < 7; face++) {
        if (section === 3 && (face === 1 || face === 2 || face === 4 || face === 5)) continue;
        if (face === 3 && section !== 0 && section !== 6 &&
          sections[section][0] < car.cabin[1] && sections[section + 1][0] > car.cabin[0]) {
          const a = profile[section];
          const b = profile[section + 1];
          const edge = (point, sign) => [sign * car.cabin[4] * 0.962, point[1] - 0.005, point[2]];
          geometry.quad(a[3], b[3], edge(b[3], -1), edge(a[3], -1), car.light);
          geometry.quad(edge(a[4], 1), edge(b[4], 1), b[4], a[4], car.light);
          const exposedDeck = (t) => {
            if (t[0][2] < car.cabin[0]) return car.cabin[0];
            if (t[0][2] > car.cabin[1]) return car.cabin[1];
            return t[0][2];
          };
          const za = exposedDeck(a);
          const zb = exposedDeck(b);
          const edgeAt = (z, sign) => {
            const amount = (z - a[0][2]) / (b[0][2] - a[0][2]);
            return edge([0, lerp(a[3][1], b[3][1], amount), z], sign);
          };
          if (za !== a[0][2]) {
            geometry.quad(edge(a[3], -1), edgeAt(za, -1), edgeAt(za, 1), edge(a[4], 1), car.light);
          }
          if (zb !== b[0][2]) {
            geometry.quad(edgeAt(zb, -1), edge(b[3], -1), edge(b[4], 1), edgeAt(zb, 1), car.light);
          }
          continue;
        }
        geometry.quad(profile[section][face], profile[section + 1][face],
          profile[section + 1][face + 1], profile[section][face + 1], colors[face]);
      }
      geometry.quad(profile[section][7], profile[section + 1][7],
        profile[section + 1][0], profile[section][0], underbody);
    }
    for (const end of [profile[0], profile[profile.length - 1]]) {
      geometry.quad(end[0], end[1], end[6], end[7], car.dark);
      geometry.quad(end[1], end[2], end[5], end[6], car.side);
      geometry.quad(end[2], end[3], end[4], end[5], car.paint);
    }

    geometry.box(0, 0.47, 0, 1.62, 0.27, car.length - 0.39, underbody);
    geometry.box(0, 0.57, 0.05, 1.56, 0.06, 2.33, '#383335');
    geometry.box(-0.36, 0.78, 0.01, 0.47, 0.29, 0.48, car.accent);
    geometry.box(0.36, 0.78, 0.01, 0.47, 0.29, 0.48, car.accent);
    geometry.box(0, 0.76, 0.87, 1.42, 0.31, 0.36, '#242931');
    geometry.box(0, 0.69, -0.91, 1.48, 0.23, 0.51, '#27252a');
  }

  function fenders(geometry, car, sign, axle, rally) {
    const radius = car.radius + 0.062;
    const outer = car.width + (rally ? 0.054 : -0.016);
    const inner = car.width - 0.10;
    const point = (angle, offset, width) => [
      sign * width, car.radius + Math.cos(angle) * (radius + offset), axle + Math.sin(angle) * (radius + offset),
    ];
    for (let i = 0; i < 10; i++) {
      const a = lerp(-1.40, 1.40, i / 10);
      const b = lerp(-1.40, 1.40, (i + 1) / 10);
      geometry.quad(point(a, 0, outer), point(b, 0, outer), point(b, 0.052, inner), point(a, 0.052, inner),
        rally ? '#353536' : car.paint);
      geometry.quad(point(a, 0, inner), point(b, 0, inner), point(b, 0, outer), point(a, 0, outer), car.dark);
    }
  }

  function buildDoor(geometry, car, sign, transform) {
    const x = sign * car.width * 0.986;
    const skin = [
      [x * 0.98, 0.554, -0.635], [x * 0.98, 0.554, 0.795],
      [x, car.waist - 0.133, 0.795], [x * 0.93, car.waist - 0.008, 0.795],
      [x * 0.93, car.waist - 0.008, -0.635], [x, car.waist - 0.133, -0.635],
    ];
    const outer = skin.map(transform);
    const inner = skin.map(([px, y, z]) => transform([px - sign * 0.033, y, z]));
    const panel = (points, indices, color) => geometry.quad(...indices.map((index) => points[index]), color);
    panel(outer, [0, 1, 2, 5], car.side);
    panel(outer, [5, 2, 3, 4], car.paint);
    for (let i = 0; i < 6; i++) {
      const next = (i + 1) % 6;
      geometry.quad(outer[i], outer[next], inner[next], inner[i], car.dark);
    }
    panel(inner, [5, 2, 1, 0], '#4a443e');
    panel(inner, [4, 3, 2, 5], '#353334');
    const handle = (u, v) => transform([x * 0.962 + sign * 0.008, car.waist - v, u]);
    geometry.quad(handle(-0.43, 0.084), handle(-0.21, 0.084),
      handle(-0.21, 0.117), handle(-0.43, 0.117), car.trim);
  }

  function cabin(geometry, car, door, convertible) {
    const [rear, front, roofRear, roofFront, beltWidth, topWidth] = car.cabin;
    const beltY = car.waist - 0.015;
    const topY = car.roof;
    const sidePoint = (sign, u, v) => [
      sign * lerp(beltWidth, topWidth, v),
      lerp(beltY, topY, v),
      lerp(lerp(rear, roofRear, v), lerp(front, roofFront, v), u),
    ];
    for (const sign of [-1, 1]) {
      const angle = sign === -1 ? Math.min(1, Math.max(0, door)) * 1.16 : 0;
      const swing = (point) => {
        if (!angle) return point;
        const x = point[0] + car.width;
        const z = point[2] - 0.797;
        return [
          x * Math.cos(angle) + z * Math.sin(angle) - car.width,
          point[1],
          -x * Math.sin(angle) + z * Math.cos(angle) + 0.797,
        ];
      };
      buildDoor(geometry, car, sign, swing);
      geometry.box(sign * (car.width + 0.074), car.waist + 0.035, 0.67, 0.23, 0.11, 0.20, car.dark);
      geometry.box(sign * (car.width + 0.086), car.waist + 0.069, 0.684, 0.14, 0.068, 0.14, car.paint);

      if (convertible) {
        const point = (u, v) => sidePoint(sign, u, v);
        geometry.quad(point(0.88, 0), point(1, 0), point(1, 1), point(0.94, 1), car.trim);
        continue;
      }
      const sideSection = (start, end, transform, edgeColor, windowColor) => {
        const p = (u, v) => transform(sidePoint(sign, lerp(start, end, u), v));
        const corners = [p(0, 0), p(1, 0), p(1, 1), p(0, 1)];
        const inset = [p(0.049, 0.16), p(0.943, 0.16), p(0.940, 0.88), p(0.054, 0.88)];
        for (let i = 0; i < 4; i++) {
          const next = (i + 1) % 4;
          geometry.quad(corners[i], corners[next], inset[next], inset[i], edgeColor);
        }
        geometry.quad(inset[0], inset[1], inset[2], inset[3], windowColor);
      };
      const doorRear = (-0.635 - rear) / (front - rear);
      const doorFront = (0.795 - rear) / (front - rear);
      sideSection(0, doorRear, (p) => p, car.paint, '#2e4351');
      sideSection(doorRear, doorFront, swing, car.dark, car.glass);
      sideSection(doorFront, 1, (p) => p, car.paint, car.dark);
    }

    const screen = (end, color) => {
      const frontScreen = end === 1;
      const p = (u, v) => {
        const left = sidePoint(-1, end, v);
        const right = sidePoint(1, end, v);
        return [lerp(left[0], right[0], u), left[1], left[2]];
      };
      const outer = [p(0, 0), p(1, 0), p(1, 1), p(0, 1)];
      const inner = [p(0.069, 0.13), p(0.931, 0.13), p(0.940, 0.87), p(0.060, 0.87)];
      for (let i = 0; i < 4; i++) {
        const next = (i + 1) % 4;
        geometry.quad(outer[i], outer[next], inner[next], inner[i], convertible ? car.trim : car.paint);
      }
      geometry.quad(inner[0], inner[1], inner[2], inner[3], color);
      if (frontScreen) {
        const offset = (point) => [point[0], point[1], point[2] + 0.004];
        geometry.quad(offset(p(0.17, 0.15)), offset(p(0.56, 0.15)),
          offset(p(0.51, 0.19)), offset(p(0.19, 0.17)), '#243039');
      }
    };
    screen(1, car.glass);
    if (convertible) {
      for (const sign of [-1, 1]) {
        geometry.box(sign * 0.36, 0.91, -0.20, 0.38, 0.50, 0.19, '#bc875f');
        geometry.box(sign * 0.36, 1.14, -0.24, 0.21, 0.16, 0.15, '#e1b17e');
      }
      geometry.box(0, 0.90, -0.88, 1.46, 0.16, 0.40, '#3c3032');
      return;
    }
    screen(0, '#3c5261');
    const roof = [sidePoint(-1, 0, 1), sidePoint(-1, 1, 1), sidePoint(1, 1, 1), sidePoint(1, 0, 1)];
    const crown = (point) => [point[0] * 0.94, point[1] + 0.035, lerp(point[2], (roofFront + roofRear) / 2, 0.07)];
    for (let i = 0; i < 4; i++) {
      const next = (i + 1) % 4;
      geometry.quad(roof[i], roof[next], crown(roof[next]), crown(roof[i]), car.paint);
    }
    geometry.quad(...roof.map(crown), car.light);
  }

  function trim(geometry, car, braking, model) {
    const half = car.length / 2;
    const front = half + 0.012;
    const rear = -half - 0.012;
    const taillight = braking ? '#ff584e' : '#bf393d';
    geometry.box(0, 0.62, front, car.width * 1.66, 0.18, 0.08, shadow);
    geometry.box(0, 0.68, rear, car.width * 1.64, 0.24, 0.07, shadow);
    geometry.box(0, 0.47, front, car.width * 1.74, 0.085, 0.11, car.trim);
    geometry.box(0, 0.47, rear, car.width * 1.76, 0.080, 0.13, car.trim);
    geometry.box(0, 0.60, rear - 0.049, 0.27, 0.081, 0.020, '#e9dac1');
    geometry.box(0, 0.592, rear - 0.062, 0.13, 0.023, 0.012, '#645b59');

    for (const sign of [-1, 1]) {
      const x = sign * 0.63;
      const y = Math.min(car.nose - 0.112, 0.705);
      if (model === 0 || model === 4) {
        disk(geometry, x, y, front, 0.121, 0.039, 10, car.trim, '#eee9c6', 'z');
      } else {
        geometry.box(x, y, front + 0.039, 0.33, 0.091, 0.054, car.trim);
        geometry.box(x, y + 0.006, front + 0.070, 0.25, 0.055, 0.030, '#eeedd4');
      }
      geometry.box(x, 0.53, front + 0.046, 0.17, 0.036, 0.018, '#efae53');
      geometry.box(sign * 0.72, 0.40, rear + 0.026, 0.14, 0.087, 0.19, '#66615e');
      switch (car.lights) {
        case 'round':
          for (const offset of [0, 0.17]) {
            disk(geometry, sign * (0.47 + offset), 0.701, rear - 0.026, 0.069, -0.022, 10, '#4b2425', taillight, 'z');
          }
          break;
        case 'triple':
          for (const offset of [0, 0.092, 0.184]) {
            geometry.box(sign * (0.45 + offset), 0.71, rear - 0.039, 0.053, 0.125, 0.028, taillight);
          }
          break;
        case 'stacked':
          geometry.box(sign * 0.72, 0.755, rear - 0.033, 0.136, 0.227, 0.028, taillight);
          geometry.box(sign * 0.72, 0.74, rear - 0.05, 0.139, 0.045, 0.016, '#f9bc75');
          break;
        case 'square':
          geometry.box(sign * 0.63, 0.70, rear - 0.039, 0.31, 0.127, 0.029, taillight);
          geometry.box(sign * 0.69, 0.70, rear - 0.055, 0.14, 0.044, 0.012, '#f2c87d');
          break;
        default:
          geometry.box(sign * 0.50, 0.702, rear - 0.041, 0.58, 0.076, 0.031, taillight);
      }
    }
  }

  function hoodLine(geometry, car, x, width, color) {
    const segments = [
      [car.cabin[1] + 0.01, lerp(lerp(car.waist, car.nose, 0.31), car.waist, (1.19 - car.cabin[1] - 0.01) / 0.39) + 0.012],
      [1.19, lerp(car.waist, car.nose, 0.31) + 0.012],
      [car.length / 2 - 0.23, car.nose + 0.037],
      [car.length / 2 - 0.025, car.nose + 0.016],
    ];
    for (let i = 0; i < segments.length - 1; i++) {
      const [az, ay] = segments[i];
      const [bz, by] = segments[i + 1];
      geometry.quad([x - width / 2, ay, az], [x - width / 2, by, bz],
        [x + width / 2, by, bz], [x + width / 2, ay, az], color);
    }
  }

  function stripes(geometry, car, offsets, width, color, roof = true) {
    for (const x of offsets) {
      hoodLine(geometry, car, x, width, color);
      if (roof) {
        geometry.box(x, car.roof + 0.038, (car.cabin[2] + car.cabin[3]) / 2,
          width, 0.007, (car.cabin[3] - car.cabin[2]) * 0.925, color);
      }
      const z = -car.length / 2;
      const za = z + 0.22;
      const bz = car.cabin[0] - 0.012;
      const endY = lerp(car.tail, car.waist, (bz - za) / (-1.14 - za));
      const xx = width / 2;
      geometry.quad([x - xx, car.tail - 0.004, z], [x - xx, car.tail + 0.011, za],
        [x + xx, car.tail + 0.011, za], [x + xx, car.tail - 0.004, z], color);
      if (bz > za) {
        geometry.quad([x - xx, car.tail + 0.011, za], [x - xx, endY + 0.011, bz],
          [x + xx, endY + 0.011, bz], [x + xx, car.tail + 0.011, za], color);
      }
    }
  }

  function signatures(geometry, car, model) {
    const z = -car.length / 2;
    switch (model) {
      case 0:
        geometry.box(0, car.tail + 0.047, z + 0.20, 1.56, 0.101, 0.185, car.paint);
        geometry.box(0, car.tail + 0.101, z + 0.17, 1.51, 0.022, 0.071, car.light);
        for (const sign of [-1, 1]) hoodLine(geometry, car, sign * 0.52, 0.025, car.paint);
        break;
      case 1:
        geometry.box(0, 0.990, 1.61, 0.70, 0.106, 0.91, '#151922');
        geometry.box(0, 1.14, 1.64, 0.47, 0.23, 0.73, '#9a9ca5');
        geometry.box(0, 1.31, 1.66, 0.65, 0.15, 0.60, '#525967');
        geometry.box(0, 1.29, 1.98, 0.54, 0.093, 0.058, '#1d2029');
        for (const x of [-0.16, 0, 0.16]) disk(geometry, x, 1.30, 2.015, 0.039, 0.020, 8, '#a48f80', '#913f33', 'z');
        for (const sign of [-1, 1]) {
          geometry.box(sign * 0.32, 1.37, 1.64, 0.068, 0.052, 0.51, '#bbc0c5');
          geometry.box(sign * 0.92, 0.472, -0.65, 0.098, 0.083, 0.65, '#777887');
        }
        break;
      case 2:
        stripes(geometry, car, [-0.16, 0.16], 0.19, car.accent);
        geometry.box(0, 1.30, z + 0.27, 1.85, 0.096, 0.30, car.accent);
        geometry.box(0, 1.345, z + 0.18, 1.78, 0.027, 0.096, '#6ba6f3');
        for (const sign of [-1, 1]) {
          geometry.box(sign * 0.59, 1.15, z + 0.30, 0.090, 0.31, 0.15, '#53697e');
          geometry.box(sign * 0.94, 1.31, z + 0.27, 0.062, 0.14, 0.33, '#3f4d64');
        }
        break;
      case 3:
        stripes(geometry, car, [0], 0.46, car.accent);
        geometry.box(0, 1.36, z + 0.19, 1.55, 0.11, 0.30, '#263133');
        geometry.box(0, 1.424, z + 0.12, 1.44, 0.03, 0.064, car.light);
        geometry.box(0.49, 1.556, -0.84, 0.04, 0.04, 0.29, '#1e2b2f');
        for (const sign of [-1, 1]) geometry.box(sign * 0.94, 0.49, z + 0.043, 0.126, 0.13, 0.15, '#35413c');
        break;
      case 4:
        stripes(geometry, car, [0], 0.20, car.accent, false);
        geometry.box(0, 0.74, 1.39, 0.59, 0.084, 0.21, car.paint);
        for (const sign of [-1, 1]) {
          geometry.box(sign * 0.64, 0.833, z + 0.25, 0.21, 0.04, 0.32, car.trim);
          geometry.box(sign * 0.51, 0.844, z + 0.26, 0.055, 0.04, 0.32, car.trim);
        }
        break;
      case 5:
        stripes(geometry, car, [-0.18], 0.24, car.accent);
        stripes(geometry, car, [0.031], 0.15, '#478090');
        geometry.box(0, 0.76, car.length / 2 + 0.16, 0.96, 0.10, 0.14, '#373738');
        for (const x of [-0.37, -0.12, 0.12, 0.37]) {
          disk(geometry, x, 0.79, car.length / 2 + 0.21, 0.093, 0.047, 10, '#595551', '#fcebb6', 'z');
        }
        geometry.box(0, 1.545, -0.38, 0.43, 0.065, 0.46, car.accent);
        geometry.box(0, 1.585, -0.40, 0.31, 0.033, 0.275, '#edaa5e');
        for (const sign of [-1, 1]) {
          geometry.box(sign * 0.93, 0.27, -1.89, 0.21, 0.32, 0.063, '#aa483f');
          geometry.box(sign * 0.95, 0.27, 0.96, 0.18, 0.32, 0.059, '#aa483f');
        }
        break;
      case 6:
        stripes(geometry, car, [-0.32, 0.32], 0.17, car.accent);
        geometry.box(0, 0.984, 1.66, 0.50, 0.17, 0.62, '#494139');
        geometry.box(0, 1.076, 1.69, 0.39, 0.035, 0.51, '#665240');
        geometry.box(0, 1.02, 2.002, 0.37, 0.071, 0.037, '#1d1e20');
        geometry.box(0, car.tail + 0.025, z + 0.17, 1.61, 0.11, 0.16, '#413a30');
        for (const sign of [-1, 1]) geometry.box(sign * 0.93, 0.48, -0.30, 0.097, 0.07, 1.20, car.accent);
        break;
    }
  }

  function build(index, mesh, braking = false, door = 0) {
    const model = Number.isInteger(index) && models[index] ? index : 0;
    const car = models[model];
    const rally = model === 5;
    const convertible = model === 4;
    hull(mesh, car);
    cabin(mesh, car, door, convertible);
    for (const sign of [-1, 1]) {
      for (const axle of car.axle) {
        wheel(mesh, car, sign, axle, rally);
        fenders(mesh, car, sign, axle, rally);
      }
    }
    trim(mesh, car, braking, model);
    signatures(mesh, car, model);
  }

  window.Cars = { names: models.map(({ name }) => name), build };
})();
