import React from "react";
import { View } from "react-native";
import { Button } from "./ui";

const origins = [
  { id: "all", label: "Todos", accessible: "Todas as origens" },
  { id: "local", label: "Dispositivo", accessible: "Neste dispositivo" },
  { id: "cloud", label: "Conta", accessible: "Na nuvem" },
];

export function TournamentOriginFilter({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <View style={{ flexDirection: "row", gap: 6 }}>
      {origins.map((item) => (
        <Button
          key={item.id}
          label={item.label}
          accessibilityLabel={item.accessible}
          accessibilityState={{ selected: value === item.id }}
          variant={value === item.id ? "secondary" : "outline"}
          onPress={() => onChange(item.id)}
          style={{
            flex: 1,
            minWidth: 0,
            minHeight: 44,
            paddingHorizontal: 6,
            paddingVertical: 6,
          }}
        />
      ))}
    </View>
  );
}

export function TournamentStatusFilter({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
      {[
        { id: "all", label: "Todos", accessible: "Todos" },
        { id: "draft", label: "Preparação", accessible: "Em preparação" },
        { id: "active", label: "Em jogo", accessible: "Em andamento" },
        { id: "completed", label: "Concluídos", accessible: "Concluídos" },
      ].map((item) => (
        <Button
          key={item.id}
          label={item.label}
          accessibilityLabel={item.accessible}
          accessibilityState={{ selected: value === item.id }}
          variant={value === item.id ? "secondary" : "outline"}
          onPress={() => onChange(item.id)}
          style={{
            flexGrow: 1,
            minHeight: 44,
            paddingHorizontal: 8,
            paddingVertical: 6,
          }}
        />
      ))}
    </View>
  );
}
