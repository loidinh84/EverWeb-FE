import { useState } from "react";
import { Briefcase, ClipboardList, Palette, SlidersHorizontal } from "lucide-react";
import InvitationTemplatesPanel from "./InvitationTemplatesPanel";
import PlanningTemplatesPanel from "./PlanningTemplatesPanel";
import SystemSettingsPanel from "./SystemSettingsPanel";

const SUB_TABS = [
  { id: "invitations", label: "Kho mẫu thiệp", icon: Palette },
  { id: "planning", label: "Ngân sách & Checklist", icon: ClipboardList },
  { id: "categories", label: "Danh mục dịch vụ", icon: Briefcase },
  { id: "settings", label: "Cấu hình hệ thống", icon: SlidersHorizontal },
];

export default function MasterDataTab({ onSettingsChanged }) {
  const [subTab, setSubTab] = useState("invitations");

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E7E1D8] flex items-center gap-6 overflow-x-auto">
        {SUB_TABS.map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`relative pb-3.5 text-[14px] font-medium inline-flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
                active ? "text-[#1F1A17]" : "text-[#6E645C] hover:text-[#1F1A17]"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
              {active && (
                <span className="absolute bottom-0 inset-x-0 h-[2px] bg-[#1F1A17]" />
              )}
            </button>
          );
        })}
      </div>

      {subTab === "invitations" && <InvitationTemplatesPanel />}
      {subTab === "planning" && <PlanningTemplatesPanel mode="planning" />}
      {subTab === "categories" && <PlanningTemplatesPanel mode="categories" />}
      {subTab === "settings" && (
        <SystemSettingsPanel onSettingsChanged={onSettingsChanged} />
      )}
    </div>
  );
}

