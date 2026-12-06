import moment from 'moment';
import { get_day_start_with_offset, get_day_end_with_offset } from '~/util/time';
import { dateToTimeperiod, timeperiodEnd } from '~/util/timeperiod';
import TopBucketData from '~/visualizations/TopBucketData.vue';

// Run with TZ=Europe/Stockholm. 2026-03-29 02:00 does not exist (spring forward).
const d = process.env.TZ === 'Europe/Stockholm' ? describe : describe.skip;
d('DST-gap day ends outside the Activity view', () => {
  test('timeperiodEnd (fixed by #1351) is the next day start', () => {
    const tp = dateToTimeperiod('2026-03-29', '02:00');
    expect(timeperiodEnd(tp).format()).toBe(get_day_start_with_offset('2026-03-30', '02:00'));
  });
  test('get_day_end_with_offset (WorkReport/Billing) is the next day start', () => {
    const end = get_day_end_with_offset('2026-03-29', '02:00');
    expect(end).toBe(get_day_start_with_offset('2026-03-30', '02:00'));
  });
  test('TopBucketData-style moment(start).add(length) end', () => {
    const tp = dateToTimeperiod('2026-03-29', '02:00');
    const end = moment(tp.start).add(...tp.length).format();
    expect(end).toBe(get_day_start_with_offset('2026-03-30', '02:00'));
  });
  test('TopBucketData.timeRange end (real component computed)', () => {
    const tp = dateToTimeperiod('2026-03-29', '02:00');
    const range = (TopBucketData as any).computed.timeRange.call({
      activityStore: { query_options: { timeperiod: tp } },
    });
    expect(moment(range.end).format()).toBe(get_day_start_with_offset('2026-03-30', '02:00'));
  });
});
