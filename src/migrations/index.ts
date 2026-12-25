import * as migration_20261225_054703_electrical_initial from './20261225_054703_electrical_initial';

export const migrations = [
  {
    up: migration_20261225_054703_electrical_initial.up,
    down: migration_20261225_054703_electrical_initial.down,
    name: '20261225_054703_electrical_initial'
  },
];
