const fs = require('fs');
const path = require('path');
const config = require('./app.config');

describe('app.config.js', () => {
  it('defines valid expo metadata and android package', () => {
    expect(config.expo).toBeDefined();
    expect(config.expo.slug).toBe('romantic-harbor');
    expect(config.expo.android.package).toMatch(/^[a-z][a-z0-9_]*(\.[a-z0-9_]+)+$/);
    expect(config.expo.orientation).toBe('portrait');
  });

  it('points to existing icon and adaptive icon files', () => {
    expect(fs.existsSync(path.resolve(__dirname, config.expo.icon))).toBe(true);
    expect(
      fs.existsSync(path.resolve(__dirname, config.expo.android.adaptiveIcon.foregroundImage))
    ).toBe(true);
  });
});
