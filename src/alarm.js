// The house setting is keyed by entity ID because the top bar can show a different alarm.
export const alarmStatusOnly = (config, id) => !!id && config.alarmStatusOnly?.includes(id) === true;
