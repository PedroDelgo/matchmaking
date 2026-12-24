import React, { type ReactNode, useState } from "react";
import {
  View,
  ScrollView,
  Image,
  Pressable,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  type ViewStyle,
} from "react-native";
import { router, usePathname, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Text, Button, Avatar } from "./ui";
import { colors, fonts, tokens } from "../theme/tokens";
import { useAppStore } from "../store/useAppStore";
import { useDisplayIdentity } from "../hooks/useDisplayIdentity";
import { useResponsiveLayout } from "../hooks/useResponsiveLayout";
import { activeDestination, destinations } from "./navigation/destinations";
import { FloatingNavigation } from "./navigation/FloatingNavigation";
import { useNavigationClearance } from "./navigation/NavigationFrame";

export function AppNavigation({
  placement,
}: {
  placement: "header" | "bottom";
}) {
  const path = usePathname();
  if (placement === "bottom") return <FloatingNavigation />;
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel="Navegação principal"
      style={s.desktopNav}
    >
      {destinations.map((item, index) => {
        const active = activeDestination(path) === index;
        return (
          <NavigationItem
            key={item.href}
            item={item}
            active={active}
            current={path === item.href}
          />
        );
      })}
    </View>
  );
}
function NavigationItem({
  item,
  active,
  current,
}: {
  item: (typeof destinations)[number];
  active: boolean;
  current: boolean;
}) {
  const [focused, setFocused] = useState(false),
    [hovered, setHovered] = useState(false);
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={item.label}
      accessibilityState={{ selected: active }}
      aria-selected={active}
      onPress={() => {
        if (!current) router.navigate(item.href);
      }}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      style={({ pressed }) => [
        s.navItem,
        hovered && { backgroundColor: colors.backgroundSecondary },
        focused && { borderColor: colors.primaryDark },
        pressed && { opacity: tokens.interaction.pressedOpacity },
      ]}
    >
      <Text
        variant="body"
        color={active ? colors.primaryDark : colors.muted}
        style={{ fontFamily: active ? fonts.bold : fonts.medium }}
      >
        {item.label}
      </Text>
      {active && (
        <View pointerEvents="none" style={[s.activeMarker, { bottom: 0 }]} />
      )}
    </Pressable>
  );
}

export function AppHeader() {
  const { desktop, padding } = useResponsiveLayout(),
    insets = useSafeAreaInsets();
  const identity = useDisplayIdentity();
  const [focused, setFocused] = useState(false);
  return (
    <View style={[s.headerSurface, { paddingTop: insets.top }]}>
      <View
        style={[
          s.header,
          {
            height: desktop
              ? tokens.dimensions.header
              : tokens.dimensions.headerMobile,
            paddingLeft: padding + insets.left,
            paddingRight: padding + insets.right,
          },
        ]}
      >
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Matchmaking, início"
          onPress={() => router.navigate("/")}
          style={s.logoLink}
        >
          <Image
            source={require("../../assets/brand/logo.png")}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
            accessible={false}
            style={{ width: desktop ? 184 : 132, height: desktop ? 62 : 45 }}
          />
        </Pressable>
        {desktop && <AppNavigation placement="header" />}
        <View style={s.headerActions}>
          {desktop && (
            <Button
              label="Criar campeonato"
              icon="add"
              onPress={() => router.push("/tournament/create")}
            />
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={"Abrir perfil de " + identity.name}
            accessibilityHint={identity.hint}
            onPress={() => router.navigate("/profile")}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            style={({ pressed }) => [
              s.profileButton,
              focused && { borderColor: colors.primaryDark },
              pressed && { opacity: tokens.interaction.pressedOpacity },
            ]}
          >
            <Avatar name={identity.name} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

type ShellProps = { children: ReactNode; storageLabel?: string };
export function ScreenContainer({ children, storageLabel }: ShellProps) {
  const clearance = useNavigationClearance();
  const cloud = useLocalSearchParams<{ source?: string }>().source === "cloud";
  const { desktop, padding } = useResponsiveLayout(),
    insets = useSafeAreaInsets(),
    error = useAppStore((s) => s.storageError);
  return (
    <ScrollView
      style={[
        { flex: 1 },
        Platform.OS === "web" &&
          ({ scrollPaddingBottom: clearance } as ViewStyle),
      ]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={{ flexGrow: 1 }}
    >
      <View
        style={[
          s.content,
          {
            paddingLeft: padding + insets.left,
            paddingRight: padding + insets.right,
            paddingTop: desktop ? tokens.spacing.page : tokens.spacing.lg,
            paddingBottom: Math.max(tokens.spacing.lg, clearance),
          },
        ]}
      >
        <View style={{ flex: 1 }}>{children}</View>
        <View style={[s.footer, { flexDirection: desktop ? "row" : "column" }]}>
          <Text variant="caption" color={colors.muted}>
            Feito para a disputa. Pensado para os amigos.
          </Text>
          <Text
            variant="caption"
            color={error && !cloud ? colors.danger : colors.muted}
          >
            {cloud
              ? "Na nuvem · confirmação pelo servidor"
              : error
                ? "Alterações apenas nesta sessão"
                : (storageLabel ?? "Armazenamento local · Neste dispositivo")}
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

export function Shell({ children, storageLabel }: ShellProps) {
  return (
    <KeyboardAvoidingView
      style={s.root}
      enabled={Platform.OS !== "web"}
      behavior={Platform.OS === "web" ? undefined : "padding"}
    >
      <AppHeader />
      <ScreenContainer storageLabel={storageLabel}>{children}</ScreenContainer>
    </KeyboardAvoidingView>
  );
}
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  headerSurface: {
    backgroundColor: colors.surface,
    borderBottomWidth: tokens.border.thin,
    borderBottomColor: colors.border,
  },
  header: {
    width: "100%",
    maxWidth: tokens.maxWidth,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.md,
  },
  logoLink: { minHeight: tokens.dimensions.touch, justifyContent: "center" },
  desktopNav: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    height: "100%",
    gap: tokens.spacing.sm,
  },
  navItem: {
    minHeight: tokens.dimensions.button,
    paddingHorizontal: tokens.spacing.section,
    paddingVertical: tokens.spacing.sm,
    alignItems: "center",
    justifyContent: "center",
    gap: tokens.spacing.xs,
    borderWidth: tokens.border.focus,
    borderColor: colors.transparent,
    borderRadius: tokens.radius.sm,
  },
  activeMarker: {
    position: "absolute",
    width: 20,
    height: tokens.border.emphasis,
    borderRadius: tokens.radius.full,
    backgroundColor: colors.primary,
  },
  headerActions: {
    marginLeft: "auto",
    flexDirection: "row",
    gap: tokens.spacing.md,
    alignItems: "center",
  },
  profileButton: {
    width: tokens.dimensions.button,
    height: tokens.dimensions.button,
    borderWidth: tokens.border.focus,
    borderColor: colors.transparent,
    borderRadius: tokens.radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    width: "100%",
    maxWidth: tokens.maxWidth,
    alignSelf: "center",
    paddingBottom: tokens.spacing.lg,
    flexGrow: 1,
  },
  footer: {
    marginTop: tokens.spacing.xxl,
    paddingTop: tokens.spacing.section,
    borderTopWidth: tokens.border.thin,
    borderTopColor: colors.border,
    justifyContent: "space-between",
    gap: tokens.spacing.sm,
  },
});
