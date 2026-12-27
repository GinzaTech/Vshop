import { useDesignSystem, useThemeValue } from "~/hooks/useDesignSystem";
import { createThemeValue } from "~/constants/ThemeValues";
import React, { useRef, useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { BlurTargetView, BlurView } from "expo-blur";
import { CachedImage } from "~/components/CachedImage";
import { RADIUS } from "~/constants/DesignSystem";
import { useNativeGlassPreferences, useNativeGlassSlot } from "./liquid-glass-native-policy";

interface Props {
  artworkUri?: string;
  cacheId: string;
  radius?: number;
}

/** Real blur of a private decorative backdrop, never of sharp artwork/text.
 * Only prominent finite cards opt in. Dense lists keep LiquidGlassDecoration.
 * Native targets and their blur share identical bounds; target/image commit
 * before the blur mounts. No native blur is used on web or Android <31.
 */
export default function LiquidGlassBackdrop({ artworkUri, cacheId, radius = RADIUS.card }: Props) {
  const designTheme = useDesignSystem();
  const themedStyles = useThemeValue(styles);
  const supported = Platform.OS === "ios" || (Platform.OS === "android" && Number(Platform.Version) >= 31);
  const preferences = useNativeGlassPreferences(supported && Boolean(artworkUri));
  const allowed = !designTheme.NAV_GLASS_MATERIAL.opaque && supported && Boolean(artworkUri) && !preferences.reduceTransparency && !preferences.reduceMotion;
  return (
    <View pointerEvents="none" accessible={false} accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, themedStyles.clip, { borderRadius: radius,
        backgroundColor: preferences.reduceTransparency ? designTheme.GLASS_MATERIAL.fallback : designTheme.GLASS_MATERIAL.surface }]}>
      {allowed && artworkUri ? <ArtworkBackdrop key={`${cacheId}:${artworkUri}`} artworkUri={artworkUri} cacheId={cacheId} /> : null}
    </View>
  );
}

function ArtworkBackdrop({ artworkUri, cacheId }: { artworkUri: string; cacheId: string }) {
  const themedStyles = useThemeValue(styles);
  const target = useRef<View | null>(null);
  const [hasBounds, setHasBounds] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const ready = hasBounds && loaded && !failed;
  const slot = useNativeGlassSlot(ready);
  const blur = ready && slot && target.current !== null;
  return <>
    <BlurTargetView ref={target} collapsable={false} style={StyleSheet.absoluteFill}
      onLayout={({ nativeEvent }) => setHasBounds(nativeEvent.layout.width > 0 && nativeEvent.layout.height > 0)}>
      <CachedImage source={{ uri: artworkUri }} cacheId={cacheId} style={StyleSheet.absoluteFill}
        contentFit="cover" cachePolicy="memory-disk" priority="low" transition={0} recyclingKey={artworkUri}
        accessible={false} onLoad={() => setLoaded(true)} onError={() => setFailed(true)} />
    </BlurTargetView>
    {blur ? <>
      <BlurView blurTarget={target} blurMethod="dimezisBlurViewSdk31Plus" intensity={45} tint="light"
        pointerEvents="none" style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, themedStyles.frost]} />
    </> : <View style={[StyleSheet.absoluteFill, themedStyles.fallback]} />}
  </>;
}

const styles = createThemeValue((theme) => (StyleSheet.create({
  clip: { overflow: "hidden" },
  frost: { backgroundColor: theme.GLASS_MATERIAL.frost },
  fallback: { backgroundColor: theme.GLASS_MATERIAL.fallback },
})));
