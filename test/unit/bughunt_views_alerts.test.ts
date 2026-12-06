import Alerts from '~/views/Alerts.vue';

test('deleting one goal must not delete another goal that shares its name', async () => {
  const stored: any[] = [];
  const vm: any = {
    alerts: [
      { name: 'Focus', category: ['Work'], goal: 60 },
      { name: 'Focus', category: ['Media'], goal: 10 },
    ],
    persistAlerts: async (a: any[]) => {
      stored.push(...a);
      return true;
    },
  };
  await (Alerts as any).methods.deleteAlert.call(vm, 'Focus');
  // Only the first card's delete button was clicked, so exactly one goal should go.
  expect(stored).toHaveLength(1);
});

test('adding a goal with a name that already exists is rejected (names are keys)', async () => {
  const persisted: any[] = [];
  const vm: any = {
    alerts: [{ name: 'Focus', category: ['Work'], goal: 60 }],
    editing_alert: { name: 'Focus', category: ['Media'], goal: '10' },
    error: '',
    persistAlerts: async (a: any[]) => {
      persisted.push(a);
      return true;
    },
  };
  await (Alerts as any).methods.addAlert.call(vm);
  expect(persisted).toHaveLength(0);
});
