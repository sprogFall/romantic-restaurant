describe('feedback audio engine', () => {
  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  it('does not play when disabled', async () => {
    const { Audio: A } = require('expo-av');
    const { playSfx } = require('./feedback');
    await playSfx('pop', false);
    expect(A.Sound.createAsync).not.toHaveBeenCalled();
  });

  it('deduplicates concurrent loads and replays atomically', async () => {
    const { Audio: A } = require('expo-av');
    const replayAsync = jest.fn(async () => undefined);
    const unloadAsync = jest.fn(async () => undefined);
    (A.Sound.createAsync as jest.Mock).mockResolvedValue({
      sound: { replayAsync, unloadAsync },
    });

    const { playSfx } = require('./feedback');
    await Promise.all([playSfx('merge', true), playSfx('merge', true)]);

    expect(A.Sound.createAsync).toHaveBeenCalledTimes(1);
    expect(replayAsync).toHaveBeenCalledTimes(2);
    expect(replayAsync).toHaveBeenCalledWith({ shouldPlay: true, volume: 1.0 });
  });

  it('evicts stale sound handle and retries once when replay fails', async () => {
    const { Audio: A } = require('expo-av');
    const badReplay = jest.fn(async () => {
      throw new Error('Player does not exist');
    });
    const badUnload = jest.fn(async () => undefined);
    const goodReplay = jest.fn(async () => undefined);
    const goodUnload = jest.fn(async () => undefined);

    (A.Sound.createAsync as jest.Mock)
      .mockResolvedValueOnce({ sound: { replayAsync: badReplay, unloadAsync: badUnload } })
      .mockResolvedValueOnce({ sound: { replayAsync: goodReplay, unloadAsync: goodUnload } });

    const { playSfx } = require('./feedback');
    await playSfx('coin', true);

    expect(badReplay).toHaveBeenCalledTimes(1);
    expect(badUnload).toHaveBeenCalledTimes(1);
    expect(goodReplay).toHaveBeenCalledTimes(1);
  });

  it('uses MediaPlayer on android', async () => {
    const { Audio: A } = require('expo-av');
    const { Platform: P } = require('react-native');
    const origOs = P.OS;
    Object.defineProperty(P, 'OS', { value: 'android', configurable: true });
    try {
      const replayAsync = jest.fn(async () => undefined);
      (A.Sound.createAsync as jest.Mock).mockResolvedValue({
        sound: { replayAsync, unloadAsync: jest.fn(async () => undefined) },
      });
      const { playSfx } = require('./feedback');
      await playSfx('pop', true);
      expect(A.Sound.createAsync).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ androidImplementation: 'MediaPlayer' })
      );
    } finally {
      Object.defineProperty(P, 'OS', { value: origOs, configurable: true });
    }
  });
});
