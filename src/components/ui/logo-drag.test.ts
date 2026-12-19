import { expect, it } from 'vitest';
import { cancelsLogoDrag } from './logo-drag';

it('keeps dragging when a link transfers implicit capture to the loop', () => {
  const link = new EventTarget();
  const loop = new EventTarget();
  const transfer = { type: 'lostpointercapture', target: link, currentTarget: loop };

  expect(cancelsLogoDrag(transfer)).toBe(false);
  expect(cancelsLogoDrag({ ...transfer, target: loop })).toBe(true);
  expect(cancelsLogoDrag({ ...transfer, type: 'pointercancel' })).toBe(true);
});
