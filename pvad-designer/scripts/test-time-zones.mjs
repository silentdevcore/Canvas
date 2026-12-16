// Runs the date-binding tests once per time zone, so calendar dates are checked where UTC midnight is another day.
import { spawnSync } from 'node:child_process';

const zones = ['UTC', 'Europe/Berlin', 'America/Los_Angeles', 'Pacific/Kiritimati'];
const tests = ['src/__tests__/dataBindingTimeZones.test.ts', 'src/__tests__/dataBinding.test.ts'];
for (const zone of zones) {
  console.log(`Time zone ${zone}`);
  const result = spawnSync(process.execPath, ['node_modules/jest/bin/jest.js', ...tests], {
    stdio: 'inherit',
    env: { ...process.env, TZ: zone },
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
