import { createLocalVue, mount } from '@vue/test-utils';
import BootstrapVue from 'bootstrap-vue';
import { createPinia, setActivePinia } from 'pinia';
import Activity from '~/views/activity/Activity.vue';
import { useActivityStore } from '~/stores/activity';
import { useCategoryStore } from '~/stores/categories';
import { useSettingsStore } from '~/stores/settings';
import { useViewsStore } from '~/stores/views';

jest.mock('~/util/awclient', () => ({
  getClient: () => ({
    abort: jest.fn(),
    getEvents: jest.fn().mockResolvedValue([]),
  }),
}));

const DatepickerStub = {
  name: 'input-date',
  props: ['value', 'min', 'max'],
  render(h) {
    return h('div');
  },
};

describe('Activity day picker max', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    jest.useFakeTimers().setSystemTime(new Date(2026, 9, 20, 18, 0, 0));
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  test('the day/week/month/year picker cannot select a date after todayDate', async () => {
    const localVue = createLocalVue();
    localVue.use(BootstrapVue);
    localVue.filter('friendlyduration', (val: number) => `${val}s`);
    localVue.filter('friendlyperiod', (val: string) => val);

    const settingsStore = useSettingsStore();
    settingsStore.$patch({ startOfDay: '04:00' });
    jest.spyOn(settingsStore, 'ensureLoaded').mockResolvedValue(undefined);
    jest.spyOn(useViewsStore(), 'load').mockResolvedValue(undefined);
    jest.spyOn(useCategoryStore(), 'load').mockImplementation(() => undefined);
    jest.spyOn(useActivityStore(), 'ensure_loaded').mockResolvedValue(undefined);
    jest.spyOn(useActivityStore(), 'reset').mockResolvedValue(undefined);

    const wrapper = mount(Activity, {
      localVue,
      propsData: {
        host: 'bob',
        date: '2026-10-20',
        periodLength: 'day',
      },
      mocks: {
        $t: (key: string) => key,
        $route: { params: { view_id: 'summary' }, query: {}, meta: { subview: 'view' } },
        $router: { push: jest.fn(), replace: jest.fn() },
      },
      stubs: {
        transition: false,
        'b-modal': true,
        'b-tooltip': true,
        'input-date': DatepickerStub,
        'aw-periodusage': true,
        'aw-watcher-liveness-banner': true,
        'aw-uncategorized-notification': true,
        'aw-devonly': true,
        'router-link': true,
        'router-view': true,
        icon: true,
      },
    });

    try {
      await wrapper.vm.$nextTick();
      const pickers = wrapper.findAllComponents(DatepickerStub);
      expect(pickers.length).toBeGreaterThan(0);
      const dayPicker = pickers.at(0);
      const vm: any = wrapper.vm;
      expect(dayPicker.props('max')).toBe(vm.todayDate);
      expect(dayPicker.props('max')).toBeTruthy();
    } finally {
      wrapper.destroy();
    }
  });
});
