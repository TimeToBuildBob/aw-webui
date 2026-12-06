import { getTitleAttr } from '~/util/color';
import { getEventDisplayTitle } from '~/util/eventDisplay';
import { buildTooltip } from '~/util/tooltip';
import { timelineListRows } from '~/util/timelineList';

// tooltip.ts, swimlane.ts and timelineList.ts all tolerate events whose data lacks the
// bucket type's usual field; getTitleAttr (used unguarded by VisTimeline.update for
// every item label and colour) does not.
const ev = { timestamp: '2026-12-01T10:00:00Z', duration: 5, data: { title: 'x' } } as any;
test.each(['web.tab.current', 'app.editor.activity'])('getEventDisplayTitle(%s) does not throw', type => {
  expect(() => buildTooltip({ type }, ev)).not.toThrow(); // guarded sibling: passes
  expect(() => timelineListRows([{ id: 'b', type, events: [ev] }])).not.toThrow(); // guarded: passes
  expect(() => getEventDisplayTitle({ type }, ev)).not.toThrow(); // FAILS
});
