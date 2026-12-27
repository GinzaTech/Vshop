import { SIGNAL_THEME } from "~/constants/SignalTheme";
import { MOTION_DURATION as PURE_DURATION } from "~/constants/MotionDurations";
import { MOTION_DURATION, MOTION_TIMING } from "~/constants/Motion";

jest.mock("react-native-reanimated", () => ({
  Easing: { cubic: (value: number) => value, out: (value: unknown) => value,
    inOut: (value: unknown) => value, bezier: () => (value: number) => value },
  ReduceMotion: { System: "system" },
}));

function luminance(hex: string) {
  const channels = hex.slice(1).match(/../g)!.map((channel) => parseInt(channel, 16) / 255)
    .map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}
function contrast(first: string, second: string) {
  const values = [luminance(first), luminance(second)];
  return (Math.max(...values) + 0.05) / (Math.min(...values) + 0.05);
}

it("keeps readable text and orange controls within the Signal palette", () => {
  for (const [foreground, background] of [
    [SIGNAL_THEME.bone, SIGNAL_THEME.ink], [SIGNAL_THEME.bone, SIGNAL_THEME.panel],
    [SIGNAL_THEME.ash, SIGNAL_THEME.ink], [SIGNAL_THEME.ink, SIGNAL_THEME.signal],
    [SIGNAL_THEME.ink, SIGNAL_THEME.paper], [SIGNAL_THEME.blood, SIGNAL_THEME.bone],
  ]) expect(contrast(foreground, background)).toBeGreaterThanOrEqual(4.5);
  // The demo must use ink text on an orange button, not its ordinary bone label.
  expect(contrast(SIGNAL_THEME.bone, SIGNAL_THEME.signal)).toBeLessThan(4.5);
  expect(contrast(SIGNAL_THEME.blood, SIGNAL_THEME.paper)).toBeLessThan(4.5);
});

it("preserves the native Motion facade while exposing pure web durations", () => {
  expect(MOTION_DURATION).toBe(PURE_DURATION);
  expect(PURE_DURATION).toEqual({ instant: 0, fast: 140, standard: 220, emphasized: 360 });
  expect(MOTION_TIMING.standard.duration).toBe(PURE_DURATION.standard);
  expect(MOTION_TIMING.standard.reduceMotion).toBe("system");
});
