import React, { useEffect } from "react";
import { StyleSheet } from "react-native";
import { Canvas, Fill, Shader, Skia } from "@shopify/react-native-skia";
import { cancelAnimation, Easing, type SharedValue, useAnimatedReaction, useDerivedValue, useSharedValue, withTiming } from "react-native-reanimated";
import { MOTION_TIMING } from "~/constants/Motion";
import { MATRIX_DURATION } from "~/constants/MotionDurations";

// Quantize around the centre, not the touch point. Each cell flashes once,
// with a little deterministic variation along the advancing wavefront.
const source = Skia.RuntimeEffect.Make(`
  uniform float2 size;
  uniform float3 tint;
  uniform float progress;
  uniform float light;

  half4 main(float2 p) {
    float2 extent = max(size * 0.5, float2(1.0));
    float pitch = clamp(min(extent.x, extent.y) * 0.16, 4.0, 6.0) + light;
    float2 offset = (p - extent) / pitch;
    float2 cell = floor(offset + 0.5);
    float2 local = abs(offset - cell);
    float noise = fract(52.982 * fract(dot(cell, float2(0.06711, 0.00584))));

    // Compress only the long axis on very wide buttons. Normalise against
    // the farthest cell so corners light up before the final fade.
    float2 scale = max(extent / max(min(extent.x, extent.y) * 2.0, 1.0), float2(1.0));
    float2 last = max(floor(extent / pitch + 0.5), float2(1.0));
    float distanceRatio = length(cell / scale) / length(last / scale);
    float age = progress - 0.64 * distanceRatio - 0.045 * noise;
    float flash = smoothstep(-0.025, 0.025, age) * (1.0 - smoothstep(0.035 + 0.065 * light, 0.31, age));
    float edge = max(local.x, local.y);
    float pixel = 1.0 - smoothstep(0.18, 0.28, edge - 0.055 * light);
    float glow = 1.0 - smoothstep(0.15, 0.55, length(local));
    float alpha = (0.73 * pixel + 0.13 * glow) * flash * (0.58 + 0.42 * noise);
    // On ivory, give the pixel a solid burnt-orange core instead of a pale glow.
    float ink = (0.94 * pixel + 0.06 * glow) * flash * (0.84 + 0.16 * noise);
    alpha = mix(alpha, ink, light);
    return half4(tint * alpha, alpha);
  }
`);

type WaveProps = {
  color: string;
  light: boolean;
  size: SharedValue<{ width: number; height: number }>;
};

export function MatrixWave({ color, light, size }: WaveProps) {
  const progress = useSharedValue(0);
  const [r, g, b] = Skia.Color(color);
  const uniforms = useDerivedValue(() => ({
    size: [size.value.width, size.value.height],
    tint: [r, g, b],
    progress: progress.value,
    light: light ? 1 : 0,
  }));
  // Wait for a real layout before starting, including on a theme switch.
  useAnimatedReaction(
    () => size.value.width > 0 && size.value.height > 0,
    (ready, previous) => {
      if (ready && !previous) {
        progress.value = withTiming(1, { ...MOTION_TIMING.emphasized, duration: MATRIX_DURATION, easing: Easing.linear });
      }
    },
  );
  useEffect(() => () => cancelAnimation(progress), [progress]);
  if (!source) return null;
  return <Canvas style={StyleSheet.absoluteFill} colorSpace="srgb" pointerEvents="none">
    <Fill><Shader source={source} uniforms={uniforms} /></Fill>
  </Canvas>;
}
