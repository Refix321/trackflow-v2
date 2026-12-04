"use client";

import { AppProvidersProps } from "./types";

import { LocaleProvider } from "./LocaleProvider";
import { ProfileProvider } from "./ProfileProvider";
import { DataProvider } from "./DataProvider";
import { UpgradeProvider } from "./UpgradeProvider";

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <LocaleProvider>
      <ProfileProvider>
        <DataProvider>
          <UpgradeProvider>{children}</UpgradeProvider>
        </DataProvider>
      </ProfileProvider>
    </LocaleProvider>
  );
}
