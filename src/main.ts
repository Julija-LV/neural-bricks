import { pickTheme } from './app/look';
import { mount } from './app/mount';
import { showSpeedPanel } from './app/speedPanel';
import { builtInSpeeds, fieldsWith, isConfigMode, readSpeeds, STORAGE_KEY } from './app/speeds';

const element = document.getElementById('game');
if (!element) throw new Error('The page has no game element.');

// Speeds set in ?mode=config are kept in this browser and used in every mode.
const storage = (() => {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
})();
const speeds = readSpeeds(storage);
mount(element, { theme: pickTheme(location.search), fields: fieldsWith(speeds) });
element.focus();

if (isConfigMode(location.search)) {
  showSpeedPanel(document.body, speeds ?? builtInSpeeds, (chosen) => {
    try {
      if (JSON.stringify(chosen) === JSON.stringify(builtInSpeeds)) storage?.removeItem(STORAGE_KEY);
      else storage?.setItem(STORAGE_KEY, JSON.stringify(chosen));
    } catch {
      // Storage may be off (private window); the new speeds then last only until reload.
    }
    location.reload();
  });
}
