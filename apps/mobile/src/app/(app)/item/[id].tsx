import { useLocalSearchParams } from "expo-router";
import { Text } from "react-native";

const ItemScreen = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Text className="text-foreground p-6">{id}</Text>;
};

export default ItemScreen;
