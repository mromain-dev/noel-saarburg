import { describe, expect, it } from 'vitest';
import { familyOf, readPad } from '../src/input/gamepad';

const button = (pressed: boolean, value = pressed ? 1 : 0): GamepadButton => ({ pressed, touched: pressed, value });
function pad(id: string, mapping: GamepadMappingType, pressedIdx: number[], axes: number[]): Gamepad {
  return {
    id,
    index: 0,
    mapping,
    connected: true,
    timestamp: 0,
    axes,
    buttons: Array.from({ length: 17 }, (_, i) => button(pressedIdx.includes(i))),
    hapticActuators: [],
    vibrationActuator: null,
  } as unknown as Gamepad;
}

describe('manettes', () => {
  it('reconnaît Xbox, PlayStation, Nintendo, MFi', () => {
    expect(familyOf('Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)')).toBe('xbox');
    expect(familyOf('Xbox Wireless Controller Extended Gamepad')).toBe('xbox');
    expect(familyOf('DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)')).toBe('playstation');
    expect(familyOf('Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)')).toBe('playstation');
    expect(familyOf('DUALSHOCK 4 Wireless Controller Extended Gamepad')).toBe('playstation');
    expect(familyOf('Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)')).toBe('nintendo');
    expect(familyOf('Backbone One Extended Gamepad')).toBe('generic');
  });

  it('lit la disposition standard : croix, stick, boutons', () => {
    const s = readPad(pad('x', 'standard', [0, 9, 15], [0.1, -0.9, 0, 0]));
    expect(s.south).toBe(true);
    expect(s.start).toBe(true);
    expect(s.right).toBe(true);
    // La croix l'emporte sur le stick pour l'axe horizontal ; le stick garde l'axe vertical.
    expect(s.x).toBe(1);
    expect(s.y).toBeLessThan(-0.8);
    expect(s.east).toBe(false);
  });

  it('ignore les petits mouvements du stick (zone morte), garde toute la course', () => {
    expect(readPad(pad('x', 'standard', [], [0.2, -0.1, 0, 0])).x).toBe(0);
    expect(readPad(pad('x', 'standard', [], [1, 0, 0, 0])).x).toBe(1);
    expect(readPad(pad('x', 'standard', [], [0.625, 0, 0, 0])).x).toBeCloseTo(0.5, 5);
  });

  it('lit la gâchette droite analogique comme un tir', () => {
    const p = pad('x', 'standard', [], [0, 0, 0, 0]);
    (p.buttons as GamepadButton[])[7] = button(false, 0.6);
    expect(readPad(p).r2).toBe(true);
  });

  it('comprend une manette PlayStation sous Linux (disposition du pilote)', () => {
    // Croix enfoncée, Options enfoncé, croix directionnelle vers le haut (axe 7).
    const s = readPad(pad('054c-0ce6-Sony Interactive Entertainment DualSense Wireless Controller', '', [0, 9], [0, 0, -1, 0, 0, -1, 0, -1]));
    expect(s.south).toBe(true);
    expect(s.start).toBe(true);
    expect(s.up).toBe(true);
    expect(s.y).toBe(-1);
    // R2 (bouton 7 chez Sony) n'est pas Start.
    const r2 = readPad(pad('054c-0ce6-Sony DualSense', '', [7], [0, 0, 0, 0, 0, 0, 0, 0]));
    expect(r2.r2).toBe(true);
    expect(r2.start).toBe(false);
  });

  it('comprend une manette Xbox sous Linux : Start est le bouton 7', () => {
    const s = readPad(pad('045e-02ea-Microsoft X-Box One S pad', '', [7], [0, 0, -1, 0, 0, -1, 1, 0]));
    expect(s.start).toBe(true);
    expect(s.right).toBe(true);
    expect(s.r2).toBe(false);
  });

  it('à six axes sous Linux, l’axe 5 est la croix, pas la gâchette', () => {
    const repos = readPad(pad('0079-0011-Generic USB Joystick', '', [], [0, 0, 0, 0, 0, 0]));
    expect(repos.up || repos.down || repos.r2).toBe(false);
    expect(repos.y).toBe(0);
    const bas = readPad(pad('0079-0011-Generic USB Joystick', '', [], [0, 0, 0, 0, 0, 1]));
    expect(bas.down).toBe(true);
    expect(bas.r2).toBe(false);
  });
});
