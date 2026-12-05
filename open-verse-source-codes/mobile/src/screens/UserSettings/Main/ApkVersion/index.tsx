import DeviceInfo from "react-native-device-info";
import { useEffect, useState } from "react";
import { Linking, Text, TouchableOpacity, View, ActivityIndicator } from "react-native";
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
  const [checking, setChecking] = useState<boolean>(false);

  useEffect(() => {
    const fetchRemoteVersion = async () => {
      try {
        await fetch(PATHS.remote_version_url, {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        })
          .then(res => {
            if (!res.ok) throw new Error("Failed to fetch remote version");
            return res.json();
          })
          .then(data => {
            const remoteVer = data?.version ? sanitizeVersion(data.version) : "0.0.0";
            if (!semver.valid(remoteVer)) throw new Error("Invalid remote version");
            if (semver.lt(deviceVersion, remoteVer)) {
              setIsOnLatestVersion(false);
              setRemoteVersion(remoteVer);
            } else {
              setIsOnLatestVersion(true);
              setRemoteVersion(deviceVersion);
            }
          });
      } catch (error) {
        console.error("fetchRemoteVersion:", error);
      }
    };
    fetchRemoteVersion();
  }, []);

  async function handleCheckUpdate() {
    setChecking(true);
    try {
      await checkForOpenVerseUpdate();
      // Re-fetch to refresh UI state
      const res = await fetch(PATHS.remote_version_url, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      });
      if (res.ok) {
        const data = await res.json();
        const remoteVer = data?.version ? sanitizeVersion(data.version) : deviceVersion;
        if (semver.lt(deviceVersion, remoteVer)) {
          setIsOnLatestVersion(false);
          setRemoteVersion(remoteVer);
        } else {
          setIsOnLatestVersion(true);
          setRemoteVersion(deviceVersion);
        }
      }
    } catch {
      // checkForOpenVerseUpdate already shows its own alert
    } finally {
      setChecking(false);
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
            await AwaitableAlert(
              t("settings.version.update_available_title"),
              t("settings.version.update_available_message", { version: remoteVersion }),
              { text: t("settings.version.go_to_app_store"), onPress: () => { Linking.openURL(PATHS.google_play_store) } },
              { text: t("common.cancel"), onPress: () => { }, style: "cancel" },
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
