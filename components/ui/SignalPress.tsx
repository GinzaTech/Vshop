import React from "react";
import { Platform, Pressable, TouchableOpacity, type PressableProps, type TouchableOpacityProps } from "react-native";
import { MATRIX_DURATION } from "~/constants/MotionDurations";

// Only the pressed control mounts an animation, with no extra layout wrapper.
function Feedback({ style }: Pick<PressableProps, "style">) {
  const { ComponentPulse } = require("./SignalTab") as typeof import("./SignalTab");
  return <ComponentPulse targetStyle={style} />;
}

function useFeedback(props: PressableProps | TouchableOpacityProps) {
  const [pulse, setPulse] = React.useState(0);
  // Tabs already run their own DotScope pulse on selection.
  const enabled = props.accessibilityRole !== "tab" && !props.disabled && !props.accessibilityState?.disabled &&
    Boolean(props.onPress || props.onLongPress);
  React.useEffect(() => {
    if (!pulse) return;
    const timer = setTimeout(() => setPulse(0), MATRIX_DURATION);
    return () => clearTimeout(timer);
  }, [pulse]);
  const onPressIn: PressableProps["onPressIn"] = event => {
    if (enabled) setPulse(value => value + 1);
    props.onPressIn?.(event);
  };
  return { onPressIn, feedback: enabled && pulse ? <Feedback key={pulse} style={props.style} /> : null };
}

const NativePress = React.forwardRef<React.ElementRef<typeof Pressable>, PressableProps>(
  function NativePress(props, ref) {
    const { onPressIn, feedback } = useFeedback(props);
    const { children } = props;
    return <Pressable {...props} ref={ref} onPressIn={onPressIn}>
      {typeof children === "function"
        ? state => <>{children(state)}{feedback}</>
        : <>{children}{feedback}</>}
    </Pressable>;
  }
);

const NativeTouch = React.forwardRef<React.ElementRef<typeof TouchableOpacity>, TouchableOpacityProps>(
  function NativeTouch(props, ref) {
    const { onPressIn, feedback } = useFeedback(props);
    return <TouchableOpacity {...props} ref={ref} onPressIn={onPressIn}>
      {props.children}{feedback}
    </TouchableOpacity>;
  }
);

export const SignalPress = Platform.OS === "web" ? Pressable : NativePress;
export const SignalTouch = Platform.OS === "web" ? TouchableOpacity : NativeTouch;
