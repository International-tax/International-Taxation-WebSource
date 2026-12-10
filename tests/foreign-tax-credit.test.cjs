const { test } = require('node:test');
const assert = require('node:assert/strict');
const { kangda, investment, relief, sourceCalc, steel } = require('../assets/js/foreign-tax-credit-model.js');
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} ≠ ${expected}`);

test('课件基准的三种制度、现金与预提税增量', () => {
  const k = kangda();
  const expected = [
    { foreign: 46.8, credit: 37.5, residual: 12.5, global: 59.3, cash: 140.7, increment: 0 },
    { foreign: 46.8, credit: 46.8, residual: 3.2, global: 50, cash: 150, increment: 7.3 },
    { foreign: 43.15, credit: 25.2, residual: 0, global: 43.15, cash: 156.85, increment: 0 },
  ];
  expected.forEach((values, i) => Object.entries(values).forEach(([key, value]) => close(k.rows[i][key], value)));
  close(k.tested, 160.5);
  close(k.grossup, 39.5);
  close(k.qualified, 35.55);
  close(k.rows[2].eligible, 3.285);
});

test('最低税、SBIE与利润分配情境', () => {
  close(kangda({ q: true }).qt, 2.25);
  close(kangda({ q: true, sbie: 0 }).qt, 2.5);
  close(kangda({ q: true, sbie: 100 }).qt, 0);
  close(kangda({ q: true, ir: .15 }).qt, 0);
  close(kangda({ q: true, ir: .3 }).qt, 0);
  close(kangda({ ca: 200, ie: 0, q: true }).qt, 0);
  close(kangda({ ca: 90, ie: 110 }).total, 200);
  close(kangda({ ca: 0, ie: 0, q: true }).rows[0].global, 0);
});

test('输入范围内满足税款与现金恒等式和抵免限额', () => {
  for (const ca of [0, 90, 100, 200]) for (const ir of [0, .125, .15, .3]) {
    for (const q of [false, true]) for (const sbie of [0, 10, 100]) {
      const k = kangda({ ca, ie: 200 - ca, ir, q, sbie });
      for (const r of k.rows) {
        close(r.global + r.cash, 200);
        close(r.foreign + r.residual, r.global);
        assert.ok(r.credit >= 0 && r.credit <= r.limit + 1e-8);
        assert.ok(r.increment >= -1e-8 && r.increment <= r.eligible + 1e-8);
      }
    }
  }
});

test('预提税减少的边际效果与分支限额41%转折点', () => {
  const base = kangda(), lower = kangda({ cw: .1 - 1 / 73 });
  close(base.rows[0].global - lower.rows[0].global, 1);
  close(base.rows[1].global - lower.rows[1].global, 0);
  close(steel().tax, 252); close(steel().credit, 252); close(steel().us, 126); close(steel().global, 378);
  close(steel(.41).tax, 273); close(steel(.41).global, 378);
  close(steel(.42).global, 381);
});

test('减除方法、来源限额与两种本金的投资现金', () => {
  close(relief().deduct, 34.375); close(relief().ordinary, 25); close(relief(.45).ordinary, 45);
  close(sourceCalc(0).credit, 0); close(sourceCalc(40).limit, 10); close(sourceCalc(100).credit, 14);
  close(investment().domestic, 115); close(investment().abroad, 113.5);
  close(investment({ kind: 'old' }).domestic, 98.57142857142857);
  close(investment({ kind: 'old' }).abroad, 99.21428571428571);
  for (const n of [1, 10, 30]) {
    close(investment({ n, home: 0, foreign: 0 }).abroad, 100);
    close(investment({ n, kind: 'old', home: 0, foreign: 0 }).domestic, 100 * 6 / 7);
  }
});

test('无效参数立即报错', () => {
  for (const value of [NaN, Infinity, -1]) {
    assert.throws(() => kangda({ ca: value }), RangeError);
    assert.throws(() => investment({ capital: value }), RangeError);
    assert.throws(() => relief(value), RangeError);
    assert.throws(() => sourceCalc(value), RangeError);
    assert.throws(() => steel(value), RangeError);
  }
  assert.throws(() => investment({ n: 1.5 }), RangeError);
  assert.throws(() => investment({ kind: 'invalid' }), RangeError);
  assert.throws(() => kangda({ q: 'on' }), TypeError);
});
