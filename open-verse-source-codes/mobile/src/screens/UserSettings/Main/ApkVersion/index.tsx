import DeviceInfo from "react-native-device-info";
import { useEffect, useState } from "react";
import { Linking, Text, TouchableOpacity, View, ActivityIndicator, Alert } from "react-native";
import { WarningCircle, RefreshCw } from "phosphor-react-native";
import semver from "semver";
import AwaitableAlert from "@/components/AwaitableAlert";
import { PATHS } from "@/utils/paths";
import { useTranslation } from "react-i18next";
import { checkForOpenVerseUpdate } from "@/services/openVerseUpdater";

export default function ApkVersion() {
  const { t } = useTranslation();
  const deviceVersion = DeviceInfo.getVersion();
  const [isOnLatestVersion, setIsOnLatestVersion] = useState<boolean>(true);
  const [remoteVersion, setRemoteVersion] = useState<string>(deviceVersion);
  const [remoteUrl, setRemoteUrl] = useState<string>("");
  const [checking, setChecking] = useState<boolean>(false);

  async function fetchLatestManifest() {
    try {
      const res = await fetch(PATHS.remote_version_url, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      });
      if (!res.ok) throw new Error("Failed to fetch remote version");
      const data = await res.json();
      if (data?.version && data?.platforms?.android?.url) {
        const remoteVer = sanitizeVersion(data.version);
        if (semver.valid(remoteVer)) {
          setRemoteVersion(remoteVer);
          setRemoteUrl(data.platforms.android.url);
          if (semver.lt(deviceVersion, remoteVer)) {
            setIsOnLatestVersion(false);
          } else {
            setIsOnLatestVersion(true);
          }
        }
      }
    } catch (error) {
      console.error("fetchLatestManifest:", error);
    }
  }

  useEffect(() => {
    fetchLatestManifest();
  }, []);

  async function handleCheckUpdate() {
    setChecking(true);
    try {
      await checkForOpenVerseUpdate();
      await fetchLatestManifest();
    } catch {
      // checkForOpenVerseUpdate already shows its own alert
    } finally {
      setChecking(false);
    }
  }

  async function handleUpdate() {
    if (!remoteUrl) return;
    if (Linking.canOpenURL) {
      try {
        const canOpen = await Linking.canOpenURL(remoteUrl);
        if (canOpen) {
          void Linking.openURL(remoteUrl);
        }
      } catch {
        void Linking.openURL(remoteUrl);
      }
    }
  }

  return (
    <View className="flex flex-col gap-4">
      <View className="flex flex-row items-end justify-between">
        <Text style={{ color: "#9F9FA0" }} className="text-sm uppercase">
          {t("settings.version.about")}
        </Text>
        <View className="flex flex-row items-center gap-1">
          <Text style={{ color: "#FFF" }} className="text-sm font-medium">
            OPEN-VERSE
          </Text>
          <Text style={{ color: "#888" }} className="text-sm">
            v{deviceVersion}
          </Text>
        </View>
      </View>

      {isOnLatestVersion ? (
        <View className="flex flex-row items-center justify-between gap-2">
          <Text style={{ color: "#22c55e" }} className="text-sm">
            {t("settings.version.up_to_date")}
          </Text>
          <TouchableOpacity
            className="flex flex-row items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-700 bg-zinc-800/50"
            onPress={handleCheckUpdate}
            disabled={checking}
          >
            {checking ? (
              <ActivityIndicator size="small" color="#FFF" />
            ) : (
              <RefreshCw size={14} color="#FFF" weight="fill" />
            )}
            <Text style={{ color: "#FFF", fontSize: 12 }}>{t("common.refresh")}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity
          className="flex flex-row items-center gap-1 px-3 py-1.5 rounded-lg border border-amber-500/30 bg-amber-900/20"
          onPress={async () => {
            await Alert.alert(
              t("settings.version.update_available_title"),
              t("settings.version.update_available_message", { version: remoteVersion }),
              [
                { text: t("settings.version.download_update"), onPress: handleUpdate },
                { text: t("common.cancel"), onPress: () => {}, style: "cancel" },
              ],
            );
          }}
          disabled={checking}
        >
          {checking ? (
            <ActivityIndicator size="small" color="#ffba00" />
          ) : (
            <WarningCircle size={14} color="#ffba00" weight="bold" />
          )}
          <View className="flex flex-col gap-0.5">
            <Text style={{ color: "#ffba00" }} className="text-sm font-medium">
              v{remoteVersion} {t("settings.version.available")}
            </Text>
            <Text style={{ color: "#9CA3AF" }} className="text-xs">
              {t("settings.version.tap_to_update")}
            </Text>
          </View>
        </TouchableOpacity>
      )}
    </View>
  );
}

function sanitizeVersion(version: string) {
  try {
    return semver.coerce(version)?.toString() ?? "0.0.0";
  } catch (e) {
    return "0.0.0";
  }
}
