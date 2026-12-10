(function (root) {
  "use strict";

  function bounded(value, minimum, maximum, name) {
    if (!Number.isFinite(value) || value < minimum || value > maximum) {
      throw new RangeError(`${name}: ${minimum} ≤ value ≤ ${maximum}`);
    }
  }

  function kangda({ ca = 100, ie = 100, ir = .125, cw = .1, uw = .05, q = false, sbie = 10 } = {}) {
    bounded(ca, 0, 200, "ca");
    bounded(ie, 0, 200, "ie");
    bounded(ir, 0, .3, "ir");
    bounded(cw, 0, .1, "cw");
    bounded(uw, 0, .05, "uw");
    bounded(sbie, 0, 100, "sbie");
    if (typeof q !== "boolean") throw new TypeError("q must be boolean");
    const ct = ca * .27;
    const it = ie * ir;
    const qt = q ? Math.max(0, .15 - ir) * Math.max(0, ie - sbie) : 0;
    const sub = ct + it + qt;
    const wc = (ca - ct) * cw;
    const wu = (ca - ct) * uw;
    const total = ca + ie;
    const limit = total * .25;
    const usLimit = total * .6 * .21;
    function row(id, foreign, cap, credit, before, wht, eligible, head) {
      const residual = cap - credit;
      return { id, foreign, limit: cap, credit, residual, global: foreign + residual,
        cash: total - foreign - residual, increment: credit - before, wht, eligible, head };
    }
    return { ca, ie, ir, cw, uw, q, sbie, ct, it, qt, sub, wc, wu, total,
      tested: total - sub, grossup: sub, deduction: total * .4, qualified: sub * .9, usLimit,
      rows: [
        row("separate", sub + wc, limit, Math.min(ct + wc, ca * .25) + Math.min(it + qt, ie * .25),
          Math.min(ct, ca * .25) + Math.min(it + qt, ie * .25), wc, wc, Math.max(0, ca * .25 - ct)),
        row("pooled", sub + wc, limit, Math.min(sub + wc, limit), Math.min(sub, limit), wc, wc, Math.max(0, limit - sub)),
        row("us", sub + wu, usLimit, Math.min((sub + wu) * .9, usLimit), Math.min(sub * .9, usLimit),
          wu, wu * .9, Math.max(0, usLimit - sub * .9)),
      ] };
  }

  function investment({ n = 1, capital = 100, home = .2, foreign = .18, kind = "new" } = {}) {
    bounded(n, 1, 50, "n");
    bounded(capital, 0, Number.MAX_SAFE_INTEGER, "capital");
    bounded(home, 0, .3, "home");
    bounded(foreign, 0, .3, "foreign");
    if (!Number.isInteger(n)) throw new RangeError("n must be an integer");
    if (!["new", "old"].includes(kind)) throw new RangeError("Unknown capital type");
    const h = 1 + home * .75;
    const f = 1 + foreign * .875;
    return kind === "new"
      ? { domestic: capital * h ** n, abroad: capital + (capital * f ** n - capital) * 6 / 7 }
      : { domestic: capital * 6 / 7 * h ** n, abroad: capital * 6 / 7 * f ** n };
  }

  function relief(rate = .125) {
    bounded(rate, 0, .45, "rate");
    const tax = 100 * rate, credit = Math.min(tax, 25);
    return { tax, credit, residual: 25 - credit, exempt: tax, ordinary: tax + 25 - credit, deduct: tax + (100 - tax) * .25 };
  }

  function sourceCalc(income = 40) {
    bounded(income, 0, 100, "income");
    const limit = income * .25, credit = Math.min(14, limit);
    return { limit, credit, residual: 25 - credit, global: 39 - credit };
  }

  function steel(rate = .34) {
    bounded(rate, 0, .6, "rate");
    const tax = 150 + 300 * rate, limit = 273, credit = Math.min(tax, limit);
    return { tax, limit, credit, us: 378 - credit, global: tax + 378 - credit };
  }

  const model = { kangda, investment, relief, sourceCalc, steel };
  if (typeof module !== "undefined") module.exports = model;
  else root.ForeignTaxCredit = model;
})(globalThis);
