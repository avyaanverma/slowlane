(() => {
  'use strict';

  const circle = 2 * Math.PI;
  const charcoal = '#263039';
  const ivory = '#fff1cf';
  const orange = '#ee6229';
  const silver = '#99a1a0';

  const facePoint = (x, y, z, radius, angle) =>
    [x + radius * Math.cos(angle), y + radius * Math.sin(angle), z];

  function faceRing(mesh, count, inner, outer, color) {
    for (let i = 0; i < count; i++) {
      const from = i * circle / count;
      const to = (i + 1) * circle / count;
      mesh.quad(inner(from), outer(from), outer(to), inner(to),
        Array.isArray(color) ? color[i % color.length] : color);
    }
  }

  function faceDisk(mesh, count, center, rim, color) {
    for (let i = 0; i < count; i++) {
      mesh.tri(center, rim(i * circle / count), rim((i + 1) * circle / count),
        Array.isArray(color) ? color[i % color.length] : color);
    }
  }

  function coin(mesh) {
    const count = 24;
    const at = (r, z) => angle => facePoint(0, 0, z, r, angle);
    const edge = ['#b65c19', '#f8bb43', '#de841f', '#ffe17a'];
    const bevel = ['#ffd369', '#ffe98c', '#ffcf57', '#ffdf72'];
    mesh.material = 3;
    faceRing(mesh, count, at(.47, -.060), at(.47, .060), edge);
    for (const side of [-1, 1]) {
      faceRing(mesh, count, at(.47, side * .060), at(.432, side * .111), bevel);
      faceRing(mesh, count, at(.432, side * .111), at(.369, side * .111), '#ffca53');
      faceRing(mesh, count, at(.369, side * .111), at(.338, side * .093), '#c67b21');
      faceDisk(mesh, count, [0, 0, side * .093], at(.338, side * .093), '#e49729');

      // A raised Slowlane emblem shows a setting sun and two horizon lines.
      const sunRim = angle => facePoint(0, .072, side * .114, .175, angle);
      faceDisk(mesh, 16, [0, .072, side * .114], sunRim, '#fff3a9');
      const shade = side * .116;
      for (const [y, width] of [[-.035, .39], [-.104, .454], [-.169, .337]]) {
        const low = y - .019;
        const high = y + .019;
        mesh.quad([-width / 2, low, shade], [width / 2, low, shade],
          [width / 2, high, shade], [-width / 2, high, shade], '#8d420e');
      }
      for (const x of [-.260, .260]) {
        const middle = .10;
        mesh.quad([x, middle + .052, side * .109], [x + .024, middle, side * .109],
          [x, middle - .052, side * .109], [x - .024, middle, side * .109], '#ffd978');
      }
    }
  }

  function stripedBoard(mesh, y, depth, width, height, stripe) {
    const left = -width / 2;
    const right = width / 2;
    const skew = stripe * .70;
    mesh.box(0, y, 0, width + .08, height + .074, depth, charcoal);
    const clamp = x => Math.min(right, Math.max(left, x));
    for (const side of [-1, 1]) {
      const z = side * (depth / 2 + .002);
      for (let index = 0; left + index * stripe - skew < right; index++) {
        const start = left + (index - 1) * stripe;
        const end = start + stripe;
        const bottomRight = clamp(end);
        const bottomLeft = clamp(start);
        const topRight = clamp(end + skew);
        const topLeft = clamp(start + skew);
        const bottom = y - height / 2;
        const top = y + height / 2;
        const a = [bottomLeft, bottom, z], b = [bottomRight, bottom, z];
        const c = [topRight, top, z], d = [topLeft, top, z];
        const color = index % 2 ? orange : ivory;
        if (bottomLeft !== bottomRight) mesh.tri(a, b, c, color);
        if (topLeft !== topRight) mesh.tri(c, d, a, color);
      }
    }
  }

  function lamps(mesh, x, y, z) {
    mesh.box(x, y, z, .178, .12, .114, '#191f26');
    mesh.box(x, y + .043, z, .152, .052, .128, '#ffbb37');
    mesh.box(x, y + .074, z, .116, .025, .108, '#ffec8c');
  }

  function barrier(mesh) {
    for (const side of [-1, 1]) {
      mesh.box(side * .82, .058, 0, .33, .116, 1.025, charcoal);
      mesh.box(side * .82, .142, 0, .246, .085, .47, '#603e32');
      mesh.box(side * .82, .510, 0, .104, .88, .16, '#ff863b');
      for (const z of [-.428, .428]) {
        mesh.box(side * .82, .122, z, .185, .018, .095, ivory);
      }
      lamps(mesh, side * .83, 1.066, 0);
    }
    stripedBoard(mesh, .821, .124, 2.00, .268, .29);
    stripedBoard(mesh, .550, .134, 1.88, .145, .32);
  }

  function woodenCase(mesh, x, y, z, w, h, d) {
    const plank = h / 5;
    const boards = ['#b27649', '#bc8a55', '#a46b46', '#be844c', '#aa7049'];
    mesh.box(x, y, z, w, h, d, '#75462e');
    for (let i = 0; i < boards.length; i++) {
      mesh.box(x, y - h / 2 + plank * (i + .5), z, w + .010, plank - .012, d + .012,
        boards[i]);
    }
    for (const side of [-1, 1]) {
      mesh.box(x + side * w * .372, y, z, .100, h + .022, d + .033, '#443b37');
      mesh.box(x, y - h / 2 + .077, z + side * d * .51, w + .035, .117, .031, '#d1a174');
      mesh.box(x, y + h / 2 - .077, z + side * d * .51, w + .035, .117, .031, '#d1a174');
      for (const edge of [-1, 1]) {
        mesh.box(x + edge * w * .372, y, z + side * (d / 2 + .027), .128, .091, .03, silver);
      }
    }
  }

  function hazardPlaque(mesh, x, y, z, size, direction) {
    const a = [x, y + size * .7, z], b = [x - size, y - size * .7, z];
    const c = [x + size, y - size * .7, z];
    mesh.tri(a, b, c, '#41282a');
    const face = z + direction * .004;
    mesh.tri([x, y + size * .47, face], [x - size * .79, y - size * .57, face],
      [x + size * .79, y - size * .57, face], '#ffd04d');
    mesh.box(x, y - .011, face, size * .18, size * .53, .010, '#41282a');
    mesh.box(x, y - size * .409, face, size * .18, size * .14, .010, '#41282a');
  }

  function crate(mesh) {
    for (const x of [-.78, 0, .78]) mesh.box(x, .048, 0, .18, .096, .96, '#523825');
    mesh.box(0, .129, 0, 1.998, .066, 1.02, '#855c3a');
    woodenCase(mesh, 0, .439, 0, 1.89, .56, .873);
    woodenCase(mesh, .340, .923, .036, 1.12, .39, .69);
    for (const side of [-1, 1]) hazardPlaque(mesh, 0, .444, side * .457, .165, side);
    for (const x of [-.82, .82]) {
      mesh.box(x, .177, -.528, .18, .044, .028, '#ffaf43');
    }
  }

  function cone(mesh, x, z) {
    mesh.box(x, .034, z, .292, .068, .283, charcoal);
    const radii = [[.122, .064], [.082, .190], [.063, .249], [.036, .369]];
    const at = ([r, y]) => angle => [x + r * Math.cos(angle), y, z + r * Math.sin(angle)];
    for (let i = 0; i < radii.length - 1; i++) {
      faceRing(mesh, 8, at(radii[i]), at(radii[i + 1]), i === 1 ? ivory : orange);
    }
    faceDisk(mesh, 8, [x, .369, z], at(radii[radii.length - 1]), '#ff8b55');
  }

  function stone(mesh, x, z, rx, rz, h, turn, colors) {
    const count = 7;
    const outline = [1.00, .89, 1.04, .92, 1.00, .92, .88];
    const at = (i, radius, y, offset) => {
      const angle = i * circle / count + turn + (y > .75 ? .11 : 0);
      const r = outline[i % count] * radius;
      return [x + Math.cos(angle) * r * rx + offset, y * h,
        z + Math.sin(angle) * r * rz];
    };
    for (let i = 0; i < count; i++) {
      const a = at(i, .70, 0, 0), b = at(i + 1, .70, 0, 0);
      const c = at(i, 1, .44, 0), d = at(i + 1, 1, .44, 0);
      const e = at(i, .70, .93, -.075), f = at(i + 1, .70, .93, -.075);
      mesh.quad(a, b, d, c, colors[i % colors.length]);
      mesh.tri(c, d, e, colors[(i + 2) % colors.length]);
      mesh.tri(d, f, e, colors[(i + 1) % colors.length]);
      mesh.tri(e, f, [x - .088, h, z + .013], colors[1]);
    }
  }

  function rock(mesh) {
    stone(mesh, -.37, .053, .67, .49, .99, .14,
      ['#677982', '#9ba7a3', '#74858b', '#53626e']);
    stone(mesh, .445, .128, .56, .366, .697, .48,
      ['#526572', '#a69f91', '#7c8581', '#626e74']);
    stone(mesh, -.062, -.33, .33, .195, .394, .49,
      ['#71858b', '#a7a499', '#9a948b', '#57747e']);
    cone(mesh, .697, -.342);
  }

  function log(mesh, x, y, radius, length, rotation) {
    const count = 10;
    const half = length / 2;
    const rim = (fraction, z) => angle =>
      facePoint(x, y, z, radius * fraction, angle + rotation);
    faceRing(mesh, count, rim(1, -half), rim(1, half),
      ['#69463a', '#795643', '#8f6040', '#553c35', '#966e4c']);
    for (const side of [-1, 1]) {
      let previous = 1;
      const face = side * (half + .002);
      for (const [fraction, color] of [
        [.89, '#6b4737'], [.68, '#d79958'], [.61, '#a76b42'],
        [.36, '#e6b274'], [.30, '#ba824b'],
      ]) {
        faceRing(mesh, count, rim(previous, face), rim(fraction, face), color);
        previous = fraction;
      }
      faceDisk(mesh, count, [x, y, face], rim(previous, face), '#ae774c');
    }
  }

  function logs(mesh) {
    const r = .251;
    log(mesh, -.512, .275, r, 1.054, .16);
    log(mesh, 0, .275, r, 1.148, .29);
    log(mesh, .512, .275, r, 1.016, .07);
    log(mesh, -.260, .677, r, .958, .19);
    log(mesh, .260, .677, r, 1.061, .33);
    for (const z of [-.312, .301]) {
      mesh.box(0, .027, z, 1.855, .054, .19, '#342928');
      const band = [
        [-.734, .06], [.734, .06], [.784, .289], [.627, .54],
        [.421, .82], [.263, .929], [-.263, .929], [-.421, .82],
        [-.627, .54], [-.784, .289],
      ];
      for (let i = 0; i < band.length; i++) {
        const [x, y] = band[i], [nextX, nextY] = band[(i + 1) % band.length];
        mesh.quad([x, y, z - .052], [x, y, z + .052],
          [nextX, nextY, z + .052], [nextX, nextY, z - .052], '#433831');
      }
      mesh.box(.352, .882, z, .13, .035, .128, silver);
    }
    for (const side of [-1, 1]) {
      const z = side * .613;
      mesh.box(0, .575, z, 1.94, .166, .052, charcoal);
      for (let i = 0; i < 9; i++) {
        const x = (i - 4) * .208;
        const face = z + side * .028;
        mesh.quad([x - .099, .517, face], [x + .083, .517, face],
          [x + .099, .633, face], [x - .083, .633, face], i % 2 ? orange : ivory);
      }
    }
  }

  function makeProp(kind) {
    const mesh = new Mesh();
    switch (kind) {
      case 'coin': coin(mesh); break;
      case 'barrier': barrier(mesh); break;
      case 'crate': crate(mesh); break;
      case 'rock': rock(mesh); break;
      case 'logs': logs(mesh); break;
      default: throw new RangeError('Unknown Slowlane prop: ' + kind);
    }
    return mesh;
  }

  window.makeProp = makeProp;
})();
