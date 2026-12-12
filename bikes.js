(function () {
  'use strict';

  const graphite = '#1a2228';
  const tire = '#20252b';
  const tread = '#2c3439';
  const steel = '#778b92';
  const glass = '#ffe6b5';
  const saddle = '#232a30';

  const models = [
    {
      name: 'Crimson Velo', kind: 'sport', paint: '#ec3746', shade: '#a52237', light: '#fb7072',
      stripe: '#fff3e2', frame: '#373e4b', rims: '#e5484f', seat: '#232830', pipes: '#b0bac1',
      wheelbase: 1.53, frontRadius: .31, rearRadius: .31, frontWidth: .135, rearWidth: .175,
      handleY: 1.12, handleZ: .51, handleX: .34, seatY: .92, seatZ: -.37,
    },
    {
      name: 'Juniper 650', kind: 'cafe', paint: '#2d9b95', shade: '#22675f', light: '#70c4b1',
      stripe: '#eee0ba', frame: '#2c3738', rims: '#a1aa9f', seat: '#654033', pipes: '#b6b4a0',
      wheelbase: 1.49, frontRadius: .335, rearRadius: .325, frontWidth: .115, rearWidth: .14,
      handleY: 1.14, handleZ: .55, handleX: .35, seatY: .95, seatZ: -.34,
    },
    {
      name: 'Mesa Trail', kind: 'trail', paint: '#f1b532', shade: '#b77521', light: '#ffda72',
      stripe: '#fff0c8', frame: '#393c33', rims: '#6b6f59', seat: '#253238', pipes: '#8d9390',
      wheelbase: 1.57, frontRadius: .355, rearRadius: .335, frontWidth: .124, rearWidth: .15,
      handleY: 1.34, handleZ: .50, handleX: .44, seatY: 1.04, seatZ: -.32,
    },
  ];
  const names = models.map(model => model.name);

  function pointAlong(a, b, t) {
    return a.map((value, axis) => value + (b[axis] - value) * t);
  }

  function cross(a, b) {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  }

  function unit(vector) {
    const length = Math.hypot(...vector);
    return vector.map(value => value / length);
  }

  function pipe(mesh, a, b, radius, color, endRadius = radius, sides = 8, cap = false) {
    const axis = unit(b.map((value, dimension) => value - a[dimension]));
    const u = unit(cross(axis, Math.abs(axis[0]) < .9 ? [1, 0, 0] : [0, 1, 0]));
    const v = cross(axis, u);
    const ring = (center, r, index) => {
      const angle = 2 * Math.PI * index / sides;
      return center.map((value, dimension) => value + r * (u[dimension] * Math.cos(angle) + v[dimension] * Math.sin(angle)));
    };
    for (let i = 0; i < sides; i++) {
      const a0 = ring(a, radius, i), a1 = ring(a, radius, i + 1);
      const b0 = ring(b, endRadius, i), b1 = ring(b, endRadius, i + 1);
      mesh.quad(a0, a1, b1, b0, color);
      if (cap) {
        mesh.tri(a, a1, a0, color);
        mesh.tri(b, b0, b1, color);
      }
    }
  }

  function ellipsoid(mesh, center, radii, color, sides = 10, layers = 5) {
    const point = (slice, tier) => {
      const longitude = slice * Math.PI * 2 / sides;
      const latitude = tier * Math.PI / layers;
      return [
        center[0] + radii[0] * Math.sin(latitude) * Math.cos(longitude),
        center[1] + radii[1] * Math.cos(latitude),
        center[2] + radii[2] * Math.sin(latitude) * Math.sin(longitude),
      ];
    };
    for (let i = 0; i < sides; i++) {
      for (let j = 0; j < layers; j++) {
        if (j === 0) mesh.tri(point(i, 0), point(i + 1, 1), point(i, 1), color);
        else if (j === layers - 1) mesh.tri(point(i, j), point(i + 1, j), point(i, j + 1), color);
        else mesh.quad(point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1), color);
      }
    }
  }

  // Each ring describes one cross-section of a sculpted part, from rear to front.
  // The five values are z, bottom y, shoulder y, top y and half-width.
  function body(mesh, rings, finish) {
    const sections = rings.map(([z, bottom, shoulder, top, half]) => [
      [-half * .71, bottom, z], [-half, shoulder, z], [-half * .64, top, z],
      [half * .64, top, z], [half, shoulder, z], [half * .71, bottom, z],
    ]);
    const tones = [finish.shade, finish.paint, finish.light, finish.paint, finish.shade, finish.shade];
    for (let i = 0; i < sections.length - 1; i++) {
      for (let face = 0; face < 6; face++) {
        const next = (face + 1) % 6;
        mesh.quad(sections[i][face], sections[i + 1][face], sections[i + 1][next], sections[i][next], tones[face]);
      }
    }
    const rear = sections[0], front = sections[sections.length - 1];
    for (let i = 1; i < 5; i++) {
      mesh.tri(rear[0], rear[i], rear[i + 1], finish.shade);
      mesh.tri(front[0], front[i + 1], front[i], finish.shade);
    }
  }

  function tireWheel(mesh, z, radius, width, model) {
    const y = radius;
    const tireProfile = [[-.5, .80], [-.48, .91], [-.30, 1], [.30, 1], [.48, .91], [.5, .80]];
    const position = (angle, [x, size]) => [x * width, y + radius * size * Math.cos(angle), z + radius * size * Math.sin(angle)];
    const segments = 20;
    for (let i = 0; i < segments; i++) {
      const a = 2 * Math.PI * i / segments;
      const b = 2 * Math.PI * (i + 1) / segments;
      for (let ring = 0; ring < tireProfile.length - 1; ring++) {
        const color = ring === 2 && i % 2 === 0 ? tread : tire;
        mesh.quad(position(a, tireProfile[ring]), position(b, tireProfile[ring]), position(b, tireProfile[ring + 1]), position(a, tireProfile[ring + 1]), color);
      }
    }

    const flange = radius * .80;
    pipe(mesh, [-width * .49, y, z], [width * .49, y, z], radius * .20, graphite, radius * .20, 10, true);
    for (const side of [-1, 1]) {
      const x = width * side * .47;
      for (let i = 0; i < segments; i++) {
        const a = 2 * Math.PI * i / segments, b = 2 * Math.PI * (i + 1) / segments;
        const rimPoint = (angle, r) => [x, y + r * Math.cos(angle), z + r * Math.sin(angle)];
        mesh.quad(rimPoint(a, flange), rimPoint(b, flange), rimPoint(b, flange * .895), rimPoint(a, flange * .895), model.rims);
      }
    }

    const sport = model.kind === 'sport';
    const spokes = sport ? 5 : 10;
    for (let i = 0; i < spokes; i++) {
      const a = i * 2 * Math.PI / spokes;
      const b = a + (sport ? .27 : .15);
      for (const side of [-1, 1]) {
        const outer = [side * width * .43, y + flange * .94 * Math.cos(a), z + flange * .94 * Math.sin(a)];
        const inner = [side * width * .27, y + .055 * Math.cos(b), z + .055 * Math.sin(b)];
        pipe(mesh, inner, outer, sport ? .019 : .007, model.rims, sport ? .011 : .006, sport ? 4 : 3);
      }
    }

    // Brake disc and caliper on the left side.
    const rotorX = -width * .62;
    pipe(mesh, [rotorX, y, z], [rotorX - .007, y, z], radius * .52, '#687479', radius * .52, 12, true);
    mesh.box(rotorX - .013, y + radius * .4, z - radius * .25, .05, .066, .073, model.kind === 'sport' ? '#d77844' : graphite);
  }

  function fender(mesh, model, z, wheelRadius) {
    const raised = model.kind === 'trail' ? .15 : .038;
    const radius = wheelRadius + raised;
    const frontIsHigh = model.kind === 'trail';
    const width = model.frontWidth * .72;
    const end = frontIsHigh ? 1.01 : .88;
    const start = frontIsHigh ? -.81 : -1.02;
    const at = (a, x, r) => [x, wheelRadius + r * Math.cos(a), z + r * Math.sin(a)];
    for (let i = 0; i < 8; i++) {
      const a = start + (end - start) * i / 8;
      const b = start + (end - start) * (i + 1) / 8;
      mesh.quad(at(a, -width, radius), at(b, -width, radius), at(b, width, radius), at(a, width, radius), model.paint);
      for (const x of [-width, width]) {
        mesh.quad(at(a, x, radius), at(b, x, radius), at(b, x * .9, radius - .024), at(a, x * .9, radius - .024), model.shade);
      }
    }
  }

  function controls(mesh, model, frontZ) {
    const grips = model.handleX;
    const y = model.handleY;
    const z = model.handleZ;
    for (const side of [-1, 1]) {
      const fork = model.kind === 'sport' || model.kind === 'trail' ? '#b58947' : steel;
      pipe(mesh, [side * .105, model.frontRadius, frontZ], [side * .10, y - .12, frontZ - .24], .029, fork);
      pipe(mesh, [side * .105, model.frontRadius, frontZ], [side * .103, model.frontRadius + .30, frontZ - .08], .045, model.frame, .035);
      pipe(mesh, [0, y - .04, z + .025], [side * (grips - .10), y, z + .05], .018, model.pipes);
      pipe(mesh, [side * (grips - .10), y, z + .05], [side * grips, y, z], .022, graphite, .022, 7, true);
      pipe(mesh, [side * (grips - .14), y, z + .03], [side * (grips + .005), y - .013, z + .084], .009, steel);
      const mirror = [side * (grips + .047), y + .16, z + .06];
      pipe(mesh, [side * (grips - .06), y + .017, z + .018], mirror, .012, graphite, .010, 5);
      ellipsoid(mesh, mirror, [.051, .028, .042], model.frame, 8, 4);
      mesh.box(mirror[0], mirror[1] + .006, mirror[2] - .037, .064, .025, .009, '#a2bbc0');
    }
    mesh.box(0, y - .03, z + .045, .234, .058, .087, graphite);
    mesh.box(0, y - .008, z + .035, .124, .02, .067, '#738487');
  }

  function chassis(mesh, model, frontZ, rearZ) {
    const sport = model.kind === 'sport';
    const trail = model.kind === 'trail';
    const crankY = trail ? .59 : .49;
    for (const side of [-1, 1]) {
      const axle = [side * .115, model.rearRadius, rearZ];
      pipe(mesh, axle, [side * .16, crankY - .025, -.20], .038, model.frame, .052);
      pipe(mesh, axle, [side * .14, model.seatY - .15, -.42], .026, sport ? model.frame : steel);
      pipe(mesh, [side * .16, crankY - .19, -.25], [side * .17, crankY - .12, .31], .027, model.frame);
      pipe(mesh, [side * .17, crankY - .12, .31], [side * .13, model.handleY - .16, frontZ - .24], .027, model.frame);
      pipe(mesh, [side * .12, crankY - .08, .17], [side * .12, crankY - .16, -.09], .033, model.pipes);
      const pipeY = trail ? .74 : .42;
      const start = [side * .17, crankY + .07, .28];
      const bend = [side * .21, crankY - .17, .06];
      const join = [side * .21, pipeY - .012, -.33];
      const tip = [side * .22, pipeY, -.90];
      if (side === 1 || !trail) {
        pipe(mesh, start, bend, .026, model.pipes);
        pipe(mesh, bend, join, .027, model.pipes);
        pipe(mesh, join, tip, .056, model.pipes, .044);
        pipe(mesh, tip, [tip[0], tip[1], tip[2] - .012], .024, graphite, .043, 8, true);
      }
      pipe(mesh, [side * .12, .43, -.19], [side * .30, .43, -.19], .026, graphite, .023, 5);
    }
    mesh.box(0, crankY, .07, .32, .25, .36, '#49515a');
    for (let i = 0; i < 4; i++) mesh.box(0, crankY + .045 + .031 * i, .14 + i * .01, .342, .014, .205, steel);
    pipe(mesh, [-.176, crankY - .025, -.025], [-.19, crankY - .025, -.025], .09, model.frame, .09, 8, true);
    pipe(mesh, [.175, crankY - .02, -.025], [.19, crankY - .02, -.025], .088, model.frame, .088, 8, true);
  }

  function frontAndTank(mesh, model) {
    const h = model.seatY;
    if (model.kind === 'sport') {
      body(mesh, [
        [-.33, .52, .74, h - .01, .14], [-.12, .49, .77, h + .12, .225],
        [.16, .43, .74, h + .19, .28], [.44, .58, .83, h + .16, .285],
        [.65, .80, .91, h + .15, .24], [.75, .87, .94, h + .14, .17],
      ], model);
      body(mesh, [
        [.40, 1.005, 1.13, 1.22, .102], [.53, 1.015, 1.135, 1.17, .16],
        [.68, 1.005, 1.06, 1.08, .15],
      ], { paint: '#34505a', light: '#596e78', shade: '#273a49' });
      for (const side of [-1, 1]) {
        mesh.tri([side * .20, .88, .73], [side * .067, .925, .763], [side * .105, .953, .755], glass);
        mesh.quad([side * .21, .57, -.09], [side * .267, .68, .26], [side * .277, .73, .43], [side * .235, .66, .26], model.stripe);
      }
    } else {
      body(mesh, [
        [-.30, h - .14, h - .06, h + .016, .119],
        [-.08, h - .20, h - .01, h + .16, .194],
        [.19, h - .21, h + .026, h + .19, .219],
        [.38, h - .15, h + .02, h + .11, .184],
        [.48, h - .08, h - .034, h + .018, .099],
      ], model);
      if (model.kind === 'trail') {
        mesh.box(0, 1.10, .68, .262, .218, .123, model.shade);
        mesh.box(0, 1.12, .748, .212, .133, .024, model.stripe);
        mesh.box(0, 1.107, .77, .147, .089, .026, glass);
        mesh.box(0, 1.279, .63, .17, .130, .036, '#44545a');
      } else {
        pipe(mesh, [0, 1.005, .65], [0, 1.005, .733], .135, model.pipes, .121, 14);
        pipe(mesh, [0, 1.005, .732], [0, 1.005, .748], .106, glass, .104, 14, true);
        mesh.quad([-.021, h + .167, -.08], [.021, h + .167, -.08], [.021, h + .196, .19], [-.021, h + .196, .19], model.stripe);
        mesh.quad([-.021, h + .196, .19], [.021, h + .196, .19], [.021, h + .116, .38], [-.021, h + .116, .38], model.stripe);
      }
    }
  }

  function seatAndTail(mesh, model, braking) {
    const h = model.seatY;
    const sport = model.kind === 'sport';
    const trail = model.kind === 'trail';
    const rearZ = trail ? -1.04 : -.985;
    const tailHeight = h + (sport ? .13 : trail ? .01 : .015);
    const trim = { paint: model.seat, light: sport ? '#37424c' : trail ? '#36474c' : '#8b6650', shade: saddle };
    body(mesh, [
      [rearZ, h - .18, tailHeight - .02, tailHeight, .103],
      [-.74, h - .16, h + .04, h + (sport ? .16 : .07), sport ? .238 : .175],
      [-.42, h - .13, h - .05, h, .171],
      [-.21, h - .11, h - .04, h - .017, .143],
    ], model);
    body(mesh, [
      [trail ? -.79 : -.70, h - .002, h + .018, h + (sport ? .094 : .088), .142],
      [-.49, h - .005, h + .039, h + .082, .172],
      [-.29, h - .005, h + .038, h + .065, .153],
      [trail ? .026 : -.18, h - .002, h + .031, h + .044, .103],
    ], trim);
    if (model.kind === 'cafe') {
      for (let i = 0; i < 5; i++) mesh.box(0, h + .076 - i * .003, -.46 + .042 * i, .208 - i * .01, .011, .008, '#a68061');
    }
    if (trail) {
      for (const side of [-1, 1]) {
        pipe(mesh, [side * .132, h + .053, -1.01], [side * .132, h + .053, -.775], .013, graphite, .013, 6);
      }
      for (let i = 0; i < 3; i++) {
        const z = -.996 + i * .093;
        pipe(mesh, [-.132, h + .053, z], [.132, h + .053, z], .012, steel, .012, 6);
      }
    }
    const taillight = braking ? '#ff967f' : '#f94f59';
    for (const side of [-1, 1]) {
      mesh.box(side * .062, tailHeight - .019, rearZ - .008, .094, .036, .025, taillight);
      if (!sport) mesh.box(side * .17, h - .084, rearZ + .06, .048, .042, .053, '#e79440');
    }
    mesh.box(0, h - .14, rearZ - .017, .133, .067, .020, '#eee2c9');
    mesh.box(0, h - .14, rearZ - .031, .066, .013, .009, '#6c7474');
  }

  function addRider(mesh, model, rider) {
    const h = model.seatY;
    const sport = model.kind === 'sport';
    const cafe = model.kind === 'cafe';
    const waistZ = model.seatZ - .08;
    const waist = [0, h + .18, waistZ];
    const shoulders = [0, h + (sport ? .53 : cafe ? .62 : .67), waistZ + (sport ? .33 : .20)];
    const neck = pointAlong(waist, shoulders, 1.12);
    const helmetY = neck[1] + .116;
    const helmetZ = neck[2] + .043;
    const jacket = rider.shirt || '#4a7589';
    const pants = rider.pants || '#262948';
    const helmet = rider.hair || '#33383f';
    const skin = rider.skin || '#bc8765';

    ellipsoid(mesh, [0, h + .13, waistZ - .01], [.189, .105, .14], pants, 8, 4);
    pipe(mesh, waist, shoulders, .153, jacket, .189, 8);
    ellipsoid(mesh, shoulders, [.216, .08, .109], jacket, 8, 4);
    pipe(mesh, shoulders, neck, .073, skin, .064, 8);

    for (const side of [-1, 1]) {
      const hip = [side * .137, h + .135, waistZ];
      const knee = [side * (sport ? .278 : .235), h - (sport ? .125 : .163), waistZ + .352];
      const boot = [side * .247, .49, -.207];
      pipe(mesh, hip, knee, .096, pants, .075);
      ellipsoid(mesh, knee, [.077, .085, .081], pants, 8, 3);
      pipe(mesh, knee, boot, .075, pants, .053);
      mesh.box(boot[0], boot[1] - .044, boot[2] + .067, .112, .097, .211, graphite);

      const shoulder = [side * .181, shoulders[1] - .024, shoulders[2]];
      const wrist = [side * (model.handleX - .024), model.handleY + .015, model.handleZ];
      const elbow = pointAlong(shoulder, wrist, .52);
      elbow[0] += side * .057;
      elbow[1] -= .098;
      pipe(mesh, shoulder, elbow, .067, jacket, .052);
      ellipsoid(mesh, elbow, [.058, .057, .059], jacket, 8, 3);
      pipe(mesh, elbow, wrist, .055, jacket, .040);
      ellipsoid(mesh, wrist, [.050, .042, .046], graphite, 8, 3);
    }

    ellipsoid(mesh, [0, helmetY, helmetZ], [.131, .139, .135], helmet, 12, 6);
    ellipsoid(mesh, [0, helmetY - .016, helmetZ + .086], [.110, .056, .072], '#273641', 10, 4);
    ellipsoid(mesh, [0, helmetY + .001, helmetZ + .143], [.078, .017, .011], '#8294a0', 8, 4);
    ellipsoid(mesh, [0, helmetY + .124, helmetZ + .01], [.039, .020, .092], model.stripe, 8, 4);
  }

  function build(index, mesh, braking = false, rider = null) {
    const model = models[index] || models[0];
    const front = model.wheelbase / 2;
    const rear = -front;
    tireWheel(mesh, rear, model.rearRadius, model.rearWidth, model);
    tireWheel(mesh, front, model.frontRadius, model.frontWidth, model);
    chassis(mesh, model, front, rear);
    fender(mesh, model, front, model.frontRadius);
    controls(mesh, model, front);
    frontAndTank(mesh, model);
    seatAndTail(mesh, model, braking);
    if (rider) addRider(mesh, model, rider);
  }

  window.Bikes = { names, build };
})();
