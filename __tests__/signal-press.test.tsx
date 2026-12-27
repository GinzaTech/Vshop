import React from "react";
import TestRenderer, { act } from "react-test-renderer";
import { Pressable, StyleSheet, TouchableOpacity } from "react-native";
import { MatrixWave } from "~/components/ui/MatrixWave";
import { SignalPress, SignalTouch } from "~/components/ui/SignalPress";
import { MOTION_DURATION } from "~/constants/MotionDurations";

jest.mock("~/components/ui/MatrixWave", () => ({ MatrixWave: "MatrixWave" }));
jest.mock("react-native", () => {
  const copy = Object.create(jest.requireActual("react-native"));
  Object.defineProperty(copy, "Pressable", { value: "MockPressable" });
  return copy;
});
let mockReduced = false;
jest.mock("~/hooks/useMotionPreference", () => ({ useMotionPreference: () => mockReduced }));
jest.mock("react-native-reanimated", () => {
  const { View, Easing } = require("react-native");
  return {
    __esModule: true, default: { View }, Easing, ReduceMotion: { System: "system" },
    useSharedValue: (value: number) => ({ value }),
    useAnimatedStyle: (factory: () => unknown) => factory(),
    withTiming: (value: number) => value, interpolate: () => 1, cancelAnimation: jest.fn(),
  };
});

it.each([false, true])("pulses without swallowing a tap, reduced motion %s", reduced => {
  mockReduced = reduced;
  jest.useFakeTimers();
  const onPress = jest.fn();
  let renderer!: TestRenderer.ReactTestRenderer;
  try {
    act(() => { renderer = TestRenderer.create(<>
      <SignalPress style={() => ({ borderRadius: 19 })} onPress={onPress} />
      <SignalTouch disabled onPress={onPress} />
    </>); });
    const button = renderer.root.findByType(Pressable);
    const pulse = () => renderer.root.findAllByProps({ testID: "component-dot-scope" }, { deep: false });
    act(() => renderer.root.findByType(TouchableOpacity).props.onPressIn({}));
    expect(pulse()).toHaveLength(0);
    act(() => button.props.onPressIn({}));
    expect(pulse()).toHaveLength(reduced ? 0 : 1);
    if (!reduced) {
      expect(pulse()[0].props.pointerEvents).toBe("none");
      const layout = { width: 312, height: 44 };
      act(() => pulse()[0].props.onLayout({ nativeEvent: { layout } }));
      expect(pulse()[0].findByType(MatrixWave).props.size.value).toEqual(layout);
      expect(StyleSheet.flatten(pulse()[0].props.style)).toMatchObject({
        position: "absolute", top: 0, left: 0, right: 0, bottom: 0, overflow: "hidden", borderRadius: 19,
      });
    }
    act(() => button.props.onPress({}));
    expect(onPress).toHaveBeenCalledTimes(1);
    act(() => jest.advanceTimersByTime(MOTION_DURATION.emphasized + MOTION_DURATION.fast));
    expect(pulse()).toHaveLength(0);
  } finally {
    act(() => renderer?.unmount());
    jest.useRealTimers();
  }
});
