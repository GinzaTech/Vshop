// Imported only through mocks/ui-qa, which Metro replaces with a stub in release.
import React from "react";
import { ActivityIndicator, ScrollView, Text, TextInput, View } from "react-native";
import { Asset } from "expo-asset";
import { Link } from "expo-router";
import AppearanceSelector from "~/components/settings/AppearanceSelector";
import PageIntro from "~/components/ui/PageIntro";
import GlassCard from "~/components/ui/GlassCard";
import InfoPill from "~/components/ui/InfoPill";
import ValorantButton from "~/components/ui/ValorantButton";
import EmptyStateCard from "~/components/ui/EmptyStateCard";
import SkinShowcaseCard from "~/components/SkinShowcaseCard";
import MediaPopup from "~/components/popups/MediaPopup";
import { useDesignSystem } from "~/hooks/useDesignSystem";
import { QA_PREVIEW_CARDS } from "./ui-qa-data";

const artwork = [
  Asset.fromModule(require("../web-demo/signal/assets/kuronami-vandal.png")).uri,
  Asset.fromModule(require("../web-demo/signal/assets/oni-phantom.png")).uri,
];
const cards = QA_PREVIEW_CARDS.slice(0, 2).map((item, i) => ({ ...item,
  displayName: ["Kuronami Vandal", "Oni Phantom"][i], price: [2375, 1775][i], displayIcon: artwork[i],
  levels: item.levels.map(level => ({ ...level, displayIcon: artwork[i] })),
  chromas: item.chromas.map(chroma => ({ ...chroma, fullRender: artwork[i] })),
}));

export default function ThemeUiQa() {
  const { COLORS, mode } = useDesignSystem();
  const [query, setQuery] = React.useState("");
  const [state, setState] = React.useState<"ready" | "loading" | "empty" | "error" | "partial">("ready");
  return <View testID={`signal-native-${mode}`} style={{ flex: 1, backgroundColor: COLORS.BACKGROUND }}>
    <ScrollView contentContainerStyle={{ padding: 20, gap: 20, paddingBottom: 40 }}>
      <PageIntro title="VSHOP / SIGNAL" subtitle="Bản xem trước • Dữ liệu mẫu" />
      <AppearanceSelector />
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        <InfoPill>01 / CỬA HÀNG</InfoPill><InfoPill>2.375 VP</InfoPill>
      </View>
      <TextInput testID="theme-qa-query" accessibilityLabel="Tìm skin" placeholder="Tìm skin…" placeholderTextColor={COLORS.TEXT_SECONDARY}
        value={query} onChangeText={setQuery} style={{ minHeight: 48, padding: 12, borderWidth: 1,
          borderColor: COLORS.BORDER_STRONG, backgroundColor: COLORS.SURFACE, color: COLORS.TEXT_PRIMARY, borderRadius: 4 }} />
      {state === "loading" ? <View accessibilityRole="progressbar" style={{ padding: 24 }}><ActivityIndicator color={COLORS.SIGNAL_TEXT} /><Text style={{ color: COLORS.TEXT_SECONDARY, textAlign: "center", marginTop: 12 }}>Đang tải cửa hàng…</Text></View>
        : state === "empty" ? <EmptyStateCard title="Chưa có vật phẩm" subtitle="Thử tải lại để cập nhật cửa hàng." />
          : state === "error" ? <GlassCard><Text accessibilityRole="alert" style={{ color: COLORS.WARNING, marginBottom: 12 }}>Không thể cập nhật. Vật phẩm đã tải vẫn được giữ.</Text><ValorantButton title="Thử lại" onPress={() => setState("ready")} /></GlassCard>
            : cards.filter(card => card.displayName.toLowerCase().includes(query.toLowerCase())).map((item, i) => <View key={item.uuid}>
              {state === "partial" && i === 1 ? <EmptyStateCard title={item.displayName} subtitle="Ảnh tạm thời không khả dụng" /> : <SkinShowcaseCard item={item} />}
            </View>)}
      <ValorantButton title="Xem toàn bộ cửa hàng" onPress={() => { setState("ready"); setQuery(""); }} />
      <GlassCard><Text style={{ color: COLORS.TEXT_PRIMARY, fontWeight: "700", fontSize: 17 }}>Kiểm tra trạng thái</Text>
        <View style={{ gap: 8, marginTop: 12 }}>{(["loading", "empty", "error", "partial"] as const).map(value => <ValorantButton
          key={value} title={{ loading: "Đang tải", empty: "Trống", error: "Lỗi kết nối", partial: "Thiếu ảnh" }[value]} variant="secondary" onPress={() => setState(value)} />)}</View>
      </GlassCard>
      <Link href="/profile?demo=1" style={{ color: COLORS.SIGNAL_TEXT, paddingVertical: 14 }}>Hồ sơ mẫu →</Link>
      <Link href="/history?demo=1" style={{ color: COLORS.SIGNAL_TEXT, paddingVertical: 14 }}>Lịch sử trận mẫu →</Link>
      <Text style={{ color: COLORS.TEXT_SECONDARY, fontSize: 12, lineHeight: 18 }}>Không cần đăng nhập. Bản xem trước dùng component của ứng dụng.</Text>
    </ScrollView>
    <MediaPopup />
  </View>;
}
