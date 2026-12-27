import { useThemeValue } from "~/hooks/useDesignSystem";
import { createThemeValue } from "~/constants/ThemeValues";
// ===== Import các thư viện và hook =====
import React from "react";
import {
  View,
  StyleSheet,
  Text,
} from "react-native";
import TouchableOpacity from "~/components/ui/ContentCardTouchable";
import { useTranslation } from "~/hooks/useAppTranslation";
import { CachedImage as Image } from "~/components/CachedImage";
import { AgentGrid, AgentModal } from "~/components/GalleryAgent";
import useAgentGallery from "~/components/GalleryAgent";

import { useAsyncRefresh } from "~/hooks/useAsyncRefresh";
import { loadAgent } from "~/utils/valorant-assets";

/**
 * Agent — Component chính hiển thị danh sách Agent theo vai trò (role).
 * Cho phép lọc agent theo role, chọn agent và xem chi tiết kỹ năng.
 *
 * Dữ liệu/hàm (từ hook useAgentGallery — chi tiết trong comment trong body):
 * filteredAgents, selectedRole, selectedAgent, selectedAbility,
 * filterByRole, handleAgentPress, sortAbilities, setSelectedAgent,
 * setSelectedAbility. Pull-to-refresh qua useAsyncRefresh(refreshApp).
 *
 * Layout: thanh chọn 4 role → AgentGrid (lưới agent) → AgentModal
 * (chi tiết kỹ năng, chỉ render khi có selectedAgent).
 *
 * @returns {JSX.Element} Màn hình thư viện Agent.
 */
const Agent = () => {
  const themedStyles = useThemeValue(styles);
  const { t } = useTranslation();
  // Lấy dữ liệu và hàm từ custom hook useAgentGallery
  // filteredAgents: danh sách agent đã được lọc theo role
  // selectedRole: role đang được chọn (string hoặc null)
  // selectedAgent: agent đang được chọn (object hoặc null)
  // selectedAbility: kỹ năng đang được chọn (object hoặc null)
  // filterByRole(roleId): hàm lọc agent theo role
  // handleAgentPress(agent): hàm xử lý khi nhấn vào một agent
  // sortAbilities: hàm sắp xếp danh sách kỹ năng
  // setSelectedAgent: hàm set agent được chọn
  // setSelectedAbility: hàm set kỹ năng được chọn
  const { filteredAgents, selectedRole, selectedAgent, selectedAbility, filterByRole,
    handleAgentPress, sortAbilities, setSelectedAgent, setSelectedAbility } = useAgentGallery();
  const refreshApp = React.useCallback(() => loadAgent(true), []);
  const { refreshing, onRefresh } = useAsyncRefresh(refreshApp);

  // Mảng ROLES: định nghĩa 4 vai trò trong game (Duelist, Controller, Initiator, Sentinel)
  // Mỗi role có id, labelKey i18n và icon (ảnh local)
  const ROLES = [
    { id: "Duelist", labelKey: "Duelist", icon: require("../../assets/images/Duelist.png") },
    { id: "Controller", labelKey: "Controller", icon: require("../../assets/images/Controller.png") },
    { id: "Initiator", labelKey: "Initiator", icon: require("../../assets/images/Initiator.png") },
    { id: "Sentinel", labelKey: "Sentinel", icon: require("../../assets/images/Sentinel.png") },
  ];

  return (
      // Container chính: căn giữa, nền tối, paddingTop 20
      <View style={themedStyles.container}>
        {/* Thanh chọn role: nền đen, bo góc 12, hiển thị 4 nút role */}
        <View style={themedStyles.roleSelectorWrap}>
          {ROLES.map((role) => (
            // Mỗi nút role: TouchableOpacity, khi chọn sẽ có gạch chân trắng
            <TouchableOpacity
              key={role.id}
              accessibilityRole="button"
              accessibilityLabel={t(role.labelKey)}
              accessibilityState={{ selected: selectedRole === role.id }}
              style={[themedStyles.roleBtn, selectedRole === role.id && themedStyles.roleBtnSelected]}
              onPress={() => filterByRole(role.id)}
            >
              {/* Icon của role */}
              <Image source={role.icon} style={themedStyles.roleIcon} contentFit="contain" />
              {/* Tên role, nếu được chọn thì màu trắng, không thì mờ */}
              <Text style={[themedStyles.roleLabel, selectedRole === role.id && themedStyles.roleLabelSelected]}>
                {t(role.labelKey)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        {/* Lưới hiển thị các agent đã lọc */}
        <AgentGrid
          agents={filteredAgents}
          onAgentPress={handleAgentPress}
          refreshing={refreshing}
          onRefresh={onRefresh}
        />
        {/* Modal chi tiết agent: chỉ hiển thị khi có agent được chọn */}
        {selectedAgent && (
            <AgentModal
                agent={selectedAgent}
                onClose={() => setSelectedAgent(null)}
                selectedAbility={selectedAbility}
                // onAbilityPress: toggle chọn kỹ năng (nếu đã chọn thì bỏ chọn)
                onAbilityPress={(ability: React.SetStateAction<Ability | null>) =>
                    setSelectedAbility(selectedAbility === ability ? null : ability)
                }
                sortAbilities={sortAbilities}
            />
        )}
      </View>
  );
};

// ===== StyleSheet định nghĩa giao diện =====
const styles = createThemeValue((theme) => (StyleSheet.create({
  // Container chính: chiếm toàn bộ không gian, nền tối, canh giữa
  container: {
    flex: 1,
    justifyContent: "flex-start",
    alignItems: "center",
    backgroundColor: theme.COLORS.BACKGROUND,
    paddingTop: 20,
  },
  // Wrapper chứa các nút chọn role: nền đen, bo góc, dạng hàng ngang
  roleSelectorWrap: {
    backgroundColor: "#000000",
    borderRadius: 12,
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: 8,
    marginBottom: 14,
    width: "90%",
  },
  // Mỗi nút role: căn giữa nội dung theo chiều dọc
  roleBtn: {
    alignItems: "center",
  },
  // Nút role khi được chọn: có gạch chân màu trắng phía dưới
  roleBtnSelected: {
    borderBottomWidth: 2,
    borderBottomColor: "#ffffff",
  },
  // Icon của role: kích thước 28x28, giữ tỉ lệ
  roleIcon: {
    width: 28,
    height: 28,
  },
  // Label của role: màu trắng mờ 50%, cỡ chữ 11
  roleLabel: {
    color: "rgba(255,255,255,0.5)",
    fontSize: 11,
    marginTop: 4,
  },
  // Label khi được chọn: màu trắng đậm
  roleLabelSelected: {
    color: "#ffffff",
  },
})));

export default Agent;
