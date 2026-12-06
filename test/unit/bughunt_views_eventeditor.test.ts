import { createLocalVue, mount } from '@vue/test-utils';
import BootstrapVue from 'bootstrap-vue';
import EventEditor from '~/components/EventEditor.vue';

const localVue = createLocalVue();
localVue.use(BootstrapVue);
localVue.filter('friendlyduration', v => String(v));
const flush = async () => {
  for (let i = 0; i < 10; i++) await Promise.resolve();
};

function mountEditor() {
  const event = {
    id: 1,
    timestamp: '2026-09-10T12:00:00+00:00',
    duration: 60,
    data: { title: 'x' },
  };
  const $aw = {
    getEvent: jest.fn().mockImplementation(async () => JSON.parse(JSON.stringify(event))),
    replaceEvent: jest.fn().mockResolvedValue(undefined),
    deleteEvent: jest.fn(),
  };
  const wrapper: any = mount(EventEditor, {
    localVue,
    propsData: { event, bucket_id: 'b' },
    mocks: { $aw },
    stubs: { datetime: true, icon: true },
    attachTo: document.body,
  });
  return { wrapper, $aw };
}

test('saving with end before start must not persist a negative duration', async () => {
  const { wrapper, $aw } = mountEditor();
  await flush();
  // user picks an end time earlier than the start
  wrapper.vm.end = '2026-09-10T11:00:00+00:00';
  await wrapper.vm.save();
  const saved = $aw.replaceEvent.mock.calls[0]?.[1];
  expect(saved).toBeDefined();
  expect(saved.duration).toBeGreaterThanOrEqual(0);
});

test('moving start past the end must not persist a negative duration', async () => {
  const { wrapper, $aw } = mountEditor();
  await flush();
  wrapper.vm.start = '2026-09-10T13:00:00+00:00';
  await wrapper.vm.save();
  const saved = $aw.replaceEvent.mock.calls[0]?.[1];
  expect(saved).toBeDefined();
  expect(saved.duration).toBeGreaterThanOrEqual(0);
});
