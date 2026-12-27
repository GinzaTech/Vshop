import React, { cloneElement, useEffect, useState, type ReactElement, type ReactNode } from "react";
import { Platform, StyleSheet, View, type GestureResponderEvent, type PressableProps } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { DESIGN_THEMES, GLASS_TAB_BAR, RADIUS } from "~/constants/DesignSystem";
import { MATRIX_DURATION } from "~/constants/MotionDurations";
import { useMotionPreference } from "~/hooks/useMotionPreference";
import { useDesignSystem } from "~/hooks/useDesignSystem";

type Target = { targetStyle?: PressableProps["style"] };

// Only mount the GPU surface for the active control. Clip the overlay itself
// so shadows, hit slop and press handlers of the original control stay intact.
function Pulse({ primary, component, targetStyle }: Target & { primary?: boolean; component?: boolean }) {
  const { MatrixWave } = require("./MatrixWave") as typeof import("./MatrixWave");
  const { COLORS, dark } = useDesignSystem();
  const size = useSharedValue({ width: 0, height: 0 });
  const target = StyleSheet.flatten(typeof targetStyle === "function" ? targetStyle({ pressed: true, hovered: false }) : targetStyle);
  const radius = target?.borderRadius ?? (primary ? GLASS_TAB_BAR.lensRadius : RADIUS.button);
  // Appearance previews have a fixed surface even when the opposite theme is active.
  const background = target?.backgroundColor;
  const light = background === DESIGN_THEMES.light.COLORS.BACKGROUND ||
    (!dark && background !== DESIGN_THEMES.dark.COLORS.BACKGROUND);
  const solid = background === COLORS.SIGNAL || background === COLORS.ACCENT;
  const color = solid ? COLORS.BACKGROUND
    : light ? DESIGN_THEMES.light.COLORS.ON_SELECTED : DESIGN_THEMES.dark.COLORS.SIGNAL_TEXT;
  return (
    <View pointerEvents="none" accessible={false} accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants" testID={component ? "component-dot-scope" : "tab-dot-scope"}
      onLayout={({ nativeEvent: { layout } }) => {
        size.value = { width: layout.width, height: layout.height };
      }}
      style={[styles.overlay, {
        borderRadius: radius,
        borderTopLeftRadius: target?.borderTopLeftRadius,
        borderTopRightRadius: target?.borderTopRightRadius,
        borderBottomLeftRadius: target?.borderBottomLeftRadius,
        borderBottomRightRadius: target?.borderBottomRightRadius,
      }]}>
      <MatrixWave size={size} color={color} light={light} />
    </View>
  );
}

export function ComponentPulse(props: Target) {
  return useMotionPreference() ? null : <Pulse component {...props} />;
}

type TabProps = Pick<PressableProps, "style" | "accessibilityState"> & {
  children?: ReactNode;
  disabled?: boolean;
  onPress?: (event: GestureResponderEvent) => void;
};

// Keep the original press owner, key, refs, accessibility and long-press handler.
export default function SignalTab({ children, primary = false }: { children: ReactElement<TabProps>; primary?: boolean }) {
  const reduced = useMotionPreference();
  const [pulse, setPulse] = useState(0);
  useEffect(() => {
    if (!pulse) return;
    const timer = setTimeout(() => setPulse(0), MATRIX_DURATION);
    return () => clearTimeout(timer);
  }, [pulse]);
  const props = children.props;
  if (Platform.OS === "web" || reduced || props.disabled || props.accessibilityState?.disabled) return children;
  return cloneElement(children, {
    onPress: (event) => {
      props.onPress?.(event);
      setPulse(value => value + 1);
    },
  }, props.children, pulse ? <Pulse key={pulse} primary={primary} targetStyle={props.style} /> : null);
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill, overflow: "hidden", zIndex: 10 },
});
