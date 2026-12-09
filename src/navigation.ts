import type { IconName } from "./components/Icon";

export interface NavItem {
  to: string;
  label: string;
  icon: IconName;
  end?: boolean;
}

export const primaryNav: NavItem[] = [
  { to: "/", label: "Desk", icon: "grid", end: true },
  { to: "/market", label: "Market", icon: "chart" },
  { to: "/research", label: "Research", icon: "scales" },
  { to: "/evidence", label: "Evidence", icon: "doc" },
  { to: "/portfolio", label: "Portfolio", icon: "wallet" },
];

export const secondaryNav: NavItem[] = [{ to: "/about", label: "About & disclosures", icon: "info" }];
